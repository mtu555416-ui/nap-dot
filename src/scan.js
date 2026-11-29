// Quét mã vạch bằng camera cho bản web/iPhone (tải khi cần). Android dùng Google Code Scanner (native).
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

let controls = null;
window.NapScan = {
  async start(video, onCode, onErr) {
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128]);
    hints.set(DecodeHintType.TRY_HARDER, true);
    const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 });
    try {
      controls = await reader.decodeFromConstraints({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }, video, (res, err, c) => {
        if (res) { c.stop(); controls = null; onCode(res.getText()) }
      });
    } catch (e) { onErr && onErr(e) }
  },
  stop() { try { controls && controls.stop() } catch (e) {} controls = null }
};
