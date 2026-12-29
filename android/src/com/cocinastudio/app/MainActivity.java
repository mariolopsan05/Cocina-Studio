package com.cocinastudio.app;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final int EXPORT_FILE = 105, IMPORT_FILE = 106;
    private WebView web;
    private DriveProjects drive;
    private final Updates updates=new Updates(this);
    private byte[] pendingExport;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(248,249,246));
        getWindow().setNavigationBarColor(Color.rgb(248,249,246));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(248,249,246));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                // The editor ships with all assets and never navigates to external content.
                return !request.getUrl().toString().startsWith("https://appassets.androidplatform.net/assets/");
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!"https".equals(uri.getScheme()) || !"appassets.androidplatform.net".equals(uri.getHost())) return null;
                String path = uri.getPath();
                if (path == null || !path.startsWith("/assets/")) return null;
                String name = path.substring(8);
                String type;
                switch (name) { case "index.html": type="text/html"; break; case "styles.css": type="text/css"; break; case "app.js": type="application/javascript"; break; default: return null; }
                try { return new WebResourceResponse(type, "UTF-8", getAssets().open(name)); } catch (Exception e) { return null; }
            }
        });
        web.addJavascriptInterface(new EditorBridge(), "AndroidBridge");
        drive=new DriveProjects(this,web);
        web.addJavascriptInterface(drive,"DriveProjects");
        setContentView(web);
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
        updates.checkAtLaunch();
    }
    @Override protected void onResume() {
        super.onResume();
        updates.onResume();
    }
    @Override protected void onPause() {
        updates.onPause();
        super.onPause();
    }
    class EditorBridge {
        @JavascriptInterface public void checkUpdates(){runOnUiThread(updates::check);}
        @JavascriptInterface public void saveFile(final String suggestedName, final String mime, final String data) {
            runOnUiThread(() -> {
                if (pendingExport != null) { message("Ya hay una exportación abierta"); return; }
                try {
                    if (data == null || data.length() > 35000000) throw new IllegalArgumentException();
                    if (!mime.equals("image/png") && !mime.equals("application/json") && !mime.equals("text/csv")) throw new IllegalArgumentException();
                    pendingExport = Base64.decode(data, Base64.DEFAULT);
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.setType(mime); intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.putExtra(Intent.EXTRA_TITLE, suggestedName.replaceAll("[\\\\/\\p{Cntrl}]", "_").substring(0, Math.min(140, suggestedName.replaceAll("[\\\\/\\p{Cntrl}]", "_").length())));
                    startActivityForResult(intent, EXPORT_FILE);
                } catch (Exception e) { pendingExport = null; message("No se pudo preparar la exportación"); }
            });
        }
        @JavascriptInterface public void openProject() {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    intent.setType("*/*"); intent.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(intent, IMPORT_FILE);
                } catch (Exception e) { message("No hay un selector de archivos disponible"); }
            });
        }
    }
    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if(drive.result(requestCode,resultCode,data))return;
        if(requestCode==440){updates.onReturn();return;}
        if (resultCode != RESULT_OK || data == null || data.getData() == null) {
            if (requestCode == EXPORT_FILE) pendingExport = null;
            return;
        }
        final Uri uri = data.getData();
        if (requestCode == EXPORT_FILE) {
            byte[] bytes = pendingExport; pendingExport = null;
            if (bytes == null) { message("Exportación cancelada; vuelve a intentarlo"); return; }
            new Thread(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(uri, "w")) {
                    if (out == null) throw new IllegalStateException();
                    out.write(bytes); out.flush(); runOnUiThread(() -> message("Archivo guardado"));
                } catch (Exception e) { runOnUiThread(() -> message("No se pudo guardar el archivo")); }
            }, "cocina-export").start();
        } else if (requestCode == IMPORT_FILE) {
            new Thread(() -> {
                try (InputStream source = getContentResolver().openInputStream(uri); ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
                    if (source == null) throw new IllegalStateException();
                    byte[] chunk = new byte[8192]; int len;
                    while ((len = source.read(chunk)) != -1) { buffer.write(chunk, 0, len); if (buffer.size() > 4000000) throw new IllegalArgumentException(); }
                    final String json = new String(buffer.toByteArray(), StandardCharsets.UTF_8);
                    runOnUiThread(() -> web.evaluateJavascript("window.onNativeProject(" + JSONObject.quote(json) + ")", null));
                } catch (Exception e) { runOnUiThread(() -> message("No se pudo leer el archivo")); }
            }, "cocina-import").start();
        }
    }
    private void message(String msg) { if(web != null) web.evaluateJavascript("window.onNativeMessage && window.onNativeMessage(" + JSONObject.quote(msg) + ")", null); }
    @Override public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("window.onNativeBack ? window.onNativeBack() : false", value -> { if (!"true".equals(value)) super.onBackPressed(); });
    }
    @Override protected void onDestroy() { updates.onDestroy(); if (web != null) { drive.close(); web.removeJavascriptInterface("DriveProjects"); web.removeJavascriptInterface("AndroidBridge"); web.destroy(); web = null; } super.onDestroy(); }
}
