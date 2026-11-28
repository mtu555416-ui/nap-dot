package vn.napdot.app;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Đi bộ/chạy có GPS: quyền vị trí chính xác (khi đang dùng app) + thông báo cho dịch vụ chạy nền. */
@CapacitorPlugin(
    name = "Track",
    permissions = {
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "notify", strings = { "android.permission.POST_NOTIFICATIONS" }),
        @Permission(alias = "activity", strings = { "android.permission.ACTIVITY_RECOGNITION" })
    }
)
public class TrackPlugin extends Plugin {

    private boolean fine() {
        return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }

    private JSObject state() {
        JSObject r = new JSObject();
        r.put("running", TrackService.running);
        r.put("meters", TrackService.dist);
        r.put("seconds", TrackService.seconds());
        r.put("steps", TrackService.stepsDuring());
        r.put("points", TrackService.points);
        r.put("accuracy", TrackService.lastAcc);
        r.put("start", TrackService.startWall);
        r.put("fine", fine());
        return r;
    }

    @PluginMethod public void status(PluginCall call) { call.resolve(state()); }

    @PluginMethod
    public void start(PluginCall call) {
        if (!fine()) {
            String[] al = Build.VERSION.SDK_INT >= 33 ? new String[] { "location", "notify", "activity" } : Build.VERSION.SDK_INT >= 29 ? new String[] { "location", "activity" } : new String[] { "location" };
            requestPermissionForAliases(al, call, "permCb");
            return;
        }
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notify") != PermissionState.GRANTED) { requestPermissionForAliases(new String[] { "notify" }, call, "permCb"); return; }
        begin(call);
    }

    @PermissionCallback
    private void permCb(PluginCall call) {
        if (!fine()) { call.reject("Cần quyền vị trí CHÍNH XÁC để đo quãng đường", "DENIED"); return; }
        begin(call);
    }

    private void begin(PluginCall call) {
        Intent i = new Intent(getContext(), TrackService.class);
        ContextCompat.startForegroundService(getContext(), i);
        call.resolve(state());
    }

    /** Chỉ xin quyền (vị trí chính xác + thông báo + hoạt động thể chất), không bắt đầu ghi buổi. */
    @PluginMethod
    public void perms(PluginCall call) {
        if (fine() && (Build.VERSION.SDK_INT < 33 || getPermissionState("notify") == PermissionState.GRANTED)) { call.resolve(state()); return; }
        String[] al = Build.VERSION.SDK_INT >= 33 ? new String[] { "location", "notify", "activity" } : Build.VERSION.SDK_INT >= 29 ? new String[] { "location", "activity" } : new String[] { "location" };
        requestPermissionForAliases(al, call, "permOnlyCb");
    }

    @PermissionCallback
    private void permOnlyCb(PluginCall call) { call.resolve(state()); }

    @PluginMethod
    public void stop(PluginCall call) {
        Intent i = new Intent(getContext(), TrackService.class).setAction("stop");
        try { getContext().startService(i); } catch (Exception e) { TrackService.running = false; }
        TrackService.running = false;
        if (TrackService.endElapsed == 0) TrackService.endElapsed = android.os.SystemClock.elapsedRealtime();
        call.resolve(state());
    }
}
