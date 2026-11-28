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
AIMOCK = """window.__aiMode='ok';window.addEventListener('napai',()=>{const g=window.NapAI.generate;window.NapAI.generate=async(o)=>{window.__aiLast=o;const t=o.msgs[o.msgs.length-1].t;
 if(window.__aiMode==='down')throw new Error('AI của app chưa được bật trong Firebase (AI Logic)');
 if(t.includes('một chữ'))return 'OK';
 if(o.json)return JSON.stringify({food:true,items:[{db:'Phở bò tái [1 tô]',vi:'Phở bò tái',en:'beef pho',type:'dish',grams:600,grams_low:500,grams_high:700,count:1,unit:'tô',confidence:0.8},{db:'',vi:'Quẩy',en:'fried dough',grams:40,count:1,unit:'cái',confidence:0.5}],meal:'b'});
 return 'Nado đây! Bạn đang thiếu đạm.\\n- Thêm 1 quả trứng\\n<<<PLAN {"type":"meals","meal":"d","items":[{"db":"Cơm trắng [1 chén vừa]","name":"Cơm trắng","servings":1},{"db":"Cá thu","name":"Cá thu kho","grams":120}]}>>>'}})"""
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
        pg.add_init_script(AIMOCK)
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
        pg.click('#coAsk'); pg.wait_for_timeout(300)
        if not pg.query_selector('#exT'): note(tag, 'Nado không mở (thiếu AI)'); pg.keyboard.press('Escape')
        else:
            pg.fill('#exT', 'Tối nay ăn gì?'); pg.click('#exGo'); pg.wait_for_timeout(700); check(pg, tag + ' nado'); shot('nado')
            if not pg.query_selector('[data-pladd]'): note(tag, 'Nado: không hiện thẻ thực đơn')
            pg.click('.exw .lbc'); pg.wait_for_timeout(200)
        # AI down → must not dead-end
        pg.evaluate("window.__aiMode='down'"); pg.click('#coAsk'); pg.wait_for_timeout(300)
        if pg.query_selector('#exT'):
            pg.fill('#exT', 'xin chào'); pg.click('#exGo'); pg.wait_for_timeout(600)
            txt = pg.evaluate("document.querySelector('#exLog').innerText")
            if not pg.query_selector('#exKey'): note(tag, 'AI của app chưa bật → không có nút dùng khoá riêng')
            pg.click('.exw .lbc'); pg.wait_for_timeout(200)
        pg.evaluate("window.__aiMode='ok'")
        # BACKUP card
        pg.evaluate("document.querySelector('#bk').scrollIntoView()"); pg.wait_for_timeout(200); check(pg, tag + ' backup')
        if not native:
            with pg.expect_download() as dl: pg.click('#bkEx')
            path = dl.value.path(); o = json.load(open(path))
            if 'nd-ai' in json.dumps(o): note(tag, 'bản sao lưu chứa khoá AI')
        # GYM
        pg.evaluate("location.hash='#gym'"); pg.wait_for_timeout(500); check(pg, tag + ' gym'); shot('gym')
        pg.select_option('#gTpl', index=1); pg.click('#gUseTpl'); pg.wait_for_timeout(300); check(pg, tag + ' gym2')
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
