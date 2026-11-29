/* Nạp Đốt — tài khoản & đồng bộ (Firebase Auth + Cloud Firestore)
   Dữ liệu chính vẫn nằm trên máy (localStorage + IndexedDB) để app chạy không cần mạng.
   Khi đã đăng nhập: mọi thay đổi được đẩy lên Firestore; khi mở app / đăng nhập: kéo về và gộp theo thời điểm sửa mới nhất.
   Cấu trúc: users/{uid}                 { prof, slots, rkn, u }
             users/{uid}/days/{yyyy-mm-dd} { d: JSON, u }
             users/{uid}/photos/{foodId}   { d: dataURL, u }                                                    */
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
  sendEmailVerification, deleteUser, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, getDocs, collection, writeBatch, deleteDoc } from 'firebase/firestore';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';

const CFG = window.NAPDOT_FIREBASE;
const PRIVACY = window.NAPDOT_PRIVACY_URL || '';
const DELETE_URL = window.NAPDOT_DELETE_URL || '';
const LS = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null } catch (e) { return null } };
const LSset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
const META = 'dd-sync-meta';          // { days:{key:{h,u}}, user:{h,u}, photos:{id:u}, last }
let meta = LS(META) || { days: {}, user: { h: '', u: 0 }, photos: {}, last: 0 };
const saveMeta = () => LSset(META, meta);
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h) };

let auth = null, db = null, user = null, status = 'off', lastErr = '';
const timers = {};
const debounce = (k, fn, ms = 1500) => { clearTimeout(timers[k]); timers[k] = setTimeout(fn, ms) };
const dot = () => { const d = document.getElementById('acctDot'); if (d) d.className = user ? (status === 'error' ? 'err' : 'on') : '' };
const setStatus = (s, e) => { status = s; lastErr = e || ''; dot(); renderPanel() };

/* ---------- local change hooks (called by the app) ---------- */
function userPayload() { return { prof: LS('dd-prof'), slots: LS('dd-slots'), rkn: LS('dd-rkn') } }
function localChange(k, v) {
  const now = Date.now();
  if (k === 'days') {
    for (const [dk, d] of Object.entries(v || {})) {
      const h = hash(JSON.stringify(d)); const m = meta.days[dk];
      if (!m || m.h !== h) { meta.days[dk] = { h, u: now, dirty: 1 } }
    }
    for (const dk of Object.keys(meta.days)) if (!(v || {})[dk] && meta.days[dk].h !== 'empty') meta.days[dk] = { h: 'empty', u: now, dirty: 1 };
    saveMeta(); debounce('days', pushDays);
  } else if (k === 'prof' || k === 'slots' || k === 'rkn') {
    const h = hash(JSON.stringify(userPayload())); if (h !== meta.user.h) { meta.user = { h, u: now, dirty: 1 }; saveMeta(); debounce('user', pushUser) }
  }
}
function localPhoto(id, url) { meta.photos[id] = { u: Date.now(), dirty: 1, del: !url }; saveMeta(); debounce('ph', pushPhotos, 800) }

/* ---------- push ---------- */
async function pushDays() {
  if (!user) return; const days = LS('dd-days') || {}; const b = writeBatch(db); let n = 0;
  for (const [dk, m] of Object.entries(meta.days)) {
    if (!m.dirty) continue;
    b.set(doc(db, 'users', user.uid, 'days', dk), { d: days[dk] ? JSON.stringify(days[dk]) : '', u: m.u }); m.dirty = 0; n++;
    if (n >= 400) break;
  }
  if (!n) return; try { setStatus('saving'); await b.commit(); meta.last = Date.now(); saveMeta(); setStatus('ok'); if (Object.values(meta.days).some(m => m.dirty)) return pushDays() } catch (e) { markDirty('days'); setStatus('error', e.code || e.message) }
}
async function pushUser() {
  if (!user || !meta.user.dirty) return;
  try { setStatus('saving'); await setDoc(doc(db, 'users', user.uid), { ...userPayload(), u: meta.user.u }); meta.user.dirty = 0; meta.last = Date.now(); saveMeta(); setStatus('ok') }
  catch (e) { setStatus('error', e.code || e.message) }
}
async function pushPhotos() {
  if (!user) return; const PH = window.__PH || new Map();
  for (const [id, m] of Object.entries(meta.photos)) {
    if (!m.dirty) continue;
    try {
      const ref = doc(db, 'users', user.uid, 'photos', id.replace(/\//g, '_'));
      if (m.del || !PH.get(id)) await deleteDoc(ref); else await setDoc(ref, { d: PH.get(id), u: m.u, id });
      m.dirty = 0; saveMeta();
    } catch (e) { setStatus('error', e.code || e.message); return }
  }
  meta.last = Date.now(); saveMeta(); setStatus('ok');
}
function markDirty(k) { if (k === 'days') for (const m of Object.values(meta.days)) m.dirty = 1; saveMeta() }

/* ---------- pull & merge (newest edit wins, per day) ---------- */
async function pull() {
  if (!user) return; setStatus('saving'); let changed = false;
  try {
    const us = await getDoc(doc(db, 'users', user.uid));
    if (us.exists()) {
      const r = us.data();
      if ((r.u || 0) > (meta.user.u || 0)) {
        if (r.prof !== undefined && r.prof !== null) LSset('dd-prof', r.prof);
        if (r.slots) LSset('dd-slots', r.slots); if (r.rkn !== undefined && r.rkn !== null) LSset('dd-rkn', r.rkn);
        meta.user = { h: hash(JSON.stringify(userPayload())), u: r.u, dirty: 0 }; changed = true;
      } else if (meta.user.h || LS('dd-prof')) meta.user.dirty = 1;
    } else if (LS('dd-prof')) { meta.user = { h: hash(JSON.stringify(userPayload())), u: Date.now(), dirty: 1 } }
    const days = LS('dd-days') || {};
    const snap = await getDocs(collection(db, 'users', user.uid, 'days'));
    const seen = new Set();
    snap.forEach(s => {
      const dk = s.id, r = s.data(); seen.add(dk); const m = meta.days[dk];
      if (!m || (r.u || 0) > (m.u || 0)) {
        if (r.d) days[dk] = JSON.parse(r.d); else delete days[dk];
        meta.days[dk] = { h: r.d ? hash(r.d) : 'empty', u: r.u || 0, dirty: 0 }; changed = true;
      } else if (m.u > (r.u || 0)) m.dirty = 1;
    });
    for (const dk of Object.keys(days)) if (!seen.has(dk)) { meta.days[dk] = { h: hash(JSON.stringify(days[dk])), u: (meta.days[dk] && meta.days[dk].u) || Date.now(), dirty: 1 } }
    LSset('dd-days', days);
    const ph = await getDocs(collection(db, 'users', user.uid, 'photos'));
    const PH = window.__PH || new Map();
    ph.forEach(s => { const r = s.data(), id = r.id || s.id, m = meta.photos[id];
      if ((!m || (r.u || 0) > (m.u || 0)) && r.d && PH.get(id) !== r.d) { window.__phPut && window.__phPut(id, r.d); meta.photos[id] = { u: r.u, dirty: 0 }; changed = true } });
    for (const id of PH.keys()) if (!meta.photos[id]) meta.photos[id] = { u: Date.now(), dirty: 1 };
    meta.last = Date.now(); saveMeta(); setStatus('ok');
    await Promise.all([pushUser(), pushDays(), pushPhotos()]);
    if (changed && !sessionStorage.getItem('napdot-reloaded')) { sessionStorage.setItem('napdot-reloaded', '1'); location.reload() }
    else sessionStorage.removeItem('napdot-reloaded');
  } catch (e) { setStatus('error', e.code || e.message) }
}

/* ---------- account panel ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ERR = { 'auth/configuration-not-found': 'Máy chủ đăng nhập chưa được bật (nhà phát triển đang thiết lập). App vẫn dùng bình thường, dữ liệu lưu trên máy.', 'auth/operation-not-allowed': 'Đăng nhập bằng email chưa được bật trên máy chủ.', 'auth/invalid-email': 'Email không hợp lệ.', 'auth/missing-password': 'Hãy nhập mật khẩu.', 'auth/weak-password': 'Mật khẩu cần ít nhất 6 ký tự.',
  'auth/email-already-in-use': 'Email này đã có tài khoản — hãy chọn Đăng nhập.', 'auth/invalid-credential': 'Sai email hoặc mật khẩu.', 'auth/wrong-password': 'Sai mật khẩu.',
  'auth/user-not-found': 'Chưa có tài khoản với email này.', 'auth/too-many-requests': 'Thử quá nhiều lần, hãy đợi ít phút.', 'auth/network-request-failed': 'Không có mạng. Dữ liệu vẫn lưu trên máy và sẽ đồng bộ khi có mạng.',
  'auth/requires-recent-login': 'Vì an toàn, hãy nhập lại mật khẩu để xác nhận.', 'permission-denied': 'Máy chủ từ chối quyền truy cập (kiểm tra luật bảo mật Firestore).', 'unavailable': 'Mất kết nối máy chủ, sẽ thử lại sau.' };
const msg = c => ERR[c] || c || '';
let panel = null, mode = 'in', note = '';
function open() { if (!panel) { panel = document.createElement('div'); panel.className = 'acx'; panel.addEventListener('click', onClick); document.body.appendChild(panel) } panel.hidden = false; renderPanel() }
function close() { if (panel) panel.hidden = true }
function renderPanel() {
  if (!panel || panel.hidden) return;
  const links = `<p class="hint" style="margin:12px 0 0">${PRIVACY ? `<a href="${esc(PRIVACY)}" target="_blank" rel="noopener">Chính sách quyền riêng tư</a>` : ''}${DELETE_URL ? ` · <a href="${esc(DELETE_URL)}" target="_blank" rel="noopener">Yêu cầu xoá dữ liệu</a>` : ''}</p>`;
  let body;
  if (!CFG) body = `<p>Chưa cấu hình máy chủ đồng bộ. App vẫn chạy đầy đủ, dữ liệu lưu trên máy này.</p>`;
  else if (!user) body = `<p class="hint" style="margin:0 0 10px">Đăng nhập để sao lưu hồ sơ, nhật ký ăn, sổ tập và ảnh món lên máy chủ, dùng chung trên nhiều điện thoại. Không đăng nhập thì app vẫn dùng bình thường, dữ liệu chỉ nằm trên máy này.</p>
    <div class="seg" style="margin-bottom:10px"><button data-m="in" class="${mode === 'in' ? 'on' : ''}">Đăng nhập</button><button data-m="up" class="${mode === 'up' ? 'on' : ''}">Tạo tài khoản</button></div>
    <label class="acf">Email<input class="sel" id="acE" type="email" autocomplete="email" inputmode="email"></label>
    <label class="acf">Mật khẩu<input class="sel" id="acP" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" minlength="6"></label>
    ${mode === 'up' ? `<label class="chk" style="font-weight:400;font-size:14px"><input type="checkbox" id="acOk"> Tôi đồng ý với chính sách quyền riêng tư và việc lưu dữ liệu ăn uống, tập luyện, cân nặng trên máy chủ để đồng bộ.</label>` : ''}
    <button class="btn" data-act="${mode}" style="width:100%;margin-top:8px">${mode === 'up' ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
    ${mode === 'in' ? '<button class="btn alt sm" data-act="reset" style="margin-top:8px">Quên mật khẩu</button>' : ''}`;
  else body = `<p style="margin:0 0 4px"><b>${esc(user.email || '')}</b>${user.emailVerified ? '' : ' <span class="hint">(chưa xác minh email)</span>'}</p>
    <p class="hint" style="margin:0 0 12px">${status === 'saving' ? 'Đang đồng bộ…' : status === 'error' ? 'Lỗi đồng bộ: ' + esc(msg(lastErr)) : meta.last ? 'Đã đồng bộ lúc ' + new Date(meta.last).toLocaleString('vi-VN') : 'Sẵn sàng'}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="sync">Đồng bộ ngay</button><button class="btn sm alt" data-act="out">Đăng xuất</button></div>
    <details style="margin-top:14px"><summary class="hint" style="cursor:pointer">Xoá tài khoản</summary>
      <p class="hint">Xoá vĩnh viễn tài khoản và toàn bộ dữ liệu trên máy chủ (hồ sơ, nhật ký, sổ tập, ảnh). Dữ liệu trên điện thoại này vẫn giữ lại. Không thể hoàn tác.</p>
      <label class="acf">Nhập mật khẩu để xác nhận<input class="sel" id="acDP" type="password" autocomplete="current-password"></label>
      <button class="btn sm" data-act="del" style="background:var(--f)">Xoá vĩnh viễn tài khoản</button></details>`;
  panel.innerHTML = `<div class="acin" role="dialog" aria-modal="true" aria-label="Tài khoản"><button class="icon acc" data-act="close" aria-label="Đóng">×</button><h3 style="margin-top:0">Tài khoản &amp; đồng bộ</h3>${body}${note ? `<p class="warn">${esc(note)}</p>` : ''}${links}</div>`;
}
async function onClick(e) {
  if (e.target === panel) return close();
  const m = e.target.closest('[data-m]'); if (m) { mode = m.dataset.m; note = ''; return renderPanel() }
  const a = e.target.closest('[data-act]'); if (!a) return; const act = a.dataset.act, v = id => (panel.querySelector('#' + id) || {}).value || '';
  try {
    if (act === 'close') return close();
    if (act === 'up') { if (!panel.querySelector('#acOk').checked) { note = 'Hãy đánh dấu đồng ý trước khi tạo tài khoản.'; return renderPanel() }
      const c = await createUserWithEmailAndPassword(auth, v('acE').trim(), v('acP')); try { await sendEmailVerification(c.user) } catch (x) {} note = 'Đã tạo tài khoản. Hãy mở email để xác minh.' }
    if (act === 'in') { await signInWithEmailAndPassword(auth, v('acE').trim(), v('acP')); note = '' }
    if (act === 'reset') { const em = v('acE').trim(); if (!em) { note = 'Nhập email trước rồi bấm Quên mật khẩu.'; return renderPanel() } await sendPasswordResetEmail(auth, em); note = 'Đã gửi email đặt lại mật khẩu (nếu email có tài khoản).' }
    if (act === 'sync') { await pull() }
    if (act === 'out') { await signOut(auth); note = 'Đã đăng xuất. Dữ liệu vẫn còn trên máy này.' }
    if (act === 'del') {
      if (!a.dataset.armed) { a.dataset.armed = '1'; a.textContent = 'Bấm lần nữa để xoá vĩnh viễn'; return }
      const pw = v('acDP'); if (!pw) { note = 'Nhập mật khẩu để xác nhận xoá.'; return renderPanel() }
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, pw));
      const uid = user.uid;
      for (const sub of ['days', 'photos']) { const s = await getDocs(collection(db, 'users', uid, sub)); let b = writeBatch(db), n = 0;
        for (const d of s.docs) { b.delete(d.ref); if (++n % 400 === 0) { await b.commit(); b = writeBatch(db) } } await b.commit() }
      await deleteDoc(doc(db, 'users', uid)); await deleteUser(user);
      meta = { days: {}, user: { h: '', u: 0 }, photos: {}, last: 0 }; saveMeta(); note = 'Đã xoá tài khoản và toàn bộ dữ liệu trên máy chủ.';
    }
  } catch (err) { note = msg(err.code) || 'Có lỗi xảy ra.' }
  renderPanel();
}

/* ---------- start ---------- */
function start() {
  const btn = document.getElementById('acctBtn'); if (btn) btn.addEventListener('click', open);
  const css = document.createElement('style');
  css.textContent = `.acx{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:50;display:flex;align-items:flex-end;justify-content:center}.acx[hidden]{display:none}
  .acin{background:var(--bg);color:var(--ink);width:100%;max-width:520px;border-radius:16px 16px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));position:relative;max-height:92vh;overflow:auto}
  .acc{position:absolute;right:12px;top:12px}.acf{display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:14px;margin-bottom:10px}.acin a{color:inherit}.acin .chk input{width:22px;height:22px;flex:none}`;
  document.head.appendChild(css);
  if (!CFG) return;
  let app;
  try {
    const { recaptchaKey, aiModel, ...fb } = CFG;
    app = initializeApp(fb);
    auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
    db = getFirestore(app);
  } catch (e) { setStatus('error', e.message); return }
  /* Gemini của app (Firebase AI Logic → Gemini Developer API, gói miễn phí): người dùng không cần khoá */
  try {
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    const MODELS = CFG.aiModel ? [CFG.aiModel] : ['gemini-flash-latest', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
    window.NapAI = {
      model: MODELS[0],
      async generate({ sys, msgs, img, json }) {
        const contents = msgs.map((m, i) => ({ role: m.r === 'u' ? 'user' : 'model', parts: i === msgs.length - 1 && img && m.r === 'u' ? [{ inlineData: { mimeType: 'image/jpeg', data: img } }, { text: m.t }] : [{ text: m.t }] }));
        const order = [window.NapAI.model, ...MODELS.filter(x => x !== window.NapAI.model)];
        let last;
        for (const name of order) {
          const model = getGenerativeModel(ai, { model: name, systemInstruction: sys, generationConfig: json ? { responseMimeType: 'application/json' } : {} });
          try { const r = await model.generateContent({ contents }); window.NapAI.model = name; return r.response.text() }
          catch (e) {
            const m = String(e && (e.code || '') + ' ' + (e.message || ''));
            if (/404|not found|NOT_FOUND/i.test(m) && !/api-not-enabled|not been used/i.test(m)) { last = e; continue }
            throw new Error(/app-check|AppCheck/i.test(m) ? 'Gemini của app bị chặn bởi App Check'
              : /api-not-enabled|not been used|SERVICE_DISABLED|403|PERMISSION/i.test(m) ? 'Gemini của app chưa được bật (Firebase AI Logic)'
              : /429|quota|RESOURCE_EXHAUSTED/i.test(m) ? 'Gemini của app đang quá tải hoặc hết lượt miễn phí hôm nay, thử lại sau.'
              : /SAFETY|blocked/i.test(m) ? 'Gemini từ chối trả lời câu này'
              : /fetch|network|Failed to/i.test(m) ? 'Không kết nối được Gemini — kiểm tra mạng' : 'Lỗi Gemini: ' + (e.message || m).slice(0, 140));
          }
        }
        throw new Error('Lỗi Gemini: không tìm thấy mô hình' + (last ? ' (' + String(last.message || '').slice(0, 80) + ')' : ''));
      }
    };
    window.dispatchEvent(new Event('napai'));
  } catch (e) {}
  onAuthStateChanged(auth, u => { user = u; dot(); renderPanel(); if (u) pull() });
  window.addEventListener('online', () => { if (user) { pushUser(); pushDays(); pushPhotos() } });
}
window.MamSync = { local: localChange, photo: localPhoto, open, pull };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
