package vn.napdot.app;

import android.Manifest;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.Iterator;
import org.json.JSONObject;

/** Đếm bước chân bằng cảm biến của máy (quyền "Hoạt động thể chất"). */
@CapacitorPlugin(
    name = "Steps",
    permissions = { @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION }) }
)
public class StepsPlugin extends Plugin {

    private boolean granted() {
        return Build.VERSION.SDK_INT < 29 || getPermissionState("activity") == PermissionState.GRANTED;
    }

    private JSObject state() {
        JSObject r = new JSObject();
        r.put("available", StepReader.sensor(getContext()) != null);
        r.put("granted", granted());
        r.put("on", StepReader.enabled(getContext()));
        return r;
    }

    @PluginMethod
    public void status(PluginCall call) { call.resolve(state()); }

    @PluginMethod
    public void start(PluginCall call) {
        if (StepReader.sensor(getContext()) == null) { call.reject("Máy không có cảm biến đếm bước", "NO_SENSOR"); return; }
        if (!granted()) { requestPermissionForAlias("activity", call, "permCb"); return; }
        begin(call);
    }

    @PermissionCallback
    private void permCb(PluginCall call) {
        if (granted()) begin(call); else call.reject("Chưa cấp quyền Hoạt động thể chất", "DENIED");
    }

    private void begin(PluginCall call) {
        StepReader.schedule(getContext());
        read(call);
    }

    @PluginMethod
    public void read(PluginCall call) {
        new Thread(() -> {
            if (StepReader.enabled(getContext())) StepReader.readOnce(getContext(), 3000);
            JSObject r = state();
            JSObject days = new JSObject();
            JSONObject d = StepStore.days(getContext());
            for (Iterator<String> it = d.keys(); it.hasNext(); ) {
                String k = it.next();
                days.put(k, Math.round(d.optDouble(k, 0)));
            }
            r.put("days", days);
            call.resolve(r);
        }).start();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        StepReader.cancel(getContext());
        call.resolve(state());
    }
}
