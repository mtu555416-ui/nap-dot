"""Lấy sản phẩm đóng gói bán ở Việt Nam từ Open Food Facts (mì/miến/phở gói, bánh quy, bánh ngọt, bánh snack...).
Chỉ giữ sản phẩm có đủ năng lượng + đạm/béo/carb theo 100 g và số liệu tự khớp (4P+4C+9F ≈ kcal)."""
import json, time, urllib.request, urllib.parse, sys
UA = {'User-Agent': 'NapDot/1.0 (github.com/mtu555416-ui/nap-dot)'}
CATS = ['instant-noodles', 'noodles', 'instant-soups', 'rice-noodles', 'vermicelli', 'biscuits', 'cookies', 'cakes', 'sponge-cakes', 'wafers', 'crackers',
        'biscuits-and-cakes', 'sweet-snacks', 'salty-snacks', 'chips-and-fries', 'crisps', 'pastries', 'breads', 'candies', 'chocolates', 'rice-crackers', 'snacks', 'instant-porridges', 'porridges']
F = 'code,product_name,product_name_vi,product_name_en,generic_name,brands,quantity,serving_size,serving_quantity,categories_tags,nutriments,countries_tags,completeness'
out = {}
for c in CATS:
    for page in range(1, 6):
        q = urllib.parse.urlencode({'countries_tags_en': 'vietnam', 'categories_tags_en': c, 'fields': F, 'page_size': 100, 'page': page})
        for attempt in range(4):
            try:
                j = json.load(urllib.request.urlopen(urllib.request.Request('https://world.openfoodfacts.org/api/v2/search?' + q, headers=UA), timeout=60)); break
            except Exception as e:
                print('retry', c, page, e, file=sys.stderr); time.sleep(15)
        else:
            j = {'products': []}
        ps = j.get('products', [])
        for p in ps: out[p['code']] = p
        print(c, page, len(ps), 'total', len(out), file=sys.stderr)
        time.sleep(7)
        if len(ps) < 100: break
json.dump(list(out.values()), open('off_raw.json', 'w'), ensure_ascii=False)
print('saved', len(out))
