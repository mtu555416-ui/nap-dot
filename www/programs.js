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
    const wk = ph === 'peak' ? 3 : Math.max(0, Math.min(3, o.week | 0));
    const deload = wk === 3 && ph !== 'peak';
    let rir = ph === 'peak' ? 3 : lvl === 'new' ? Math.max(2, WEEK[wk][1]) : WEEK[wk][1];
    const vm = (VOL[lvl] || 1) * (PHV[ph] || 1) * (deload ? 0.6 : 1);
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
        return { tq, ex: ex.slice(), sets: n, reps: rp, rest: rs, rir: tq === 'fst7' || tq === 'mini' || tq === 'drop' || tq === 'rp' ? Math.max(0, rir - 1) : rir };
      });
      if (addGS && i === split.length - 1) blocks.push(...DAY.GS.b.map(([t, ex, sets, reps, rest]) => ({ tq: 'gs', ex: ex.slice(), sets: Math.max(2, Math.round(sets * (ph === 'prep' ? 0.8 : 1))), reps, rest, rir: 2, fin: 1 })));
      return { code, name: D.n, short: D.sh, warm: D.w, blocks };
    });
    // Đổi bài do người dùng chọn (khoá "MÃ_BUỔI|bài_gốc"): bài mới cùng nhóm cơ; bài nặng thì về kỹ thuật thường
    if (o.sw) sessions.forEach(S => S.blocks.forEach(b => { b.ex = b.ex.map(k => { const n = o.sw[S.code + '|' + k]; if (n && n !== k) { (b.orig = b.orig || {})[n] = k; return n } return k });
      if (b.tq !== 'std' && b.tq !== 'ss' && b.tq !== 'gs' && b.ex.some(k => HEAVY.includes(k))) { b.tq = 'std'; if (b.sets > 5) b.sets = Math.max(2, Math.round(3 * vm)); b.rir = rir } }));
    // Ngày tập do người dùng chọn (0 = CN); hợp lệ khi đủ số buổi, sắp từ thứ Hai
    const wd = Array.isArray(o.wd) ? [...new Set(o.wd.map(Number).filter(d => d >= 0 && d <= 6))].sort((a, b) => (a + 6) % 7 - (b + 6) % 7) : null;
    const N = notes(lvl, ph, body, deload);
    if (!opts.includes(days)) N.unshift(days < Math.min(...opts) ? `Bạn chọn ${days} buổi/tuần — ít hơn mức khuyến nghị (${Math.min(...opts)}–${Math.max(...opts)} buổi) cho trình độ này. Mỗi nhóm cơ sẽ được tập ít hơn; tiến bộ chậm hơn nhưng vẫn tốt hơn không tập.` : `Bạn chọn ${days} buổi/tuần — nhiều hơn mức khuyến nghị (${Math.min(...opts)}–${Math.max(...opts)} buổi) cho trình độ này. Ngủ đủ, ăn đủ và giảm tạ hoặc nghỉ khi thấy mỏi kéo dài.`);
    return { body, lvl, ph, days, rec: opts, week: wk, deload, rir, sessions, wdays: wd && wd.length >= sessions.length ? wd.slice(0, sessions.length) : WDAYS[days].slice(0, sessions.length), cardio: cardio(body, ph, lvl), food: food(body, ph), notes: N,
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
  const api = { TQ, HEAVY, DAY, WDAYS, BODY, LVL, PH, WEEK, DAYS_ALL, validDays, phases, dayOptions, build, sessionFor, weekIndex, weeksOut, lab,
    addK, dowK, idxOn, sessionOn, cleanOv, postpone, swapNext, nextOn };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.NDP = api;
})(typeof window !== 'undefined' ? window : globalThis);
