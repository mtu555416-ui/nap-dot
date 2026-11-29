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
 Filesystem:{writeFile:async()=>({uri:'file:///x.json'})},Share:{share:async()=>({})}}};})()"""
AI = {'mode': 'ok', 'last': None, 'n': 0}
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS'}
PLAN_REPLY = 'Chào bạn! Bạn đang thiếu đạm.\n- Thêm 1 quả trứng\n<<<PLAN {"type":"meals","meal":"d","items":[{"db":"Cơm trắng [1 chén vừa]","name":"Cơm trắng","servings":1},{"db":"Cá thu","name":"Cá thu kho","grams":120}]}>>>'
SNAP_REPLY = json.dumps({'food': True, 'items': [{'db': 'Phở bò tái [1 tô]', 'vi': 'Phở bò tái', 'en': 'beef pho', 'type': 'dish', 'grams': 600, 'grams_low': 500, 'grams_high': 700, 'count': 1, 'unit': 'tô', 'confidence': 0.8}], 'meal': 'b'})
def openai_route(route):
    rq = route.request
    if rq.method == 'OPTIONS': return route.fulfill(status=204, headers=CORS)
    if rq.url.endswith('/v1/models'):
        return route.fulfill(status=200, content_type='application/json', headers=CORS, body=json.dumps({'data': [{'id': 'gpt-4o-mini'}, {'id': 'gpt-6-luna'}, {'id': 'gpt-6.2-sol'}]}))
    body = json.loads(rq.post_data or '{}'); AI['last'] = body; AI['n'] += 1
    auth = rq.headers.get('authorization', '')
    if AI['mode'] == 'quota': return route.fulfill(status=429, content_type='application/json', headers=CORS, body=json.dumps({'error': {'message': 'You exceeded your current quota', 'code': 'insufficient_quota'}}))
    if auth != 'Bearer sk-test123': return route.fulfill(status=401, content_type='application/json', headers=CORS, body=json.dumps({'error': {'message': 'Incorrect API key', 'code': 'invalid_api_key'}}))
    last = body['messages'][-1]['content']; t = last if isinstance(last, str) else ' '.join(x.get('text', '') for x in last)
    out = 'OK' if 'một chữ' in t else SNAP_REPLY if body.get('response_format') or any(isinstance(m['content'], list) for m in body['messages']) else PLAN_REPLY
    route.fulfill(status=200, content_type='application/json', headers=CORS, body=json.dumps({'choices': [{'message': {'role': 'assistant', 'content': out}, 'finish_reason': 'stop'}]}))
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
        pg.route('**/api.openai.com/**', openai_route)
        pg.add_init_script("localStorage.setItem('nd-setup','1');localStorage.removeItem('nd-upd')")
        pg.goto(U); pg.wait_for_timeout(600)
        pg.evaluate("([d,p])=>{localStorage.setItem('dd-days',JSON.stringify(d));localStorage.setItem('dd-prof',JSON.stringify(p))}", [seed_days(), PROF])
        pg.reload(); pg.wait_for_timeout(1800)
        _c=pg.click
        def clk(sel,**k):
            print('    click',sel,flush=True);return _c(sel,timeout=6000,**k)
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
        pg.click('#calBox [data-cd] >> nth=3'); pg.wait_for_timeout(300)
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
        pg.click('#coAsk'); pg.wait_for_timeout(300)
        if not pg.query_selector('#aiK'): note(tag, 'chưa có khoá mà không mở “Kết nối ChatGPT”')
        else:
            check(pg, tag + ' aikey'); shot('aikey')
            pg.fill('#aiK', 'sk-wrong'); pg.click('#aiSave'); pg.wait_for_timeout(700)
            m = pg.evaluate("document.querySelector('#aiMsg').textContent")
            if 'không đúng' not in m: note(tag, 'khoá sai không báo đúng: ' + m)
            pg.fill('#aiK', 'sk-test123'); pg.click('#aiSave'); pg.wait_for_timeout(900)
            cfg = pg.evaluate("JSON.parse(localStorage.getItem('nd-ai')||'{}')")
            if cfg.get('prov') != 'openai' or cfg.get('auto') != 'gpt-6-luna': note(tag, 'lưu cấu hình ChatGPT sai: ' + json.dumps(cfg))
            if AI['last'] and AI['last'].get('model') != 'gpt-6-luna': note(tag, 'gọi sai mô hình ' + str(AI['last'].get('model')))
        if not pg.query_selector('#exT'): note(tag, 'chuyên gia ChatGPT không mở sau khi nối'); pg.keyboard.press('Escape')
        else:
            pg.fill('#exT', 'Tối nay ăn gì?'); pg.click('#exGo'); pg.wait_for_timeout(900); check(pg, tag + ' chat'); shot('chat')
            if not pg.query_selector('[data-pladd]'): note(tag, 'ChatGPT: không hiện thẻ thực đơn')
            sm = AI['last']['messages'][0] if AI['last'] else {}
            if sm.get('role') != 'system' or 'Nạp Đốt' not in sm.get('content', ''): note(tag, 'thiếu system prompt chuyên gia')
            if 'DỮ LIỆU NGƯỜI DÙNG' not in json.dumps(AI['last'], ensure_ascii=False): note(tag, 'không gửi số liệu người dùng')
            AI['mode'] = 'quota'; pg.fill('#exT', 'xin chào'); pg.click('#exGo'); pg.wait_for_timeout(800)
            txt = pg.evaluate("document.querySelector('#exLog').innerText")
            if 'hết tiền' not in txt: note(tag, 'hết tiền OpenAI không báo rõ')
            if not pg.query_selector('#exKey'): note(tag, 'lỗi khoá/tiền → không có nút Cài đặt ChatGPT')
            AI['mode'] = 'ok'; pg.click('.exw .lbc'); pg.wait_for_timeout(200)
        # snap via ChatGPT (image + JSON)
        pg.evaluate("document.querySelector('#coach').scrollIntoView()")
        with pg.expect_file_chooser() as fc: pg.click('#coPick')
        fc.value.set_files('/home/claude/snap.jpg'); pg.wait_for_timeout(600)
        if not pg.query_selector('#snGo'): note(tag, 'chọn ảnh không mở hộp phân tích')
        else:
            pg.click('#snGo'); pg.wait_for_timeout(1200); check(pg, tag + ' snap'); shot('snap')
            if 'Phở' not in pg.evaluate("document.querySelector('#snOut').innerText"): note(tag, 'chụp món qua ChatGPT không ra kết quả: ' + pg.evaluate("document.querySelector('#snOut').innerText")[:120])
            pg.click('.snapw .lbc'); pg.wait_for_timeout(200)
        um = AI['last']['messages'][-1]['content'] if AI['last'] else ''
        if not (isinstance(um, list) and um[0].get('type') == 'image_url' and um[0]['image_url']['url'].startswith('data:image/jpeg;base64,')): note(tag, 'ảnh không gửi đúng định dạng OpenAI')
        if (AI['last'] or {}).get('response_format', {}).get('type') != 'json_object': note(tag, 'thiếu chế độ JSON khi chụp món')
        pg.evaluate("location.hash='#diary'"); pg.wait_for_timeout(300)
        if 'ChatGPT: đã nối' not in pg.evaluate("document.querySelector('#coAi').textContent"): note(tag, 'nút trạng thái ChatGPT sai')
        # BACKUP card
        pg.evaluate("document.querySelector('#bk').scrollIntoView()"); pg.wait_for_timeout(200); check(pg, tag + ' backup')
        if not native:
            with pg.expect_download() as dl: pg.click('#bkEx')
            path = dl.value.path(); o = json.load(open(path))
            if 'nd-ai' in json.dumps(o): note(tag, 'bản sao lưu chứa khoá AI')
        # GYM
        pg.evaluate("location.hash='#gym'"); pg.wait_for_timeout(500); check(pg, tag + ' gym'); shot('gym')
        pg.select_option('#gTpl', index=1); pg.click('#gUseTpl'); pg.wait_for_timeout(300); check(pg, tag + ' gym2')
        nv = pg.evaluate("document.querySelectorAll('#gLib [data-vid]').length")
        if nv < 44: note(tag, f'thư viện chỉ có {nv}/44 nút video')
        if not pg.query_selector('.exc [data-vid]'): note(tag, 'bài trong buổi tập không có nút video')
        pg.evaluate("document.querySelector('#gLib').open=true"); pg.wait_for_timeout(200)
        pg.evaluate("document.querySelector('#gLib [data-vid]').scrollIntoView()"); check(pg, tag + ' library'); shot('library')
        pg.click('#gLib [data-vid="sq"]'); pg.wait_for_timeout(400)
        href = pg.evaluate("(document.querySelector('.vidw .ytt')||{}).href")
        if href != 'https://www.youtube.com/watch?v=1oed-UmAxFs': note(tag, 'video squat sai link: ' + str(href))
        check(pg, tag + ' video'); shot('video'); pg.click('.vidw .lbc'); pg.wait_for_timeout(200)
        pg.click('.exc [data-vid]'); pg.wait_for_timeout(300)
        if not pg.query_selector('.vidw .ytt'): note(tag, 'nút video trong buổi tập không mở')
        else: pg.click('.vidw .lbc'); pg.wait_for_timeout(200)
        pg.click('.exc .pics'); pg.wait_for_timeout(300)
        if not pg.query_selector('.lbx .ytc'): note(tag, 'phóng to ảnh bài tập không có video')
        pg.keyboard.press('Escape'); pg.evaluate("document.querySelectorAll('.lbx').forEach(b=>b.remove())")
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
    except Exception as ex: note(tag, 'TEST CRASH: ' + str(ex).split('\n')[0][:200])
print('\nTOTAL', len(issues))
json.dump(issues, open(OUT + '/issues.json', 'w'), ensure_ascii=False, indent=1)
