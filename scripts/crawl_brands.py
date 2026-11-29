"""Tải trang sản phẩm chính thức của các hãng (qua sitemap) để đọc bảng giá trị dinh dưỡng in trên bao bì."""
import re, os, sys, time, urllib.request, gzip, hashlib, json
UA = {'User-Agent': 'Mozilla/5.0 (compatible; NapDotBot/1.0; +https://github.com/mtu555416-ui/nap-dot)'}
DOMAINS = sys.argv[1:] or ['acecookvietnam.vn']
def get(u, t=40):
    r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t); b = r.read()
    if b[:2] == b'\x1f\x8b': b = gzip.decompress(b)
    return b.decode('utf-8', 'replace')
os.makedirs('raw', exist_ok=True); index = {}
for d in DOMAINS:
    seen, maps, urls = set(), [f'https://{d}/sitemap.xml', f'https://{d}/sitemap_index.xml', f'https://www.{d}/sitemap.xml'], []
    while maps and len(seen) < 60:
        m = maps.pop(0)
        if m in seen: continue
        seen.add(m)
        try: x = get(m)
        except Exception as e: print('no sitemap', m, e, file=sys.stderr); continue
        for loc in re.findall(r'<loc>\s*([^<\s]+)\s*</loc>', x):
            loc = loc.replace('&amp;', '&')
            if loc.endswith('.xml') or 'sitemap' in loc.split('/')[-1]: maps.append(loc)
            else: urls.append(loc)
    prod = [u for u in urls if re.search(r'/(product|san-pham|products|sp)/|product', u, re.I)]
    vi = [u for u in prod if not re.search(r'/(en|jp|ja|ko|zh)/', u)] or prod
    print(d, 'urls', len(urls), 'product', len(prod), 'vi', len(vi), file=sys.stderr)
    for u in vi[:220]:
        try: h = get(u)
        except Exception as e: print('fail', u, e, file=sys.stderr); continue
        fn = d.replace('.', '_') + '_' + hashlib.md5(u.encode()).hexdigest()[:10] + '.html'
        open('raw/' + fn, 'w').write(h); index[fn] = u; time.sleep(0.6)
json.dump(index, open('raw/index.json', 'w'), ensure_ascii=False, indent=0)
print('saved', len(index))
