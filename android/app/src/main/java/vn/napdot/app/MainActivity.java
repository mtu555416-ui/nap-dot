package vn.napdot.app;

import android.os.Bundle;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(StepsPlugin.class);
        registerPlugin(TrackPlugin.class);
        registerPlugin(GDrivePlugin.class);
        registerPlugin(ScanPlugin.class);
        registerPlugin(SysPlugin.class);
        super.onCreate(savedInstanceState);
        applyTextZoom();
    }

    @Override
    public void onResume() {
        super.onResume();
        applyTextZoom();
    }

    /* Giữ cỡ chữ theo cài đặt máy nhưng giới hạn 90–115% để bố cục không vỡ */
    private void applyTextZoom() {
        try {
            float scale = getResources().getConfiguration().fontScale;
            int zoom = Math.round(scale * 100f);
            zoom = Math.max(90, Math.min(115, zoom));
            WebSettings ws = getBridge().getWebView().getSettings();
            ws.setTextZoom(zoom);
        } catch (Exception ignored) { }
    }
}
