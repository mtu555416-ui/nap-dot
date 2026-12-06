/* Nạp Đốt — Bộ tạo giáo án nâng cao (thể hình).
   Dữ liệu + hàm thuần, không phụ thuộc giao diện: window.NDP (trình duyệt) / module.exports (Node, để kiểm thử).
   Nguyên tắc:
   - Khối lượng tập theo trình độ và giai đoạn; mỗi nhóm cơ chính ~10–20 hiệp/tuần (trình độ nâng cao).
   - Chu kỳ 4 tuần: RIR 3 → 2 → 1 → tuần giảm tải (deload). Người mới: RIR 2–3, không tập tới kiệt sức.
   - Kỹ thuật cường độ cao (drop set, rest-pause, mini-set/myo-reps, FST-7, giant set) CHỈ dùng ở bài máy, cáp,
     tạ đơn cô lập — không bao giờ ở squat, deadlift, đẩy ngực/đẩy vai/chèo tạ đòn (dễ chấn thương khi kiệt sức).
   - Khi cắt nét: giữ mức tạ ở bài đa khớp, giảm tổng số hiệp ~15–20%, tăng mật độ bằng siêu hiệp.
   - Chuẩn bị thi đấu và tuần đỉnh: chỉ điều chỉnh tập luyện. Không hướng dẫn cắt nước, lợi tiểu, thuốc —
     những việc đó cần bác sĩ / HLV có chuyên môn và có thể nguy hiểm tính mạng. */
(function (root) {
  'use strict';
  const TQ = {
    std: { n: 'Hiệp thường', s: 'Thường', d: 'Nghỉ đủ giữa các hiệp, giữ kỹ thuật chuẩn.' },
    ss: { n: 'Siêu hiệp (superset)', s: 'Siêu hiệp', d: 'Làm liền 2 bài (A1 → A2) không nghỉ, rồi mới nghỉ. Ưu tiên 2 nhóm cơ đối nhau hoặc không tranh nhau (ngực–lưng, tay trước–tay sau, đùi trước–đùi sau) để tiết kiệm thời gian mà không giảm mức tạ.' },
    gs: { n: 'Giant set', s: 'Giant set', d: 'Làm liền 3–4 bài không nghỉ, nghỉ 90–120 giây sau cả vòng. Tăng mật độ và tiêu hao — hợp giai đoạn cắt nét. Chọn bài an toàn, kỹ thuật dễ.' },
    mini: { n: 'Mini-set (myo-reps)', s: 'Mini-set', d: '1 hiệp kích hoạt 12–20 lần, dừng còn 1–2 lần (RIR 1–2) → nghỉ 3–5 hơi thở (~15 giây) → làm 3–5 lần → nghỉ 15 giây → lặp 3–5 mini-set. Dừng khi không còn đủ số lần mini. Nhiều “lần hiệu quả” trong thời gian ngắn.' },
    rp: { n: 'Rest-pause', s: 'Rest-pause', d: 'Hiệp cuối: làm tới RIR 0–1 → nghỉ 15–20 giây → làm thêm được bao nhiêu → nghỉ 15–20 giây → thêm 1 lần nữa. Chỉ hiệp cuối của bài.' },
    drop: { n: 'Drop set', s: 'Drop set', d: 'Hiệp cuối: làm tới RIR 0–1 → giảm 20–30% tạ ngay (không nghỉ) → làm tiếp tới RIR 0–1 → giảm thêm 20–30% → lần cuối. Hợp với máy, cáp, tạ đơn.' },
    tb: { n: 'Top set + back-off', s: 'Top set', d: 'Bài nặng khi cắt nét: 1 hiệp nặng nhất (top set) dừng khi còn 1–2 lần, rồi các hiệp còn lại giảm ~10% tạ, cùng số lần. Mục tiêu giữ mức tạ khi ăn thâm hụt — đây là tín hiệu giữ cơ quan trọng nhất. Không tập tới thất bại, không dùng drop set ở bài này.' },
    fst7: { n: 'FST-7', s: 'FST-7', d: 'Bài cuối của nhóm cơ: 7 hiệp × 8–12 lần, nghỉ chỉ 30–45 giây, giữ căng cơ, uống nước và giãn cơ nhẹ giữa các hiệp. Mục tiêu bơm máu tối đa. Chọn máy/cáp, tạ vừa phải — hiệp 6–7 có thể phải giảm tạ.' },
  };
  // Bài không bao giờ áp kỹ thuật cường độ cao
  const HEAVY = ['sq', 'fsq', 'dl', 'rdl', 'bench', 'ohp', 'bbr', 'ht'];
  // Khối: [kỹ thuật, [mã bài], hiệp, lần, nghỉ (giây)]
  const DAY = {
    FA: { sh: 'Toàn A', n: 'Toàn thân A', w: 'Khởi động 5–8 phút + 2 hiệp nhẹ bài đầu.', b: [
      ['std', ['gob'], 3, '8–12', 120], ['std', ['dbb'], 3, '8–12', 120], ['std', ['lpd'], 3, '10–12', 90],
      ['std', ['rdl'], 2, '10–12', 120], ['ss', ['dbsp', 'dbc'], 2, '10–12', 75], ['std', ['plank'], 3, '30–45 giây', 45]] },
    FB: { sh: 'Toàn B', n: 'Toàn thân B', w: 'Khởi động 5–8 phút + 2 hiệp nhẹ bài đầu.', b: [
      ['std', ['lp'], 3, '10–12', 120], ['std', ['incl'], 3, '8–12', 120], ['std', ['scr'], 3, '10–12', 90],
      ['std', ['lcurl'], 2, '12–15', 75], ['ss', ['lat', 'pd'], 2, '12–15', 60], ['std', ['hlr'], 3, '10–15', 60]] },
    UA: { sh: 'Trên A', n: 'Thân trên A — nặng', w: 'Khởi động vai 5 phút + 3 hiệp tăng dần bài đầu.', b: [
      ['std', ['bench'], 4, '5–7', 180], ['std', ['bbr'], 4, '6–8', 150], ['std', ['ohp'], 3, '6–8', 150],
      ['std', ['pull'], 3, '6–10', 120], ['ss', ['bbc', 'sk'], 3, '8–12', 75], ['ss', ['lat', 'fp'], 2, '12–15', 60]] },
    UB: { sh: 'Trên B', n: 'Thân trên B — tăng cơ', w: 'Khởi động 5 phút + 2 hiệp nhẹ.', b: [
      ['std', ['incl'], 3, '8–12', 120], ['std', ['lpd'], 3, '10–12', 90], ['ss', ['dbsp', 'dbr'], 3, '10–12', 90],
      ['mini', ['mcp'], 1, '15–20 + 4 mini × 3–5', 0], ['ss', ['fp', 'rdf'], 3, '15', 60], ['drop', ['pd'], 3, '10–12', 60],
      ['drop', ['dbc'], 3, '10–12', 60], ['fst7', ['lat'], 7, '10–12', 40]] },
    LA: { sh: 'Dưới A', n: 'Thân dưới A — nặng', w: 'Khởi động hông/gối 5–8 phút + 3–4 hiệp tăng dần squat.', b: [
      ['std', ['sq'], 4, '5–7', 180], ['std', ['rdl'], 3, '6–8', 150], ['std', ['lp'], 3, '10–12', 120],
      ['std', ['lcurl'], 3, '10–12', 90], ['rp', ['calf'], 4, '8–12', 60], ['std', ['abw'], 3, '8–12', 60]] },
    LB: { sh: 'Dưới B', n: 'Thân dưới B — tăng cơ', w: 'Khởi động 5–8 phút + 2 hiệp nhẹ.', b: [
      ['std', ['hack'], 3, '8–10', 150], ['std', ['ht'], 3, '8–12', 120], ['std', ['bss'], 3, '10 mỗi chân', 90],
      ['ss', ['lext', 'lcurl'], 3, '12–15', 60], ['mini', ['lp'], 1, '15–20 + 4 mini × 3–5', 0], ['fst7', ['calf'], 7, '12–15', 35], ['std', ['cc'], 3, '12–15', 60]] },
    PU: { sh: 'Đẩy', n: 'Đẩy — ngực, vai, tay sau', w: 'Khởi động vai 5 phút + 3 hiệp tăng dần bài đầu.', b: [
      ['std', ['bench'], 4, '6–8', 150], ['std', ['incl'], 3, '8–10', 120], ['std', ['dbsp'], 3, '8–12', 90],
      ['ss', ['lat', 'pd'], 3, '12–15', 60], ['mini', ['ohe'], 1, '15–20 + 4 mini × 3–5', 0], ['fst7', ['fly'], 7, '10–12', 40]] },
    PL: { sh: 'Kéo', n: 'Kéo — lưng, vai sau, tay trước', w: 'Khởi động 5 phút + 2 hiệp kéo nhẹ.', b: [
      ['std', ['pull'], 4, '6–10', 150], ['std', ['tbr'], 3, '8–10', 120], ['rp', ['scr'], 3, '10–12', 90],
      ['ss', ['fp', 'rdf'], 3, '15', 60], ['ss', ['bbc', 'ham'], 3, '10–12', 60], ['fst7', ['lpd'], 7, '10–12', 40]] },
    LG: { sh: 'Chân', n: 'Chân — đùi trước, đùi sau, mông, bắp chân', w: 'Khởi động 8 phút + 3–4 hiệp tăng dần squat.', b: [
      ['std', ['sq'], 4, '6–8', 180], ['std', ['rdl'], 3, '8–10', 150], ['drop', ['lp'], 3, '10–12', 120],
      ['ss', ['lext', 'lcurl'], 3, '12–15', 60], ['fst7', ['calf'], 7, '12–15', 35], ['std', ['hlr'], 3, '10–15', 60]] },
    PUB: { sh: 'Đẩy B', n: 'Đẩy B — tạ đơn & máy', w: 'Khởi động vai 5 phút + 2 hiệp nhẹ.', b: [
      ['std', ['dbb'], 3, '8–12', 120], ['std', ['dips'], 2, '8–12', 90], ['ss', ['dbsp', 'lat'], 3, '10–15', 75],
      ['mini', ['mcp'], 1, '15–20 + 4 mini × 3–5', 0], ['drop', ['pd'], 3, '10–12', 60]] },
    PLB: { sh: 'Kéo B', n: 'Kéo B — tạ đơn & cáp', w: 'Khởi động 5 phút + 2 hiệp kéo nhẹ.', b: [
      ['std', ['lpd'], 3, '10–12', 90], ['std', ['dbr'], 3, '8–12', 90], ['ss', ['scr', 'fp'], 3, '12–15', 60],
      ['mini', ['prc'], 1, '15–20 + 4 mini × 3–5', 0], ['drop', ['dbc'], 2, '10–12', 60], ['std', ['bext'], 2, '12–15', 60]] },
    LGB: { sh: 'Chân B', n: 'Chân B — máy & một chân', w: 'Khởi động 8 phút + 2–3 hiệp tăng dần.', b: [
      ['std', ['hack'], 3, '8–10', 150], ['std', ['ht'], 3, '8–12', 120], ['std', ['bss'], 2, '10 mỗi chân', 90],
      ['mini', ['lcurl'], 1, '15–20 + 4 mini × 3–5', 0], ['rp', ['calf'], 3, '10–15', 45], ['std', ['cc'], 3, '12–15', 60]] },
    PK: { sh: 'Bơm', n: 'Bơm cơ nhẹ (tuần đỉnh)', w: 'Không tập tới kiệt sức, không bài mới. Tập dáng sau buổi.', b: [
      ['std', ['mcp'], 2, '12–15', 60], ['std', ['lpd'], 2, '12–15', 60], ['std', ['lp'], 2, '15', 60],
      ['ss', ['lat', 'rdf'], 2, '15', 45], ['ss', ['dbc', 'pd'], 2, '12–15', 45], ['std', ['calf'], 2, '15', 45]] },
    GS: { sh: 'Vòng', n: 'Vòng chuyển hoá (giant set)', w: '3 vòng, nghỉ 90–120 giây giữa vòng.', b: [
      ['gs', ['gob', 'push', 'dbr', 'abw'], 3, '12 / tối đa / 12 / 10', 105]] },
  };
  const SPLIT = { 1: ['FA'], 2: ['FA', 'FB'], 3: ['FA', 'FB', 'FA'], 4: ['UA', 'LA', 'UB', 'LB'], 5: ['UA', 'LA', 'PU', 'PL', 'LG'], 6: ['PU', 'PL', 'LG', 'PUB', 'PLB', 'LGB'] };
  const SPLIT3_INT = ['PU', 'PL', 'LG'];
  const WDAYS = { 1: [3], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] }; // 0 = CN
  const BODY = [['lean', 'Gầy, khó tăng cân'], ['avg', 'Trung bình, cân đối'], ['high', 'Nhiều mỡ / thừa cân']];
  const LVL = [['new', 'Mới tập (dưới 1 năm)'], ['int', 'Trung cấp (1–3 năm, đã có nền cơ)'], ['adv', 'Nâng cao (3+ năm, cơ lớn)'], ['comp', 'Vận động viên thi đấu']];
  const PH = [['bulk', 'Tăng cơ (lên cân sạch)'], ['recomp', 'Giảm mỡ, giữ/tăng cơ (tái cấu trúc)'], ['cut', 'Cắt nét'], ['prep', 'Chuẩn bị thi đấu (12–20 tuần)'], ['peak', 'Tuần đỉnh (1–2 tuần trước thi)'], ['off', 'Sau thi đấu (phục hồi)']];
  const ALLOW = { new: ['std', 'ss'], int: ['std', 'ss', 'drop', 'rp'], adv: ['std', 'ss', 'gs', 'drop', 'rp', 'mini', 'fst7'], comp: ['std', 'ss', 'gs', 'drop', 'rp', 'mini', 'fst7'] };
  const VOL = { new: 0.75, int: 1, adv: 1.1, comp: 1.1 };
  const PHV = { bulk: 1, recomp: 0.9, cut: 0.85, prep: 0.8, peak: 0.5, off: 0.7 };
  const WEEK = [['Tuần 1 · nền', 3], ['Tuần 2 · tăng', 2], ['Tuần 3 · đỉnh', 1], ['Tuần 4 · giảm tải', 4]];
  const lab = (L, k) => (L.find(x => x[0] === k) || [k, k])[1];

  /* ---- Cắt nét chuyên sâu: chu kỳ nhiều khối ----
     Dựa trên khuyến nghị cho người tập thể hình khi giảm mỡ (Helms và cs. 2014; Iraki và cs. 2019; Roberts và cs. 2020):
     giảm 0,5–1%/tuần, đạm 2,0–2,4 g/kg (cao hơn khi càng ít mỡ), giữ cường độ bài nặng, giảm dần khối lượng,
     nghỉ ăn kiêng 1 tuần sau 6–8 tuần thâm hụt, refeed khi đã ít mỡ. */
  const CUTLEN = [8, 12, 16];
  const CB = {
    A: { n: 'Vào cắt', d: 'Làm quen thâm hụt. Giữ nguyên mức tạ bài nặng (top set), khối lượng ~90%.', vol: 0.9 },
    B: { n: 'Tăng mật độ', d: 'Siêu hiệp và nghỉ ngắn hơn ở bài phụ để đốt thêm trong cùng thời gian; thêm 1 buổi cardio.', vol: 0.85 },
    C: { n: 'Giữ sức mạnh', d: 'Ít hiệp hơn nhưng vẫn giữ top set nặng. Ưu tiên ngủ, đạm và mức tạ — cơ thể đã mỏi do thâm hụt lâu.', vol: 0.78 },
    D: { n: 'Hoàn thiện', d: 'Khối lượng thấp nhất, giữ tạ, bơm cơ nhẹ cuối buổi. Không thêm bài mới, không tập tới kiệt sức.', vol: 0.7 },
    DL: { n: 'Giảm tải', d: 'Giảm ~40% số hiệp, dừng xa kiệt sức (RIR 4) để khớp và thần kinh hồi phục. Ăn kiêng vẫn tiếp tục.', vol: 1, deload: 1 },
    BR: { n: 'Nghỉ ăn kiêng', d: '7 ngày ăn mức duy trì (thêm chủ yếu tinh bột) + tập giảm tải. Giúp giảm đói, hồi sức mạnh và giữ tuân thủ cho chặng sau. Cân có thể tăng 0,5–1,5 kg do nước và glycogen — bình thường.', vol: 1, deload: 1, brk: 1 },
    END: { n: 'Sau cắt', d: 'Đã xong chu kỳ. Tăng ăn dần về mức duy trì trong 2–4 tuần, giữ tập như cũ, rồi mới chọn giai đoạn tiếp theo.', vol: 0.9 },
  };
  const CUTPLAN = {
    8: ['A', 'A', 'A', 'B', 'B', 'DL', 'C', 'D'],
    12: ['A', 'A', 'A', 'B', 'B', 'B', 'BR', 'C', 'C', 'C', 'D', 'D'],
    16: ['A', 'A', 'A', 'DL', 'B', 'B', 'B', 'BR', 'C', 'C', 'C', 'DL', 'C', 'D', 'D', 'D'],
  };
  const LEGDAY = ['LA', 'LB', 'LG', 'LGB'];
  const vn = n => Math.round(n).toLocaleString('vi-VN').replace(/,/g, '.');
  function cutCode(len, cw) { const L = CUTPLAN[len] || CUTPLAN[12]; return cw < L.length ? L[cw] : 'END'; }
  // Tốc độ giảm cân đề xuất (% cân nặng/tuần, khớp các mức trong hồ sơ)
  function cutRate(body, code, len, cw) {
    if (code === 'BR' || code === 'END') return 0;
    if (code === 'DL') { const L = CUTPLAN[len]; let j = cw - 1; while (j >= 0 && (L[j] === 'DL' || L[j] === 'BR')) j--; code = j >= 0 ? L[j] : 'A'; }
    const T = { lean: { A: -0.5, B: -0.5, C: -0.5, D: -0.5 }, avg: { A: -0.75, B: -0.75, C: -0.5, D: -0.5 }, high: { A: -1, B: -0.75, C: -0.75, D: -0.5 } };
    return (T[body] || T.avg)[code];
  }
  function cutInfo(body, lvl, len, cw, code, w) {
    const B = CB[code], brk = !!B.brk, end = code === 'END';
    const bump = { A: 0, B: 1000, C: 2000, D: 2000, DL: 1000, BR: 0, END: 0 }[code];
    const steps = Math.min(14000, { lean: 8000, avg: 9000, high: 10000 }[body] + bump);
    const z2n = Math.min(5, { lean: 1, avg: 2, high: 3 }[body] + (/[BCD]/.test(code) && code !== 'DL' ? 1 : 0));
    const z2m = { lean: '20', avg: '25–30', high: '30–40' }[body];
    const hiit = lvl !== 'new' && body !== 'lean' && (code === 'B' || code === 'C') ? 1 : 0;
    const rate = cutRate(body, code, len, cw);
    const pg = { lean: [2.2, 2.6], avg: [2.0, 2.4], high: [1.8, 2.2] }[body];
    const g = (a, b) => w ? ` (≈ ${vn(a * w)}–${vn(b * w)} g/ngày với ${String(w).replace('.', ',')} kg)` : '';
    const refeed = brk || end ? null : body === 'lean' && cw >= 4 ? '1 ngày/tuần (ngày tập chân hoặc buổi nặng nhất): ăn mức duy trì, phần thêm gần như toàn bộ là tinh bột, giữ chất béo thấp.' : body === 'avg' && cw >= 6 ? '1 ngày mỗi 7–10 ngày ở mức duy trì, thêm chủ yếu tinh bột.' : null;
    return {
      len, week: cw + 1, code, name: B.n, desc: B.d, plan: (CUTPLAN[len] || CUTPLAN[12]).slice(), brk, end, rate,
      steps: brk ? `${vn(steps)} bước/ngày (giữ thói quen vận động)` : `${vn(steps)} bước/ngày`,
      cardio: brk ? 'Chỉ đi bộ, không thêm cardio cường độ cao tuần này.' : end ? 'Giảm dần cardio về 2 × 20–30 phút vùng 2.' : `${z2n} × ${z2m} phút vùng 2/tuần${hiit ? ' + tối đa 1 buổi HIIT 10–15 phút (không làm trước buổi chân)' : ''}. Tăng bước chân trước, tăng cardio sau.`,
      eat: brk ? 'Tuần nghỉ ăn kiêng: ăn mức DUY TRÌ (đặt mục tiêu “Giữ cân” trong hồ sơ trong 7 ngày).' : end ? 'Tăng 100–150 kcal mỗi tuần tới mức duy trì; theo dõi cân trung bình tuần.' : `Thâm hụt để giảm ~${String(Math.abs(rate)).replace('.', ',')}% cân nặng/tuần${w ? ` (≈ ${String(Math.round(Math.abs(rate) / 100 * w * 100) / 100).replace('.', ',')} kg/tuần)` : ''}. Càng ít mỡ càng giảm chậm để giữ cơ.`,
      prot: `${String(pg[0]).replace('.', ',')}–${String(pg[1]).replace('.', ',')} g/kg cân nặng${g(pg[0], pg[1])}, chia 3–5 bữa, mỗi bữa ~0,4 g/kg${body === 'high' ? '. Nhiều mỡ: có thể tính theo cân nặng mục tiêu' : ''}.`,
      fat: `Tối thiểu 0,6–0,8 g/kg${g(0.6, 0.8)} — cần cho nội tiết; phần còn lại là tinh bột.`,
      carb: brk || end ? 'Tinh bột tăng lại trước tiên.' : 'Dồn tinh bột vào bữa trước và sau buổi tập; ngày nghỉ ăn ít tinh bột hơn, giữ nguyên đạm. Nhiều rau, trái cây ít ngọt để đỡ đói.',
      refeed,
      checks: [
        'Cân mỗi sáng sau khi đi vệ sinh, trước khi ăn — chỉ so trung bình 7 ngày, không so từng ngày.',
        'Đo vòng eo ngang rốn mỗi tuần, cùng giờ.',
        'Chụp ảnh 4 góc mỗi 2 tuần, cùng chỗ, cùng ánh sáng.',
        'Ghi top set của 3 bài nặng (vd. đẩy ngực, squat, kéo xà/chèo) — đây là thước đo giữ cơ.',
        'Chấm 1–5 mỗi tuần: đói, giấc ngủ, năng lượng tập.',
      ],
      adjust: [
        'Cân trung bình giảm chậm hơn ~0,25%/tuần trong 2 tuần liền và vòng eo không giảm → thêm 2.000 bước/ngày HOẶC bớt 100–150 kcal (từ tinh bột/chất béo, không bớt đạm). Chỉ đổi 1 thứ mỗi lần.',
        'Giảm nhanh hơn ~1–1,2%/tuần trong 2 tuần → ăn thêm 100–200 kcal: đang mất cơ nhiều hơn cần.',
        'Top set tụt hơn ~5–10% ở 2 buổi liên tiếp, ngủ kém hoặc đói dữ dội kéo dài → nghỉ ăn kiêng sớm 1 tuần (ăn duy trì, tập giảm tải), không ép thêm.',
        'Cân đứng yên nhưng vòng eo giảm và tạ giữ được → đúng hướng, giữ nguyên.',
      ],
      safety: [
        'Không ăn dưới mức chuyển hoá cơ bản kéo dài; không có HLV/bác sĩ theo dõi thì nam không dưới ~1.500 kcal, nữ không dưới ~1.200 kcal mỗi ngày.',
        'Không dùng thuốc giảm cân, thuốc lợi tiểu, nhịn ăn kéo dài hay cắt nước để “lên nét”.',
        'Nữ: chu kỳ kinh nguyệt rối loạn hoặc mất kinh → dừng thâm hụt và gặp bác sĩ. Hoa mắt, tim đập nhanh khi nghỉ, mất ngủ kéo dài → ăn duy trì và đi khám.',
      ],
    };
  }
  function cutFinisher(code, body, lvl, scode) {
    if (code === 'DL' || code === 'BR' || code === 'END') return '';
    if (lvl === 'new' || body === 'lean') return 'Sau buổi: đi bộ dốc hoặc đạp xe nhẹ 10–15 phút vùng 2 (nói được câu ngắn).';
    if (LEGDAY.includes(scode)) return 'Sau buổi chân: chỉ đi bộ nhẹ 10 phút để hồi phục — không làm finisher cường độ cao.';
    if (code === 'A') return 'Sau buổi: 10–12 phút vùng 2 (xe đạp, đi bộ dốc, máy chèo).';
    if (code === 'D') return 'Sau buổi: 10 phút đi bộ dốc vùng 2. Giữ sức cho tạ, không thêm HIIT.';
    return body === 'high' ? 'Finisher 10 phút: 8 × (30 giây đạp xe/máy chèo nhanh + 45 giây chậm), rồi 5 phút đi bộ.' : 'Finisher 8 phút: 6 × (30 giây đạp xe/máy chèo nhanh + 50 giây chậm).';
  }

  function weekNo(startKey, todayKey) { const a = new Date(startKey + 'T00:00'), b = new Date(todayKey + 'T00:00'); return Math.max(0, Math.floor((b - a) / 864e5 / 7)); }
  function phases(lvl) { return PH.filter(p => (p[0] !== 'prep' && p[0] !== 'peak' && p[0] !== 'off') || lvl === 'adv' || lvl === 'comp'); }
  // Số buổi KHUYẾN NGHỊ theo trình độ. Người dùng vẫn được chọn 1–6 buổi (DAYS_ALL); ngoài khoảng này app chỉ nhắc, không chặn.
  function dayOptions(lvl) { return lvl === 'new' ? [2, 3, 4] : lvl === 'int' ? [3, 4, 5] : [4, 5, 6]; }
  const DAYS_ALL = [1, 2, 3, 4, 5, 6]; // luôn chừa ít nhất 1 ngày nghỉ
  const validDays = n => DAYS_ALL.includes(+n);

  /* Tạo giáo án. o = {body, lvl, ph, days, week (0–3), weeksOut (số tuần tới ngày thi, tuỳ chọn)} */
  function build(o) {
    const lvl = o.lvl || 'new', body = o.body || 'avg';
    let ph = o.ph || 'bulk';
    if ((ph === 'prep' || ph === 'peak' || ph === 'off') && !(lvl === 'adv' || lvl === 'comp')) ph = 'cut';
    if (ph === 'prep' && o.weeksOut != null && o.weeksOut <= 1) ph = 'peak';
    const opts = dayOptions(lvl); let days = Math.round(+o.days) || opts[1]; days = Math.max(1, Math.min(6, days));
    let split = SPLIT[days].slice();
    if (days === 3 && lvl !== 'new') split = SPLIT3_INT.slice();
    if (ph === 'peak') split = split.map(() => 'PK').slice(0, Math.min(days, 4));
    const allow = ph === 'peak' ? ['std', 'ss'] : ALLOW[lvl];
    let wk = ph === 'peak' ? 3 : Math.max(0, Math.min(3, o.week | 0));
    let deload = wk === 3 && ph !== 'peak';
    let rir = ph === 'peak' ? 3 : lvl === 'new' ? Math.max(2, WEEK[wk][1]) : WEEK[wk][1];
    let vm = (VOL[lvl] || 1) * (PHV[ph] || 1) * (deload ? 0.6 : 1);
    // Cắt nét: tuần và khối theo chu kỳ, thay cho sóng 4 tuần
    let cut = null, cc = null;
    if (ph === 'cut') {
      const len = CUTLEN.includes(+o.cutLen) ? +o.cutLen : 12, cw = Math.max(0, (o.cutWeek | 0));
      cc = cutCode(len, cw); const B = CB[cc];
      deload = !!B.deload; wk = deload ? 3 : cc === 'A' && cw === 0 ? 0 : 1;
      rir = deload ? 4 : cc === 'END' ? 3 : cc === 'A' && cw === 0 ? 3 : 2;
      if (lvl === 'new') rir = Math.max(2, rir);
      vm = (VOL[lvl] || 1) * B.vol * (deload ? 0.6 : 1);
      cut = cutInfo(body, lvl, len, cw, cc, +o.w || 0);
    }
    const addGS = !deload && (ph === 'cut' || ph === 'prep' || (ph === 'recomp' && body === 'high')) && allow.includes('gs');
    const sessions = split.map((code, i) => {
      const D = DAY[code];
      const blocks = D.b.map(([t, ex, sets, reps, rest]) => {
        let tq = allow.includes(t) ? t : 'std';
        if (deload && tq !== 'ss') tq = 'std';
        if (ex.some(k => HEAVY.includes(k)) && tq !== 'std') tq = 'std';
        let n = tq === 'fst7' ? 7 : tq === 'mini' ? 1 : Math.max(2, Math.round(sets * vm));
        if (tq === 'std' && (t === 'fst7' || t === 'mini')) n = Math.max(2, Math.round(3 * vm));
        let rp = tq === 'std' && (t === 'mini') ? '12–15' : tq === 'std' && t === 'fst7' ? '10–12' : reps;
        let rs = tq === 'std' && (t === 'fst7' || t === 'mini') ? 75 : rest;
        if (body === 'lean' && ex.some(k => HEAVY.includes(k))) rs += 30;
        if (body === 'high' && !ex.some(k => HEAVY.includes(k)) && tq !== 'fst7' && tq !== 'mini') rs = Math.max(45, rs - 15);
        let br = tq === 'fst7' || tq === 'mini' || tq === 'drop' || tq === 'rp' ? Math.max(0, rir - 1) : rir;
        const heavy = ex.some(k => HEAVY.includes(k));
        if (cut && !deload && cc !== 'END') {
          // Bài nặng: top set + back-off để giữ mức tạ (không áp cho người mới)
          if (heavy && tq === 'std' && lvl !== 'new') { tq = 'tb'; n = Math.max(3, n); br = Math.max(1, rir - 1); }
          // Bài phụ: nghỉ ngắn hơn ở các khối mật độ/giữ sức mạnh
          else if (!heavy && /[BCD]/.test(cc) && tq !== 'mini' && tq !== 'fst7') rs = Math.max(45, rs - 15);
        }
        return { tq, ex: ex.slice(), sets: n, reps: rp, rest: rs, rir: br };
      });
      if (addGS && i === split.length - 1) blocks.push(...DAY.GS.b.map(([t, ex, sets, reps, rest]) => ({ tq: 'gs', ex: ex.slice(), sets: Math.max(2, Math.round(sets * (ph === 'prep' ? 0.8 : 1))), reps, rest, rir: 2, fin: 1 })));
      return { code, name: D.n, short: D.sh, warm: D.w, blocks, fin: cut ? cutFinisher(cc, body, lvl, code) : '' };
    });
    // Đổi bài do người dùng chọn (khoá "MÃ_BUỔI|bài_gốc"): bài mới cùng nhóm cơ; bài nặng thì về kỹ thuật thường
    if (o.sw) sessions.forEach(S => S.blocks.forEach(b => { b.ex = b.ex.map(k => { const n = o.sw[S.code + '|' + k]; if (n && n !== k) { (b.orig = b.orig || {})[n] = k; return n } return k });
      if (b.tq !== 'std' && b.tq !== 'ss' && b.tq !== 'gs' && b.tq !== 'tb' && b.ex.some(k => HEAVY.includes(k))) { b.tq = 'std'; if (b.sets > 5) b.sets = Math.max(2, Math.round(3 * vm)); b.rir = rir } }));
    // Ngày tập do người dùng chọn (0 = CN); hợp lệ khi đủ số buổi, sắp từ thứ Hai
    const wd = Array.isArray(o.wd) ? [...new Set(o.wd.map(Number).filter(d => d >= 0 && d <= 6))].sort((a, b) => (a + 6) % 7 - (b + 6) % 7) : null;
    const N = notes(lvl, ph, body, deload);
    if (!opts.includes(days)) N.unshift(days < Math.min(...opts) ? `Bạn chọn ${days} buổi/tuần — ít hơn mức khuyến nghị (${Math.min(...opts)}–${Math.max(...opts)} buổi) cho trình độ này. Mỗi nhóm cơ sẽ được tập ít hơn; tiến bộ chậm hơn nhưng vẫn tốt hơn không tập.` : `Bạn chọn ${days} buổi/tuần — nhiều hơn mức khuyến nghị (${Math.min(...opts)}–${Math.max(...opts)} buổi) cho trình độ này. Ngủ đủ, ăn đủ và giảm tạ hoặc nghỉ khi thấy mỏi kéo dài.`);
    if (cut) N.unshift(`Cắt nét · tuần ${cut.week}/${cut.len} · khối ${cut.name}: ${cut.desc}`);
    return { body, lvl, ph, days, rec: opts, week: wk, deload, rir, cut, sessions, wdays: wd && wd.length >= sessions.length ? wd.slice(0, sessions.length) : WDAYS[days].slice(0, sessions.length), cardio: cardio(body, ph, lvl), food: food(body, ph), notes: N,
      title: lab(PH, ph) + ' · ' + lab(LVL, lvl).replace(/ \(.*/, '') + ' · ' + days + ' buổi/tuần' };
  }
  function cardio(body, ph, lvl) {
    const steps = { bulk: body === 'high' ? '8.000+' : '6.000–8.000', recomp: '8.000–10.000', cut: body === 'lean' ? '8.000' : '10.000+', prep: '10.000–12.000', peak: '6.000–8.000 (đi bộ nhẹ)', off: '7.000–9.000' }[ph];
    const z2 = { bulk: body === 'lean' ? '1–2 × 15–20 phút vùng 2 (giữ tim mạch, không đốt quá nhiều)' : '2 × 20–30 phút vùng 2', recomp: '3 × 25–30 phút vùng 2', cut: body === 'high' ? '3–5 × 30–40 phút vùng 2, có thể 1 buổi HIIT 10–15 phút' : '3–4 × 30 phút vùng 2', prep: 'Bắt đầu 3 × 30 phút, tăng dần khi giảm cân chậm lại (tối đa ~5–6 × 40 phút); ưu tiên đi bộ dốc / xe đạp để ít ảnh hưởng buổi tạ', peak: 'Chỉ đi bộ nhẹ, không thêm cardio mới', off: '2–3 × 20–30 phút vùng 2' }[ph];
    return { steps, z2, note: 'Vùng 2 = nói được câu ngắn khi tập (khoảng 60–70% nhịp tim tối đa). Tách cardio khỏi buổi chân ít nhất 6 giờ nếu được.' };
  }
  function food(body, ph) {
    const rate = { bulk: body === 'lean' ? 'Tăng ~0,5% cân nặng/tuần' : body === 'high' ? 'Duy trì hoặc tăng rất chậm (~0,25%/tuần) — nên cắt mỡ trước' : 'Tăng ~0,25–0,5% cân nặng/tuần', recomp: 'Thâm hụt nhẹ ~10–15% so với tiêu hao', cut: 'Giảm ~0,5–1% cân nặng/tuần', prep: 'Giảm ~0,5–1% cân nặng/tuần, chậm lại ở 4–6 tuần cuối', peak: 'Giữ ổn định, ăn quen thuộc — không thử món mới', off: 'Tăng năng lượng dần về mức duy trì trong 2–6 tuần, chấp nhận tăng cân lành mạnh' }[ph];
    const prot = ph === 'cut' || ph === 'prep' || ph === 'peak' ? '2,0–2,4 g/kg cân nặng/ngày (khi rất ít mỡ có thể tới ~3 g/kg khối nạc)' : '1,6–2,2 g/kg cân nặng/ngày';
    return { rate, prot, app: 'Đặt tốc độ tăng/giảm trong Hồ sơ (chế độ tập gym) — app tự tính mục tiêu kcal và đạm mỗi ngày.' };
  }
  function notes(lvl, ph, body, deload) {
    const N = [];
    if (lvl === 'new') N.push('Người mới: tập chuẩn kỹ thuật trước, tăng tạ khi làm đủ số lần trên ở mọi hiệp. Chưa dùng drop set, FST-7, mini-set.');
    if (deload) N.push('Tuần giảm tải: giảm ~40% số hiệp, dừng xa kiệt sức (RIR 4). Đây là lúc cơ và khớp hồi phục — không bỏ qua.');
    if (ph === 'cut') N.push('Cắt nét: giữ mức tạ ở bài đa khớp nặng — đó là tín hiệu giữ cơ. Giảm số hiệp chứ không giảm tạ. Siêu hiệp / giant set để tăng mật độ.');
    if (ph === 'prep') N.push('Chuẩn bị thi đấu: tập dáng (posing) 3–5 lần/tuần, mỗi lần 15–30 phút, tăng dần về cuối. Theo dõi cân sáng 7 ngày và ảnh tiến trình hằng tuần; điều chỉnh khi trung bình tuần đứng yên 2 tuần.');
    if (ph === 'peak') N.push('Tuần đỉnh: chỉ bơm cơ nhẹ, không bài mới, không kiệt sức, ngủ đủ. Tập dáng mỗi ngày. KHÔNG tự ý cắt nước, cắt muối mạnh, dùng thuốc lợi tiểu hay thuốc lạ — có thể gây chuột rút, rối loạn nhịp tim, nguy hiểm tính mạng. Mọi điều chỉnh nước/muối/carb phải có bác sĩ hoặc HLV chuyên môn.');
    if (ph === 'off') N.push('Sau thi: tăng ăn dần, giảm cardio dần, ngủ bù. Kiểm tra sức khoẻ (máu, nội tiết, chu kỳ kinh nguyệt với nữ) nếu sau thi còn mệt kéo dài.');
    if (body === 'lean') N.push('Người gầy: nghỉ đủ giữa hiệp nặng, ưu tiên bài đa khớp, ăn đủ năng lượng — đây là phần quyết định.');
    if (body === 'high') N.push('Nhiều mỡ: tăng vận động hằng ngày (bước chân), nghỉ ngắn ở bài cô lập; nên cắt mỡ trước khi tăng cơ nặng.');
    N.push('Đau nhói, đau khớp hoặc đau tăng dần: dừng bài đó. Đau ngực, khó thở, choáng: dừng tập và gọi 115.');
    return N;
  }
  /* Buổi theo thứ trong tuần (0 = CN). Trả về {i, s} hoặc null nếu là ngày nghỉ. */
  function sessionFor(P, dow) { const i = P.wdays.indexOf(dow); return i < 0 ? null : { i, s: P.sessions[i] }; }
  function weekIndex(startKey, todayKey) { const a = new Date(startKey + 'T00:00'), b = new Date(todayKey + 'T00:00'); return Math.max(0, Math.floor((b - a) / 864e5 / 7)) % 4; }
  function weeksOut(contestKey, todayKey) { if (!contestKey) return null; return Math.ceil((new Date(contestKey + 'T00:00') - new Date(todayKey + 'T00:00')) / 864e5 / 7); }
  /* ---- Lịch theo ngày + dời buổi ----
     ov = {'YYYY-MM-DD': chỉ số buổi | -1 (nghỉ)} ghi đè lịch mặc định của đúng ngày đó.
     Chỉ số buổi giống nhau mọi tuần, nên ghi đè dùng được với mọi tuần của chu kỳ. */
  const p2 = n => String(n).padStart(2, '0');
  const dowK = k => new Date(k + 'T00:00').getDay();
  const addK = (k, n) => { const d = new Date(k + 'T00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  /* Chỉ số buổi của một ngày (-1 = nghỉ) */
  function idxOn(wdays, ov, k) { return has(ov, k) ? ov[k] : wdays.indexOf(dowK(k)); }
  /* Buổi của một ngày theo lịch đã dời. P dựng cho đúng ngày đó (để đúng tuần/RIR). {i, s, moved} hoặc null */
  function sessionOn(P, k, ov) {
    const i = idxOn(P.wdays, ov, k);
    if (i < 0 || !P.sessions[i]) return null;
    return { i, s: P.sessions[i], moved: has(ov, k) };
  }
  /* Bỏ các ghi đè trùng lịch gốc và (tuỳ chọn) các ngày quá cũ */
  function cleanOv(wdays, ov, beforeKey) {
    const o = {};
    for (const k of Object.keys(ov || {})) { if (beforeKey && k < beforeKey) continue; if (ov[k] !== wdays.indexOf(dowK(k))) o[k] = ov[k]; }
    return o;
  }
  /* Dời buổi của ngày k sang ngày hôm sau. Nếu hôm sau cũng có buổi, buổi đó lùi tiếp 1 ngày… tới khi gặp ngày nghỉ.
     Thứ tự các buổi được giữ nguyên, không buổi nào bị mất. */
  function postpone(wdays, ov, k) {
    const o = Object.assign({}, ov || {});
    let carry = idxOn(wdays, o, k);
    if (carry < 0) return cleanOv(wdays, o);
    o[k] = -1;
    let d = k;
    for (let step = 0; step < 14; step++) {
      d = addK(d, 1);
      const cur = idxOn(wdays, o, d);
      o[d] = carry;
      if (cur < 0) break;
      carry = cur;
    }
    return cleanOv(wdays, o);
  }
  /* Đổi chỗ buổi của ngày k với ngày hôm sau (một trong hai có thể là ngày nghỉ) */
  function swapNext(wdays, ov, k) {
    const o = Object.assign({}, ov || {}), n = addK(k, 1), a = idxOn(wdays, o, k), b = idxOn(wdays, o, n);
    o[k] = b; o[n] = a;
    return cleanOv(wdays, o);
  }
  /* Ngày gần nhất (sau k, tối đa 14 ngày) có buổi tập: {k, i} hoặc null */
  function nextOn(wdays, ov, k) { for (let j = 1; j <= 14; j++) { const d = addK(k, j), i = idxOn(wdays, ov, d); if (i >= 0) return { k: d, i }; } return null; }
  const api = { CUTLEN, CB, CUTPLAN, cutCode, cutRate, weekNo, TQ, HEAVY, DAY, WDAYS, BODY, LVL, PH, WEEK, DAYS_ALL, validDays, phases, dayOptions, build, sessionFor, weekIndex, weeksOut, lab,
    addK, dowK, idxOn, sessionOn, cleanOv, postpone, swapNext, nextOn };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.NDP = api;
})(typeof window !== 'undefined' ? window : globalThis);
