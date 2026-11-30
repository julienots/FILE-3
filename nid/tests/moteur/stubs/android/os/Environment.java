package android.os;
import java.io.File;
public class Environment {
    public static File racine;
    public static final String DIRECTORY_DOWNLOADS = "Download", DIRECTORY_PICTURES = "Pictures", DIRECTORY_DCIM = "DCIM";
    public static File getExternalStorageDirectory() { return racine; }
    public static File getExternalStoragePublicDirectory(String t) { return new File(racine, t); }
}
