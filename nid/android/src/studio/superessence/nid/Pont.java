package studio.superessence.nid;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Le pont entre l'interface (WebView) et le moteur Java.
 * Les travaux lourds tournent sur un fil dédié ; les résultats reviennent par window.nidRetour(id, type, json).
 */
final class Pont {
    private final Activity activite;
    private final WebView vue;
    private final ExecutorService fil = Executors.newSingleThreadExecutor();
    private final Handler principal = new Handler(Looper.getMainLooper());
    private volatile boolean annule = false;
    private volatile boolean detruit = false;

    Pont(Activity a, WebView v) {
        activite = a;
        vue = v;
    }

    void detruire() {
        detruit = true;
        annule = true;
        fil.shutdownNow();
    }

    // ---------- Permissions ----------

    static boolean accesFichiers(Activity a) {
        if (Build.VERSION.SDK_INT >= 30) return Environment.isExternalStorageManager();
        return a.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
    }

    @JavascriptInterface
    public String permissions() {
        JSONObject o = new JSONObject();
        try {
            o.put("fichiers", accesFichiers(activite));
            o.put("usage", Applis.accesUsage(activite));
            o.put("notifs", Build.VERSION.SDK_INT < 33
                    || activite.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED);
            o.put("android", Build.VERSION.SDK_INT);
        } catch (Exception ignore) { }
        return o.toString();
    }

    @JavascriptInterface
    public void demanderFichiers() {
        principal.post(new Runnable() {
            public void run() {
                if (Build.VERSION.SDK_INT >= 30) {
                    try {
                        Intent i = new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
                                Uri.parse("package:" + activite.getPackageName()));
                        activite.startActivity(i);
                    } catch (Exception e) {
                        ouvrirSansPlanter(new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION));
                    }
                } else {
                    activite.requestPermissions(new String[]{
                            Manifest.permission.READ_EXTERNAL_STORAGE,
                            Manifest.permission.WRITE_EXTERNAL_STORAGE}, 1);
                }
            }
        });
    }

    @JavascriptInterface
    public void demanderUsage() {
        principal.post(new Runnable() {
            public void run() {
                Intent i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
                if (Build.VERSION.SDK_INT >= 29) i.setData(Uri.parse("package:" + activite.getPackageName()));
                try { activite.startActivity(i); }
                catch (Exception e) { ouvrirSansPlanter(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)); }
            }
        });
    }

    @JavascriptInterface
    public void demanderNotifs() {
        if (Build.VERSION.SDK_INT < 33) return;
        principal.post(new Runnable() {
            public void run() {
                activite.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2);
            }
        });
    }

    private void ouvrirSansPlanter(Intent i) {
        try { activite.startActivity(i); } catch (Exception ignore) { }
    }

    // ---------- Réglages ----------

    @JavascriptInterface
    public String reglages() {
        return Memoire.reglages(activite).toString();
    }

    @JavascriptInterface
    public void enregistrerReglages(String json) {
        try {
            JSONObject o = new JSONObject(json);
            Memoire.enregistrerReglages(activite, o);
            if (o.has("autoNuit")) TacheNuit.programmer(activite, o.optBoolean("autoNuit"));
        } catch (Exception ignore) { }
    }

    @JavascriptInterface
    public String journal() {
        return Memoire.sessions(activite).toString();
    }

    @JavascriptInterface
    public String corbeille() {
        return Memoire.corbeille(activite).toString();
    }

    // ---------- Petits gestes ----------

    @JavascriptInterface
    public void vibrer(int ms) {
        try {
            Vibrator v = (Vibrator) activite.getSystemService(Activity.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            v.vibrate(VibrationEffect.createOneShot(Math.max(5, Math.min(ms, 80)), VibrationEffect.DEFAULT_AMPLITUDE));
        } catch (Exception ignore) { }
    }

    @JavascriptInterface
    public void ouvrirFichier(final String chemin) {
        principal.post(new Runnable() {
            public void run() {
                File f = new File(chemin);
                if (!f.exists()) return;
                String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(Rangeur.extension(f.getName()));
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(Uri.fromFile(f), mime == null ? "*/*" : mime);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    activite.startActivity(Intent.createChooser(i, "Ouvrir avec"));
                } catch (ActivityNotFoundException e) {
                    envoyer("systeme", "erreur", "{\"message\":\"Aucune appli ne sait ouvrir ce fichier.\"}");
                }
            }
        });
    }

    @JavascriptInterface
    public void desinstaller(final String paquet) {
        principal.post(new Runnable() {
            public void run() {
                Intent i = new Intent(Intent.ACTION_DELETE, Uri.parse("package:" + paquet));
                ouvrirSansPlanter(i);
            }
        });
    }

    @JavascriptInterface
    public void infosAppli(final String paquet) {
        principal.post(new Runnable() {
            public void run() {
                Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + paquet));
                ouvrirSansPlanter(i);
            }
        });
    }

    @JavascriptInterface
    public void quitter() {
        principal.post(new Runnable() {
            public void run() { activite.finish(); }
        });
    }

    @JavascriptInterface
    public void annuler() {
        annule = true;
    }

    // ---------- Écran d'accueil ----------

    /** Dernière liste d'applis rangées, pour un affichage immédiat (peut être vide). */
    @JavascriptInterface
    public String accueilCache() {
        JSONObject o = Memoire.lire(activite, "accueil-cache.json").optJSONObject("liste");
        return o == null ? "{}" : o.toString();
    }

    /** Choix de l'utilisateur : dossiers changés à la main, dock, applis masquées, options. */
    @JavascriptInterface
    public String accueilChoix() {
        return Memoire.lire(activite, "accueil.json").toString();
    }

    @JavascriptInterface
    public void enregistrerAccueilChoix(String json) {
        try { Memoire.ecrire(activite, "accueil.json", new JSONObject(json)); } catch (Exception ignore) { }
    }

    @JavascriptInterface
    public boolean ouvrirAppli(String cle) {
        return Lanceur.ouvrir(activite, cle);
    }

    @JavascriptInterface
    public boolean estAccueil() {
        return Lanceur.estAccueilParDefaut(activite);
    }

    /** Ouvre la page Android où l'on choisit son écran d'accueil. */
    @JavascriptInterface
    public void choisirAccueil() {
        principal.post(new Runnable() {
            public void run() {
                try {
                    activite.startActivity(new Intent(Settings.ACTION_HOME_SETTINGS));
                } catch (Exception e) {
                    ouvrirSansPlanter(new Intent(Settings.ACTION_SETTINGS));
                }
            }
        });
    }

    /** Depuis l'écran d'accueil : ouvre l'appli de rangement Nid. */
    @JavascriptInterface
    public void ouvrirNid() {
        principal.post(new Runnable() {
            public void run() {
                Intent i = new Intent(activite, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ouvrirSansPlanter(i);
            }
        });
    }

    /** Fait apparaître le clavier quand la recherche de l'accueil est touchée. */
    @JavascriptInterface
    public void clavier() {
        principal.post(new Runnable() {
            public void run() {
                vue.requestFocus();
                android.view.inputmethod.InputMethodManager imm = (android.view.inputmethod.InputMethodManager)
                        activite.getSystemService(Activity.INPUT_METHOD_SERVICE);
                if (imm != null) imm.showSoftInput(vue, 0);
            }
        });
    }

    // ---------- Travaux ----------

    /** Lance un travail ; le résultat revient par nidRetour(id, "fin" | "erreur" | "progres", json). */
    @JavascriptInterface
    public void lancer(final String id, final String tache, final String parametres) {
        annule = false;
        fil.execute(new Runnable() {
            public void run() {
                Rangeur.Suivi suivi = new Rangeur.Suivi() {
                    long dernier = 0;
                    public void progres(JSONObject etat) {
                        long t = System.currentTimeMillis();
                        if (t - dernier < 120) return; // pas plus de 8 rafraîchissements par seconde
                        dernier = t;
                        envoyer(id, "progres", etat.toString());
                    }
                    public boolean annule() { return annule || detruit; }
                };
                try {
                    if (!accesFichiers(activite) && !tache.equals("applis") && !tache.equals("accueil")) {
                        envoyer(id, "erreur", "{\"message\":\"Nid n'a pas encore l'accès aux fichiers.\",\"code\":\"acces\"}");
                        return;
                    }
                    JSONObject p = parametres == null || parametres.isEmpty() ? new JSONObject() : new JSONObject(parametres);
                    JSONObject res = executer(tache, p, suivi);
                    envoyer(id, "fin", res.toString());
                } catch (InterruptedException e) {
                    envoyer(id, "erreur", "{\"message\":\"Arrêté.\",\"code\":\"annule\"}");
                } catch (Throwable e) {
                    JSONObject o = new JSONObject();
                    try { o.put("message", "Un souci est survenu : " + e.getClass().getSimpleName()); } catch (Exception ignore) { }
                    envoyer(id, "erreur", o.toString());
                }
            }
        });
    }

    private JSONObject executer(String tache, JSONObject p, Rangeur.Suivi suivi) throws Exception {
        JSONObject res = new JSONObject();
        if (tache.equals("analyse")) return Rangeur.analyser(activite, suivi);
        if (tache.equals("doublons")) return Rangeur.doublons(activite, suivi);
        if (tache.equals("applis")) return Applis.lister(activite, suivi);
        if (tache.equals("accueil")) return Lanceur.lister(activite, suivi);

        if (tache.equals("ranger")) {
            // p : { telechargements, captures, photos, inutiles:[...], vides:[...], titre }
            Rangeur.Session s = new Rangeur.Session(p.optString("titre", "Rangement"));
            int tel = 0, cap = 0, pho = 0, cor = 0, vid = 0;
            try {
                if (p.optBoolean("telechargements")) tel = Rangeur.rangerTelechargements(s, suivi);
                if (p.optBoolean("captures")) cap = Rangeur.rangerCaptures(s, suivi);
                if (p.optBoolean("photos")) pho = Rangeur.rangerPhotos(s, suivi);
                JSONArray corb = p.optJSONArray("corbeille");
                if (corb != null) cor = Rangeur.mettreALaCorbeille(activite, corb, s, suivi);
                JSONArray vides = p.optJSONArray("vides");
                if (vides != null) vid = Rangeur.supprimerDossiersVides(vides, s);
            } finally {
                s.terminer(activite); // même interrompu, ce qui a été fait reste annulable
            }
            res.put("telechargements", tel);
            res.put("captures", cap);
            res.put("photos", pho);
            res.put("corbeille", cor);
            res.put("vides", vid);
            res.put("erreurs", s.erreurs);
            res.put("session", s.total() > 0 ? s.json.optString("id") : "");
            return res;
        }
        if (tache.equals("annulerSession")) return Rangeur.annulerSession(activite, p.optString("id"));
        if (tache.equals("restaurer")) {
            res.put("n", Rangeur.restaurer(activite, ids(p.optJSONArray("ids"))));
            return res;
        }
        if (tache.equals("viderCorbeille")) {
            JSONArray l = p.optJSONArray("ids");
            res.put("n", Rangeur.vider(activite, l == null ? null : ids(l), l == null ? -1 : 0));
            return res;
        }
        if (tache.equals("purge")) {
            long jours = Memoire.reglages(activite).optLong("joursCorbeille", 30);
            res.put("n", Rangeur.vider(activite, null, jours * 24L * 3600 * 1000));
            return res;
        }
        throw new IllegalArgumentException(tache);
    }

    private static Set<String> ids(JSONArray l) {
        Set<String> s = new HashSet<String>();
        if (l != null) for (int i = 0; i < l.length(); i++) s.add(l.optString(i));
        return s;
    }

    void envoyer(final String id, final String type, final String json) {
        if (detruit) return;
        final String script = "window.nidRetour&&window.nidRetour(" + JSONObject.quote(id) + ","
                + JSONObject.quote(type) + "," + JSONObject.quote(json) + ")";
        principal.post(new Runnable() {
            public void run() {
                if (!detruit) vue.evaluateJavascript(script, null);
            }
        });
    }
}
