package android.os;
public class StatFs {
    public StatFs(String p) {}
    public long getTotalBytes() { return 64L << 30; }
    public long getAvailableBytes() { return 8L << 30; }
}
