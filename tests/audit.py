"""Kiểm tra toàn diện Nạp Đốt trong Chrome headless: mọi màn hình, 3 cỡ màn hình, sáng/tối, native giả lập & web."""
from playwright.sync_api import sync_playwright
import json, datetime, sys, os
U = 'http://localhost:8790/index.html'
OUT = '/home/claude/audit'; os.makedirs(OUT, exist_ok=True)
T = datetime.date.today()
def seed_days():
    d = {}
    for i in range(0, 25):
        k = (T - datetime.timedelta(days=i)).isoformat()
        if i % 6 == 5: continue
        e = [{'id': 'HCM001', 'g': 150, 'm': 'b'}, {'id': 'VN15066', 'g': 500, 'm': 'l'}, {'id': '05064', 'g': 150, 'm': 'd'}, {'id': 'HCM043', 'g': 100, 'm': 's'}]
        d[k] = {'e': e[: 2 + i % 3], 'x': [{'a': 0, 'min': 30}] if i % 3 == 0 else [], 'full': i % 2 == 0, 'st': 4000 + i * 300, 'sts': 's'}
        if i % 4 == 0: d[k]['wt'] = round(62 - i * 0.05, 1)
        if i % 2 == 0: d[k]['g'] = {'ex': [{'k': 'sq', 's': [[60, 8], [60, 8], [62.5, 6]]}, {'k': 'bench', 's': [[45, 10], [47.5, 8]]}], 'min': None, 'met': None}
    return d
PROF = {'sex': 'm', 'age': 31, 'h': 170, 'w': 62, 'pal': 1.375, 'goal': -275, 'gym': True, 'rate': -0.5, 'fat': 25, 'stepE': True, 'tw': 58}
NATIVE = """(()=>{let st={on:true},loc=true,run=false,t0=0;window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{App:{addListener(){}},
 Steps:{status:async()=>({available:true,granted:true,on:true}),read:async()=>({available:true,granted:true,on:true,days:{}}),start:async()=>({available:true,granted:true,on:true}),stop:async()=>({})},
 Track:{status:async()=>({running:run,fine:loc,meters:run?1234:0,seconds:run?600:0,steps:run?1650:0,accuracy:6,start:t0}),perms:async()=>({fine:true}),start:async()=>{run=true;t0=Date.now();return {running:true,meters:0,seconds:0,steps:0,accuracy:-1}},stop:async()=>{run=false;return {running:false,meters:1500,seconds:900,steps:2100,accuracy:5,start:t0}}},
 LocalNotifications:{checkPermissions:async()=>({display:'granted'}),requestPermissions:async()=>({display:'granted'}),schedule:async(o)=>{window.__noti=o},cancel:async()=>{}},
 GDrive:{authorize:async()=>{throw Object.assign(new Error('App chưa được đăng ký với Google (cần tạo OAuth client Android)'),{code:'10'})}},
 Filesystem:{writeFile:async()=>({uri:'file:///x.json'})},Share:{share:async()=>({})},
 Sys:{openAppSettings:async()=>{window.__netset=1}},
 Scan:{scan:async()=>({code:window.__scanCode||'8930000000002'})},
 Health:{isAvailable:async()=>({available:true,platform:'android'}),requestAuthorization:async()=>({readAuthorized:['steps','weight'],readDenied:[]}),openHealthConnectSettings:async()=>{},queryAggregated:async(o)=>{const d=new Date();d.setHours(0,0,0,0);return {samples:[{startDate:d.toISOString(),value:12345}]}},readSamples:async()=>({samples:[{startDate:new Date().toISOString(),value:61.2,unit:'kilogram'}]})}}};})()"""
AI = {'mode': 'ok', 'last': None, 'via': None}
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS'}
PLAN_REPLY = 'Chào bạn! Bạn đang thiếu đạm.\n- Thêm 1 quả trứng\n<<<PLAN {"type":"meals","meal":"d","items":[{"db":"Cơm trắng [1 chén vừa]","name":"Cơm trắng","servings":1},{"db":"Cá thu","name":"Cá thu kho","grams":120}]}>>>'
SNAP_REPLY = json.dumps({'food': True, 'items': [{'db': 'Phở bò tái [1 tô]', 'vi': 'Phở bò tái', 'en': 'beef pho', 'type': 'dish', 'grams': 600, 'grams_low': 500, 'grams_high': 700, 'count': 1, 'unit': 'tô', 'confidence': 0.8}], 'meal': 'b'})
APPMOCK = """window.addEventListener('napai',()=>{window.NapAI.generate=async(o)=>{const r=await fetch('https://mockai.test/app',{method:'POST',body:JSON.stringify(o)});const j=await r.json();if(j.err)throw new Error(j.err);return j.t}})"""
LABEL_REPLY = json.dumps({'ok': True, 'name': 'Sữa chua uống thử', 'brand': 'Hãng X', 'per': 'serv', 'unit': '1 chai', 'grams': 180, 'kcal': 130, 'p': 5, 'f': 3, 'c': 21, 'fib': None, 'sug': 18, 'na': 90})
def reply_for(text, has_img, json_mode):
    if 'bảng dinh dưỡng' in text: return LABEL_REPLY
    return 'OK' if 'một chữ' in text else SNAP_REPLY if (has_img or json_mode) else PLAN_REPLY
def app_route(route):
    if route.request.method == 'OPTIONS': return route.fulfill(status=204, headers=CORS)
    o = json.loads(route.request.post_data or '{}'); AI['last'] = o; AI['via'] = 'app'
    if AI['mode'] == 'down': return route.fulfill(status=200, content_type='application/json', headers=CORS, body=json.dumps({'err': 'Gemini của app chưa được bật (Firebase AI Logic)'}))
    t = o['msgs'][-1]['t']
    route.fulfill(status=200, content_type='application/json', headers=CORS, body=json.dumps({'t': reply_for(t, bool(o.get('img')), bool(o.get('json')))}))
def gem_route(route):
    rq = route.request
    if rq.method == 'OPTIONS': return route.fulfill(status=204, headers=CORS)
    body = json.loads(rq.post_data or '{}'); AI['last'] = body; AI['via'] = rq.url; key = rq.headers.get('x-goog-api-key', '')
    if key != 'AIzaTEST123': return route.fulfill(status=400, content_type='application/json', headers=CORS, body=json.dumps({'error': {'code': 400, 'message': 'API key not valid. Please pass a valid API key.', 'status': 'INVALID_ARGUMENT'}}))
    if AI['mode'] == 'quota': return route.fulfill(status=429, content_type='application/json', headers=CORS, body=json.dumps({'error': {'code': 429, 'message': 'Resource has been exhausted', 'status': 'RESOURCE_EXHAUSTED'}}))
    if AI['mode'] == 'allbusy' or (AI['mode'] == 'busy1' and 'gemini-3.6-flash' in rq.url): return route.fulfill(status=503, content_type='application/json', headers=CORS, body=json.dumps({'error': {'code': 503, 'message': 'This model is currently experiencing high demand.', 'status': 'UNAVAILABLE'}}))
    if 'gemini-flash-latest' in rq.url and AI['mode'] == 'nolatest': return route.fulfill(status=404, content_type='application/json', headers=CORS, body=json.dumps({'error': {'code': 404, 'message': 'models/gemini-flash-latest is not found', 'status': 'NOT_FOUND'}}))
    parts = body['contents'][-1]['parts']; t = ' '.join(p.get('text', '') for p in parts)
    out = reply_for(t, any('inline_data' in p for p in parts), bool((body.get('generationConfig') or {}).get('responseMimeType')))
    route.fulfill(status=200, content_type='application/json', headers=CORS, body=json.dumps({'candidates': [{'content': {'parts': [{'text': out}]}, 'finishReason': 'STOP'}]}))
def off_route(route):
    code = route.request.url.split('/product/')[1].split('.json')[0]
    if code == '8930000000002':
        body = {'status': 1, 'code': code, 'product': {'product_name': 'Mì Hảo Hảo tôm chua cay', 'brands': 'Acecook', 'serving_size': '1 gói (75 g)', 'serving_quantity': 75, 'nutriments': {'energy-kcal_100g': 460, 'proteins_100g': 8.5, 'fat_100g': 18.7, 'carbohydrates_100g': 64, 'sodium_100g': 1.9}}}
    else: body = {'status': 0, 'code': code, 'status_verbose': 'product not found'}
    route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(body))
issues = []
def note(where, msg):
    issues.append(f'[{where}] {msg}'); print('  ✗', where, msg)
OVF = """()=>{const W=innerWidth,bad=[];if(document.documentElement.scrollWidth>W+1)bad.push('PAGE scrollWidth '+document.documentElement.scrollWidth+'>'+W);
 for(const el of document.querySelectorAll('body *')){const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||cs.position==='fixed')continue;const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
  let p=el.parentElement,clip=false;while(p&&p!==document.body){const s=getComputedStyle(p);if(/(auto|scroll|hidden|clip)/.test(s.overflowX)){const pr=p.getBoundingClientRect();if(r.right>pr.right+1){clip=true}break}p=p.parentElement}
  if(r.right>W+1&&!clip){bad.push((el.id?'#'+el.id:el.tagName.toLowerCase()+'.'+[...el.classList].join('.'))+' right='+Math.round(r.right)+' text='+(el.textContent||'').trim().slice(0,30))}}
 return bad.slice(0,8)}"""
TXT_OVF = """()=>{const bad=[];for(const el of document.querySelectorAll('button,.btn,label,b,strong,h2,h3')){const cs=getComputedStyle(el);if(cs.display==='none'||el.offsetParent===null)continue;
 if(el.scrollWidth>el.clientWidth+2&&cs.overflow!=='visible'&&cs.textOverflow==='ellipsis')bad.push((el.id||el.className||el.tagName)+': '+el.textContent.trim().slice(0,40))}return bad.slice(0,8)}"""
def check(pg, where):
    o = pg.evaluate(OVF)
    for b in o: note(where, 'tràn ngang: ' + b)
    t = pg.evaluate(TXT_OVF)
    for b in t: note(where, 'chữ bị cắt "…": ' + b)
    br = pg.evaluate("()=>[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.getBoundingClientRect().width>0&&i.offsetParent).map(i=>i.src.slice(-40)).slice(0,5)")
    for b in br: note(where, 'ảnh hỏng: ' + b)
def run(native, vp, dark, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=2, color_scheme='dark' if dark else 'light', accept_downloads=True)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: errs.append('console.' + m.type + ': ' + m.text[:160]) if m.type == 'error' and 'googleapis' not in m.text and 'Failed to load resource' not in m.text and 'firestore' not in m.text.lower() and 'ERR_' not in m.text else None)
        pg.route('**/*.googleapis.com/**', lambda r: r.abort())
        pg.route('**/api.github.com/**', lambda r: r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body='{"tag_name":"v1.0.99"}'))
        if native: pg.add_init_script(NATIVE)
        pg.route('https://mockai.test/**', app_route)
        pg.route('**/generativelanguage.googleapis.com/**', gem_route)
        pg.route('**/world.openfoodfacts.org/**', off_route)
        pg.add_init_script("localStorage.setItem('nd-setup','1');localStorage.removeItem('nd-upd')")
        pg.goto(U); pg.wait_for_timeout(600)
        pg.evaluate("([d,p])=>{localStorage.setItem('dd-days',JSON.stringify(d));localStorage.setItem('dd-prof',JSON.stringify(p))}", [seed_days(), PROF])
        pg.reload(); pg.wait_for_timeout(1800)
        _c=pg.click
        def clk(sel,**k):
            print("    click",sel,flush=True);return _c(sel,timeout=6000,**k)
        pg.click=clk
        shot = lambda n: pg.screenshot(path=f'{OUT}/{tag}_{n}.png')
        # HOME
        check(pg, tag + ' home'); shot('home')
        # SEARCH
        for q in ['phở', 'pho bo', 'chicken breast', 'zzzzqq', 'cơm tấm sườn']:
            pg.fill('#q', q); pg.wait_for_timeout(350)
            n = pg.evaluate("document.querySelectorAll('#results .item').length")
            if q != 'zzzzqq' and n == 0: note(tag, f'tìm "{q}" không ra kết quả')
        pg.fill('#q', 'phở bò tái'); pg.wait_for_timeout(350); check(pg, tag + ' search'); shot('search')
        pg.click('#results .item >> nth=0'); pg.wait_for_timeout(500); check(pg, tag + ' label'); shot('label')
        pg.select_option('#ps', index=1) if pg.query_selector('#ps option:nth-child(2)') else None
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        # COMPARE / RANK
        pg.evaluate("location.hash='#compare'"); pg.wait_for_timeout(400); check(pg, tag + ' compare')
        pg.evaluate("location.hash='#rank'"); pg.wait_for_timeout(500); check(pg, tag + ' rank'); shot('rank')
        # DIARY
        pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(600); check(pg, tag + ' diary'); shot('diary')
        for sel in ['#coach', '#ex', '#bk']:
            pg.evaluate(f"document.querySelector('{sel}').scrollIntoView()"); pg.wait_for_timeout(150); shot('diary_' + sel[1:])
        # PAST DAY add via "+ Thêm"
        pg.evaluate("window.scrollTo(0,0)"); pg.click('#dPrev'); pg.click('#dPrev'); pg.wait_for_timeout(300)
        past = pg.evaluate("document.querySelector('#dTitle').textContent")
        before = pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('dd-days'));const k=new Date(Date.now()-2*864e5);const z=n=>String(n).padStart(2,'0');const key=k.getFullYear()+'-'+z(k.getMonth()+1)+'-'+z(k.getDate());return [key,(d[key]||{e:[]}).e.length]})()")
        pg.click('[data-addmeal="d"]'); pg.wait_for_timeout(300); pg.fill('#q', 'trứng gà'); pg.wait_for_timeout(350)
        pg.click('#results [data-qa] >> nth=0'); pg.wait_for_timeout(500)
        after = pg.evaluate(f"(JSON.parse(localStorage.getItem('dd-days'))['{before[0]}']||{{e:[]}}).e.length")
        if after != before[1] + 1: note(tag, f'thêm món từ "+ Thêm" của ngày cũ ({past}) KHÔNG vào ngày đó (trước {before[1]}, sau {after})')
        # CALENDAR
        pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(300); pg.evaluate("window.scrollTo(0,0)")
        pg.click('#dCal'); pg.wait_for_timeout(400); check(pg, tag + ' calendar'); shot('calendar')
        pg.click('[data-cm="-1"]'); pg.wait_for_timeout(200); pg.click('[data-cm="1"]'); pg.wait_for_timeout(200)
        pg.click('#calBox [data-cd] >> nth=0'); pg.wait_for_timeout(300)  # ngày đầu tháng luôn bấm được (ngày tương lai bị khoá)
        # STEPS manual
        pg.evaluate("document.querySelector('#stIn').scrollIntoView()"); pg.fill('#stIn', '9000'); pg.press('#stIn', 'Tab'); pg.wait_for_timeout(300)
        # GPS
        if native:
            pg.click('#trOpen'); pg.wait_for_timeout(300); pg.click('#trGo'); pg.wait_for_timeout(1300); shot('gps'); pg.click('#trStop'); pg.wait_for_timeout(400); check(pg, tag + ' gps')
            if pg.query_selector('#trSave'): pg.click('#trSave'); pg.wait_for_timeout(300)
        # COACH + NADO + SNAP
        pg.evaluate("window.scrollTo(0,0)"); pg.click('#dNext') if not pg.evaluate("document.querySelector('#dNext').disabled") else None
        pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(300)
        AI['mode'] = 'ok'
        if 'Kết nối Gemini' not in pg.evaluate("document.querySelector('#coAi').textContent"): note(tag, 'chưa có khoá mà nút không mời kết nối Gemini')
        pg.click('#coAsk'); pg.wait_for_timeout(300)
        if not pg.query_selector('#aiK'): note(tag, 'chưa có khoá mà không mở Kết nối Gemini'); pg.evaluate("document.querySelectorAll('.lbx').forEach(b=>b.remove())")
        else:
            check(pg, tag + ' aikey'); shot('aikey')
            if pg.query_selector('#aiAcct'): note(tag, 'chưa đăng nhập mà hiện ô lưu theo tài khoản')
            pg.fill('#aiK', 'sk-abc'); pg.click('#aiSave'); pg.wait_for_timeout(300)
            if 'OpenAI' not in pg.evaluate("document.querySelector('#aiMsg').textContent"): note(tag, 'dán khoá OpenAI không báo')
            pg.fill('#aiK', 'AIzaWRONG'); pg.click('#aiSave'); pg.wait_for_timeout(700)
            m = pg.evaluate("document.querySelector('#aiMsg').textContent")
            if 'không đúng' not in m: note(tag, 'khoá Gemini sai không báo đúng: ' + m)
            AI['mode'] = 'nolatest'
            pg.fill('#aiK', 'AIzaTEST123'); pg.click('#aiSave'); pg.wait_for_timeout(1000)
            cfg = pg.evaluate("JSON.parse(localStorage.getItem('nd-ai')||'{}')")
            if cfg.get('prov') != 'gemini' or cfg.get('auto') != 'gemini-3.6-flash' or cfg.get('acct'): note(tag, 'lưu khoá Gemini/tự chọn mô hình sai: ' + json.dumps({k: v for k, v in cfg.items() if k != 'key'}))
            AI['mode'] = 'ok'
        if not pg.query_selector('#exT'): note(tag, 'kết nối xong không mở chuyên gia'); pg.evaluate("document.querySelectorAll('.lbx').forEach(b=>b.remove())")
        else:
            pg.fill('#exT', 'Tối nay ăn gì?'); pg.click('#exGo'); pg.wait_for_timeout(900); check(pg, tag + ' chat'); shot('chat')
            if not pg.query_selector('[data-pladd]'): note(tag, 'Gemini: không hiện thẻ thực đơn')
            si = json.dumps((AI['last'] or {}).get('systemInstruction', {}), ensure_ascii=False)
            if 'Nạp Đốt' not in si: note(tag, 'thiếu system prompt chuyên gia')
            if 'DỮ LIỆU NGƯỜI DÙNG' not in json.dumps(AI['last'], ensure_ascii=False): note(tag, 'không gửi số liệu người dùng')
            pg.click('.exw .lbc'); pg.wait_for_timeout(200)
        # đăng nhập (giả lập): khoá đi theo tài khoản
        pg.evaluate("window.__aiPushed=0;window.MamSync=Object.assign(window.MamSync||{},{who:()=>'ban@vidu.vn',ai:()=>{window.__aiPushed++}})")
        pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(300); pg.click('#coAi'); pg.wait_for_timeout(300)
        if not pg.query_selector('#aiAcct'): note(tag, 'đã đăng nhập mà không có ô lưu khoá theo tài khoản')
        else:
            pg.check('#aiAcct'); pg.click('#aiSave'); pg.wait_for_timeout(800)
            cfg = pg.evaluate("JSON.parse(localStorage.getItem('nd-ai')||'{}')")
            if not cfg.get('acct') or not pg.evaluate("window.__aiPushed"): note(tag, 'không lưu khoá lên tài khoản')
            pg.click('#coAi'); pg.wait_for_timeout(300)
            if 'ban@vidu.vn' not in pg.evaluate("document.querySelector('.aiw').innerText"): note(tag, 'không hiện đang kết nối theo tài khoản')
            n0 = pg.evaluate("window.__aiPushed"); pg.click('#aiDel'); pg.wait_for_timeout(300)
            cfg = pg.evaluate("JSON.parse(localStorage.getItem('nd-ai')||'{}')")
            if cfg.get('key') or not cfg.get('unlinkU') or pg.evaluate("window.__aiPushed") <= n0: note(tag, 'ngắt kết nối không gỡ khoá khỏi tài khoản')
            pg.evaluate("localStorage.setItem('nd-ai',JSON.stringify({prov:'gemini',key:'AIzaTEST123',u:Date.now()}));window.dispatchEvent(new Event('napai-sync'))"); pg.wait_for_timeout(300)
        pg.evaluate("window.MamSync.who=()=>''")
        pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(300)
        if 'Gemini: đã kết nối' not in pg.evaluate("document.querySelector('#coAi').textContent"): note(tag, 'nút trạng thái khoá riêng sai')
        pg.evaluate("document.querySelector('#coach').scrollIntoView()")
        with pg.expect_file_chooser() as fc: pg.click('#coPick')
        fc.value.set_files('/home/claude/snap.jpg'); pg.wait_for_timeout(600)
        if not pg.query_selector('#snGo'): note(tag, 'chọn ảnh không mở hộp phân tích')
        else:
            pg.click('#snGo'); pg.wait_for_timeout(1200); check(pg, tag + ' snap'); shot('snap')
            if 'Phở' not in pg.evaluate("document.querySelector('#snOut').innerText"): note(tag, 'chụp món qua Gemini không ra kết quả: ' + pg.evaluate("document.querySelector('#snOut').innerText")[:120])
            parts = (AI['last'] or {}).get('contents', [{}])[-1].get('parts', [])
            if not any('inline_data' in p for p in parts): note(tag, 'ảnh không gửi tới Gemini')
            if ((AI['last'] or {}).get('generationConfig') or {}).get('responseMimeType') != 'application/json': note(tag, 'thiếu chế độ JSON khi chụp món')
            pg.click('.snapw .lbc'); pg.wait_for_timeout(200)
        pg.evaluate("(()=>{const c=JSON.parse(localStorage.getItem('nd-ai'));delete c.auto;localStorage.setItem('nd-ai',JSON.stringify(c))})()")
        AI['mode'] = 'busy1'; pg.click('#coAsk'); pg.wait_for_timeout(300)
        if pg.query_selector('#exT'):
            pg.fill('#exT', 'Tối nay ăn gì?'); pg.click('#exGo'); pg.wait_for_timeout(3500)
            if not pg.query_selector('[data-pladd]') and 'Chào bạn' not in pg.evaluate("document.querySelector('#exLog').innerText"): note(tag, 'Gemini 503 không tự chuyển mô hình khác')
            AI['mode'] = 'allbusy'; pg.fill('#exT', 'hỏi'); pg.click('#exGo'); pg.wait_for_timeout(5000)
            if 'quá tải' not in pg.evaluate("document.querySelector('#exLog').innerText"): note(tag, 'Gemini quá tải không báo tiếng Việt')
            pg.click('.exw .lbc'); pg.wait_for_timeout(200)
        AI['mode'] = 'quota'; pg.click('#coAsk'); pg.wait_for_timeout(300)
        if pg.query_selector('#exT'):
            pg.fill('#exT', 'hỏi'); pg.click('#exGo'); pg.wait_for_timeout(700)
            if 'hết lượt' not in pg.evaluate("document.querySelector('#exLog').innerText"): note(tag, 'khoá hết lượt không báo rõ')
            pg.click('.exw .lbc'); pg.wait_for_timeout(200)
        AI['mode'] = 'ok'
        # BACKUP card
        pg.evaluate("document.querySelector('#bk').scrollIntoView()"); pg.wait_for_timeout(200); check(pg, tag + ' backup')
        if native:
            pg.click('#gdOn'); pg.wait_for_timeout(600)
            t = pg.evaluate("document.querySelector('#bk').innerText")
            if 'mã 10' not in t or 'vn.napdot.app' not in t: note(tag, 'lỗi Google Drive không hiện rõ trên thẻ sao lưu: ' + t[:160])
            pg.evaluate("document.querySelector('#bk').scrollIntoView()"); shot('gdriveerr')
        if not native:
            with pg.expect_download() as dl: pg.click('#bkEx')
            path = dl.value.path(); o = json.load(open(path))
            if 'nd-ai' in json.dumps(o): note(tag, 'bản sao lưu chứa khoá AI')
        # GYM
        pg.evaluate("location.hash='#gym'"); pg.wait_for_timeout(500); check(pg, tag + ' gym'); shot('gym')
        pg.evaluate("document.querySelector('#gTpl').closest('details').open=true"); pg.select_option('#gTpl', index=1); pg.click('#gUseTpl'); pg.wait_for_timeout(300); check(pg, tag + ' gym2')
        nv = pg.evaluate("document.querySelectorAll('#gLib [data-vid]').length")
        if nv < 44: note(tag, f'thư viện chỉ có {nv}/44 nút video')
        if not pg.query_selector('.gx-ex [data-vid]'): note(tag, 'bài trong buổi tập không có nút video')
        pg.evaluate("document.querySelector('#gLib').open=true;document.querySelector('#gLib').closest('details.gx-dis').open=true"); pg.wait_for_timeout(200)
        pg.evaluate("document.querySelector('#gLib [data-vid]').scrollIntoView()"); check(pg, tag + ' library'); shot('library')
        pg.click('#gLib [data-vid="sq"]'); pg.wait_for_timeout(400)
        src = pg.evaluate("(document.querySelector('.vidw .ytf iframe')||{}).src||''")
        if '/embed/1oed-UmAxFs' not in src: note(tag, 'video squat không phát trong app: ' + str(src))
        check(pg, tag + ' video'); shot('video'); pg.click('.vidw .lbc'); pg.wait_for_timeout(200)
        pg.click('.gx-ex [data-vid]'); pg.wait_for_timeout(300)
        if not pg.query_selector('.vidw .ytf iframe'): note(tag, 'nút video trong buổi tập không mở')
        else: pg.click('.vidw .lbc'); pg.wait_for_timeout(200)
        pg.evaluate("document.querySelectorAll('.lbx').forEach(b=>b.remove())"); pg.click('.gx-ex .gx-th'); pg.wait_for_timeout(300)
        if not pg.query_selector('.lbx .ytc'): note(tag, 'phóng to ảnh bài tập không có video')
        pg.keyboard.press('Escape'); pg.evaluate("document.querySelectorAll('.lbx').forEach(b=>b.remove())")
        # ĐỒNG HỒ NGHỈ + GỢI Ý TĂNG TẠ (chỉ ngày hôm nay)
        pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(200)
        while not pg.evaluate("document.querySelector('#dNext').disabled"): pg.click('#dNext'); pg.wait_for_timeout(150)
        pg.evaluate("location.hash='#gym'"); pg.wait_for_timeout(400)
        if not pg.query_selector('.gx-ex'): pg.evaluate("document.querySelector('#gTpl').closest('details').open=true"); pg.select_option('#gTpl', index=1); pg.click('#gUseTpl'); pg.wait_for_timeout(300)
        if not pg.query_selector('.gx-ex .gx-sug'): note(tag, 'không có gợi ý tăng tạ cho bài đã tập trước đó')
        pg.fill('.gx-ex input[data-gs$=",0,1"]', '11'); pg.press('.gx-ex input[data-gs$=",0,1"]', 'Tab'); pg.wait_for_timeout(500)
        if not pg.query_selector('#restBar'): note(tag, 'ghi xong hiệp không tự bấm giờ nghỉ')
        else:
            t1 = pg.evaluate("document.querySelector('#restTime').textContent"); shot('rest'); check(pg, tag + ' rest')
            pg.click('#restBar [data-rest="30"]'); pg.wait_for_timeout(300)
            pg.click('#restBar [data-rest="x"]'); pg.wait_for_timeout(200)
            if pg.query_selector('#restBar'): note(tag, 'không tắt được đồng hồ nghỉ')
            if t1 not in ('3:00', '2:59', '1:30', '1:29'): note(tag, 'thời gian nghỉ lạ: ' + t1)
        # MÓN CỦA TÔI
        pg.evaluate("location.hash='#search'"); pg.wait_for_timeout(300); pg.fill('#q', ''); pg.wait_for_timeout(300)
        pg.click('#results [data-myadd]'); pg.wait_for_timeout(300)
        if not pg.query_selector('#cf_name'): note(tag, 'không mở được Tự thêm món')
        else:
            check(pg, tag + ' myfood'); shot('myfood')
            with pg.expect_file_chooser() as fc: pg.click('#cfSnap')
            fc.value.set_files('/home/claude/snap.jpg'); pg.wait_for_timeout(1200)
            if pg.evaluate("document.querySelector('#cf_kcal').value") != '130' or pg.evaluate("document.querySelector('#cf_grams').value") != '180': note(tag, 'Gemini đọc nhãn không điền form')
            pg.fill('#cf_kcal', '300'); pg.click('#cfOk'); pg.wait_for_timeout(300)
            if 'Kiểm tra lại' not in pg.evaluate("document.querySelector('#cfMsg').textContent"): note(tag, 'không cảnh báo kcal lệch với đạm/carb/béo')
            pg.fill('#cf_kcal', '130'); pg.click('#cfOk'); pg.wait_for_timeout(500)
            if 'Món bạn tự thêm' not in pg.evaluate("(document.querySelector('#sheet')||{}).innerText||''"): note(tag, 'lưu món xong không mở nhãn món')
            kc = pg.evaluate("document.querySelector('#sheet .cal strong').textContent")
            if not kc.startswith('130'): note(tag, f'món của tôi 1 chai 180 g phải ra 130 kcal: {kc}')
            pg.evaluate("document.querySelector('#sx').click()"); pg.wait_for_timeout(200)
            pg.fill('#q', 'sua chua uong thu'); pg.wait_for_timeout(500)
            if pg.evaluate("(document.querySelector('#results .item b')||{}).textContent") != 'Sữa chua uống thử': note(tag, 'tìm không ra món của tôi')
            pg.fill('#q', 'zzmonlaqq'); pg.wait_for_timeout(400)
            if not pg.query_selector('#results [data-myadd][data-myname]'): note(tag, 'không gợi ý tự thêm khi tìm không ra')
            pg.fill('#q', ''); pg.wait_for_timeout(300)
        # MÃ VẠCH
        pg.evaluate("location.hash='#search'"); pg.wait_for_timeout(300); pg.fill('#q', ''); pg.wait_for_timeout(300)
        pg.click('#qscan'); pg.wait_for_timeout(1500 if not native else 900)
        if not native:
            if not pg.query_selector('#scIn'): note(tag, 'không mở khung quét mã vạch web')
            else:
                shot('scan'); check(pg, tag + ' scan')
                pg.fill('#scIn', '8930000000002'); pg.click('#scGo'); pg.wait_for_timeout(900)
        if not pg.query_selector('#cf_bc'): note(tag, 'quét mã không mở form món')
        else:
            if pg.evaluate("document.querySelector('#cf_kcal').value") != '460' or 'Open Food Facts' not in pg.evaluate("document.querySelector('.cfw').innerText"): note(tag, 'mã vạch không điền từ Open Food Facts')
            if pg.evaluate("document.querySelector('input[name=cfper]:checked').value") != '100': note(tag, 'số liệu OFF phải theo 100 g')
            shot('barcode'); pg.click('#cfOk'); pg.wait_for_timeout(500)
            kc = pg.evaluate("(document.querySelector('#sheet .cal strong')||{}).textContent||''")
            if not kc.startswith('345'): note(tag, f'món quét: 1 gói 75 g phải ra 345 kcal, đang ra {kc}')
            pg.evaluate("document.querySelector('#sx')&&document.querySelector('#sx').click()"); pg.wait_for_timeout(200)
            pg.click('#qscan'); pg.wait_for_timeout(900)
            if not native: pg.fill('#scIn', '8930000000002'); pg.click('#scGo'); pg.wait_for_timeout(700)
            if 'Mì Hảo Hảo' not in pg.evaluate("(document.querySelector('#sheet')||{}).innerText||''"): note(tag, 'quét lại mã đã lưu không mở thẳng món')
            pg.evaluate("document.querySelector('#sx')&&document.querySelector('#sx').click()"); pg.wait_for_timeout(200)
        pg.evaluate("window.__scanCode='8930000000001'"); pg.click('#qscan'); pg.wait_for_timeout(900)
        if not native and pg.query_selector('#scIn'): pg.fill('#scIn', '8930000000001'); pg.click('#scGo'); pg.wait_for_timeout(700)
        if '8930000000001' not in pg.evaluate("(document.querySelector('.cfw')||{}).innerText||''"): note(tag, 'mã chưa có không mở form nhập kèm mã')
        pg.evaluate("document.querySelectorAll('.lbx').forEach(b=>b.remove())")
        # MẤT MẠNG
        ctx.set_offline(True); pg.wait_for_timeout(300)
        if not pg.query_selector('#netBar'): note(tag, 'mất mạng không báo')
        else:
            shot('offline')
            if native: pg.click('#netBar [data-netset]'); pg.wait_for_timeout(200)
            if native and not pg.evaluate("window.__netset"): note(tag, 'nút Cài đặt mạng không mở cài đặt app')
        ctx.set_offline(False); pg.wait_for_timeout(400)
        if pg.query_selector('#netBar'): note(tag, 'có mạng lại mà vẫn báo mất mạng')
        # DỮ LIỆU MỚI: món 3 miền + đồ đóng gói
        pg.evaluate("location.hash='#search'"); pg.wait_for_timeout(300)
        for q, want in [('bun thang', 'Bún thang'), ('cao lau', 'Cao lầu'), ('banh tam bi', 'Bánh tằm bì'), ('hao hao', 'Mì Hảo Hảo'), ('choco pie', 'Bánh Choco Pie'), ('pho de nhat', 'Phở Đệ Nhất')]:
            pg.fill('#q', q); pg.wait_for_timeout(450)
            top = pg.evaluate("[...document.querySelectorAll('#results .item b')].slice(0,5).map(b=>b.textContent).join(' | ')")
            if want not in top: note(tag, f'tìm "{q}" không ra {want}: {top[:120]}')
        pg.fill('#q', 'bun thang'); pg.wait_for_timeout(400); pg.click('#results .item >> nth=0'); pg.wait_for_timeout(400)
        lab = pg.evaluate("document.querySelector('#sheet').innerText")
        if 'công thức chuẩn' not in lab or '390' not in pg.evaluate("document.querySelector('#sheet .cal strong').textContent"): note(tag, 'nhãn bún thang thiếu nguồn hoặc sai kcal')
        pg.evaluate("document.querySelector('#sx').click()"); pg.wait_for_timeout(200)
        pg.evaluate("window.__scanCode='8934563138165'"); pg.fill('#q', ''); pg.wait_for_timeout(200); pg.click('#qscan'); pg.wait_for_timeout(900)
        if not native and pg.query_selector('#scIn'): pg.fill('#scIn', '8934563138165'); pg.click('#scGo'); pg.wait_for_timeout(700)
        if 'Hảo Hảo' not in pg.evaluate("(document.querySelector('#sheet')||{}).innerText||''"): note(tag, 'quét mã Hảo Hảo không mở món có sẵn')
        pg.evaluate("document.querySelector('#sx')&&document.querySelector('#sx').click()"); pg.evaluate("window.__scanCode=null")
        n = pg.evaluate("document.querySelectorAll('#chips .chip').length")
        if 'Món miền Bắc' not in pg.evaluate("document.querySelector('#chips').innerText"): note(tag, 'thiếu nhóm Món miền Bắc')
        # HEALTH CONNECT + VÒNG EO
        pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(400)
        if native:
            if not pg.query_selector('#hcOn'): note(tag, 'không có nút kết nối Health Connect')
            else:
                pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('dd-days'));const z=n=>String(n).padStart(2,'0'),t=new Date(),k=t.getFullYear()+'-'+z(t.getMonth()+1)+'-'+z(t.getDate());if(d[k]){delete d[k].wt;d[k].ss=4000;d[k].st=4000;d[k].sts='s'}localStorage.setItem('dd-days',JSON.stringify(d))})()")
                pg.reload(); pg.wait_for_timeout(2200); pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(300)
                pg.click('#hcOn'); pg.wait_for_timeout(900)
                r = pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('dd-days'));const k=Object.keys(d).sort().pop();return [d[k].st,d[k].sts,d[k].sh,d[k].wt,d[k].wts]})()")
                if r[:3] != [12345, 'h', 12345] or r[3] != 61.2: note(tag, 'Health Connect ghi sai: ' + json.dumps(r))
                if 'Health Connect' not in pg.evaluate("document.querySelector('.stepc').innerText"): note(tag, 'thẻ bước chân không báo nguồn Health Connect')
                pg.evaluate("document.querySelector('.stepc').scrollIntoView()"); shot('hc'); check(pg, tag + ' hc')
        pg.evaluate("window.scrollTo(0,0)")
        pg.fill('#dWc', '85'); pg.press('#dWc', 'Tab'); pg.wait_for_timeout(400)
        wi = pg.evaluate("(document.querySelector('.wcinfo')||{}).innerText||''")
        if '0,5' not in wi: note(tag, 'vòng eo không tính tỉ lệ eo/chiều cao: ' + wi)
        if 'Vòng eo' not in pg.evaluate("(document.querySelector('.prg')||{}).innerText||''"): note(tag, 'biểu đồ tiến trình thiếu vòng eo')
        # NƯỚC + CHẤT XƠ + BIỂU ĐỒ
        pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(400)
        pg.click('[data-wa="250"]'); pg.wait_for_timeout(200); pg.click('[data-wa="500"]'); pg.wait_for_timeout(200)
        if pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('dd-days'));const k=Object.keys(d).sort().pop();return d[k].wa})()") != 750: note(tag, 'nước uống lưu sai')
        if 'Chất xơ' not in pg.evaluate("document.querySelector('#dsum').textContent"): note(tag, 'tổng ngày thiếu chất xơ')  # nằm trong mục thu gọn 'Cách tính mục tiêu & đa lượng'
        nch = pg.evaluate("document.querySelectorAll('#dsum svg.chart').length")
        if nch < 2: note(tag, f'biểu đồ tiến trình thiếu ({nch}/2)')
        pg.evaluate("document.querySelector('.prg').scrollIntoView()"); pg.wait_for_timeout(200); check(pg, tag + ' progress'); shot('progress')
        pg.evaluate("document.querySelector('.wac').scrollIntoView()"); shot('water')
        # UPDATE BAR (native only)
        if native and not pg.query_selector('.updbar'): note(tag, 'không hiện thanh cập nhật khi có bản mới')
        # account panel
        pg.click('#acctBtn'); pg.wait_for_timeout(500); check(pg, tag + ' account'); shot('account')
        for e in errs: note(tag, e)
        b.close()
import os as _o
CF=[(True, (390, 844), False, 'and390'), (True, (320, 640), False, 'and320'), (True, (800, 1280), True, 'tab800dark'), (False, (390, 844), False, 'web390'), (False, (375, 667), True, 'web375dark')]
for native, vp, dark, tag in [c for c in CF if not _o.environ.get('ONLY') or c[3] in _o.environ['ONLY'].split(',')]:
    print('==', tag)
    try: run(native, vp, dark, tag)
    except Exception as ex: note(tag, 'TEST CRASH: ' + ' | '.join(l for l in str(ex).split('\n') if 'intercept' in l or 'Timeout' in l or 'waiting for' in l)[:600])
print('\nTOTAL', len(issues))
json.dump(issues, open(OUT + '/issues.json', 'w'), ensure_ascii=False, indent=1)
