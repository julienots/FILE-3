package studio.superessence.nid;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

final class Notif {
    private static final String CANAL = "rangement";
    private Notif() {}

    static void rangementFait(Context c, int n) {
        if (Build.VERSION.SDK_INT >= 33
                && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(CANAL, "Rangements automatiques",
                    NotificationManager.IMPORTANCE_LOW));
            b = new Notification.Builder(c, CANAL);
        } else {
            b = new Notification.Builder(c);
        }
        Intent ouvrir = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, ouvrir, PendingIntent.FLAG_IMMUTABLE);
        b.setSmallIcon(R.drawable.ic_notif)
                .setContentTitle("Ton téléphone est rangé")
                .setContentText(n + (n > 1 ? " fichiers ont trouvé leur place." : " fichier a trouvé sa place.") + " Tout est annulable dans Nid.")
                .setContentIntent(pi)
                .setAutoCancel(true);
        nm.notify(1, b.build());
    }
}
