"""Đồ đóng gói bán ở Việt Nam: (1) số liệu in trên trang chính thức của hãng (Acecook), (2) Open Food Facts (nhãn sản phẩm do cộng đồng chụp/nhập) — chỉ giữ sản phẩm đã kiểm tra: số liệu tự khớp (4P+4C+9F ≈ kcal ±18%) và mật độ năng lượng hợp lý với loại sản phẩm."""
import json
OFF = {p['code']: p for p in json.load(open('data/off_vn_snapshot.json'))}
NUT = 36
def vec(kcal, p, f, c, fib=None, sug=None, sat=None, na=None):
    v = [None] * NUT
    v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[17] = kcal, p, f, c, fib, sug, sat, na
    return v
foods = []
GROUPS = ['Mì, phở, miến, hủ tiếu gói', 'Bánh quy, bánh ngọt đóng gói', 'Snack & bánh gói']
# (1) Acecook — trang chính thức acecookvietnam.vn, giá trị cho 1 gói (vắt mì + gói gia vị)
AC = [
 ('Mì Hảo Hảo tôm chua cay', '1 gói 75 g', 350, 6.9, 13.0, 51.4, 1778, '8934563138165'),
 ('Mì Hảo Hảo gà vàng', '1 gói', 347, 6.7, 13.3, 50.0, 1746, None),
 ('Mì Hảo Hảo sa tế hành tím', '1 gói', 344, 7.6, 13.0, 49.2, 1568, None),
 ('Mì Hảo Hảo lẩu kim chi Hàn Quốc', '1 gói', 340, 7.1, 14.0, 46.3, 2063, None),
 ('Mì Hảo Hảo sườn heo tỏi phi', '1 gói', 336, 7.4, 12.4, 47.8, 1708, None),
 ('Mì Hảo Hảo chay rau nấm', '1 gói', 334, 7.3, 12.7, 47.7, 1561, None),
 ('Mì Hảo Hảo tôm xào chua ngọt (mì xào)', '1 gói', 361, 6.5, 14.7, 50.6, 968, None),
 ('Mì Hảo Hảo mì xào hải sản', '1 gói', 336, 7.3, 15.4, 42.1, 1159, None),
 ('Mì Hảo Hảo BIG tôm chua cay 100 g', '1 gói 100 g', 434, 8.8, 16.9, 61.7, 2320, None),
 ('Mì Đệ Nhất Mì Gia hương vị thịt bằm', '1 gói', 378, 7.1, 16.5, 50.3, None, None),
 ('Phở Đệ Nhất hương vị bò', '1 gói', 251, 5.0, 3.7, 49.4, 1625, None),
 ('Phở Đệ Nhất hương vị gà', '1 gói', 255, 5.0, 3.3, 51.2, 1420, None),
 ('Phở Đệ Nhất bò xào', '1 gói', 249, 5.2, 2.5, 51.5, 1530, None),
 ('Phở Đệ Nhất bò gân', '1 gói', 240, 5.2, 2.8, 48.6, 1350, None),
 ('Hủ tiếu Nhịp Sống Nam Vang', '1 gói', 283, 4.2, 8.3, 47.9, 1669, None),
 ('Hủ tiếu Nhịp Sống sườn heo', '1 gói', 266, 4.2, 6.3, 48.2, 1645, None),
 ('Hủ tiếu Nhịp Sống bò kho', '1 gói', 296, 4.5, 8.8, 49.7, 1673, None),
 ('Hủ tiếu Nhịp Sống chay Nam Vang', '1 gói', 278, 4.3, 6.0, 51.8, 1701, None),
 ('Hủ tiếu khô Nhịp Sống Nam Vang', '1 gói', 292, 4.6, 8.8, 48.6, 950, None),
 ('Mì SiuKay hải sản', '1 gói', 504, 9.7, 18.3, 75.0, 1588, None),
 ('Mì SiuKay bò', '1 gói', 509, 10.1, 17.3, 75.4, 1650, None),
 ('Mì SiuKay gà xốt phô mai', '1 gói', 527, 9.8, 19.0, 79.1, 1664, None),
]
for i, (n, su, k, p, f, c, na, bc) in enumerate(AC):
    foods.append({'id': f'PK{i+1:03d}', 'vn': n, 'brand': 'Acecook', 'g': 0, 'v': vec(k, p, f, c, na=na), 'su': su, 'bc': bc,
                  'note': 'Acecook Việt Nam · số liệu trên trang chính thức của hãng'})
# (2) Open Food Facts — đã chọn tay, tên tiếng Việt
PICK = [
 ('8936036026375', 'Bánh Custas Tiramisu', 'Orion', 1, 'cái'),
 ('8934680025980', 'Bánh quy giòn Crunchy Crackers', 'Kinh Đô', 1, None),
 ('7622210558244', 'Bánh quy Cosy', 'Kinh Đô', 1, None),
 ('8934609202447', 'Bánh quy Goody chips', 'Bibica', 1, None),
 ('8936036023633', 'Bánh Choco Pie', 'Orion', 1, 'cái 33 g'),
 ('8852008303407', "Bánh Koala's March vị sữa chua", 'Lotte', 1, 'hộp 37 g'),
 ('8993175532457', 'Bánh xốp Nabati phô mai', 'Richeese', 1, None),
 ('8934803043891', 'Snack Pillows nhân kem', 'Oishi', 2, 'gói'),
 ('8934803044638', 'Snack Tomati vị cà chua', 'Oishi', 2, 'gói 30 g'),
 ('8934680012652', 'Snack vị cua', 'Kinh Đô', 2, 'gói 29 g'),
 ('8936079120733', 'Đậu phộng da cá vị phô mai', 'Poca', 2, 'gói 30 g'),
 ('8936079120276', 'Snack khoai tây vị bò lúc lắc', 'Poca', 2, 'gói 30 g'),
 ('8936079120061', "Snack khoai tây Lay's vị rong biển", "Lay's", 2, 'gói 30 g'),
 ('8936079121112', "Snack khoai tây Lay's Wavy phô mai cheddar", "Lay's", 2, 'gói 56 g'),
 ('8936036029819', 'Snack bắp Masita', 'Orion', 2, None),
 ('8936036028225', 'Snack khoai tây Family Party', 'Orion', 2, None),
 ('8936036027099', "Snack khoai tây O'Star vị tự nhiên", 'Orion', 2, None),
 ('8936036021639', 'Snack khoai tây Premium', 'Orion', 2, 'gói 58 g'),
 ('8936135445183', 'Snack bắp Karamucho phô mai cay', 'Koikeya', 2, 'gói 60 g'),
 ('8886467100086', 'Snack Pringles kem chua hành', 'Pringles', 2, None),
 ('8934563102166', 'Mì Lẩu Thái tôm', 'Acecook', 0, 'gói 81 g'),
 ('8936048470036', 'Mì 3 Miền chay', 'Uniben', 0, 'gói 65 g'),
 ('8936028641104', 'Mì Volcano siêu cay', 'Paldo', 0, 'gói 118 g'),
]
def num(x):
    try: return round(float(x), 2)
    except Exception: return None
for i, (bc, name, brand, g, unit) in enumerate(PICK):
    p = OFF[bc]; n = p['nutriments']
    k = n.get('energy-kcal_100g'); k = num(k if k is not None else n['energy_100g'] / 4.184)
    na = n.get('sodium_100g'); na = round(na * 1000) if na is not None else (round(n['salt_100g'] * 393) if n.get('salt_100g') is not None else None)
    import re
    m = re.search(r'(\d+(?:[.,]\d+)?)\s*g', unit or '')
    if m: sq, lab = num(m.group(1).replace(',', '.')), unit.split(' ')[0]
    else: sq, lab = num(p.get('serving_quantity')), (unit or 'khẩu phần')
    w = [[1, lab, sq]] if sq and sq != 100 else []
    foods.append({'id': f'PO{i+1:03d}', 'vn': name, 'brand': brand, 'g': g, 'v': vec(num(k), num(n.get('proteins_100g')), num(n.get('fat_100g')), num(n.get('carbohydrates_100g')),
                  num(n.get('fiber_100g')), num(n.get('sugars_100g')), num(n.get('saturated-fat_100g')), na), 'w': w, 'bc': bc,
                  'note': f'{brand} · nhãn sản phẩm (Open Food Facts) · số liệu/100 g — đối chiếu bao bì'})
json.dump({'groups': GROUPS, 'foods': foods}, open('scripts/packaged.json', 'w'), ensure_ascii=False)
for f in foods: print(f['id'], f['vn'], f['v'][0], f.get('su') or f.get('w'))
