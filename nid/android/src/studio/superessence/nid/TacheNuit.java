package studio.superessence.nid;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.os.Environment;

import org.json.JSONObject;

/**
 * Rangement automatique, environ une fois par jour, quand le téléphone charge.
 * Range les téléchargements et les captures (et les photos si l'option est active), vide la vieille corbeille,
 * puis prévient par une notification.
 */
public class TacheNuit extends JobService {
    private static final int ID = 4242;
    private volatile boolean arret = false;
    private Thread fil;

    static void programmer(Context c, boolean actif) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;
        if (!actif) { js.cancel(ID); return; }
        JobInfo info = new JobInfo.Builder(ID, new ComponentName(c, TacheNuit.class))
                .setPeriodic(24L * 3600 * 1000)
                .setRequiresCharging(true)
                .setPersisted(true)
                .build();
        js.schedule(info);
    }

    @Override
    public boolean onStartJob(final JobParameters params) {
        arret = false;
        fil = new Thread(new Runnable() {
            public void run() {
                boolean aRefaire = false;
                try {
                    boolean acces = Build.VERSION.SDK_INT >= 30 ? Environment.isExternalStorageManager()
                            : checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE) == 0;
                    if (!acces) return;
                    JSONObject reg = Memoire.reglages(TacheNuit.this);
                    Rangeur.Suivi suivi = new Rangeur.Suivi() {
                        public void progres(JSONObject e) { }
                        public boolean annule() { return arret; }
                    };
                    Rangeur.Session s = new Rangeur.Session("Rangement automatique");
                    int n = 0;
                    try {
                        n += Rangeur.rangerTelechargements(s, suivi);
                        n += Rangeur.rangerCaptures(s, suivi);
                        if (reg.optBoolean("inclurePhotos")) n += Rangeur.rangerPhotos(s, suivi);
                    } finally {
                        s.terminer(TacheNuit.this);
                    }
                    Rangeur.vider(TacheNuit.this, null, reg.optLong("joursCorbeille", 30) * 24L * 3600 * 1000);
                    if (n > 0 && reg.optBoolean("notifs", true)) Notif.rangementFait(TacheNuit.this, n);
                } catch (InterruptedException e) {
                    aRefaire = true;
                } catch (Throwable ignore) {
                } finally {
                    jobFinished(params, aRefaire);
                }
            }
        });
        fil.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        arret = true;
        return true;
    }
}
