package com.cocinastudio.app;

import android.accounts.AccountManager;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Android owns Google credentials. Only the document chosen by the user is accessible. */
final class DriveProjects {
    private static final int ACCOUNT=701, CREATE=702, OPEN=703;
    private static final int RW=Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final int LIMIT=4_000_000;
    private final Activity host;
    private final WebView web;
    private final SharedPreferences prefs;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private volatile String profile;
    private volatile boolean closed;
    private String pendingProfile;
    private Uri candidate;
    private String candidateHash;

    DriveProjects(Activity activity,WebView view) {
        host=activity;
        web=view;
        prefs=host.getSharedPreferences("project-profiles",0);
        profile=prefs.getString("active","");
    }
    private void event(String owner,String name,String value) {
        host.runOnUiThread(()->{
            if(!closed && owner.equals(profile) && !host.isFinishing() && !host.isDestroyed())
                web.evaluateJavascript("window.driveEvent && window.driveEvent("+JSONObject.quote(name)+","+JSONObject.quote(value)+")",null);
        });
    }
    @JavascriptInterface public String account(){return profile;}
    @JavascriptInterface public boolean linked(){return !profile.isEmpty() && prefs.contains("uri:"+profile);}
    @JavascriptInterface public void choose(){
        host.runOnUiThread(()->{
            try {
                Intent select=AccountManager.newChooseAccountIntent(null,null,new String[]{"com.google"},
                    "Elige la cuenta de Google para tus proyectos",null,null,null);
                host.startActivityForResult(select,ACCOUNT);
            } catch(Exception e){event(profile,"error","Android no ha encontrado el selector de cuentas de Google.");}
        });
    }
    private void change(String name){
        if(name.equals(profile))return;
        profile=name;
        prefs.edit().putString("active",name).apply();
        web.reload();
    }
    @JavascriptInterface public void logout(){host.runOnUiThread(()->change(""));}
    @JavascriptInterface public void pick(boolean create){
        host.runOnUiThread(()->{
            if(profile.isEmpty())return;
            pendingProfile=profile;
            Intent i=new Intent(create?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType(create?"application/json":"*/*");
            i.addFlags(RW|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            if(create)i.putExtra(Intent.EXTRA_TITLE,"Cocina Studio - proyectos.json");
            try{host.startActivityForResult(i,create?CREATE:OPEN);}
            catch(Exception e){event(profile,"error","No hay selector de documentos disponible.");}
        });
    }
    boolean result(int code,int result,Intent data){
        if(code!=ACCOUNT && code!=OPEN && code!=CREATE)return false;
        if(result!=Activity.RESULT_OK || data==null){
            if(code!=ACCOUNT)event(profile,"cancelled","");
            return true;
        }
        if(code==ACCOUNT){
            String name=data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
            if("com.google".equals(data.getStringExtra(AccountManager.KEY_ACCOUNT_TYPE)) && name!=null && !name.isEmpty())
                change(name);
            else event(profile,"error","Elige una cuenta de Google.");
            return true;
        }
        final String owner=profile;
        final Uri uri=data.getData();
        if(!owner.equals(pendingProfile) || uri==null){event(owner,"cancelled","");return true;}
        if(!"content".equals(uri.getScheme()) || !"com.google.android.apps.docs.storage".equals(uri.getAuthority())){
            event(owner,"error","Elige Google Drive en el menú lateral del selector de Android.");
            return true;
        }
        try{host.getContentResolver().takePersistableUriPermission(uri,RW);}
        catch(Exception e){event(owner,"error","Drive no ha concedido acceso de lectura y escritura. Elige un archivo propio.");return true;}
        worker.execute(()->{
            try {
                String raw=read(uri);
                if(code==CREATE && !raw.isEmpty())throw new IOException();
                candidate=uri;
                candidateHash=hash(raw);
                if(code==CREATE && !prefs.contains("uri:"+owner)){
                    prefs.edit().putString("uri:"+owner,uri.toString())
                        .putString("hash:"+owner,candidateHash).apply();
                }
                event(owner,code==CREATE?"created":"opened",raw);
            }catch(Exception e){event(owner,"error","No se pudo leer el archivo de Drive. Comprueba la conexión y el tamaño.");}
        });
        return true;
    }
    private String read(Uri uri)throws IOException{
        try(InputStream in=host.getContentResolver().openInputStream(uri);
            ByteArrayOutputStream data=new ByteArrayOutputStream()){
            if(in==null)throw new IOException();
            byte[] buf=new byte[16384];
            int n;
            while((n=in.read(buf))!=-1){
                if(data.size()+n>LIMIT)throw new IOException();
                data.write(buf,0,n);
            }
            return data.toString("UTF-8");
        }
    }
    private static String hash(String raw)throws Exception{
        return android.util.Base64.encodeToString(MessageDigest.getInstance("SHA-256")
            .digest(raw.getBytes(StandardCharsets.UTF_8)),android.util.Base64.NO_WRAP);
    }
    @JavascriptInterface public void save(String owner,String raw,boolean connect){
        if(owner.isEmpty() || !owner.equals(profile))return;
        worker.execute(()->{
            if(!owner.equals(profile))return;
            String key="uri:"+owner, digest="hash:"+owner;
            try {
                byte[] data=raw.getBytes(StandardCharsets.UTF_8);
                if(data.length>LIMIT){event(owner,"error","La biblioteca supera los 4 MB. Se conserva la copia local.");return;}
                Uri uri=connect?candidate:Uri.parse(prefs.getString(key,""));
                String previous=connect?candidateHash:prefs.getString(digest,"");
                if(uri==null || uri.equals(Uri.EMPTY))throw new IOException();
                String actual=hash(read(uri));
                if(!actual.equals(previous) && !actual.equals(hash(raw))){
                    event(owner,"conflict","La copia de Drive ha cambiado. Usa Abrir de Drive para combinar los proyectos.");
                    return;
                }
                if(!hash(raw).equals(actual)){
                    try(OutputStream out=host.getContentResolver().openOutputStream(uri,"wt")){
                        if(out==null)throw new IOException();
                        out.write(data);
                    }
                }
                prefs.edit().putString(key,uri.toString()).putString(digest,hash(raw)).apply();
                if(connect){candidate=null;candidateHash=null;}
                event(owner,"saved","");
            } catch(Exception e){event(owner,"error","Guardado localmente. Reintenta el guardado en Drive o vuelve a abrir el archivo.");}
        });
    }
    void close(){closed=true;worker.shutdown();}
}
