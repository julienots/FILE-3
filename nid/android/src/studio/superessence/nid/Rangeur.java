package studio.superessence.nid;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.media.MediaScannerConnection;
import android.os.Environment;
import android.os.StatFs;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Le moteur de rangement. Ne touche jamais au dossier Android/ (données des applis),
 * ne supprime jamais directement un fichier de l'utilisateur : tout passe par la corbeille de Nid,
 * et chaque déplacement est noté dans le journal pour pouvoir être annulé.
 */
final class Rangeur {

    interface Suivi {
        void progres(JSONObject etat);
        boolean annule();
    }

    static final String DOSSIER_NID = ".Nid";
    private static final long MO = 1024L * 1024L;

    // ---------- Catégories ----------

    static final String[] CATS = {"images", "videos", "audio", "documents", "archives", "applis", "autres"};
    static final Map<String, String> NOM_DOSSIER = new HashMap<String, String>();
    private static final Map<String, String> EXT = new HashMap<String, String>();

    static {
        NOM_DOSSIER.put("images", "Images");
        NOM_DOSSIER.put("videos", "Vidéos");
        NOM_DOSSIER.put("audio", "Musique et sons");
        NOM_DOSSIER.put("documents", "Documents");
        NOM_DOSSIER.put("archives", "Archives");
        NOM_DOSSIER.put("applis", "Applis");
        NOM_DOSSIER.put("autres", "Autres");
        ajouter("images", "jpg jpeg png gif webp heic heif bmp svg tif tiff dng raw avif");
        ajouter("videos", "mp4 mkv mov avi webm 3gp m4v wmv flv ts mpg mpeg");
        ajouter("audio", "mp3 m4a aac wav ogg oga opus flac amr mid midi wma");
        ajouter("documents", "pdf doc docx odt rtf txt md xls xlsx ods csv ppt pptx odp key pages numbers epub json xml html htm vcf ics");
        ajouter("archives", "zip rar 7z tar gz tgz bz2 xz");
        ajouter("applis", "apk apks xapk apkm");
    }

    private static void ajouter(String cat, String liste) {
        for (String e : liste.split(" ")) EXT.put(e, cat);
    }

    static String extension(String nom) {
        int p = nom.lastIndexOf('.');
        return p < 0 ? "" : nom.substring(p + 1).toLowerCase(Locale.ROOT);
    }

    static String categorie(String nom) {
        String c = EXT.get(extension(nom));
        return c == null ? "autres" : c;
    }

    // ---------- Emplacements ----------

    static File racine() {
        return Environment.getExternalStorageDirectory();
    }

    static File dossierNid() {
        File d = new File(racine(), DOSSIER_NID);
        if (!d.exists()) d.mkdirs();
        File nomedia = new File(d, ".nomedia");
        if (!nomedia.exists()) {
            try { nomedia.createNewFile(); } catch (Exception ignore) { }
        }
        return d;
    }

    static File dossierCorbeille() {
        File d = new File(dossierNid(), "Corbeille");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    static File telechargements() {
        return Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
    }

    static List<File> dossiersCaptures() {
        List<File> l = new ArrayList<File>();
        l.add(new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "Screenshots"));
        l.add(new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DCIM), "Screenshots"));
        return l;
    }

    static File dossierAppareil() {
        return new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DCIM), "Camera");
    }

    /** Dossiers jamais modifiés ni parcourus pour les suppressions. */
    static boolean protege(File f) {
        String r = racine().getAbsolutePath();
        String p = f.getAbsolutePath();
        return p.equals(r + "/Android") || p.startsWith(r + "/Android/");
    }

    /** Dossiers de base d'Android : jamais supprimés même vides. */
    private static final Set<String> DOSSIERS_SYSTEME = new HashSet<String>();
    static {
        for (String s : new String[]{"Alarms", "Android", "Audiobooks", "DCIM", "Documents", "Download", "Movies",
                "Music", "Notifications", "Pictures", "Podcasts", "Recordings", "Ringtones", DOSSIER_NID}) {
            DOSSIERS_SYSTEME.add(s);
        }
    }

    // ---------- Petits outils JSON ----------

    static JSONObject fichierJson(File f) {
        JSONObject o = new JSONObject();
        try {
            o.put("chemin", f.getAbsolutePath());
            o.put("nom", f.getName());
            o.put("taille", f.length());
            o.put("date", f.lastModified());
            o.put("cat", categorie(f.getName()));
            File parent = f.getParentFile();
            o.put("dossier", parent == null ? "" : relatif(parent));
        } catch (Exception ignore) { }
        return o;
    }

    static String relatif(File f) {
        String r = racine().getAbsolutePath();
        String p = f.getAbsolutePath();
        if (p.equals(r)) return "Stockage interne";
        if (p.startsWith(r + "/")) return p.substring(r.length() + 1);
        return p;
    }

    private static void progres(Suivi s, String etape, int n, String detail) {
        try {
            JSONObject o = new JSONObject();
            o.put("etape", etape);
            o.put("n", n);
            o.put("detail", detail);
            s.progres(o);
        } catch (Exception ignore) { }
    }

    // ================================================================
    //  ANALYSE
    // ================================================================

    static JSONObject analyser(Context c, Suivi suivi) throws Exception {
        JSONObject reg = Memoire.reglages(c);
        long seuil = reg.optLong("seuilGrosMo", 50) * MO;
        File racine = racine();
        Map<String, long[]> parCat = new HashMap<String, long[]>();
        for (String k : CATS) parCat.put(k, new long[2]);
        List<File> gros = new ArrayList<File>();
        JSONArray inutiles = new JSONArray();
        long tailleInutiles = 0;
        Set<String> installes = paquetsInstalles(c);
        PackageManager pm = c.getPackageManager();
        String dl = telechargements().getAbsolutePath();

        // Parcours en profondeur, itératif. On retient le nombre d'entrées de chaque dossier pour les dossiers vides.
        ArrayDeque<File> pile = new ArrayDeque<File>();
        pile.push(racine);
        List<File> tousDossiers = new ArrayList<File>();
        Map<String, Integer> fichiersParDossier = new HashMap<String, Integer>();
        int compte = 0;
        while (!pile.isEmpty()) {
            if (suivi.annule()) throw new InterruptedException();
            File d = pile.pop();
            File[] enfants = d.listFiles();
            if (enfants == null) continue;
            tousDossiers.add(d);
            int nbFichiers = 0;
            boolean dansMiniatures = d.getName().equals(".thumbnails");
            for (File f : enfants) {
                String nom = f.getName();
                if (f.isDirectory()) {
                    if (protege(f)) { nbFichiers++; continue; }
                    if (nom.equals(DOSSIER_NID)) { nbFichiers++; continue; }
                    if (nom.equals(".thumbnails")) { pile.push(f); nbFichiers++; continue; }
                    if (nom.startsWith(".")) { nbFichiers++; continue; } // dossiers cachés : on n'y touche pas
                    pile.push(f);
                    continue;
                }
                nbFichiers++;
                compte++;
                long t = f.length();
                if (dansMiniatures) {
                    tailleInutiles += t;
                    inutiles.put(inutile(f, "Miniature en cache, recréée automatiquement"));
                    continue;
                }
                if (nom.startsWith(".")) continue;
                long[] cat = parCat.get(categorie(nom));
                cat[0]++;
                cat[1] += t;
                if (t >= seuil) gros.add(f);
                String raison = null;
                String ext = extension(nom);
                String parent = d.getAbsolutePath();
                if (t == 0) raison = "Fichier vide";
                else if (parent.startsWith(dl) && (ext.equals("tmp") || ext.equals("temp") || ext.equals("crdownload")
                        || ext.equals("part") || ext.equals("partial") || ext.equals("download"))) {
                    raison = "Téléchargement interrompu";
                } else if (parent.startsWith(dl) && ext.equals("apk")) {
                    try {
                        PackageInfo pi = pm.getPackageArchiveInfo(f.getAbsolutePath(), 0);
                        if (pi != null && installes.contains(pi.packageName)) raison = "Installeur d'une appli déjà installée";
                    } catch (Exception ignore) { }
                }
                if (raison != null) {
                    tailleInutiles += t;
                    inutiles.put(inutile(f, raison));
                }
                if (compte % 400 == 0) progres(suivi, "analyse", compte, relatif(d));
            }
            fichiersParDossier.put(d.getAbsolutePath(), nbFichiers);
        }

        // Dossiers vides (récursivement) : du plus profond au moins profond.
        List<String> vides = dossiersVides(tousDossiers, fichiersParDossier);

        Collections.sort(gros, new Comparator<File>() {
            public int compare(File a, File b) { return Long.compare(b.length(), a.length()); }
        });
        JSONArray grosJ = new JSONArray();
        for (int i = 0; i < gros.size() && i < 80; i++) grosJ.put(fichierJson(gros.get(i)));

        JSONObject res = new JSONObject();
        StatFs sf = new StatFs(racine.getAbsolutePath());
        res.put("total", sf.getTotalBytes());
        res.put("libre", sf.getAvailableBytes());
        JSONObject cats = new JSONObject();
        for (String k : CATS) {
            JSONObject o = new JSONObject();
            o.put("n", parCat.get(k)[0]);
            o.put("taille", parCat.get(k)[1]);
            cats.put(k, o);
        }
        res.put("categories", cats);
        res.put("fichiers", compte);
        res.put("gros", grosJ);
        res.put("inutiles", inutiles);
        res.put("tailleInutiles", tailleInutiles);
        JSONArray videsJ = new JSONArray();
        for (String v : vides) videsJ.put(v);
        res.put("vides", videsJ);
        res.put("telechargements", aRangerTelechargements());
        res.put("captures", aRangerCaptures().length());
        res.put("photosAppareil", aRangerPhotos().length());
        res.put("doublonsConnus", reg.optInt("doublonsConnus", -1));
        res.put("doublonsPerte", reg.optLong("doublonsPerte", 0));
        res.put("corbeille", Memoire.corbeille(c).length());
        res.put("date", System.currentTimeMillis());
        return res;
    }

    private static JSONObject inutile(File f, String raison) {
        JSONObject o = fichierJson(f);
        try { o.put("raison", raison); } catch (Exception ignore) { }
        return o;
    }

    private static List<String> dossiersVides(List<File> dossiers, Map<String, Integer> fichiers) {
        // Un dossier est vide s'il n'a aucun fichier et que tous ses sous-dossiers sont vides.
        Map<String, Boolean> vide = new HashMap<String, Boolean>();
        List<File> tries = new ArrayList<File>(dossiers);
        Collections.sort(tries, new Comparator<File>() {
            public int compare(File a, File b) {
                return b.getAbsolutePath().length() - a.getAbsolutePath().length();
            }
        });
        for (File d : tries) {
            Integer n = fichiers.get(d.getAbsolutePath());
            boolean v = n != null && n == 0;
            if (v) {
                File[] sous = d.listFiles();
                if (sous != null) {
                    for (File s : sous) {
                        Boolean sv = vide.get(s.getAbsolutePath());
                        if (sv == null || !sv) { v = false; break; }
                    }
                }
            }
            vide.put(d.getAbsolutePath(), v);
        }
        Set<String> retenus = new HashSet<String>();
        String r = racine().getAbsolutePath();
        for (File d : tries) {
            if (!vide.get(d.getAbsolutePath())) continue;
            if (d.getAbsolutePath().equals(r) || d.getName().startsWith(".")) continue;
            File parent = d.getParentFile();
            if (parent != null && parent.getAbsolutePath().equals(r) && DOSSIERS_SYSTEME.contains(d.getName())) continue;
            if (estDossierStandard(d)) continue;
            retenus.add(d.getAbsolutePath());
        }
        // On ne garde que le plus haut dossier vide de chaque branche.
        List<String> res = new ArrayList<String>();
        for (String p : retenus) {
            boolean ancetre = false;
            File a = new File(p).getParentFile();
            while (a != null && !a.getAbsolutePath().equals(r)) {
                if (retenus.contains(a.getAbsolutePath())) { ancetre = true; break; }
                a = a.getParentFile();
            }
            if (!ancetre) res.add(p);
        }
        Collections.sort(res);
        return res;
    }

    private static boolean estDossierStandard(File d) {
        // Les dossiers de rangement de Nid et les captures restent même vides.
        File p = d.getParentFile();
        return p != null && p.getAbsolutePath().equals(telechargements().getAbsolutePath())
                && NOM_DOSSIER.containsValue(d.getName());
    }

    static Set<String> paquetsInstalles(Context c) {
        Set<String> s = new HashSet<String>();
        try {
            for (PackageInfo p : c.getPackageManager().getInstalledPackages(0)) s.add(p.packageName);
        } catch (Exception ignore) { }
        return s;
    }

    // ---------- Ce qui reste à ranger ----------

    static JSONArray aRangerTelechargements() {
        JSONArray l = new JSONArray();
        File[] fs = telechargements().listFiles();
        if (fs == null) return l;
        for (File f : fs) {
            if (!f.isFile() || f.getName().startsWith(".")) continue;
            String ext = extension(f.getName());
            if (ext.equals("crdownload") || ext.equals("part") || ext.equals("tmp") || ext.equals("partial")) continue;
            l.put(fichierJson(f));
        }
        return l;
    }

    static JSONArray aRangerCaptures() {
        JSONArray l = new JSONArray();
        for (File d : dossiersCaptures()) {
            File[] fs = d.listFiles();
            if (fs == null) continue;
            for (File f : fs) if (f.isFile() && !f.getName().startsWith(".")) l.put(fichierJson(f));
        }
        return l;
    }

    static JSONArray aRangerPhotos() {
        JSONArray l = new JSONArray();
        File[] fs = dossierAppareil().listFiles();
        if (fs == null) return l;
        for (File f : fs) if (f.isFile() && !f.getName().startsWith(".")) l.put(fichierJson(f));
        return l;
    }

    // ================================================================
    //  RANGEMENT
    // ================================================================

    /** Une session regroupe les déplacements d'un rangement, pour pouvoir l'annuler. */
    static final class Session {
        final JSONObject json = new JSONObject();
        final JSONArray deplacements = new JSONArray();
        final JSONArray corbeille = new JSONArray();
        final List<String> aScanner = new ArrayList<String>();
        int erreurs = 0;

        Session(String titre) {
            try {
                json.put("id", "s" + System.currentTimeMillis());
                json.put("titre", titre);
                json.put("date", System.currentTimeMillis());
                json.put("deplacements", deplacements);
                json.put("corbeille", corbeille);
            } catch (Exception ignore) { }
        }

        int total() { return deplacements.length() + corbeille.length(); }

        void terminer(Context c) {
            try {
                json.put("erreurs", erreurs);
                json.put("total", total());
            } catch (Exception ignore) { }
            if (total() > 0) Memoire.ajouterSession(c, json);
            scanner(c, aScanner);
        }
    }

    static void scanner(Context c, List<String> chemins) {
        if (chemins.isEmpty()) return;
        try {
            MediaScannerConnection.scanFile(c.getApplicationContext(), chemins.toArray(new String[0]), null, null);
        } catch (Exception ignore) { }
    }

    /** Déplace un fichier dans un dossier, sans jamais écraser : « photo (2).jpg » si le nom est pris. */
    static File deplacer(File src, File dossier, Session s) {
        if (!dossier.exists() && !dossier.mkdirs()) { s.erreurs++; return null; }
        File dest = nomLibre(dossier, src.getName());
        boolean ok = src.renameTo(dest);
        if (!ok) ok = copierPuisSupprimer(src, dest);
        if (!ok) { s.erreurs++; return null; }
        try {
            JSONArray d = new JSONArray();
            d.put(src.getAbsolutePath());
            d.put(dest.getAbsolutePath());
            s.deplacements.put(d);
        } catch (Exception ignore) { }
        s.aScanner.add(src.getAbsolutePath());
        s.aScanner.add(dest.getAbsolutePath());
        return dest;
    }

    static File nomLibre(File dossier, String nom) {
        File f = new File(dossier, nom);
        if (!f.exists()) return f;
        String base = nom, ext = "";
        int p = nom.lastIndexOf('.');
        if (p > 0) { base = nom.substring(0, p); ext = nom.substring(p); }
        for (int i = 2; i < 10000; i++) {
            f = new File(dossier, base + " (" + i + ")" + ext);
            if (!f.exists()) return f;
        }
        return new File(dossier, base + " " + System.currentTimeMillis() + ext);
    }

    static boolean copierPuisSupprimer(File src, File dest) {
        InputStream in = null;
        OutputStream out = null;
        try {
            in = new FileInputStream(src);
            out = new FileOutputStream(dest);
            byte[] b = new byte[256 * 1024];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            out.flush();
            out.close(); out = null;
            in.close(); in = null;
            if (dest.length() != src.length()) { dest.delete(); return false; }
            dest.setLastModified(src.lastModified());
            if (!src.delete()) { dest.delete(); return false; }
            return true;
        } catch (Exception e) {
            dest.delete();
            return false;
        } finally {
            try { if (in != null) in.close(); } catch (Exception ignore) { }
            try { if (out != null) out.close(); } catch (Exception ignore) { }
        }
    }

    static int rangerTelechargements(Session s, Suivi suivi) throws Exception {
        File dl = telechargements();
        File[] fs = dl.listFiles();
        if (fs == null) return 0;
        int n = 0;
        for (File f : fs) {
            if (suivi.annule()) throw new InterruptedException();
            if (!f.isFile() || f.getName().startsWith(".")) continue;
            String ext = extension(f.getName());
            if (ext.equals("crdownload") || ext.equals("part") || ext.equals("tmp") || ext.equals("partial")) continue;
            // Un fichier modifié il y a moins d'une minute est peut-être encore en téléchargement.
            if (System.currentTimeMillis() - f.lastModified() < 60000) continue;
            File cible = new File(dl, NOM_DOSSIER.get(categorie(f.getName())));
            if (deplacer(f, cible, s) != null) n++;
            progres(suivi, "telechargements", n, f.getName());
        }
        return n;
    }

    private static final SimpleDateFormat MOIS = new SimpleDateFormat("yyyy-MM", Locale.ROOT);

    static int rangerParMois(List<File> dossiers, String etape, Session s, Suivi suivi) throws Exception {
        int n = 0;
        for (File d : dossiers) {
            File[] fs = d.listFiles();
            if (fs == null) continue;
            for (File f : fs) {
                if (suivi.annule()) throw new InterruptedException();
                if (!f.isFile() || f.getName().startsWith(".")) continue;
                if (System.currentTimeMillis() - f.lastModified() < 60000) continue;
                String mois;
                synchronized (MOIS) { mois = MOIS.format(new Date(f.lastModified())); }
                if (deplacer(f, new File(d, mois), s) != null) n++;
                if (n % 10 == 0) progres(suivi, etape, n, f.getName());
            }
        }
        return n;
    }

    static int rangerCaptures(Session s, Suivi suivi) throws Exception {
        return rangerParMois(dossiersCaptures(), "captures", s, suivi);
    }

    static int rangerPhotos(Session s, Suivi suivi) throws Exception {
        List<File> l = new ArrayList<File>();
        l.add(dossierAppareil());
        return rangerParMois(l, "photos", s, suivi);
    }

    static int supprimerDossiersVides(JSONArray chemins, Session s) {
        int n = 0;
        for (int i = 0; i < chemins.length(); i++) {
            File d = new File(chemins.optString(i));
            if (protege(d) || !d.isDirectory()) continue;
            if (!dedansRacine(d)) continue;
            if (supprimerSiVide(d)) n++;
        }
        return n;
    }

    private static boolean supprimerSiVide(File d) {
        File[] fs = d.listFiles();
        if (fs == null) return false;
        for (File f : fs) {
            if (!f.isDirectory() || !supprimerSiVide(f)) return false;
        }
        return d.delete();
    }

    static boolean dedansRacine(File f) {
        String r = racine().getAbsolutePath() + "/";
        return f.getAbsolutePath().startsWith(r);
    }

    // ================================================================
    //  CORBEILLE
    // ================================================================

    /** Met des fichiers à la corbeille de Nid (dans .Nid/Corbeille, invisible des galeries). */
    static int mettreALaCorbeille(Context c, JSONArray chemins, Session s, Suivi suivi) throws Exception {
        JSONArray index = Memoire.corbeille(c);
        File corb = dossierCorbeille();
        int n = 0;
        for (int i = 0; i < chemins.length(); i++) {
            if (suivi.annule()) break;
            File f = new File(chemins.optString(i));
            if (!f.isFile() || protege(f) || !dedansRacine(f)) { s.erreurs++; continue; }
            if (f.getAbsolutePath().startsWith(corb.getAbsolutePath())) continue;
            // Les miniatures en cache sont supprimées directement : le téléphone les recrée.
            if (f.getParentFile() != null && f.getParentFile().getName().equals(".thumbnails")) {
                if (f.delete()) n++; else s.erreurs++;
                continue;
            }
            String id = "c" + System.currentTimeMillis() + "_" + i;
            File dest = new File(corb, id);
            long taille = f.length();
            boolean ok = f.renameTo(dest) || copierPuisSupprimer(f, dest);
            if (!ok) { s.erreurs++; continue; }
            JSONObject e = new JSONObject();
            e.put("id", id);
            e.put("origine", f.getAbsolutePath());
            e.put("nom", f.getName());
            e.put("taille", taille);
            e.put("cat", categorie(f.getName()));
            e.put("date", System.currentTimeMillis());
            index.put(e);
            s.corbeille.put(id);
            s.aScanner.add(f.getAbsolutePath());
            n++;
            if (n % 10 == 0) progres(suivi, "corbeille", n, f.getName());
        }
        Memoire.enregistrerCorbeille(c, index);
        return n;
    }

    /** Remet des éléments de la corbeille à leur place d'origine (sans écraser). */
    static int restaurer(Context c, Set<String> ids) {
        JSONArray index = Memoire.corbeille(c);
        JSONArray reste = new JSONArray();
        File corb = dossierCorbeille();
        List<String> scan = new ArrayList<String>();
        int n = 0;
        for (int i = 0; i < index.length(); i++) {
            JSONObject e = index.optJSONObject(i);
            if (e == null) continue;
            if (!ids.contains(e.optString("id"))) { reste.put(e); continue; }
            File src = new File(corb, e.optString("id"));
            File origine = new File(e.optString("origine"));
            File parent = origine.getParentFile();
            if (!src.exists() || parent == null) continue; // perdu : on l'oublie
            parent.mkdirs();
            File dest = nomLibre(parent, origine.getName());
            if (src.renameTo(dest) || copierPuisSupprimer(src, dest)) {
                n++;
                scan.add(dest.getAbsolutePath());
            } else {
                reste.put(e);
            }
        }
        Memoire.enregistrerCorbeille(c, reste);
        scanner(c, scan);
        return n;
    }

    /** Supprime définitivement. ids == null : tout ce qui est plus vieux que maxAge (ms). */
    static int vider(Context c, Set<String> ids, long maxAge) {
        JSONArray index = Memoire.corbeille(c);
        JSONArray reste = new JSONArray();
        File corb = dossierCorbeille();
        long maintenant = System.currentTimeMillis();
        int n = 0;
        for (int i = 0; i < index.length(); i++) {
            JSONObject e = index.optJSONObject(i);
            if (e == null) continue;
            boolean cible = ids != null ? ids.contains(e.optString("id"))
                    : maintenant - e.optLong("date") > maxAge;
            if (!cible) { reste.put(e); continue; }
            File f = new File(corb, e.optString("id"));
            if (!f.exists() || f.delete()) n++; else reste.put(e);
        }
        Memoire.enregistrerCorbeille(c, reste);
        return n;
    }

    // ================================================================
    //  ANNULER UNE SESSION
    // ================================================================

    static JSONObject annulerSession(Context c, String id) throws Exception {
        JSONArray sessions = Memoire.sessions(c);
        JSONArray garder = new JSONArray();
        JSONObject cible = null;
        for (int i = 0; i < sessions.length(); i++) {
            JSONObject s = sessions.optJSONObject(i);
            if (s != null && id.equals(s.optString("id")) && cible == null) cible = s; else garder.put(s);
        }
        JSONObject res = new JSONObject();
        if (cible == null) { res.put("remis", 0); return res; }
        int remis = 0, rates = 0;
        List<String> scan = new ArrayList<String>();
        JSONArray dep = cible.optJSONArray("deplacements");
        if (dep != null) {
            for (int i = dep.length() - 1; i >= 0; i--) {
                JSONArray d = dep.optJSONArray(i);
                if (d == null) continue;
                File origine = new File(d.optString(0));
                File actuel = new File(d.optString(1));
                if (!actuel.exists()) { rates++; continue; }
                File parent = origine.getParentFile();
                if (parent == null) { rates++; continue; }
                parent.mkdirs();
                File dest = origine.exists() ? nomLibre(parent, origine.getName()) : origine;
                if (actuel.renameTo(dest) || copierPuisSupprimer(actuel, dest)) {
                    remis++;
                    scan.add(actuel.getAbsolutePath());
                    scan.add(dest.getAbsolutePath());
                    // Le dossier de rangement créé est retiré s'il est devenu vide.
                    File dossier = actuel.getParentFile();
                    String[] reste = dossier == null ? null : dossier.list();
                    if (reste != null && reste.length == 0 && dossier.getParentFile() != null
                            && !dossier.getParentFile().getAbsolutePath().equals(racine().getAbsolutePath())) dossier.delete();
                } else rates++;
            }
        }
        JSONArray corb = cible.optJSONArray("corbeille");
        if (corb != null && corb.length() > 0) {
            Set<String> ids = new HashSet<String>();
            for (int i = 0; i < corb.length(); i++) ids.add(corb.optString(i));
            remis += restaurer(c, ids);
        }
        Memoire.remplacerSessions(c, garder);
        scanner(c, scan);
        res.put("remis", remis);
        res.put("rates", rates);
        return res;
    }

    // ================================================================
    //  DOUBLONS
    // ================================================================

    static JSONObject doublons(Context c, Suivi suivi) throws Exception {
        Map<Long, List<File>> parTaille = new HashMap<Long, List<File>>();
        ArrayDeque<File> pile = new ArrayDeque<File>();
        pile.push(racine());
        int compte = 0;
        while (!pile.isEmpty()) {
            if (suivi.annule()) throw new InterruptedException();
            File d = pile.pop();
            File[] fs = d.listFiles();
            if (fs == null) continue;
            for (File f : fs) {
                String nom = f.getName();
                if (nom.startsWith(".")) continue;
                if (f.isDirectory()) { if (!protege(f)) pile.push(f); continue; }
                long t = f.length();
                if (t < 4096) continue;
                List<File> l = parTaille.get(t);
                if (l == null) { l = new ArrayList<File>(2); parTaille.put(t, l); }
                l.add(f);
                if (++compte % 500 == 0) progres(suivi, "doublons-liste", compte, relatif(d));
            }
        }
        // Candidats : même taille. Puis empreinte rapide (début + fin), puis empreinte complète.
        List<List<File>> candidats = new ArrayList<List<File>>();
        int aVerifier = 0;
        for (List<File> l : parTaille.values()) if (l.size() > 1) { candidats.add(l); aVerifier += l.size(); }
        parTaille = null;
        JSONArray groupes = new JSONArray();
        long perte = 0;
        int vus = 0, nbDoublons = 0;
        for (List<File> l : candidats) {
            if (suivi.annule()) throw new InterruptedException();
            Map<String, List<File>> rapide = new HashMap<String, List<File>>();
            for (File f : l) {
                String h = empreinte(f, true);
                vus++;
                if (h == null) continue;
                List<File> g = rapide.get(h);
                if (g == null) { g = new ArrayList<File>(); rapide.put(h, g); }
                g.add(f);
            }
            if (vus % 20 == 0 || vus == aVerifier) progres(suivi, "doublons-compare", vus, String.valueOf(aVerifier));
            for (List<File> g : rapide.values()) {
                if (g.size() < 2) continue;
                Map<String, List<File>> complet = new HashMap<String, List<File>>();
                for (File f : g) {
                    String h = g.get(0).length() <= 256 * 1024 ? "petit" : empreinte(f, false);
                    if (h == null) continue;
                    List<File> gg = complet.get(h);
                    if (gg == null) { gg = new ArrayList<File>(); complet.put(h, gg); }
                    gg.add(f);
                }
                for (List<File> gg : complet.values()) {
                    if (gg.size() < 2) continue;
                    // L'original présumé : hors Téléchargements/WhatsApp et le plus ancien.
                    Collections.sort(gg, new Comparator<File>() {
                        public int compare(File a, File b) {
                            int sa = scoreOriginal(a), sb = scoreOriginal(b);
                            if (sa != sb) return sb - sa;
                            return Long.compare(a.lastModified(), b.lastModified());
                        }
                    });
                    JSONArray fichiers = new JSONArray();
                    for (File f : gg) fichiers.put(fichierJson(f));
                    JSONObject o = new JSONObject();
                    o.put("taille", gg.get(0).length());
                    o.put("fichiers", fichiers);
                    groupes.put(o);
                    perte += gg.get(0).length() * (gg.size() - 1);
                    nbDoublons += gg.size() - 1;
                }
            }
        }
        // Tri : ceux qui libèrent le plus d'abord.
        List<JSONObject> tri = new ArrayList<JSONObject>();
        for (int i = 0; i < groupes.length(); i++) tri.add(groupes.getJSONObject(i));
        Collections.sort(tri, new Comparator<JSONObject>() {
            public int compare(JSONObject a, JSONObject b) {
                long pa = a.optLong("taille") * (a.optJSONArray("fichiers").length() - 1);
                long pb = b.optLong("taille") * (b.optJSONArray("fichiers").length() - 1);
                return Long.compare(pb, pa);
            }
        });
        JSONArray triJ = new JSONArray();
        for (int i = 0; i < tri.size() && i < 400; i++) triJ.put(tri.get(i));
        JSONObject res = new JSONObject();
        res.put("groupes", triJ);
        res.put("perte", perte);
        res.put("nb", nbDoublons);
        JSONObject r = new JSONObject();
        r.put("doublonsConnus", nbDoublons);
        r.put("doublonsPerte", perte);
        Memoire.enregistrerReglages(c, r);
        return res;
    }

    private static int scoreOriginal(File f) {
        String p = f.getAbsolutePath().toLowerCase(Locale.ROOT);
        int s = 0;
        if (p.contains("/dcim/")) s += 3;
        if (p.contains("/pictures/") || p.contains("/documents/") || p.contains("/music/")) s += 2;
        if (p.contains("/download")) s -= 2;
        if (p.contains("whatsapp") || p.contains("telegram") || p.contains("messenger")) s -= 1;
        if (f.getName().matches(".*\\(\\d+\\)\\.[^.]+$") || f.getName().contains("copie") || f.getName().contains("copy")) s -= 3;
        return s;
    }

    private static String empreinte(File f, boolean rapide) {
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] b = new byte[64 * 1024];
            if (rapide) {
                RandomAccessFile r = new RandomAccessFile(f, "r");
                try {
                    int n = r.read(b);
                    if (n > 0) md.update(b, 0, n);
                    long len = r.length();
                    if (len > b.length * 2L) {
                        r.seek(len - b.length);
                        n = r.read(b);
                        if (n > 0) md.update(b, 0, n);
                    }
                } finally { r.close(); }
            } else {
                InputStream in = new FileInputStream(f);
                try {
                    int n;
                    while ((n = in.read(b)) > 0) md.update(b, 0, n);
                } finally { in.close(); }
            }
            byte[] d = md.digest();
            StringBuilder sb = new StringBuilder();
            for (byte x : d) sb.append(String.format(Locale.ROOT, "%02x", x));
            return sb.toString();
        } catch (Exception e) {
            return null;
        }
    }
}
