package vn.napdot.app;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;
import java.util.Collections;

/** Xin quyền Google Drive (chỉ các file do app tạo — drive.file) và trả access token cho phần web gọi Drive REST API. */
@CapacitorPlugin(name = "GDrive")
public class GDrivePlugin extends Plugin {
    private static final String SCOPE = "https://www.googleapis.com/auth/drive.file";
    private ActivityResultLauncher<IntentSenderRequest> launcher;
    private PluginCall pending;

    @Override
    public void load() {
        launcher = getActivity().registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), res -> {
            PluginCall c = pending;
            pending = null;
            if (c == null) return;
            try {
                AuthorizationResult ar = Identity.getAuthorizationClient(getActivity()).getAuthorizationResultFromIntent(res.getData());
                done(c, ar);
            } catch (ApiException e) {
                c.reject("Chưa cấp quyền Google Drive (mã " + e.getStatusCode() + ")", String.valueOf(e.getStatusCode()));
            } catch (Exception e) {
                c.reject("Đã huỷ đăng nhập Google", "CANCELED");
            }
        });
    }

    private void done(PluginCall c, AuthorizationResult ar) {
        if (ar.getAccessToken() == null) { c.reject("Google không trả quyền truy cập", "NO_TOKEN"); return; }
        JSObject r = new JSObject();
        r.put("accessToken", ar.getAccessToken());
        c.resolve(r);
    }

    @PluginMethod
    public void authorize(PluginCall call) {
        final boolean interactive = call.getBoolean("interactive", true);
        AuthorizationRequest req = AuthorizationRequest.builder()
            .setRequestedScopes(Collections.singletonList(new Scope(SCOPE)))
            .build();
        Identity.getAuthorizationClient(getActivity()).authorize(req)
            .addOnSuccessListener(ar -> {
                if (ar.hasResolution()) {
                    if (!interactive || ar.getPendingIntent() == null) { call.reject("Cần đăng nhập Google lại", "NEED_UI"); return; }
                    pending = call;
                    try {
                        launcher.launch(new IntentSenderRequest.Builder(ar.getPendingIntent().getIntentSender()).build());
                    } catch (Exception e) {
                        pending = null;
                        call.reject("Không mở được màn hình đăng nhập Google", "LAUNCH");
                    }
                } else done(call, ar);
            })
            .addOnFailureListener(e -> {
                int code = e instanceof ApiException ? ((ApiException) e).getStatusCode() : -1;
                call.reject(code == 10 ? "App chưa được đăng ký với Google (cần tạo OAuth client Android)" : "Lỗi Google (" + code + "): " + e.getMessage(), String.valueOf(code));
            });
    }
}
