package vn.napdot.app;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import androidx.core.content.ContextCompat;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

public final class StepReader {
    static final String WORK = "napdot-steps";

    private StepReader() { }

    static Sensor sensor(Context ctx) {
        SensorManager sm = (SensorManager) ctx.getSystemService(Context.SENSOR_SERVICE);
        return sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
    }

    static boolean permitted(Context ctx) {
        return Build.VERSION.SDK_INT < 29
            || ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean enabled(Context ctx) { return ctx.getSharedPreferences(StepStore.PREF, 0).getBoolean("on", false); }

    /** Đọc bộ đếm một lần (chờ tối đa timeoutMs). */
    static void readOnce(Context ctx, long timeoutMs) {
        SensorManager sm = (SensorManager) ctx.getSystemService(Context.SENSOR_SERVICE);
        Sensor s = sensor(ctx);
        if (sm == null || s == null || !permitted(ctx)) return;
        final CountDownLatch latch = new CountDownLatch(1);
        final float[] v = { -1f };
        HandlerThread ht = new HandlerThread("napdot-steps");
        ht.start();
        SensorEventListener l = new SensorEventListener() {
            @Override public void onSensorChanged(SensorEvent e) { if (v[0] < 0) { v[0] = e.values[0]; latch.countDown(); } }
            @Override public void onAccuracyChanged(Sensor sensor, int accuracy) { }
        };
        sm.registerListener(l, s, SensorManager.SENSOR_DELAY_NORMAL, new Handler(ht.getLooper()));
        try { latch.await(timeoutMs, TimeUnit.MILLISECONDS); } catch (InterruptedException ignored) { }
        sm.unregisterListener(l);
        ht.quitSafely();
        long now = System.currentTimeMillis();
        if (v[0] >= 0) StepStore.record(ctx, v[0], now); else StepStore.touch(ctx, now);
    }

    /** Đọc định kỳ 15 phút/lần kể cả khi đóng app, để chia bước đúng ngày. */
    static void schedule(Context ctx) {
        ctx.getSharedPreferences(StepStore.PREF, 0).edit().putBoolean("on", true).apply();
        PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(StepWorker.class, 15, TimeUnit.MINUTES).build();
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, req);
    }

    static void cancel(Context ctx) {
        ctx.getSharedPreferences(StepStore.PREF, 0).edit().putBoolean("on", false).apply();
        WorkManager.getInstance(ctx).cancelUniqueWork(WORK);
    }
}
