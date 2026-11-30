package android.content;
import java.io.File;
// Faux Context pour tester le moteur sur un ordinateur.
public class Context {
    public static File dossierPrive;
    public File getFilesDir() { return dossierPrive; }
    public Context getApplicationContext() { return this; }
    public android.content.pm.PackageManager getPackageManager() { return new android.content.pm.PackageManager(); }
}
