package vn.napdot.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import java.util.Locale;

/** Ghi buổi đi bộ/chạy: quãng đường GPS (lọc điểm sai số lớn) + số bước từ cảm biến, chạy nền có thông báo. */
public class TrackService extends Service {
    static final String CH = "napdot_track";
    static final int NID = 4201;
    static volatile boolean running = false;
    static volatile long startElapsed = 0, endElapsed = 0, startWall = 0;
    static volatile double dist = 0;
    static volatile float stepBase = -1, stepNow = -1;
    static volatile int points = 0;
    static volatile float lastAcc = -1;
    private static Location last = null;

    private FusedLocationProviderClient fused;
    private SensorManager sm;
    private final Handler h = new Handler(Looper.getMainLooper());

    private final LocationCallback cb = new LocationCallback() {
        @Override public void onLocationResult(LocationResult r) {
            for (Location l : r.getLocations()) accept(l);
        }
    };
    private final SensorEventListener steps = new SensorEventListener() {
        @Override public void onSensorChanged(SensorEvent e) { if (stepBase < 0) stepBase = e.values[0]; stepNow = e.values[0]; }
        @Override public void onAccuracyChanged(Sensor s, int a) { }
    };
    private final Runnable tick = new Runnable() { @Override public void run() { if (running) { notifyUpdate(); h.postDelayed(this, 10000); } } };

    static synchronized void accept(Location l) {
        lastAcc = l.hasAccuracy() ? l.getAccuracy() : 99;
        if (!l.hasAccuracy() || l.getAccuracy() > 25) return;          // bỏ điểm sai số > 25 m
        points++;
        if (last == null) { last = l; return; }
        float d = last.distanceTo(l);
        double dt = Math.max(1, (l.getElapsedRealtimeNanos() - last.getElapsedRealtimeNanos()) / 1e9);
        if (d / dt > 12) return;                                        // > 43 km/h: nhảy điểm, bỏ
        if (d < Math.max(3, (l.getAccuracy() + last.getAccuracy()) / 3)) return; // đứng yên / trôi GPS
        dist += d;
        last = l;
    }

    static int stepsDuring() { return stepBase >= 0 && stepNow >= stepBase ? Math.round(stepNow - stepBase) : 0; }
    static long seconds() { return running ? (SystemClock.elapsedRealtime() - startElapsed) / 1000 : (endElapsed - startElapsed) / 1000; }

    static synchronized void reset() { dist = 0; points = 0; last = null; stepBase = -1; stepNow = -1; lastAcc = -1; startElapsed = SystemClock.elapsedRealtime(); startWall = System.currentTimeMillis(); endElapsed = 0; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "stop".equals(intent.getAction())) { stopTracking(); return START_NOT_STICKY; }
        if (running) return START_STICKY;
        reset();
        running = true;
        channel();
        Notification n = build();
        int type = Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0;
        ServiceCompat.startForeground(this, NID, n, type);
        fused = LocationServices.getFusedLocationProviderClient(this);
        LocationRequest req = new LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 2000).setMinUpdateIntervalMillis(1000).build();
        try { fused.requestLocationUpdates(req, cb, Looper.getMainLooper()); } catch (SecurityException e) { stopTracking(); return START_NOT_STICKY; }
        sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        Sensor s = sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        if (s != null && StepReader.permitted(this)) sm.registerListener(steps, s, SensorManager.SENSOR_DELAY_NORMAL);
        h.postDelayed(tick, 10000);
        return START_STICKY;
    }

    private void stopTracking() {
        if (running) { running = false; endElapsed = SystemClock.elapsedRealtime(); }
        try { if (fused != null) fused.removeLocationUpdates(cb); } catch (Exception ignored) { }
        try { if (sm != null) sm.unregisterListener(steps); } catch (Exception ignored) { }
        h.removeCallbacks(tick);
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override public void onDestroy() { if (running) { running = false; endElapsed = SystemClock.elapsedRealtime(); } try { if (fused != null) fused.removeLocationUpdates(cb); } catch (Exception ignored) { } try { if (sm != null) sm.unregisterListener(steps); } catch (Exception ignored) { } h.removeCallbacks(tick); super.onDestroy(); }

    private void channel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel c = new NotificationChannel(CH, "Đang ghi buổi đi bộ/chạy", NotificationManager.IMPORTANCE_LOW);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(c);
        }
    }

    private Notification build() {
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        long s = seconds();
        String txt = String.format(Locale.US, "%.2f km · %d:%02d · %d bước", dist / 1000, s / 60, s % 60, stepsDuring());
        return new NotificationCompat.Builder(this, CH).setSmallIcon(R.drawable.ic_stat_napdot).setContentTitle("Nạp Đốt đang ghi buổi tập")
            .setContentText(txt).setOngoing(true).setOnlyAlertOnce(true).setContentIntent(pi).build();
    }

    private void notifyUpdate() { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NID, build()); }

    @Override public IBinder onBind(Intent i) { return null; }
}
