#!/usr/bin/env python3
"""Tìm ảnh thật có giấy phép tự do (Wikimedia Commons / Wikipedia) cho thực phẩm và món ăn của Nạp Đốt.

Chạy trên GitHub Actions (máy build truy cập được Wikimedia). Kết quả:
  www/fimg/<key>.jpg        ảnh 400x300 đã cắt khung
  www/fimg/map.json         {mã thực phẩm: key ảnh}
  www/fimg/credits.json     {key: [tên file, tác giả, giấy phép, nhãn]}
  review/report.json        chi tiết cách chọn từng ảnh (để soát)
  review/sheet-XX.jpg       bảng ảnh thu nhỏ để soát bằng mắt
Chỉ nhận ảnh CC0 / Public domain / CC BY / CC BY-SA (không NC, không ND), không nhận hình vẽ SVG.
Sửa tay trong scripts/img_overrides.json: {"khái niệm": "File:Tên.jpg"} để chọn ảnh, hoặc null để bỏ ảnh.
"""
import json, re, os, sys, time, hashlib, io, unicodedata, html
import urllib.request, urllib.parse
from PIL import Image, ImageDraw, ImageFont

UA = 'NapDotApp/1.1 (https://github.com/mtu555416-ui/nap-dot; nutrition app image fetch)'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'www', 'fimg'); REV = os.path.join(ROOT, 'review')
os.makedirs(OUT, exist_ok=True); os.makedirs(REV, exist_ok=True)
OVR_PATH = os.path.join(ROOT, 'scripts', 'img_overrides.json')
OVR = json.load(open(OVR_PATH, encoding='utf-8')) if os.path.exists(OVR_PATH) else {}
PREV = {}
try: PREV = json.load(open(os.path.join(REV, 'report.json'), encoding='utf-8'))
except Exception: pass
ONLY = os.environ.get('ONLY', '')            # 'vn' | 'us' | '' (cả hai)
LIMIT = int(os.environ.get('LIMIT', '0') or 0)

def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=40) as r: return r.read()
        except Exception as e:
            time.sleep(2 * (i + 1))
    return None
def api(host, **p):
    p.update(format='json', formatversion='2')
    b = get(f'https://{host}/w/api.php?' + urllib.parse.urlencode(p))
    time.sleep(0.12)
    try: return json.loads(b) if b else {}
    except Exception: return {}

def strip(s): return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').replace('đ', 'd').replace('Đ', 'D').lower()
def words(s): return [w for w in re.findall(r'[\w]+', strip(s)) if len(w) > 0]
BAD = re.compile(r'logo|\bmap\b|_map\b|diagram|\bicons?\b|\bflag\b|\bchart\b|coat.of.arms|molecule|structural.formula|skeletal|nutrition.facts|\bstamp\b|poster|drawing|illustration|herbarium|botanical|\.svg$|\.gif$|distribution.map|banknote|cartoon|clipart|k.hler|medizinal|\bflora\b|plantae|\btafel\b', re.I)
OKLIC = re.compile(r'^(cc0|public domain|pd|cc[- ]by(-sa)?( \d\.\d)?( [a-z]+)?)', re.I)

def lic_ok(meta):
    l = (meta.get('LicenseShortName', {}) or {}).get('value', '')
    if re.search(r'\bnc\b|\bnd\b|non.?commercial|no.?deriv', l, re.I): return None
    if OKLIC.match(l.strip()) or 'public domain' in l.lower(): return l.strip()
    return None
def clean_artist(meta):
    a = (meta.get('Artist', {}) or {}).get('value', '')
    a = html.unescape(re.sub(r'<[^>]+>', '', a)).strip()
    a = re.sub(r'\s+', ' ', a)
    return (a or 'Không rõ tác giả')[:90]

def fileinfo(title):
    r = api('commons.wikimedia.org', action='query', titles=title, prop='imageinfo', iiprop='url|extmetadata|mime|size', iiurlwidth=520)
    for pg in r.get('query', {}).get('pages', []):
        ii = (pg.get('imageinfo') or [None])[0]
        if ii: return pg['title'], ii
    return None, None
def accept_file(title, ii):
    if not ii or BAD.search(title): return None
    if ii.get('mime') not in ('image/jpeg', 'image/png', 'image/webp', 'image/tiff'): return None
    if (ii.get('width') or 0) < 300: return None
    l = lic_ok(ii.get('extmetadata', {}))
    if not l: return None
    return {'file': title, 'thumb': ii.get('thumburl') or ii.get('url'), 'lic': l, 'artist': clean_artist(ii.get('extmetadata', {})), 'page': ii.get('descriptionurl', '')}

def wiki_exact(lang, title):
    r = api(f'{lang}.wikipedia.org', action='query', titles=title, redirects=1, prop='pageimages|pageprops', piprop='name', pilicense='free', ppprop='disambiguation')
    for pg in r.get('query', {}).get('pages', []):
        if pg.get('missing') or 'disambiguation' in (pg.get('pageprops') or {}): continue
        if pg.get('pageimage'): return pg['title'], 'File:' + pg['pageimage']
    return None, None
def wiki_search(lang, q, n=5):
    r = api(f'{lang}.wikipedia.org', action='query', generator='search', gsrsearch=q, gsrlimit=n, gsrnamespace=0, prop='pageimages|pageprops', piprop='name', pilicense='free', ppprop='disambiguation')
    pages = sorted(r.get('query', {}).get('pages', []), key=lambda p: p.get('index', 99))
    return [(p['title'], 'File:' + p['pageimage']) for p in pages if p.get('pageimage') and 'disambiguation' not in (p.get('pageprops') or {})]
def commons_search(q, n=12):
    r = api('commons.wikimedia.org', action='query', generator='search', gsrsearch=q + ' filetype:bitmap', gsrnamespace=6, gsrlimit=n, prop='imageinfo', iiprop='url|extmetadata|mime|size', iiurlwidth=520)
    pages = sorted(r.get('query', {}).get('pages', []), key=lambda p: p.get('index', 99))
    return [(p['title'], (p.get('imageinfo') or [None])[0]) for p in pages]

COOK = set(words('chiên rán kho xào luộc hấp nướng rim rang sốt chưng canh gỏi nộm cuốn om hầm quay tẩm lăn bột trộn chả nem xôi chè cháo bún phở miến mì hủ tíu bánh súp lẩu'))
def is_dish(name, kind): return kind in ('dish', 'serv') or bool(set(words(name)) & COOK)

def pick_vn(name, kind):
    N = words(name); log = []
    def wiki_ok(title):
        T = words(re.sub(r'\(.*?\)', '', title))
        return T and set(T) <= set(N) and (T == N or len(T) >= 2)
    def commons_ok(title):
        F = set(words(title.replace('File:', '').rsplit('.', 1)[0]))
        need = max(1, min(len(N), 2 if len(N) <= 3 else 3))
        hit = [w for w in N if w in F]
        dishw = [w for w in N if w in COOK]
        return len(hit) >= need and all(w in F for w in dishw)
    order = ['commons', 'wiki'] if is_dish(name, kind) else ['wiki', 'commons']
    for m in order:
        if m == 'wiki':
            t, f = wiki_exact('vi', name)
            cands = [(t, f)] if t else []
            cands += wiki_search('vi', name)
            for t, f in cands:
                if not wiki_ok(t): continue
                # với món ăn: bài wiki phải chứa đủ từ chỉ cách nấu (vd "kho"), tránh ảnh con cá sống cho món cá kho
                if is_dish(name, kind) and not (set(words(name)) & COOK) <= set(words(t)): continue
                ft, ii = fileinfo(f); a = accept_file(ft or f, ii)
                if a: a['how'] = f'viwiki:{t}'; return a
        else:
            for ft, ii in commons_search(name):
                if commons_ok(ft):
                    a = accept_file(ft, ii)
                    if a: a['how'] = 'commons-search'; return a
    return None

ANIMAL = {'Chicken': 'Chicken as food', 'Turkey': 'Turkey as food', 'Duck': 'Duck as food', 'Goose': 'Goose as food', 'Lamb': 'Lamb and mutton', 'Veal': 'Veal', 'Pork': 'Pork', 'Beef': 'Beef', 'Game meat': None, 'Quail': 'Quail eggs'}
HEADFIRST = {'Fish', 'Nuts', 'Seeds', 'Spices', 'Beverages', 'Crustaceans', 'Mollusks', 'Game meat', 'Cereals', 'Cereals ready-to-eat', 'Snacks', 'Candies', 'Fruit juice', 'Alcoholic beverage'}
def en_query(key):
    if ', ' in key:
        h, s = key.split(', ', 1)
        s = re.sub(r'\(.*?\)', '', s).strip()
        if h in HEADFIRST: return s
        return f'{s} {h.lower().rstrip("s") if h not in ("Cheese", "Milk", "Cream", "Rice", "Pasta", "Bread") else h.lower()}'
    return re.sub(r'\(.*?\)', '', key).strip()
def sing(w): return re.sub(r'(ies)$', 'y', w) if w.endswith('ies') else re.sub(r'(?<!s)s$', '', w)
def pick_en(key):
    q = en_query(key); Q = [sing(w) for w in words(q)]
    tries = []
    if key in ANIMAL and ANIMAL[key]: tries.append(ANIMAL[key])
    tries += [q, q[:1].upper() + q[1:], ' '.join(sing(w) for w in q.split())]
    for t in tries:
        tt, f = wiki_exact('en', t)
        if tt:
            ft, ii = fileinfo(f); a = accept_file(ft or f, ii)
            if a: a['how'] = f'enwiki:{tt}'; return a
    for t, f in wiki_search('en', q + ' food'):
        T = [sing(w) for w in words(re.sub(r'\(.*?\)', '', t))]
        H = sing(key.split(', ')[0].lower().split()[-1]) if ', ' in key and key.split(', ')[0] not in HEADFIRST else None
        if T and set(T) <= set(Q) | {'food', 'as', 'and'} and set(Q) & set(T) and (not H or H in T):
            ft, ii = fileinfo(f); a = accept_file(ft or f, ii)
            if a: a['how'] = f'enwiki-search:{t}'; return a
    for ft, ii in commons_search(q + ' food'):
        F = set(sing(w) for w in words(ft.replace('File:', '').rsplit('.', 1)[0]))
        if set(Q) <= F:
            a = accept_file(ft, ii)
            if a: a['how'] = 'commons-search'; return a
    return None

def pick_query(q):
    for ft, ii in commons_search(q, 15):
        if ii and BAD.search(ft) is None:
            a = accept_file(ft, ii)
            if a: a['how'] = 'override-q:' + q; return a
    return None
def is_brand(w): return bool(re.match(r"^[A-Z][A-Z&'.-]{2,}$", w))
def concepts():
    d = json.load(open(os.path.join(ROOT, 'www', 'data.json'))); v = json.load(open(os.path.join(ROOT, 'www', 'vn.json')))
    C = {}
    if ONLY in ('', 'vn'):
        for f in v['foods']:
            n = re.sub(r'\(.*?\)', '', f[1]); n = re.sub(r'\b[Ll]oại [IV]+\b', '', n); n = re.sub(r'\s+', ' ', n).strip(' ,')
            kind = 'serv' if f[6] == 2 else 'dish' if f[6] == 1 else 'ing'
            k = 'vn:' + n
            if k in C and C[k]['kind'] != kind and kind == 'serv': k += ' #phần'
            C.setdefault(k, {'lang': 'vi', 'name': n, 'kind': kind, 'ids': [], 'en': f[2] or ''})['ids'].append(f[0])
    if ONLY in ('', 'us'):
        GENERIC = {'Fish', 'Nuts', 'Seeds', 'Spices', 'Beverages', 'Cereals', 'Oil', 'Sauce', 'Soup', 'Snacks', 'Candies', 'Cheese', 'Game meat', 'Alcoholic beverage', 'Crustaceans', 'Mollusks', 'Cereals ready-to-eat', 'Salad dressing', 'Cookies', 'Crackers', 'Bread', 'Cake', 'Puddings', 'Pie', 'Frozen novelties', 'Ice creams', 'Yogurt', 'Milk', 'Cream', 'Pasta', 'Rice', 'Noodles', 'Fruit juice'}
        for f in d['foods']:
            segs = [s.strip() for s in f[1].split(',')]; h = segs[0]
            if f[2] in (2, 20, 23, 24) or h in ('Infant formula', 'Babyfood') or is_brand(h.split()[0]) or "'S" in h: continue
            k = h + (', ' + segs[1] if h in GENERIC and len(segs) > 1 else '')
            brand = h in GENERIC and len(segs) > 1 and any(is_brand(w) for w in segs[1].split())
            C.setdefault('us:' + k, {'lang': 'en', 'name': k, 'kind': 'ing', 'ids': [], 'brand': brand})['ids'].append(f[0])
    return C

def save_img(a):
    key = hashlib.sha1(a['file'].encode()).hexdigest()[:12]
    p = os.path.join(OUT, key + '.jpg')
    if not os.path.exists(p):
        b = get(a['thumb'])
        if not b: return None
        im = Image.open(io.BytesIO(b)).convert('RGB'); w, h = im.size; tr = 4 / 3
        if w / h > tr: nw = int(h * tr); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else: nh = int(w / tr); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
        im = im.resize((400, 300), Image.LANCZOS); im.save(p, 'JPEG', quality=72, optimize=True, progressive=True)
    return key

def main():
    C = concepts(); rep = {}; n = 0
    items = list(C.items())
    if LIMIT: items = items[:LIMIT]
    for ck, c in items:
        n += 1
        o = OVR.get(ck, '__none__')
        prev = PREV.get(ck)
        if o == '__none__' and c.get('brand'):
            o = {'q': 'breakfast cereal bowl milk'} if c['name'].startswith('Cereals ready-to-eat') else {'q': 'oatmeal porridge bowl'} if c['name'].startswith('Cereals,') else None
        if o == '__none__' and prev and prev.get('file') and not prev.get('override') and os.path.exists(os.path.join(OUT, prev['key'] + '.jpg')):
            rep[ck] = {**prev, 'ids': c['ids']}; continue
        if o == '__none__' and prev and prev.get('how') == 'not-found' and not os.environ.get('RETRY'):
            rep[ck] = {**prev, 'ids': c['ids']}; continue
        if o is None: rep[ck] = {'name': c['name'], 'ids': c['ids'], 'file': None, 'how': 'blocked'}; continue
        if isinstance(o, dict):
            if 'q' in o: a = pick_query(o['q'])
            elif 'wiki' in o:
                lang, t = o['wiki'].split(':', 1); tt, f = wiki_exact(lang, t); a = None
                if f:
                    ft, ii = fileinfo(f); a = accept_file(ft or f, ii)
                    if a: a['how'] = 'override-wiki:' + t
            elif o.get('en') and c.get('en'): a = pick_en(c['en']); a and a.update(how='override-en:' + a['how'])
            else: a = None
        elif o != '__none__':
            ft, ii = fileinfo(o); a = accept_file(ft or o, ii) if ii else None
            if a: a['how'] = 'override'
        else:
            a = pick_vn(c['name'], c['kind']) if c['lang'] == 'vi' else pick_en(c['name'])
        if a:
            k = save_img(a)
            rep[ck] = {'name': c['name'], 'ids': c['ids'], 'file': a['file'], 'artist': a['artist'], 'lic': a['lic'], 'how': a['how'], 'key': k, 'override': o != '__none__'} if k else {'name': c['name'], 'ids': c['ids'], 'file': None, 'how': 'download-failed'}
        else:
            rep[ck] = {'name': c['name'], 'ids': c['ids'], 'file': None, 'how': 'not-found'}
        if n % 50 == 0: print(n, '/', len(items), flush=True)
    if ONLY or LIMIT:   # giữ kết quả phần không chạy
        for k, r in PREV.items(): rep.setdefault(k, r)
    json.dump(rep, open(os.path.join(REV, 'report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    M = {}; CR = {}
    for ck, r in rep.items():
        if r.get('file') and r.get('key'):
            for i in r['ids']: M[i] = r['key']
            CR[r['key']] = [r['file'].replace('File:', ''), r['artist'], r['lic'], r['name']]
    used = set(CR)
    for f in os.listdir(OUT):
        if f.endswith('.jpg') and f[:-4] not in used: os.remove(os.path.join(OUT, f))
    json.dump(M, open(os.path.join(OUT, 'map.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(CR, open(os.path.join(OUT, 'credits.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    ok = sum(1 for r in rep.values() if r.get('file')); print(f'concepts {len(rep)} with photo {ok}; foods with photo {len(M)}')
    # bảng soát
    for f in os.listdir(REV):
        if f.startswith('sheet-'): os.remove(os.path.join(REV, f))
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
    except Exception: font = ImageFont.load_default()
    rows = [(ck, r) for ck, r in sorted(rep.items()) if r.get('file') and (os.environ.get('REVIEW') != 'override' or r.get('override'))]
    per = 48
    for si in range(0, len(rows), per):
        sh = Image.new('RGB', (8 * 200, 6 * 190), 'white'); d = ImageDraw.Draw(sh)
        for j, (ck, r) in enumerate(rows[si:si + per]):
            x, y = (j % 8) * 200, (j // 8) * 190
            try: im = Image.open(os.path.join(OUT, r['key'] + '.jpg')).resize((196, 147)); sh.paste(im, (x + 2, y + 2))
            except Exception: pass
            d.text((x + 3, y + 151), f'{si + j}. {ck}'[:30], fill='black', font=font)
            d.text((x + 3, y + 168), r['how'][:30], fill=(120, 120, 120), font=font)
        sh.save(os.path.join(REV, f'sheet-{si // per:02d}.jpg'), quality=70)
    miss = sorted(ck for ck, r in rep.items() if not r.get('file'))
    open(os.path.join(REV, 'missing.txt'), 'w', encoding='utf-8').write('\n'.join(miss))

if __name__ == '__main__': main()
