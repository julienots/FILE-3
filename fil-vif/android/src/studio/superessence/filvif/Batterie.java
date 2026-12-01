package studio.superessence.filvif;

import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.BatteryManager;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.webkit.JavascriptInterface;

import org.json.JSONObject;

/**
 * Pont entre la page et le téléphone : lit l'état de la batterie et du branchement.
 * Aucune permission n'est nécessaire, tout vient d'informations publiques d'Android.
 */
public class Batterie {
    private final Context ctx;
    private double capaciteTheorique = -2; // -2 : pas encore lue, -1 : inconnue

    public Batterie(Context ctx) {
        this.ctx = ctx.getApplicationContext();
    }

    @JavascriptInterface
    public String lire() {
        JSONObject o = new JSONObject();
        try {
            Intent i = ctx.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            BatteryManager bm = (BatteryManager) ctx.getSystemService(Context.BATTERY_SERVICE);
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            if (i != null) {
                int niveau = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                int echelle = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
                o.put("niveau", niveau >= 0 && echelle > 0 ? Math.round(niveau * 100f / echelle) : -1);
                o.put("branche", i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0));
                o.put("statut", i.getIntExtra(BatteryManager.EXTRA_STATUS, 1));
                o.put("sante", i.getIntExtra(BatteryManager.EXTRA_HEALTH, 1));
                o.put("temperature", i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, -10000) / 10.0);
                o.put("tension", i.getIntExtra(BatteryManager.EXTRA_VOLTAGE, -1));
                o.put("techno", i.getStringExtra(BatteryManager.EXTRA_TECHNOLOGY));
                // Valeurs annoncées par le chargeur (non officielles, présentes sur beaucoup de téléphones).
                o.put("maxCourant", i.getIntExtra("max_charging_current", -1));
                o.put("maxTension", i.getIntExtra("max_charging_voltage", -1));
                o.put("cycles", i.getIntExtra("android.os.extra.CYCLE_COUNT", -1));
            }
            if (bm != null) {
                o.put("courant", bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW));
                o.put("courantMoyen", bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_AVERAGE));
                o.put("compteur", bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER));
            }
            if (pm != null) {
                o.put("economie", pm.isPowerSaveMode());
                o.put("chaleur", statutThermique(pm));
            }
            o.put("luminosite", luminosite());
            o.put("capaciteTheorique", capaciteTheorique());
            o.put("modele", Build.MANUFACTURER + " " + Build.MODEL);
            o.put("android", Build.VERSION.SDK_INT);
        } catch (Exception e) {
            try { o.put("erreur", String.valueOf(e.getMessage())); } catch (Exception ignore) { }
        }
        return o.toString();
    }

    // Android 10+ : 0 = normal, 1 = léger, 2 = modéré, 3 = sévère... (-1 si inconnu).
    private int statutThermique(PowerManager pm) {
        if (Build.VERSION.SDK_INT < 29) return -1;
        try {
            return (Integer) PowerManager.class.getMethod("getCurrentThermalStatus").invoke(pm);
        } catch (Exception e) {
            return -1;
        }
    }

    // Luminosité de l'écran sur 0..255, -1 si illisible ; négatif si la luminosité automatique est active.
    private int luminosite() {
        try {
            int v = Settings.System.getInt(ctx.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS);
            int auto = Settings.System.getInt(ctx.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS_MODE, 0);
            return auto == 1 ? -1 - v : v;
        } catch (Exception e) {
            return -1;
        }
    }

    // Capacité d'origine déclarée par le fabricant (mAh), lue une seule fois.
    private double capaciteTheorique() {
        if (capaciteTheorique != -2) return capaciteTheorique;
        capaciteTheorique = -1;
        try {
            Class<?> c = Class.forName("com.android.internal.os.PowerProfile");
            Object profil = c.getConstructor(Context.class).newInstance(ctx);
            Object v = c.getMethod("getBatteryCapacity").invoke(profil);
            double mah = ((Number) v).doubleValue();
            if (mah > 500 && mah < 30000) capaciteTheorique = mah;
        } catch (Throwable ignore) {
            // Non disponible sur ce téléphone.
        }
        return capaciteTheorique;
    }
}
