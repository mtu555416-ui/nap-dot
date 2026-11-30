"""Đồ ăn nhanh của các chuỗi có mặt ở Việt Nam (KFC, McDonald's, Burger King, Popeyes, Pizza Hut, Domino's, Subway).
Số liệu: USDA SR28 — phòng thí nghiệm phân tích sản phẩm mua tại cửa hàng ở Mỹ (đủ 36 chất, /100 g).
Các chuỗi tại Việt Nam chưa công bố bảng dinh dưỡng; công thức và cỡ phần ở Việt Nam có thể khác — app ghi rõ điều này.
Tên và khẩu phần đã Việt hoá; khẩu phần lấy theo khối lượng USDA đo."""
import json
U = {f[0]: f for f in json.load(open('www/data.json'))['foods']}
GROUPS = ['Đồ ăn nhanh (chuỗi)']
# (mã USDA, tên Việt, hãng, khẩu phần [(số, đơn vị, gam)])
C = [
 ('21436', 'Gà rán Original — miếng đùi', 'KFC', [[1, 'miếng (có xương)', 135], [1, 'phần ăn được', 112]]),
 ('21434', 'Gà rán Original — miếng ức', 'KFC', [[1, 'miếng (có xương)', 212], [1, 'phần ăn được', 175]]),
 ('21435', 'Gà rán Original — miếng tỏi (đùi dưới)', 'KFC', [[1, 'miếng (có xương)', 75], [1, 'phần ăn được', 60]]),
 ('21437', 'Gà rán Original — cánh', 'KFC', [[1, 'cánh (có xương)', 60], [1, 'phần ăn được', 45]]),
 ('21440', 'Gà rán giòn cay (Extra Crispy) — miếng đùi', 'KFC', [[1, 'miếng (có xương)', 152], [1, 'phần ăn được', 125]]),
 ('21438', 'Gà rán giòn (Extra Crispy) — miếng ức', 'KFC', [[1, 'miếng (có xương)', 212], [1, 'phần ăn được', 175]]),
 ('21439', 'Gà rán giòn (Extra Crispy) — miếng tỏi', 'KFC', [[1, 'miếng (có xương)', 81], [1, 'phần ăn được', 65]]),
 ('21441', 'Gà rán giòn (Extra Crispy) — cánh', 'KFC', [[1, 'cánh (có xương)', 68], [1, 'phần ăn được', 50]]),
 ('21422', 'Gà viên (popcorn chicken)', 'KFC', [[1, 'phần vừa (~56 g, 10 viên)', 56], [1, 'phần lớn', 112]]),
 ('21421', 'Gà miếng không xương (chicken strips)', 'KFC', [[1, 'miếng', 47], [3, 'miếng', 141]]),
 ('21420', 'Salad bắp cải (coleslaw)', 'KFC', [[1, 'hộp nhỏ', 112]]),
 ('21419', 'Bánh quy bơ (biscuit)', 'KFC', [[1, 'cái', 49]]),
 ('21458', 'Gà rán — miếng đùi', 'Popeyes', [[1, 'miếng (có xương)', 138], [1, 'phần ăn được', 110]]),
 ('21456', 'Gà rán — miếng ức', 'Popeyes', [[1, 'miếng (có xương)', 194], [1, 'phần ăn được', 160]]),
 ('21457', 'Gà rán — miếng tỏi', 'Popeyes', [[1, 'miếng (có xương)', 76], [1, 'phần ăn được', 60]]),
 ('21459', 'Gà rán — cánh', 'Popeyes', [[1, 'cánh (có xương)', 57], [1, 'phần ăn được', 42]]),
 ('21417', 'Gà miếng không xương (chicken strips)', 'Popeyes', [[1, 'miếng', 54], [3, 'miếng', 162]]),
 ('21415', 'Bánh quy bơ (biscuit)', 'Popeyes', [[1, 'cái', 60]]),
 ('21237', 'Big Mac', "McDonald's", [[1, 'cái', 219]]),
 ('21228', 'Hamburger', "McDonald's", [[1, 'cái', 95]]),
 ('21233', 'Cheeseburger', "McDonald's", [[1, 'cái', 119]]),
 ('21344', 'Double Cheeseburger', "McDonald's", [[1, 'cái', 155]]),
 ('21235', 'Quarter Pounder phô mai', "McDonald's", [[1, 'cái', 199]]),
 ('21232', 'Filet-O-Fish (burger cá)', "McDonald's", [[1, 'cái', 134]]),
 ('21355', 'McChicken (burger gà)', "McDonald's", [[1, 'cái', 131]]),
 ('21309', 'Gà viên McNuggets', "McDonald's", [[4, 'miếng', 64], [6, 'miếng', 95], [10, 'miếng', 159]]),
 ('21238', 'Khoai tây chiên', "McDonald's", [[1, 'phần nhỏ', 71], [1, 'phần vừa', 117], [1, 'phần lớn', 154]]),
 ('21319', 'Bánh khoai tây chiên (hash brown)', "McDonald's", [[1, 'miếng', 53]]),
 ('21357', 'Egg McMuffin', "McDonald's", [[1, 'cái', 126]]),
 ('21324', 'Bánh táo nướng (apple pie)', "McDonald's", [[1, 'cái', 77]]),
 ('21339', 'McFlurry Oreo', "McDonald's", [[1, 'ly thường', 337], [1, 'ly lớn', 487]]),
 ('21333', 'Kem ốc quế vani', "McDonald's", [[1, 'cây', 90]]),
 ('21336', 'Kem sundae sô-cô-la nóng', "McDonald's", [[1, 'ly', 179]]),
 ('21253', 'Whopper phô mai', 'Burger King', [[1, 'cái', 316]]),
 ('21252', 'Whopper (không phô mai)', 'Burger King', [[1, 'cái', 291]]),
 ('21254', 'Double Whopper', 'Burger King', [[1, 'cái', 374]]),
 ('21250', 'Hamburger', 'Burger King', [[1, 'cái', 99]]),
 ('21259', 'Burger gà Original', 'Burger King', [[1, 'cái', 199]]),
 ('21249', 'Khoai tây chiên', 'Burger King', [[1, 'phần nhỏ', 74], [1, 'phần vừa', 117], [1, 'phần lớn', 160]]),
 ('21509', 'Hành tây chiên (onion rings)', 'Burger King', [[1, 'phần nhỏ', 91], [1, 'phần vừa', 117]]),
 ('21256', 'Gà miếng (chicken strips)', 'Burger King', [[1, 'miếng', 36], [5, 'miếng', 173]]),
 ('21141', 'Sữa lắc vani', 'Burger King', [[1, 'ly nhỏ', 298], [1, 'ly vừa', 397]]),
 ('21274', 'Pizza pepperoni đế dày vừa (12")', 'Pizza Hut', [[1, 'miếng', 96], [1, 'cả bánh (8 miếng)', 744]]),
 ('21271', 'Pizza phô mai đế dày vừa (12")', 'Pizza Hut', [[1, 'miếng', 96], [1, 'cả bánh (8 miếng)', 738]]),
 ('21272', 'Pizza phô mai đế chảo (12")', 'Pizza Hut', [[1, 'miếng', 100], [1, 'cả bánh', 728]]),
 ('21276', 'Pizza thập cẩm Super Supreme (12")', 'Pizza Hut', [[1, 'miếng', 127], [1, 'cả bánh', 1107]]),
 ('21525', 'Bánh mì que bơ tỏi phô mai', 'Pizza Hut', [[1, 'que', 43]]),
 ('21277', 'Pizza phô mai đế truyền thống (14")', "Domino's", [[1, 'miếng', 108], [1, 'cả bánh', 865]]),
 ('21280', 'Pizza pepperoni đế truyền thống (14")', "Domino's", [[1, 'miếng', 113], [1, 'cả bánh', 907]]),
 ('21282', 'Pizza thập cẩm ExtravaganZZa (14")', "Domino's", [[1, 'miếng', 151], [1, 'cả bánh', 1224]]),
 ('21211', 'Bánh mì gà nướng (sub)', 'Subway', [[1, 'cái 6 inch', 198], [1, 'cái 12 inch', 396]]),
 ('21150', 'Bánh mì gà teriyaki (sub)', 'Subway', [[1, 'cái 6 inch', 228], [1, 'cái 12 inch', 457]]),
 ('21214', 'Bánh mì cá ngừ (sub)', 'Subway', [[1, 'cái 6 inch', 237], [1, 'cái 12 inch', 474]]),
 ('21159', 'Bánh mì bò phô mai (sub)', 'Subway', [[1, 'cái 6 inch', 201], [1, 'cái 12 inch', 401]]),
]
foods = []
for i, (uid, vn, brand, w) in enumerate(C):
    u = U[uid]
    foods.append({'id': f'FF{i+1:03d}', 'vn': f'{vn} {brand}', 'brand': brand, 'g': 0, 'v': u[3], 'w': w,
                  'usda': uid, 'chain': 1,
                  'note': f'{brand} · USDA SR28 mã {uid} · số đo sản phẩm tại Mỹ, /100 g — món tại Việt Nam có thể khác công thức và cỡ phần'})
json.dump({'groups': GROUPS, 'foods': foods}, open('scripts/chains.json', 'w'), ensure_ascii=False)
print(len(foods), 'món chuỗi')
