package com.cocinastudio.app;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.provider.Settings;
import android.widget.Toast;
import java.io.*;
import java.net.*;
import java.util.Arrays;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

final class Updates {
    private static final String PROJECT="mariolopsan05/Cocina-Studio";
    private static final String API="https://api.github.com/repos/"+PROJECT+"/releases/latest";
    private final Activity host;
    private boolean busy, waiting, foreground, manualFeedback;
    private Runnable pendingPrompt;
    private AlertDialog prompt;
    Updates(Activity activity){host=activity;}
    private void notice(String msg){Toast.makeText(host,msg,Toast.LENGTH_LONG).show();}
    private void post(Runnable action){host.runOnUiThread(()->{
        busy=false;
        if(!host.isFinishing()&&!host.isDestroyed())action.run();
    });}
    private HttpsURLConnection connect(String address)throws IOException{
        for(int i=0;i<5;i++){
            URL url=new URL(address);
            String h=url.getHost();
            if(!url.getProtocol().equals("https")||!(h.equals("api.github.com")||h.equals("github.com")||h.endsWith(".githubusercontent.com")))throw new IOException();
            HttpsURLConnection c=(HttpsURLConnection)url.openConnection();
            c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(25000);
            c.setRequestProperty("User-Agent","Cocina-Studio-Android");c.setUseCaches(false);
            int status=c.getResponseCode();
            if(status==200)return c;
            String location=c.getHeaderField("Location");c.disconnect();
            if(status==404)throw new FileNotFoundException();
            if(status<300||status>=400||location==null)throw new IOException();
            address=new URL(url,location).toString();
        }
        throw new IOException();
    }
    private void fetch(String url,OutputStream dest,long limit)throws IOException{
        HttpsURLConnection c=connect(url);
        try(InputStream in=c.getInputStream()){
            byte[] buf=new byte[32768];int n;long total=0;
            while((n=in.read(buf))!=-1){total+=n;if(total>limit)throw new IOException();dest.write(buf,0,n);}
            if(total==0)throw new IOException();
        }finally{c.disconnect();}
    }
    static int compare(String tag,String installed){
        String[] x=tag.substring(1).split("\\."),y=installed.split("\\.");
        for(int i=0;i<3;i++){int c=Integer.compare(Integer.parseInt(x[i]),Integer.parseInt(y[i]));if(c!=0)return c;}
        return 0;
    }
    void onResume(){
        foreground=true;
        if(pendingPrompt!=null){
            Runnable show=pendingPrompt;
            pendingPrompt=null;
            show.run();
        }
    }
    void onPause(){foreground=false;}
    void onDestroy(){
        pendingPrompt=null;
        if(prompt!=null)prompt.dismiss();
    }
    private void feedback(String msg){
        post(()->{if(manualFeedback)notice(msg);});
    }
    private void offer(String tag,String installed,String url){
        if(!foreground){
            pendingPrompt=()->offer(tag,installed,url);
            return;
        }
        if(prompt!=null && prompt.isShowing())return;
        prompt=new AlertDialog.Builder(host).setTitle("Cocina Studio "+tag)
            .setMessage("Tienes la versión "+installed+". ¿Descargar la actualización desde GitHub?")
            .setNegativeButton("Ahora no",null)
            .setPositiveButton("Descargar",(dialog,button)->download(url,tag)).show();
    }
    void checkAtLaunch(){startCheck(false);}
    void check(){startCheck(true);}
    private void startCheck(boolean manual){
        if(busy){
            if(manual){
                manualFeedback=true;
                notice("Ya hay una consulta o descarga en curso.");
            }
            return;
        }
        busy=true;
        manualFeedback=manual;
        if(manual)notice("Buscando actualizaciones en GitHub…");
        new Thread(()->{
            try{
                ByteArrayOutputStream data=new ByteArrayOutputStream();
                fetch(API,data,2000000);
                JSONObject release=new JSONObject(data.toString("UTF-8"));
                String tag=release.getString("tag_name");
                if(!tag.matches("v[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}")||release.optBoolean("draft")||release.optBoolean("prerelease"))throw new IOException();
                String installed=host.getPackageManager().getPackageInfo(host.getPackageName(),0).versionName;
                if(compare(tag,installed)<=0){feedback("Ya tienes la última versión disponible.");return;}
                String file="Cocina-Studio-"+tag.substring(1)+".apk";
                JSONArray assets=release.getJSONArray("assets");
                for(int i=0;i<assets.length();i++){
                    JSONObject asset=assets.getJSONObject(i);
                    if(!file.equals(asset.getString("name")) || !"uploaded".equals(asset.optString("state")) || asset.optLong("size")<=0)continue;
                    String url="https://github.com/"+PROJECT+"/releases/download/"+tag+"/"+file;
                    if(!url.equalsIgnoreCase(asset.getString("browser_download_url")))throw new IOException();
                    post(()->offer(tag,installed,url));
                    return;
                }
                feedback("Esta versión aún no tiene un APK disponible.");
            }catch(FileNotFoundException ex){feedback("No se ha encontrado una versión pública en GitHub.");}
            catch(Exception ex){feedback("No se pudo consultar GitHub. Comprueba la conexión e inténtalo de nuevo.");}
        },"update-check").start();
    }
    private void download(String url,String tag){
        if(busy)return;
        busy=true;notice("Descargando "+tag+"…");
        new Thread(()->{
            File tmp=new File(host.getCacheDir(),"update.part.apk");
            try{
                try(FileOutputStream out=new FileOutputStream(tmp)){fetch(url,out,128L*1024*1024);}
                PackageManager pm=host.getPackageManager();
                PackageInfo local=pm.getPackageInfo(host.getPackageName(),PackageManager.GET_SIGNATURES);
                PackageInfo next=pm.getPackageArchiveInfo(tmp.getAbsolutePath(),PackageManager.GET_SIGNATURES);
                if(next==null||!local.packageName.equals(next.packageName)||next.versionCode<=local.versionCode||
                    !tag.equals("v"+next.versionName)||local.signatures==null||local.signatures.length==0||
                    !Arrays.equals(local.signatures,next.signatures))throw new SecurityException();
                if(!tmp.renameTo(UpdateFile.file(host)))throw new IOException();
                post(this::install);
            }catch(SecurityException ex){post(()->notice("Actualización rechazada. La firma o la versión no coinciden."));}
            catch(Exception ex){post(()->notice("No se pudo descargar la actualización."));}
            finally{tmp.delete();}
        },"update-download").start();
    }
    private void install(){
        try{
            if(!host.getPackageManager().canRequestPackageInstalls()){
                new AlertDialog.Builder(host).setTitle("Permiso de instalación")
                    .setMessage("Android necesita que autorices a Cocina Studio para instalar la actualización. Podrás revocar este permiso después.")
                    .setNegativeButton("Cancelar",null).setPositiveButton("Abrir ajustes",(dialog,button)->{
                        try{waiting=true;host.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+host.getPackageName())),440);}
                        catch(Exception e){waiting=false;notice("No se pudieron abrir los ajustes.");}
                    }).show();
                return;
            }
            host.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(UpdateFile.URI,UpdateFile.MIME).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        }catch(Exception e){notice("No se pudo abrir el instalador de Android.");}
    }
    void onReturn(){
        if(!waiting)return;
        waiting=false;
        if(host.getPackageManager().canRequestPackageInstalls())install();
        else notice("La instalación no se ha autorizado.");
    }
}
