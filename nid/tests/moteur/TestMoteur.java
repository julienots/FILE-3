package studio.superessence.nid;

import android.content.Context;
import android.os.Environment;
import org.json.*;
import java.io.*;
import java.nio.file.*;
import java.util.*;

/** Teste le vrai moteur de Nid sur un faux stockage, dans un dossier temporaire. */
public class TestMoteur {
    static int ok = 0, ko = 0;
    static void verif(boolean c, String m) { if (c) { ok++; System.out.println("  ok   " + m); } else { ko++; System.out.println("  RATÉ " + m); } }
    static File fichier(File r, String p, String contenu, long ageMs) throws Exception {
        File f = new File(r, p); f.getParentFile().mkdirs();
        Files.write(f.toPath(), contenu.getBytes("UTF-8"));
        f.setLastModified(System.currentTimeMillis() - ageMs);
        return f;
    }
    static String gros(int n, char c) { char[] a = new char[n]; Arrays.fill(a, c); return new String(a); }

    public static void main(String[] a) throws Exception {
        File r = Files.createTempDirectory("stockage").toFile();
        File prive = Files.createTempDirectory("prive").toFile();
        Environment.racine = r; Context.dossierPrive = prive;
        Context c = new Context();
        long H = 3600_000L;
        Rangeur.Suivi suivi = new Rangeur.Suivi() { public void progres(JSONObject e) {} public boolean annule() { return false; } };

        fichier(r, "Download/facture.pdf", "pdf", 2 * H);
        fichier(r, "Download/photo.JPG", "jpg", 2 * H);
        fichier(r, "Download/chanson.mp3", "mp3", 2 * H);
        fichier(r, "Download/inconnu.xyz", "x", 2 * H);
        fichier(r, "Download/en-cours.pdf", "frais", 0);           // trop récent : ne bouge pas
        fichier(r, "Download/film.mp4.crdownload", "part", 2 * H); // interrompu
        fichier(r, "Download/Documents/facture.pdf", "déjà là", 2 * H); // conflit de nom
        fichier(r, "Pictures/Screenshots/Screenshot_1.png", "s1", 40L * 24 * H);
        fichier(r, "Pictures/Screenshots/Screenshot_2.png", "s2", 2 * H);
        fichier(r, "DCIM/Camera/IMG_1.jpg", gros(10000, 'a'), 3 * H);
        fichier(r, "Download/IMG_1 (1).jpg", gros(10000, 'a'), 2 * H);  // doublon
        fichier(r, "Documents/autre.jpg", gros(10000, 'b'), 2 * H);       // même taille, contenu différent
        fichier(r, "Notes/vide.txt", "", 2 * H);
        fichier(r, "Android/data/app/cache.bin", "", 2 * H);              // protégé
        new File(r, "Vieux/Projet/Sous").mkdirs();
        new File(r, "Music").mkdirs();                                     // dossier système vide : garder

        System.out.println("Analyse");
        JSONObject an = Rangeur.analyser(c, suivi);
        verif(an.getJSONArray("telechargements").length() == 6, "6 fichiers en vrac dans Download (crdownload exclu) : " + an.getJSONArray("telechargements").length());
        verif(an.getInt("captures") == 2, "2 captures");
        String inut = an.getJSONArray("inutiles").toString();
        verif(inut.contains("crdownload") && inut.contains("vide.txt"), "inutiles : crdownload + fichier vide");
        verif(!inut.contains("Android"), "dossier Android jamais signalé");
        String vides = an.getJSONArray("vides").toString();
        verif(vides.contains("Vieux") && !vides.contains("Projet") && !vides.contains("Music"), "dossiers vides : Vieux seulement (le plus haut), Music gardé : " + vides);

        System.out.println("Rangement");
        Rangeur.Session s = new Rangeur.Session("Test");
        int n = Rangeur.rangerTelechargements(s, suivi);
        n += Rangeur.rangerCaptures(s, suivi);
        s.terminer(c);
        verif(new File(r, "Download/Documents/facture (2).pdf").exists(), "conflit de nom : facture (2).pdf, rien d'écrasé");
        verif(new File(r, "Download/Images/photo.JPG").exists(), "photo.JPG -> Images (extension en majuscules)");
        verif(new File(r, "Download/Musique et sons/chanson.mp3").exists(), "mp3 -> Musique et sons");
        verif(new File(r, "Download/Autres/inconnu.xyz").exists(), "inconnu -> Autres");
        verif(new File(r, "Download/en-cours.pdf").exists(), "fichier récent laissé tranquille");
        verif(new File(r, "Download/film.mp4.crdownload").exists(), "téléchargement en cours pas déplacé");
        verif(!new File(r, "Pictures/Screenshots/Screenshot_1.png").exists() && new File(r, "Pictures/Screenshots").listFiles().length == 2, "captures rangées en 2 dossiers mois");
        verif(Memoire.sessions(c).length() == 1, "session dans le journal");

        System.out.println("Corbeille");
        JSONArray l = new JSONArray(); l.put(new File(r, "Notes/vide.txt").getAbsolutePath()); l.put(new File(r, "Android/data/app/cache.bin").getAbsolutePath());
        Rangeur.Session s2 = new Rangeur.Session("Nettoyage");
        int cor = Rangeur.mettreALaCorbeille(c, l, s2, suivi);
        s2.terminer(c);
        verif(cor == 1 && s2.erreurs == 1, "1 à la corbeille, Android/ refusé");
        verif(new File(r, "Android/data/app/cache.bin").exists(), "fichier Android intact");
        verif(new File(r, ".Nid/.nomedia").exists(), "corbeille cachée des galeries (.nomedia)");

        System.out.println("Annulation");
        JSONObject an2 = Rangeur.annulerSession(c, s.json.getString("id"));
        verif(new File(r, "Download/facture.pdf").exists() && new File(r, "Download/photo.JPG").exists(), "téléchargements remis en place");
        verif(new File(r, "Download/Documents/facture.pdf").exists(), "l'ancien fichier du dossier Documents est intact");
        verif(new File(r, "Pictures/Screenshots/Screenshot_1.png").exists(), "captures remises en place");
        verif(!new File(r, "Download/Autres").exists(), "dossier de rangement vide retiré après annulation");
        Rangeur.annulerSession(c, s2.json.getString("id"));
        verif(new File(r, "Notes/vide.txt").exists() && Memoire.corbeille(c).length() == 0, "fichier sorti de la corbeille");

        System.out.println("Doublons");
        JSONObject d = Rangeur.doublons(c, suivi);
        JSONArray g = d.getJSONArray("groupes");
        verif(g.length() == 1 && g.getJSONObject(0).getJSONArray("fichiers").length() == 2, "1 groupe de 2 (contenu différent ignoré)");
        verif(g.getJSONObject(0).getJSONArray("fichiers").getJSONObject(0).getString("chemin").contains("DCIM"), "original présumé : celui de DCIM");

        System.out.println("Purge et vidage");
        Rangeur.Session s3 = new Rangeur.Session("x");
        JSONArray l3 = new JSONArray(); l3.put(new File(r, "Notes/vide.txt").getAbsolutePath());
        Rangeur.mettreALaCorbeille(c, l3, s3, suivi);
        verif(Rangeur.vider(c, null, 30L * 24 * H) == 0, "purge : rien de trop vieux");
        verif(Rangeur.vider(c, null, -1) == 1 && new File(r, ".Nid/Corbeille").list().length == 0, "vider tout");

        System.out.println("Mémoire");
        Memoire.enregistrerReglages(c, new JSONObject("{\"seuilGrosMo\":100}"));
        verif(Memoire.reglages(c).getInt("seuilGrosMo") == 100 && Memoire.reglages(c).getInt("version") == 1, "réglages relus avec numéro de version");
        Files.write(new File(prive, "reglages.json").toPath(), "{corrompu".getBytes());
        verif(Memoire.reglages(c).getInt("seuilGrosMo") == 50, "fichier corrompu -> valeurs par défaut, pas de plantage");

        System.out.println("\n" + ok + " réussis, " + ko + " ratés");
        System.exit(ko == 0 ? 0 : 1);
    }
}
