package studio.superessence.nid;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * L'écran d'accueil de Nid (activité HOME) : les applis rangées en dossiers, sur le fond d'écran
 * de l'utilisateur. Démarre sans intro : un écran d'accueil doit apparaître tout de suite.
 */
public class Accueil extends Activity {
    private WebView vue;
    private Pont pont;
    private BroadcastReceiver paquets;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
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
        w.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);

        vue = new WebView(this);
        vue.setBackgroundColor(Color.TRANSPARENT); // le fond d'écran de l'utilisateur reste visible
        WebSettings s = vue.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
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
        vue.loadUrl("file:///android_asset/www/accueil.html");

        // Une appli installée, mise à jour ou désinstallée : l'accueil se range à nouveau.
        paquets = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) {
                vue.evaluateJavascript("window.nidPaquets&&window.nidPaquets()", null);
            }
        };
        IntentFilter f = new IntentFilter();
        f.addAction(Intent.ACTION_PACKAGE_ADDED);
        f.addAction(Intent.ACTION_PACKAGE_REMOVED);
        f.addAction(Intent.ACTION_PACKAGE_CHANGED);
        f.addAction(Intent.ACTION_PACKAGE_REPLACED);
        f.addDataScheme("package");
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(paquets, f, Context.RECEIVER_EXPORTED);
        else registerReceiver(paquets, f);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // Appui sur le bouton Accueil alors qu'on y est déjà : on referme tout et on remonte.
        vue.evaluateJavascript("window.nidMaison&&window.nidMaison()", null);
    }

    @Override
    protected void onResume() {
        super.onResume();
        vue.onResume();
        vue.evaluateJavascript("window.nidReprise&&window.nidReprise()", null);
    }

    @Override
    protected void onPause() {
        vue.onPause();
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        // Un écran d'accueil ne se ferme jamais : le retour referme seulement ce qui est ouvert.
        vue.evaluateJavascript("window.nidArriere&&window.nidArriere()", null);
    }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(paquets); } catch (Exception ignore) { }
        if (pont != null) pont.detruire();
        if (vue != null) {
            vue.removeJavascriptInterface("NidNatif");
            vue.destroy();
        }
        super.onDestroy();
    }
}
