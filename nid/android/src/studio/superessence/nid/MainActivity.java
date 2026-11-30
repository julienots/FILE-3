package studio.superessence.nid;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.StrictMode;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Nid : l'interface tourne dans une WebView servie depuis l'APK (file:///android_asset),
 * sans aucun accès internet. Le moteur de rangement est en Java (Pont, Rangeur).
 */
public class MainActivity extends Activity {
    private WebView vue;
    private Pont pont;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        // Permet d'ouvrir un fichier dans une autre appli avec une adresse file:// (pas de FileProvider sans AndroidX).
        StrictMode.setVmPolicy(new StrictMode.VmPolicy.Builder().build());
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        if (Build.VERSION.SDK_INT >= 28) {
            w.getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }

        vue = new WebView(this);
        vue.setBackgroundColor(0xFF000000);
        WebSettings s = vue.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true); // uniquement pour lire les fichiers de l'interface dans l'APK
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setSupportMultipleWindows(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        vue.setVerticalScrollBarEnabled(false);
        vue.setOverScrollMode(View.OVER_SCROLL_NEVER);
        vue.setWebChromeClient(new WebChromeClient());
        vue.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !url.startsWith("file:///android_asset/");
            }
        });
        pont = new Pont(this, vue);
        vue.addJavascriptInterface(pont, "NidNatif");
        setContentView(vue);
        if (etat != null) vue.restoreState(etat);
        else vue.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    protected void onSaveInstanceState(Bundle etat) {
        super.onSaveInstanceState(etat);
        vue.saveState(etat);
    }

    @Override
    protected void onResume() {
        super.onResume();
        vue.onResume();
        // Retour des réglages système (accès aux fichiers, usage, désinstallation) : l'interface se met à jour.
        vue.evaluateJavascript("window.nidReprise&&window.nidReprise()", null);
    }

    @Override
    protected void onPause() {
        vue.onPause();
        super.onPause();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        vue.evaluateJavascript("window.nidReprise&&window.nidReprise()", null);
    }

    @Override
    public void onBackPressed() {
        vue.evaluateJavascript("window.nidArriere?window.nidArriere():false", new ValueCallback<String>() {
            public void onReceiveValue(String v) {
                if (!"true".equals(v)) finish();
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (pont != null) pont.detruire();
        if (vue != null) {
            vue.removeJavascriptInterface("NidNatif");
            vue.destroy();
        }
        super.onDestroy();
    }
}
