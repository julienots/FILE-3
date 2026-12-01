package studio.superessence.craftanything;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Craft Anything (version web officielle, WebAssembly) dans une WebView.
 * Les fichiers de l'appli sont servis depuis l'APK (assets/www) sous une adresse https locale,
 * pour que WebAssembly et les modules JavaScript marchent hors ligne. Le bouton « Open » de
 * l'appli ouvre le sélecteur de fichiers d'Android ; le fichier choisi reste sur le téléphone.
 */
public class MainActivity extends Activity {
    private static final String HOTE = "craftanything.local";
    private static final String ORIGINE = "https://" + HOTE + "/";
    private static final int CHOIX_FICHIER = 1;

    private WebView vue;
    private ValueCallback<Uri[]> rappelFichier;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        vue = new WebView(this);
        vue.setBackgroundColor(0xFF0E0E0F);
        WebSettings s = vue.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setSupportMultipleWindows(false);
        vue.setWebViewClient(new Client());
        vue.setWebChromeClient(new Chrome());
        setContentView(vue);
        vue.loadUrl(ORIGINE + "index.html");
    }

    /** Sert les fichiers de assets/www ; les liens externes (aide, licences) s'ouvrent dans le navigateur. */
    private class Client extends WebViewClient {
        private final Map<String, String> types = new HashMap<>();

        Client() {
            types.put("html", "text/html");
            types.put("js", "text/javascript");
            types.put("wasm", "application/wasm");
            types.put("css", "text/css");
            types.put("json", "application/json");
            types.put("txt", "text/plain");
            types.put("md", "text/plain");
            types.put("png", "image/png");
            types.put("svg", "image/svg+xml");
            types.put("woff2", "font/woff2");
            types.put("ttf", "font/ttf");
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOTE.equals(u.getHost())) return null;
            String chemin = u.getPath();
            if (chemin == null || chemin.equals("/") || chemin.isEmpty()) chemin = "/index.html";
            if (chemin.contains("..")) return erreur(403);
            String type = "application/octet-stream";
            int point = chemin.lastIndexOf('.');
            if (point >= 0) {
                String ext = chemin.substring(point + 1).toLowerCase();
                if (types.containsKey(ext)) type = types.get(ext);
            }
            try {
                InputStream in = getAssets().open("www" + chemin);
                String encodage = type.startsWith("text/") || type.endsWith("json") ? "utf-8" : null;
                WebResourceResponse r = new WebResourceResponse(type, encodage, in);
                Map<String, String> entetes = new HashMap<>();
                entetes.put("X-Content-Type-Options", "nosniff");
                entetes.put("Cache-Control", "no-cache");
                r.setResponseHeaders(entetes);
                return r;
            } catch (Exception e) {
                return erreur(404);
            }
        }

        private WebResourceResponse erreur(int code) {
            WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", null);
            r.setStatusCodeAndReasonPhrase(code, code == 404 ? "Not Found" : "Forbidden");
            return r;
        }

        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            Uri u = Uri.parse(url);
            if (HOTE.equals(u.getHost())) return false;
            ouvrirDehors(u);
            return true;
        }
    }

    /** Sélecteur de fichiers (bouton « Open ») et liens « nouvel onglet ». */
    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> rappel, FileChooserParams params) {
            if (rappelFichier != null) rappelFichier.onReceiveValue(null);
            rappelFichier = rappel;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            try {
                startActivityForResult(Intent.createChooser(i, "Choisir un fichier"), CHOIX_FICHIER);
            } catch (ActivityNotFoundException e) {
                rappelFichier = null;
                rappel.onReceiveValue(null);
                return false;
            }
            return true;
        }
    }

    private void ouvrirDehors(Uri u) {
        String sch = u.getScheme();
        if (!"https".equals(sch) && !"http".equals(sch) && !"mailto".equals(sch)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException ignore) {
            // Aucun navigateur : on ignore le lien.
        }
    }

    @Override
    protected void onActivityResult(int code, int resultat, Intent donnees) {
        if (code != CHOIX_FICHIER || rappelFichier == null) {
            super.onActivityResult(code, resultat, donnees);
            return;
        }
        Uri[] choix = null;
        if (resultat == RESULT_OK && donnees != null && donnees.getData() != null) {
            choix = new Uri[] { donnees.getData() };
        }
        rappelFichier.onReceiveValue(choix);
        rappelFichier = null;
    }

    @Override
    protected void onPause() {
        vue.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        vue.onResume();
    }

    @Override
    protected void onDestroy() {
        if (vue != null) {
            vue.destroy();
            vue = null;
        }
        super.onDestroy();
    }
}
