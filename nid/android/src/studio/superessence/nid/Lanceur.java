package studio.superessence.nid;

import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * L'écran d'accueil de Nid : liste les applis qu'on peut ouvrir et les range dans des dossiers
 * (Messages, Réseaux, Photos, Jeux, Argent…) d'après la catégorie déclarée par l'appli et son nom.
 */
final class Lanceur {
    private Lanceur() {}

    /** Icônes déjà dessinées : clé -> [date de mise à jour, image]. Évite de tout redessiner à chaque retour. */
    private static final Map<String, Object[]> ICONES = new HashMap<String, Object[]>();

    // Mots-clés cherchés dans le nom du paquet et le nom affiché. L'ordre compte : le premier dossier trouvé gagne.
    private static final String[][] REGLES = {
        {"messages", "whatsapp", "facebook.orca", "telegram", "thoughtcrime", "signal", "messaging", "android.mms", "discord",
            "viber", "skype", "wechat", "jp.naver.line", "messenger", "imessage", "textra", "sms"},
        {"outils", "com.android.vending", "dialer", "contacts", "android.settings", "com.android.settings", "deskclock", "calculator",
            "documentsui", "filemanager", "myfiles", "android.calendar", "google.android.calendar"},
        {"achats", "ubereats", "deliveroo", "justeat", "mcdonalds", "burgerking", "vinted", "leboncoin", "aliexpress", "shein",
            "zalando", "cdiscount", "temu", "ebay", "fnac", "ikea", "decathlon", "carrefour", "lidl", "auchan", "leclerc",
            "amazon.mshop", "amazon.shopping", "wish", "showroomprive", "veepee", "backmarket", "shop"},
        {"deplacements", "maps", "waze", "uber", "bolt", "sncf", "ratp", "citymapper", "blablacar", "trainline", "lime", "heetch",
            "transit", "airbnb", "booking", "airfrance", "ryanair", "easyjet", "tripadvisor", "navigation", "mappy", "idfm",
            "bonjour.ratp", "flixbus", "gps"},
        {"reseaux", "instagram", "facebook.katana", "snapchat", "twitter", "com.x.android", "reddit", "linkedin", "bereal",
            "pinterest", "musically", "tiktok", "tumblr", "mastodon", "bluesky", "threads", "zhiliaoapp"},
        {"musique", "spotify", "deezer", "music", "soundcloud", "shazam", "podcast", "radio", "audible", "qobuz", "tidal"},
        {"videos", "youtube", "netflix", "twitch", "disney", "avod", "primevideo", "canal", "molotov", "tf1", "francetv",
            "videolan", "plex", "crunchyroll", "arte", "m6", "6play", "salto", "video", "hbo", "max.android"},
        {"jeux", "game", "supercell", "king.", "roblox", "mojang", "minecraft", "epicgames", "rovio", "gameloft", "ubisoft",
            "com.ea.", "nintendo", "playstation", "chess", "pokemon", "niantic", "brawl", "clash", "miniclip", "voodoo", "ketchapp"},
        {"argent", "bank", "banque", "paypal", "lydia", "sumeria", "revolut", "boursorama", "n26", "wallet", "creditagricole",
            "bnp", "societegenerale", "lcl", "caisse", "labanquepostale", "fortuneo", "hellobank", "binance", "coinbase",
            "wise", "trading", "bourse", "impots", "ameli", "pay"},
        {"infos", "news", "lemonde", "lefigaro", "bfm", "franceinfo", "20minutes", "ouest", "liberation", "meteo", "weather",
            "flipboard", "actu", "lequipe", "leparisien"},
        {"travail", "gmail", "android.gm", "outlook", "office", "docs", "sheets", "slides", "drive", "dropbox", "notion", "slack",
            "teams", "zoom", "meet", "pdf", "scanner", "evernote", "keep", "onenote", "todo", "trello", "classroom", "pronote",
            "ecoledirecte", "mail", "word", "excel", "powerpoint"},
        {"photos", "camera", "gallery", "photos", "snapseed", "lightroom", "picsart", "vsco", "canva", "photo", "capcut", "inshot"},
        {"outils", "settings", "clock", "calc", "calendar", "files", "chrome", "browser", "firefox", "brave", "opera", "notes",
            "recorder", "flashlight", "authenticator", "vpn", "keyboard", "launcher", "assistant", "googlequicksearchbox",
            "translate", "compass", "phone", "android.vending", "samsung", "miui", "xiaomi", "huawei", "oneplus", "oppo"}
    };

    static String categorie(String paquet, String nom, ApplicationInfo ai) {
        String p = paquet.toLowerCase(Locale.ROOT);
        String n = nom.toLowerCase(Locale.ROOT);
        for (String[] r : REGLES) {
            for (int i = 1; i < r.length; i++) {
                if (p.contains(r[i]) || (r[i].length() > 3 && !r[i].contains(".") && n.contains(r[i]))) return r[0];
            }
        }
        if (Build.VERSION.SDK_INT >= 26 && ai != null) {
            switch (ai.category) {
                case ApplicationInfo.CATEGORY_GAME: return "jeux";
                case ApplicationInfo.CATEGORY_AUDIO: return "musique";
                case ApplicationInfo.CATEGORY_VIDEO: return "videos";
                case ApplicationInfo.CATEGORY_IMAGE: return "photos";
                case ApplicationInfo.CATEGORY_SOCIAL: return "reseaux";
                case ApplicationInfo.CATEGORY_NEWS: return "infos";
                case ApplicationInfo.CATEGORY_MAPS: return "deplacements";
                case ApplicationInfo.CATEGORY_PRODUCTIVITY: return "travail";
                case ApplicationInfo.CATEGORY_ACCESSIBILITY: return "outils";
                default: break;
            }
        }
        if (ai != null && (ai.flags & ApplicationInfo.FLAG_SYSTEM) != 0) return "outils";
        return "divers";
    }

    /** Toutes les applis visibles dans un tiroir d'applis, rangées. */
    static JSONObject lister(Context c, Rangeur.Suivi suivi) throws Exception {
        PackageManager pm = c.getPackageManager();
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> liste = pm.queryIntentActivities(i, 0);
        Map<String, UsageStats> usages = null;
        boolean usage = Applis.accesUsage(c);
        if (usage) {
            try {
                UsageStatsManager um = (UsageStatsManager) c.getSystemService(Context.USAGE_STATS_SERVICE);
                long fin = System.currentTimeMillis();
                usages = um.queryAndAggregateUsageStats(fin - 60L * 24 * 3600 * 1000, fin);
            } catch (Exception ignore) { }
        }
        JSONArray l = new JSONArray();
        int n = 0;
        for (ResolveInfo ri : liste) {
            if (suivi.annule()) throw new InterruptedException();
            ActivityInfo a = ri.activityInfo;
            if (a == null) continue;
            String cle = a.packageName + "/" + a.name;
            ApplicationInfo ai = a.applicationInfo;
            String nom = String.valueOf(ri.loadLabel(pm));
            long maj = 0, installee = 0;
            try {
                PackageInfo pi = pm.getPackageInfo(a.packageName, 0);
                maj = pi.lastUpdateTime;
                installee = pi.firstInstallTime;
            } catch (Exception ignore) { }
            JSONObject o = new JSONObject();
            o.put("cle", cle);
            o.put("paquet", a.packageName);
            o.put("nom", nom);
            o.put("cat", a.packageName.equals(c.getPackageName()) ? "outils" : categorie(a.packageName, nom, ai));
            o.put("installee", installee);
            o.put("systeme", ai != null && (ai.flags & ApplicationInfo.FLAG_SYSTEM) != 0
                    && (ai.flags & ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) == 0);
            long derniere = -1, temps = 0;
            if (usages != null) {
                UsageStats u = usages.get(a.packageName);
                derniere = u == null ? 0 : u.getLastTimeUsed();
                temps = u == null ? 0 : u.getTotalTimeInForeground();
            }
            o.put("derniere", derniere);
            o.put("temps", temps);
            Object[] ic = ICONES.get(cle);
            if (ic == null || (Long) ic[0] != maj) {
                ic = new Object[]{maj, icone(ri.loadIcon(pm))};
                ICONES.put(cle, ic);
            }
            o.put("icone", ic[1]);
            l.put(o);
            if (++n % 10 == 0) {
                JSONObject e = new JSONObject();
                e.put("etape", "applis");
                e.put("n", n);
                e.put("detail", nom);
                suivi.progres(e);
            }
        }
        JSONObject res = new JSONObject();
        res.put("applis", l);
        res.put("usage", usage);
        res.put("defaut", parDefaut(c));
        res.put("date", System.currentTimeMillis());
        // Copie gardée pour afficher l'accueil instantanément au prochain démarrage.
        JSONObject cache = new JSONObject();
        cache.put("liste", res);
        Memoire.ecrire(c, "accueil-cache.json", cache);
        return res;
    }

    /** Les applis du téléphone, de l'appareil photo, des messages et du navigateur choisies par défaut. */
    static JSONArray parDefaut(Context c) {
        JSONArray l = new JSONArray();
        PackageManager pm = c.getPackageManager();
        Intent[] intents = {
            new Intent(Intent.ACTION_DIAL),
            new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:")),
            new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA),
            new Intent(Intent.ACTION_VIEW, Uri.parse("https://exemple.fr"))
        };
        for (Intent i : intents) {
            try {
                ResolveInfo r = pm.resolveActivity(i, PackageManager.MATCH_DEFAULT_ONLY);
                if (r != null && r.activityInfo != null && !"android".equals(r.activityInfo.packageName)) {
                    l.put(r.activityInfo.packageName);
                }
            } catch (Exception ignore) { }
        }
        return l;
    }

    static boolean ouvrir(Context c, String cle) {
        int p = cle.indexOf('/');
        if (p < 0) return false;
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        i.setComponent(new ComponentName(cle.substring(0, p), cle.substring(p + 1)));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        try {
            c.startActivity(i);
            return true;
        } catch (Exception e) {
            Intent repli = c.getPackageManager().getLaunchIntentForPackage(cle.substring(0, p));
            if (repli == null) return false;
            try { c.startActivity(repli.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true; } catch (Exception e2) { return false; }
        }
    }

    static boolean estAccueilParDefaut(Context c) {
        try {
            Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
            ResolveInfo r = c.getPackageManager().resolveActivity(i, PackageManager.MATCH_DEFAULT_ONLY);
            return r != null && r.activityInfo != null && c.getPackageName().equals(r.activityInfo.packageName);
        } catch (Exception e) {
            return false;
        }
    }

    private static String icone(Drawable d) {
        try {
            int t = 112;
            Bitmap b = Bitmap.createBitmap(t, t, Bitmap.Config.ARGB_8888);
            Canvas cv = new Canvas(b);
            d.setBounds(0, 0, t, t);
            d.draw(cv);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.PNG, 100, out);
            b.recycle();
            return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) {
            return "";
        }
    }
}
