package studio.superessence.nid;

import android.app.AppOpsManager;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.os.Process;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.util.Map;

/** Liste des applis installées par l'utilisateur, avec taille, date d'installation et dernière ouverture. */
final class Applis {
    private Applis() {}

    static boolean accesUsage(Context c) {
        try {
            AppOpsManager ops = (AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE);
            int mode = ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName());
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Exception e) {
            return false;
        }
    }

    static JSONObject lister(Context c, Rangeur.Suivi suivi) throws Exception {
        PackageManager pm = c.getPackageManager();
        Map<String, UsageStats> usages = null;
        boolean usage = accesUsage(c);
        if (usage) {
            try {
                UsageStatsManager um = (UsageStatsManager) c.getSystemService(Context.USAGE_STATS_SERVICE);
                long fin = System.currentTimeMillis();
                usages = um.queryAndAggregateUsageStats(fin - 365L * 24 * 3600 * 1000, fin);
            } catch (Exception ignore) { }
        }
        JSONArray l = new JSONArray();
        int n = 0;
        for (PackageInfo p : pm.getInstalledPackages(0)) {
            if (suivi.annule()) throw new InterruptedException();
            ApplicationInfo ai = p.applicationInfo;
            if (ai == null) continue;
            boolean systeme = (ai.flags & ApplicationInfo.FLAG_SYSTEM) != 0
                    && (ai.flags & ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) == 0;
            if (systeme || p.packageName.equals(c.getPackageName())) continue;
            if (pm.getLaunchIntentForPackage(p.packageName) == null) continue;
            JSONObject o = new JSONObject();
            o.put("paquet", p.packageName);
            o.put("nom", String.valueOf(ai.loadLabel(pm)));
            long taille = new File(ai.sourceDir).length();
            if (ai.splitSourceDirs != null) for (String s : ai.splitSourceDirs) taille += new File(s).length();
            o.put("taille", taille);
            o.put("installee", p.firstInstallTime);
            o.put("maj", p.lastUpdateTime);
            long derniere = -1;
            if (usages != null) {
                UsageStats u = usages.get(p.packageName);
                derniere = u == null ? 0 : u.getLastTimeUsed();
            }
            o.put("derniere", derniere);
            o.put("icone", icone(ai.loadIcon(pm)));
            l.put(o);
            if (++n % 8 == 0) {
                JSONObject e = new JSONObject();
                e.put("etape", "applis");
                e.put("n", n);
                e.put("detail", o.optString("nom"));
                suivi.progres(e);
            }
        }
        JSONObject res = new JSONObject();
        res.put("applis", l);
        res.put("usage", usage);
        return res;
    }

    private static String icone(Drawable d) {
        try {
            int t = 96;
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
