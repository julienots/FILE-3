package android.util;
import java.io.*;
import java.nio.file.*;
// Version ordinateur d'AtomicFile : écrit dans un fichier temporaire puis le renomme.
public class AtomicFile {
    private final File f, tmp;
    public AtomicFile(File f) { this.f = f; this.tmp = new File(f.getPath() + ".new"); }
    public byte[] readFully() throws IOException { return Files.readAllBytes(f.toPath()); }
    public FileOutputStream startWrite() throws IOException { return new FileOutputStream(tmp); }
    public void finishWrite(FileOutputStream o) { try { o.close(); Files.move(tmp.toPath(), f.toPath(), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE); } catch (IOException e) { throw new RuntimeException(e); } }
    public void failWrite(FileOutputStream o) { try { o.close(); } catch (IOException e) { } tmp.delete(); }
}
