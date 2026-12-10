// Kiểm tra bộ tạo giáo án nâng cao (www/programs.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require("../www/programs.js"), NDP = P;
const html = readFileSync(new URL('../www/index.html', import.meta.url), 'utf8');
const lib = html.slice(html.indexOf('const LIB=['), html.indexOf('];', html.indexOf('const LIB=[')));
const LIB = new Map([...lib.matchAll(/\["(\w+)","[^"]+","[^"]+",\[([\d,]+)\]/g)].map(m => [m[1], m[2].split(',').map(Number)]));
const ALL = [];
for (const [lvl] of P.LVL) for (const [ph] of P.phases(lvl)) for (const [body] of P.BODY) for (const days of P.dayOptions(lvl)) for (const week of [0, 1, 2, 3]) ALL.push(P.build({ lvl, ph, body, days, week }));

test('mọi bài trong giáo án có trong thư viện', () => {
  for (const g of ALL) for (const s of g.sessions) for (const b of s.blocks) for (const k of b.ex) assert.ok(LIB.has(k), `${g.title} / ${s.name}: không có bài ${k}`);
});
test('không áp kỹ thuật cường độ cao lên squat, deadlift, bài tạ đòn nặng', () => {
  // bài nặng chỉ được hiệp thường, hoặc top set + back-off (không tới thất bại, RIR ≥ 1)
  for (const g of ALL) for (const s of g.sessions) for (const b of s.blocks) {
    if (b.ex.some(k => P.HEAVY.includes(k))) { assert.ok(['std', 'tb'].includes(b.tq), `${g.title}: ${b.ex} dùng ${b.tq}`); if (b.tq === 'tb') assert.ok(b.rir >= 1) }
    if (b.tq === 'tb') assert.ok(b.ex.every(k => P.HEAVY.includes(k)), 'top set chỉ cho bài nặng');
  }
});
test('người mới chỉ dùng hiệp thường và siêu hiệp; tuần giảm tải không có kỹ thuật kiệt sức', () => {
  for (const g of ALL) for (const s of g.sessions) for (const b of s.blocks) {
    if (g.lvl === 'new') assert.ok(['std', 'ss'].includes(b.tq), `${g.title}: ${b.tq}`);
    if (g.deload) assert.ok(['std', 'ss'].includes(b.tq), `deload ${g.title}: ${b.tq}`);
    if (g.ph === 'peak') { assert.ok(['std', 'ss'].includes(b.tq)); assert.ok(b.rir >= 2) }
  }
});
test('siêu hiệp có đúng 2 bài, giant set 3–4 bài, FST-7 đúng 7 hiệp', () => {
  for (const g of ALL) for (const s of g.sessions) for (const b of s.blocks) {
    if (b.tq === 'ss') assert.equal(b.ex.length, 2);
    if (b.tq === 'gs') assert.ok(b.ex.length >= 3 && b.ex.length <= 4);
    if (b.tq === 'fst7') assert.equal(b.sets, 7);
    if (b.ex.length > 1) assert.ok(['ss', 'gs'].includes(b.tq), 'khối nhiều bài phải là siêu hiệp/giant set');
  }
});
test('số hiệp mỗi tuần cho nhóm cơ chính hợp lý (nâng cao, tăng cơ, tuần 2)', () => {
  for (const days of [4, 5, 6]) {
    const g = P.build({ lvl: 'adv', ph: 'bulk', body: 'avg', days, week: 1 }), sets = new Array(9).fill(0);
    for (const s of g.sessions) for (const b of s.blocks) for (const k of b.ex) { const n = b.tq === 'mini' ? 3 : b.sets; LIB.get(k).forEach((m, i) => sets[m] += i === 0 ? n : n / 2) }
    for (const m of [0, 1, 2, 5, 6]) assert.ok(sets[m] >= 8 && sets[m] <= 26, `${days} buổi: nhóm ${m} = ${sets[m]} hiệp/tuần`);
  }
});
test('giai đoạn thi đấu chỉ mở cho trình độ nâng cao/thi đấu; còn ≤1 tuần chuyển sang tuần đỉnh', () => {
  assert.equal(P.build({ lvl: 'new', ph: 'prep', body: 'avg', days: 3 }).ph, 'cut');
  assert.equal(P.build({ lvl: 'comp', ph: 'prep', body: 'avg', days: 6, weeksOut: 1 }).ph, 'peak');
  assert.ok(P.build({ lvl: 'comp', ph: 'peak', body: 'avg', days: 6 }).notes.some(n => /KHÔNG tự ý cắt nước/.test(n)));
});
test('lịch tuần khớp số buổi; ngày nghỉ trả về null', () => {
  for (const g of ALL) { assert.equal(g.wdays.length, g.sessions.length); assert.equal(new Set(g.wdays).size, g.wdays.length) }
  const g = P.build({ lvl: 'int', ph: 'bulk', body: 'avg', days: 3 });
  assert.equal(P.sessionFor(g, 0), null); assert.equal(P.sessionFor(g, 1).s.code, 'PU');
  assert.equal(P.weekIndex('2026-12-01', '2026-12-29'), 0); assert.equal(P.weekIndex('2026-12-01', '2026-12-22'), 3);
});

test('ngày tập tự chọn: xếp buổi theo ngày đã chọn, sắp từ thứ Hai', () => {
  const P = NDP.build({ lvl: 'int', body: 'avg', ph: 'bulk', days: 3, wd: [0, 2, 4] });
  assert.deepEqual(P.wdays, [2, 4, 0]);
  assert.equal(NDP.sessionFor(P, 0).i, 2);
  assert.equal(NDP.sessionFor(P, 1), null);
  const D = NDP.build({ lvl: 'int', body: 'avg', ph: 'bulk', days: 3, wd: [1] });
  assert.equal(D.wdays.length, D.sessions.length, 'thiếu ngày → dùng lịch mặc định');
});

test('đổi bài: thay đúng bài trong buổi, nhớ bài gốc, bài nặng về kỹ thuật thường', () => {
  const base = NDP.build({ lvl: 'adv', body: 'avg', ph: 'cut', days: 4 });
  const S = base.sessions[0], b = S.blocks.find(b => b.ex.length === 1 && !NDP.HEAVY.includes(b.ex[0]));
  const from = b.ex[0];
  const P = NDP.build({ lvl: 'adv', body: 'avg', ph: 'cut', days: 4, sw: { [S.code + '|' + from]: 'sq' } });
  const nb = P.sessions[0].blocks.find(x => x.ex.includes('sq') && x.orig && x.orig.sq === from);
  assert.ok(nb, 'đã đổi');
  assert.ok(['std', 'ss', 'gs'].includes(nb.tq), 'bài nặng không dùng drop/FST-7/mini');
  assert.ok(!P.sessions[1].blocks.some(x => x.orig), 'buổi khác không bị đổi');
});

test('số buổi tự chọn 1–6 cho mọi trình độ; ngoài khuyến nghị có ghi chú', () => {
  for (const [lvl] of NDP.LVL) for (const days of NDP.DAYS_ALL) {
    const P = NDP.build({ lvl, body: 'avg', ph: 'bulk', days });
    assert.equal(P.days, days); assert.equal(P.sessions.length, days); assert.equal(P.wdays.length, days);
    assert.equal(NDP.dayOptions(lvl).includes(days), !/mức khuyến nghị/.test(P.notes[0]), `${lvl} ${days} buổi`);
  }
  assert.equal(NDP.build({ lvl: 'new', days: 9 }).days, 6, 'tối đa 6 buổi, luôn có ngày nghỉ');
  assert.equal(NDP.validDays(7), false); assert.equal(NDP.validDays(0), false);
});

test('dời buổi sang hôm sau: buổi sau lùi tới ngày nghỉ, không mất buổi', () => {
  const wd = [1, 2, 4, 5]; // T2 T3 T5 T6; 2026-12-07 là thứ Hai
  const ov = NDP.postpone(wd, {}, '2026-12-07');
  const week = k => [0, 1, 2, 3, 4, 5, 6].map(i => NDP.idxOn(wd, ov, NDP.addK(k, i)));
  assert.deepEqual(week('2026-12-07'), [-1, 0, 1, 2, 3, -1, -1]);
  // dời buổi thứ Sáu → thứ Bảy (đang nghỉ)
  assert.deepEqual(NDP.postpone(wd, {}, '2026-12-11'), { '2026-12-11': -1, '2026-12-12': 3 });
  // ngày nghỉ thì không đổi gì
  assert.deepEqual(NDP.postpone(wd, {}, '2026-12-09'), {});
});

test('đổi chỗ với hôm sau, đổi lại về như cũ; buổi theo ngày dùng lịch đã dời', () => {
  const P = NDP.build({ lvl: 'int', body: 'avg', ph: 'bulk', days: 4 }), wd = P.wdays;
  const ov = NDP.swapNext(wd, {}, '2026-12-07');
  assert.equal(NDP.sessionOn(P, '2026-12-08', ov).s.code, P.sessions[0].code);
  assert.equal(NDP.sessionOn(P, '2026-12-07', ov).s.code, P.sessions[1].code);
  assert.ok(NDP.sessionOn(P, '2026-12-07', ov).moved);
  assert.deepEqual(NDP.swapNext(wd, ov, '2026-12-07'), {});
  assert.equal(NDP.sessionOn(P, '2026-12-07', {}).moved, false);
  assert.deepEqual(NDP.nextOn(wd, { '2026-12-08': -1 }, '2026-12-07'), { k: '2026-12-10', i: 2 });
  assert.deepEqual(NDP.cleanOv(wd, { '2026-11-01': -1, '2026-12-07': 0 }, '2026-11-20'), {});
});

test('cắt nét chuyên sâu: chu kỳ khối, giảm tải/nghỉ ăn kiêng, khối lượng giảm dần', () => {
  for (const len of NDP.CUTLEN) {
    assert.equal(NDP.CUTPLAN[len].length, len);
    const sets = [], wk = [];
    for (let cw = 0; cw <= len; cw++) {
      const g = NDP.build({ lvl: 'adv', body: 'avg', ph: 'cut', days: 5, cutLen: len, cutWeek: cw, w: 80 });
      assert.equal(g.cut.week, cw + 1); assert.equal(g.cut.code, NDP.cutCode(len, cw));
      const n = g.sessions.reduce((t, s) => t + s.blocks.reduce((u, b) => u + b.sets * b.ex.length, 0), 0);
      if (g.deload) { assert.equal(g.rir, 4); assert.ok(g.sessions.every(s => s.blocks.every(b => ['std', 'ss'].includes(b.tq)))); assert.ok(g.sessions.every(s => !s.fin)) }
      if (g.cut.brk) assert.equal(g.cut.rate, 0, 'nghỉ ăn kiêng = ăn duy trì');
      if (!g.deload && g.cut.code !== 'END') { sets.push(n); wk.push(g.cut.code); assert.ok(g.cut.rate <= -0.5 && g.cut.rate >= -1) }
    }
    assert.ok(sets[sets.length - 1] < sets[0], `${len} tuần: khối lượng cuối (${sets.at(-1)}) phải thấp hơn đầu (${sets[0]})`);
    if (len >= 12) assert.ok(NDP.CUTPLAN[len].includes('BR'), 'chu kỳ ≥ 12 tuần có tuần nghỉ ăn kiêng');
  }
  assert.equal(NDP.build({ lvl: 'int', body: 'avg', ph: 'cut', days: 4, cutLen: 8, cutWeek: 20 }).cut.code, 'END');
});
test('cắt nét: càng ít mỡ càng giảm chậm và nhiều đạm hơn; người mới không dùng top set; chân không có finisher mạnh', () => {
  const g = b => NDP.build({ lvl: 'int', body: b, ph: 'cut', days: 4, cutLen: 12, cutWeek: 1, w: 70 });
  assert.ok(g('lean').cut.rate > g('high').cut.rate);
  assert.ok(/2,2–2,6/.test(g('lean').cut.prot) && /154–182 g/.test(g('lean').cut.prot));
  const nw = NDP.build({ lvl: 'new', body: 'avg', ph: 'cut', days: 3, cutLen: 12, cutWeek: 4 });
  assert.ok(nw.sessions.every(s => s.blocks.every(b => b.tq !== 'tb')));
  const four = NDP.build({ lvl: 'int', body: 'high', ph: 'cut', days: 4, cutLen: 12, cutWeek: 4 });
  for (const s of four.sessions) if (['LA', 'LB'].includes(s.code)) assert.ok(!/Finisher/.test(s.fin), s.code);
  assert.ok(four.cut.safety.some(t => /lợi tiểu/.test(t)));
  assert.equal(NDP.weekNo('2026-12-01', '2026-12-29'), 4);
});

test('giáo án thế giới: đủ buổi, bài có trong thư viện, bài nặng chỉ hiệp thường, 5/3/1 có giảm tải', () => {
  for (const [id] of NDP.FAMLIST) for (const week of [0, 1, 2, 3]) for (const pain of [[], ['shoulder', 'knee', 'lowback']]) {
    const g = NDP.build({ fam: id, lvl: NDP.FAM[id].lvl[0], body: 'avg', ph: 'bulk', week, pain, tm: { bench: 90, sq: 120, dl: 150, ohp: 55, bbr: 80 } });
    assert.equal(g.sessions.length, NDP.FAM[id].days, id); assert.equal(g.wdays.length, g.days, id);
    for (const s of g.sessions) for (const b of s.blocks) {
      for (const k of b.ex) assert.ok(LIB.has(k), `${id}: không có bài ${k}`);
      if (b.ex.some(k => NDP.HEAVY.includes(k))) assert.equal(b.tq, 'std', `${id}: ${b.ex} ${b.tq}`);
      assert.ok(b.ex.length === 1 || b.tq === 'ss', `${id}: khối nhiều bài phải là siêu hiệp`);
      assert.equal(new Set(b.ex).size, b.ex.length, `${id}: trùng bài trong khối`);
    }
  }
  const w4 = NDP.build({ fam: 'bbb', week: 3, tm: { ohp: 50 } });
  assert.ok(w4.deload && w4.sessions.every(s => !s.blocks.some(b => /10$/.test(String(b.reps)) && b.ex[0] === s.blocks[0].ex[0] && b !== s.blocks[0])), 'tuần giảm tải bỏ BBB');
  assert.match(NDP.build({ fam: 'bbb', week: 0, tm: { ohp: 50 } }).sessions[0].blocks[0].reps, /85% \(42,5 kg\) × 5\+/);
  const sl = w => NDP.build({ fam: 'sl5', cutWeek: w }).sessions.map(s => s.short).join('');
  assert.equal(sl(0), 'ABA'); assert.equal(sl(1), 'BAB');
});

test('đau theo vùng: bỏ hết bài gây đau, không trùng bài trong khối, ghi chú bài gốc', () => {
  for (const area of Object.keys(NDP.PAIN)) for (const days of [3, 4, 5, 6]) {
    const g = NDP.build({ lvl: 'adv', body: 'avg', ph: 'bulk', days, pain: [area] });
    const bad = Object.keys(NDP.PAIN[area].avoid);
    for (const s of g.sessions) for (const b of s.blocks) {
      for (const k of b.ex) assert.ok(!bad.includes(k), `${area}: còn ${k} ở ${s.code}`);
      assert.equal(new Set(b.ex).size, b.ex.length);
      if (b.pain) for (const [n, v] of Object.entries(b.pain)) { assert.ok(b.ex.includes(n)); assert.ok(bad.includes(v.from)); assert.ok(b.rir >= 2) }
      if (b.ex.some(k => NDP.HEAVY.includes(k))) assert.ok(['std', 'tb'].includes(b.tq));
    }
    assert.match(g.notes[0], /Đang tránh bài gây đau/);
  }
});

test('phục hồi: mức buổi nhẹ/nghỉ theo check-in; buổi nhẹ bớt hiệp, RIR cao hơn, không kỹ thuật kiệt sức', () => {
  assert.equal(NDP.readinessLevel({ sl: 8, en: 4 }, 'ok').level, 'normal');
  assert.equal(NDP.readinessLevel({ sl: 5.5 }, '').level, 'light');
  assert.equal(NDP.readinessLevel({ so: 4 }, '').level, 'light');
  assert.equal(NDP.readinessLevel({}, 'tired').level, 'light');
  assert.equal(NDP.readinessLevel({ sl: 4.5 }, '').level, 'rest');
  assert.equal(NDP.readinessLevel({}, 'bad').level, 'rest');
  const S = NDP.build({ lvl: 'adv', body: 'avg', ph: 'cut', days: 5, cutWeek: 4 }).sessions[0], L = NDP.lighten(S);
  assert.ok(L.light);
  L.blocks.forEach((b, i) => { assert.ok(['std', 'ss'].includes(b.tq)); assert.ok(b.rir >= 2); assert.ok(b.sets >= 2) });
  assert.ok(L.blocks.reduce((t, b) => t + b.sets, 0) < S.blocks.reduce((t, b) => t + b.sets, 0));
  assert.notEqual(S.blocks[0].tq, 'std', 'bản gốc không bị sửa');
});

test('split 6 buổi: đúng lịch T2–T7, mỗi nhóm cơ chính 10–16 hiệp/tuần', () => {
  const g = NDP.build({ fam: 'split6', lvl: 'int', body: 'avg', ph: 'cut' });
  assert.deepEqual(g.wdays, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(g.sessions.map(s => s.name), ['Ngực + tay sau', 'Lưng + tay trước', 'Chân + bụng (squat)', 'Vai + tay', 'Ngực + lưng', 'Chân + bụng (mông – đùi sau)']);
  const M = { chest: ['bench', 'incl', 'fly', 'dbb', 'mcp'], back: ['pull', 'bbr', 'scr', 'lpd', 'dbr'], quad: ['sq', 'lp', 'hack', 'bss', 'lext'] };
  for (const [m, ks] of Object.entries(M)) {
    const n = g.sessions.reduce((t, s) => t + s.blocks.reduce((u, b) => u + b.ex.filter(k => ks.includes(k)).length * b.sets, 0), 0);
    assert.ok(n >= 10 && n <= 16, `${m}: ${n} hiệp`);
  }
});

test('tập bù: buổi hôm qua vào hôm nay, hôm qua thành nghỉ, không mất buổi nào', () => {
  const wd = [1, 3, 5]; // T2, T4, T6
  // T2 7/12 bỏ lỡ → bù vào T3 8/12 (ngày nghỉ)
  let o = NDP.makeup(wd, {}, '2026-12-07', '2026-12-08');
  assert.equal(NDP.idxOn(wd, o, '2026-12-07'), -1);
  assert.equal(NDP.idxOn(wd, o, '2026-12-08'), 0);
  assert.equal(NDP.idxOn(wd, o, '2026-12-09'), 1);
  // T2 bỏ lỡ → bù vào T4 (đang có buổi 1): buổi 1 lùi sang T5 (nghỉ), T6 giữ buổi 2
  o = NDP.makeup(wd, {}, '2026-12-07', '2026-12-09');
  assert.deepEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'].map(k => NDP.idxOn(wd, o, k)), [-1, -1, 0, 1, 2]);
  // lịch 6 buổi: bù dồn tới CN
  const w6 = [1, 2, 3, 4, 5, 6];
  o = NDP.makeup(w6, {}, '2026-12-08', '2026-12-09');
  assert.deepEqual(['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'].map(k => NDP.idxOn(w6, o, k)), [-1, 1, 2, 3, 4, 5]);
});

test('giáo án tự xây: đăng ký, sắp theo thứ, bỏ ngày trùng/buổi rỗng, dùng được với build', () => {
  assert.equal(NDP.setCustom(null), false);
  const ok = NDP.setCustom({ n: 'Của tôi', ss: [
    { n: 'Chân', wd: 3, ex: [{ k: 'sq', s: 5, r: '5', rt: 180 }, { k: 'lp', s: 3, r: '10–12', rt: 90 }] },
    { n: 'Ngực', wd: 1, ex: [{ k: 'bench', s: 4, r: '8', rt: 120 }] },
    { n: 'Trùng thứ', wd: 1, ex: [{ k: 'pull', s: 3 }] },
    { n: 'Rỗng', wd: 5, ex: [] } ] });
  assert.equal(ok, true);
  const g = NDP.build({ fam: 'custom', lvl: 'new', body: 'avg', ph: 'bulk' });
  assert.deepEqual(g.wdays, [1, 3]);
  assert.deepEqual(g.sessions.map(s => s.name), ['Ngực', 'Chân']);
  assert.equal(g.sessions[1].blocks[0].sets, 5);
  assert.equal(g.sessions[1].blocks[0].rest, 180);
  assert.ok(!g.notes.some(n => n.includes('thường dành cho trình độ')));
  // đổi bài theo mã buổi vẫn chạy
  const h = NDP.build({ fam: 'custom', lvl: 'new', sw: { 'U1|sq': 'hack' } });
  assert.equal(h.sessions[1].blocks[0].ex[0], 'hack');
  NDP.setCustom(null); assert.equal(NDP.FAM.custom, undefined);
});
