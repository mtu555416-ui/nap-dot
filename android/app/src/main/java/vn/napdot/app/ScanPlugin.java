package vn.napdot.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.common.MlKitException;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanner;
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning;

/** Quét mã vạch sản phẩm bằng Google Code Scanner (giao diện của Google Play services, không cần quyền camera). */
@CapacitorPlugin(name = "Scan")
public class ScanPlugin extends Plugin {
    @PluginMethod
    public void scan(PluginCall call) {
        GmsBarcodeScannerOptions opts = new GmsBarcodeScannerOptions.Builder()
            .setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A, Barcode.FORMAT_UPC_E, Barcode.FORMAT_CODE_128)
            .enableAutoZoom()
            .build();
        GmsBarcodeScanner scanner = GmsBarcodeScanning.getClient(getActivity(), opts);
        scanner.startScan()
            .addOnSuccessListener(b -> {
                JSObject r = new JSObject();
                r.put("code", b.getRawValue());
                r.put("format", b.getFormat());
                call.resolve(r);
            })
            .addOnCanceledListener(() -> call.reject("Đã huỷ quét", "CANCELED"))
            .addOnFailureListener(e -> {
                String code = e instanceof MlKitException ? String.valueOf(((MlKitException) e).getErrorCode()) : "ERR";
                String msg = e.getMessage() != null && e.getMessage().toLowerCase().contains("download")
                    ? "Máy đang tải bộ quét mã vạch của Google, thử lại sau ít phút (cần mạng)."
                    : "Không mở được trình quét: " + e.getMessage();
                call.reject(msg, code);
            });
    }
}
