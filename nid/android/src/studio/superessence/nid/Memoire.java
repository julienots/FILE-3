package studio.superessence.nid;

import android.content.Context;
import android.util.AtomicFile;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Tout ce que Nid retient : réglages, journal des rangements (pour annuler) et index de la corbeille.
 * Chaque fichier est écrit de façon atomique (AtomicFile) : un arrêt brutal ne laisse jamais
 * un fichier à moitié écrit. Chaque document porte un numéro de version.
 */
final class Memoire {
    static final int VERSION = 1;
    private static final Object VERROU = new Object();
    private static final int MAX_SESSIONS = 30;

    private Memoire() {}

    // ---------- Lecture / écriture brutes ----------

    static JSONObject lire(Context c, String nom) {
        synchronized (VERROU) {
            AtomicFile f = new AtomicFile(new File(c.getFilesDir(), nom));
            try {
                byte[] b = f.readFully();
                return new JSONObject(new String(b, StandardCharsets.UTF_8));
            } catch (Exception e) {
                return new JSONObject();
            }
        }
    }

    static void ecrire(Context c, String nom, JSONObject o) {
        synchronized (VERROU) {
            AtomicFile f = new AtomicFile(new File(c.getFilesDir(), nom));
            FileOutputStream out = null;
            try {
                o.put("version", VERSION);
                out = f.startWrite();
                out.write(o.toString().getBytes(StandardCharsets.UTF_8));
                f.finishWrite(out);
            } catch (Exception e) {
                if (out != null) f.failWrite(out);
            }
        }
    }

    // ---------- Réglages ----------

    static JSONObject reglages(Context c) {
        JSONObject r = lire(c, "reglages.json");
        try {
            if (!r.has("autoNuit")) r.put("autoNuit", false);
            if (!r.has("inclurePhotos")) r.put("inclurePhotos", false);
            if (!r.has("seuilGrosMo")) r.put("seuilGrosMo", 50);
            if (!r.has("joursCorbeille")) r.put("joursCorbeille", 30);
            if (!r.has("son")) r.put("son", true);
            if (!r.has("notifs")) r.put("notifs", true);
            if (!r.has("introVue")) r.put("introVue", false);
            if (!r.has("dormanteJours")) r.put("dormanteJours", 30);
        } catch (Exception ignore) { }
        return r;
    }

    static void enregistrerReglages(Context c, JSONObject nouveaux) {
        JSONObject r = reglages(c);
        try {
            JSONArray cles = nouveaux.names();
            if (cles != null) {
                for (int i = 0; i < cles.length(); i++) {
                    String k = cles.getString(i);
                    if (!"version".equals(k)) r.put(k, nouveaux.get(k));
                }
            }
        } catch (Exception ignore) { }
        ecrire(c, "reglages.json", r);
    }

    // ---------- Journal ----------

    static JSONArray sessions(Context c) {
        JSONArray s = lire(c, "journal.json").optJSONArray("sessions");
        return s == null ? new JSONArray() : s;
    }

    static void ajouterSession(Context c, JSONObject session) {
        JSONArray anciennes = sessions(c);
        JSONArray nouvelles = new JSONArray();
        nouvelles.put(session);
        for (int i = 0; i < anciennes.length() && nouvelles.length() < MAX_SESSIONS; i++) {
            nouvelles.put(anciennes.opt(i));
        }
        JSONObject o = new JSONObject();
        try { o.put("sessions", nouvelles); } catch (Exception ignore) { }
        ecrire(c, "journal.json", o);
    }

    static void remplacerSessions(Context c, JSONArray sessions) {
        JSONObject o = new JSONObject();
        try { o.put("sessions", sessions); } catch (Exception ignore) { }
        ecrire(c, "journal.json", o);
    }

    // ---------- Corbeille ----------

    static JSONArray corbeille(Context c) {
        JSONArray s = lire(c, "corbeille.json").optJSONArray("elements");
        return s == null ? new JSONArray() : s;
    }

    static void enregistrerCorbeille(Context c, JSONArray elements) {
        JSONObject o = new JSONObject();
        try { o.put("elements", elements); } catch (Exception ignore) { }
        ecrire(c, "corbeille.json", o);
    }
}
