"""Hạt, ngũ cốc & sữa bò — tên tiếng Việt, khẩu phần quen dùng ở Việt Nam.
(1) Hạt và ngũ cốc, sữa bò các loại: lấy nguyên véc-tơ 36 chất từ USDA SR28 (www/data.json), số liệu/100 g.
(2) Sữa bò theo hãng bán ở Việt Nam: Open Food Facts (data/off_vn_snapshot.json), chỉ giữ sản phẩm tên rõ ràng,
    số liệu tự khớp (4P + 4C + 9F ≈ kcal ±10%) và mật độ năng lượng hợp lý cho sữa (40–110 kcal/100 g).
Sữa: 100 ml ≈ 100 g (sai khác ~3%), khẩu phần hộp/bịch tính theo ml in trên bao bì."""
import json
NUT = 36
U = {f[0]: f for f in json.load(open('www/data.json'))['foods']}
OFF = {p['code']: p for p in json.load(open('data/off_vn_snapshot.json'))}
GROUPS = ['Hạt & ngũ cốc dinh dưỡng', 'Sữa bò & sữa chua', 'Sữa bò theo hãng']
NAM, MC = [1, 'nắm', 28], [1, 'muỗng canh', 10]
HOP180, HOP220, LY = [1, 'hộp 180 ml', 185], [1, 'bịch 220 ml', 227], [1, 'ly 250 ml', 258]
# (id USDA, tên Việt, khẩu phần) — khẩu phần đầu tiên là mặc định
HAT = [
 ('12061', 'Hạnh nhân (sống)', [[1, 'nắm (~23 hạt)', 28], [1, 'chén', 143]]),
 ('12063', 'Hạnh nhân rang không muối', [[1, 'nắm (~23 hạt)', 28]]),
 ('12155', 'Hạt óc chó', [[1, 'nắm (~7 quả, 14 nửa)', 28], [1, 'chén (cắt nhỏ)', 117]]),
 ('12131', 'Hạt macca (mắc ca) sống', [[1, 'nắm (~11 hạt)', 28]]),
 ('12132', 'Hạt macca rang không muối', [[1, 'nắm (~11 hạt)', 28]]),
 ('12151', 'Hạt dẻ cười sống (hồ trăn)', [[1, 'nắm (~49 hạt)', 28]]),
 ('12152', 'Hạt dẻ cười rang không muối', [[1, 'nắm (~49 hạt)', 28]]),
 ('12120', 'Hạt phỉ (hazelnut)', [[1, 'nắm (~21 hạt)', 28]]),
 ('12087', 'Hạt điều sống', [[1, 'nắm (~18 hạt)', 28]]),
 ('12085', 'Hạt điều rang không dầu, không muối', [[1, 'nắm (~18 hạt)', 28]]),
 ('12142', 'Hạt hồ đào (pecan)', [[1, 'nắm (~19 nửa hạt)', 28]]),
 ('12078', 'Hạt Brazil (hạt quả hạch Brazil)', [[1, 'nắm (~6 hạt)', 28]]),
 ('12147', 'Hạt thông', [[1, 'muỗng canh', 9], [1, 'nắm', 28]]),
 ('12096', 'Hạt dẻ rang (hạt dẻ Trùng Khánh, Trung Quốc)', [[1, 'nắm (~5 hạt)', 30], [1, 'chén', 143]]),
 ('12095', 'Hạt dẻ luộc / hấp', [[1, 'nắm (~5 hạt)', 30]]),
 ('16390', 'Đậu phộng rang không muối', [[1, 'nắm', 28]]),
 ('16398', 'Bơ đậu phộng (không muối)', [[1, 'muỗng canh', 16]]),
 ('12006', 'Hạt chia', [[1, 'muỗng canh', 12], [1, 'muỗng cà phê', 4]]),
 ('12220', 'Hạt lanh (hạt lanh nguyên)', [MC, [1, 'muỗng cà phê', 3.5]]),
 ('12012', 'Hạt gai dầu tách vỏ (hemp)', [[3, 'muỗng canh', 30]]),
 ('12037', 'Hạt hướng dương rang (nhân, không muối)', [[1, 'nắm', 28]]),
 ('12036', 'Hạt hướng dương (nhân, sống)', [[1, 'nắm', 28]]),
 ('12016', 'Hạt bí xanh rang (nhân, không muối)', [[1, 'nắm', 28]]),
 ('12014', 'Hạt bí xanh (nhân, sống)', [[1, 'nắm', 28]]),
 ('12024', 'Mè (vừng) rang', [[1, 'muỗng canh', 9]]),
 ('12013', 'Hạt sen khô', [[1, 'chén', 32]]),
 ('20038', 'Yến mạch (hạt)', [[1, 'chén', 156]]),
 ('08120', 'Yến mạch cán dẹt (khô)', [[1, 'gói / 1/2 chén', 40], [1, 'chén', 81]]),
 ('08123', 'Cháo yến mạch nấu với nước', [[1, 'chén', 234]]),
 ('20033', 'Cám yến mạch (oat bran)', [[1, 'muỗng canh', 6], [1, 'chén', 94]]),
 ('08037', 'Granola tự làm', [[1, 'chén nhỏ (1/2 chén)', 61]]),
 ('08020', 'Ngũ cốc bắp giòn (corn flakes)', [[1, 'chén', 28]]),
 ('20035', 'Hạt diêm mạch (quinoa) sống', [[1, 'chén', 170]]),
 ('20137', 'Hạt diêm mạch (quinoa) nấu chín', [[1, 'chén', 185]]),
 ('20031', 'Hạt kê sống', [[1, 'chén', 200]]),
 ('20032', 'Hạt kê nấu chín', [[1, 'chén', 174]]),
 ('20005', 'Lúa mạch (hạt bo bo) sống', [[1, 'chén', 200]]),
 ('20006', 'Lúa mạch (hạt bo bo) nấu chín', [[1, 'chén', 157]]),
 ('20008', 'Kiều mạch (tam giác mạch) hạt', [[1, 'chén', 170]]),
 ('20010', 'Kiều mạch rang, nấu chín', [[1, 'chén', 168]]),
 ('20012', 'Lúa mì xay bulgur (khô)', [[1, 'chén', 140]]),
 ('20013', 'Lúa mì xay bulgur nấu chín', [[1, 'chén', 182]]),
 ('20062', 'Lúa mạch đen (hạt)', [[1, 'chén', 169]]),
 ('20067', 'Cao lương (hạt)', [[1, 'chén', 192]]),
 ('20001', 'Hạt dền (amaranth) sống', [[1, 'chén', 193]]),
 ('20088', 'Gạo hoang (wild rice) sống', [[1, 'chén', 160]]),
 ('20089', 'Gạo hoang (wild rice) nấu chín', [[1, 'chén', 164]]),
 ('20037', 'Cơm gạo lứt (hạt dài)', [[1, 'chén', 202]]),
 ('20078', 'Mầm lúa mì', [[1, 'muỗng canh', 7], [1, 'chén', 115]]),
]
SUA = [
 ('01077', 'Sữa bò tươi nguyên kem (3,25% béo)', [HOP180, HOP220, LY]),
 ('01079', 'Sữa bò ít béo 2%', [HOP180, HOP220, LY]),
 ('01082', 'Sữa bò ít béo 1%', [HOP180, HOP220, LY]),
 ('01085', 'Sữa bò tách béo (không béo)', [HOP180, HOP220, LY]),
 ('01102', 'Sữa bò sô-cô-la nguyên kem', [HOP180, LY]),
 ('01104', 'Sữa bò sô-cô-la ít béo', [HOP180, LY]),
 ('01230', 'Sữa bơ (buttermilk) nguyên kem', [LY]),
 ('01090', 'Sữa bột nguyên kem', [[1, 'muỗng (~1/4 chén)', 32]]),
 ('01091', 'Sữa bột tách béo', [[1, 'muỗng (~1/4 chén)', 30]]),
 ('01096', 'Sữa bò cô đặc không đường (sữa evaporated)', [[1, 'muỗng canh', 16]]),
 ('01095', 'Sữa đặc có đường (sữa bò)', [[1, 'muỗng canh', 19]]),
 ('01049', 'Kem sữa pha (half & half)', [[1, 'muỗng canh', 15]]),
 ('01053', 'Kem tươi béo (whipping cream)', [[1, 'muỗng canh', 15]]),
 ('01116', 'Sữa chua không đường (sữa nguyên kem)', [[1, 'hũ 100 g', 100], [1, 'chén', 245]]),
 ('01118', 'Sữa chua không đường tách béo', [[1, 'hũ 100 g', 100]]),
 ('01293', 'Sữa chua Hy Lạp không đường (nguyên kem)', [[1, 'hũ 100 g', 100]]),
 ('01256', 'Sữa chua Hy Lạp không đường tách béo', [[1, 'hũ 170 g', 170]]),
 ('01289', 'Kefir (sữa lên men) ít béo', [LY]),
 ('01115', 'Bột whey (váng sữa ngọt, sấy khô)', [[1, 'muỗng canh', 8]]),
]
# (mã vạch, tên Việt, hãng, khẩu phần)
BR = [
 ('8934673576390', 'Sữa tươi tiệt trùng 100% không đường', 'Vinamilk', [[1, 'hộp 180 ml', 180], [1, 'ly 250 ml', 250]]),
 ('8934673503358', 'Sữa tiệt trùng có đường', 'Vinamilk', [[1, 'bịch 220 ml', 220], [1, 'hộp 180 ml', 180]]),
 ('8934673101264', 'Sữa tươi Organic Green Farm không đường', 'Vinamilk', [[1, 'hộp 180 ml', 180]]),
 ('8935217400058', 'Sữa tươi tiệt trùng nguyên chất (không đường)', 'TH true MILK', [[1, 'hộp 180 ml', 180], [1, 'ly 250 ml', 250]]),
 ('8935217400195', 'Sữa tươi tiệt trùng có đường', 'TH true MILK', [[1, 'bịch 220 ml', 220], [1, 'hộp 180 ml', 180]]),
 ('8936012061321', 'Sữa tươi tiệt trùng không đường', 'Mộc Châu Milk', [[1, 'hộp 180 ml', 180], [1, 'ly 250 ml', 250]]),
 ('8938503131957', 'Sữa tươi tiệt trùng (không đường)', 'Dalat Milk', [[1, 'hộp 220 ml', 220]]),
 ('8935049017356', 'Sữa tươi nguyên kem NutiMilk', 'Nutifood', [[1, 'ly 250 ml', 250]]),
 ('8718182063103', 'Sữa tươi nguyên kem', 'Dutch Lady', [[1, 'ly 250 ml', 250]]),
 ('8934673605823', 'Sữa chua ăn không đường', 'Vinamilk', [[1, 'hũ 100 g', 100]]),
 ('8935217413409', 'Sữa chua ăn không đường', 'TH true YOGURT', [[1, 'hũ 100 g', 100]]),
 ('8935217413508', 'Sữa chua ăn ít đường', 'TH true YOGURT', [[1, 'hũ 100 g', 100]]),
 ('8938503131971', 'Sữa chua ăn không đường', 'Dalat Milk', [[1, 'hũ 100 g', 100]]),
]
def num(x):
    try: return round(float(x), 2)
    except Exception: return None
foods, seen = [], set()
def usda(lst, pre, g, en_note):
    for i, (uid, vn, w) in enumerate(lst):
        u = U[uid]; assert uid not in seen, uid; seen.add(uid)
        foods.append({'id': f'{pre}{i+1:03d}', 'vn': vn, 'en': u[1], 'g': g, 'v': u[3], 'w': w, 'usda': uid,
                      'note': f'USDA SR28 · mã {uid} · {en_note}'})
usda(HAT, 'HN', 0, 'số liệu/100 g phần ăn được')
usda(SUA, 'SB', 1, 'số liệu/100 g (sữa nước: 100 ml ≈ 103 g)')
for i, (bc, vn, brand, w) in enumerate(BR):
    n = OFF[bc]['nutriments']
    k, p, f, c = (num(n.get(x)) for x in ('energy-kcal_100g', 'proteins_100g', 'fat_100g', 'carbohydrates_100g'))
    est = 4 * p + 4 * c + 9 * f
    assert abs(est - k) <= 0.10 * k and 40 <= k <= 110, (bc, k, est)
    v = [None] * NUT
    v[0], v[1], v[2], v[3] = k, p, f, c
    v[5], v[6] = num(n.get('sugars_100g')), num(n.get('saturated-fat_100g'))
    if n.get('sodium_100g') is not None: v[17] = round(n['sodium_100g'] * 1000)
    if n.get('calcium_100g') is not None: v[12] = round(n['calcium_100g'] * 1000)
    foods.append({'id': f'SBO{i+1:02d}', 'vn': f'{vn} {brand}', 'brand': brand, 'g': 2, 'v': v, 'w': w, 'bc': bc,
                  'note': f'{brand} · nhãn sản phẩm (Open Food Facts) · số liệu/' + ('100 g' if vn.startswith('Sữa chua') else '100 ml (≈100 g)') + ' — đối chiếu bao bì'})
json.dump({'groups': GROUPS, 'foods': foods}, open('scripts/nutsmilk.json', 'w'), ensure_ascii=False)
print(len(foods), 'foods')
