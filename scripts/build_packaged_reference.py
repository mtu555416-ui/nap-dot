"""Packaged-food expansion: clearly labelled non-brand-specific reference entries.
Nutrient data uses existing Vietnamese food-composition ingredients, not invented brand labels.
For a real product barcode use its own confirmed nutrition label instead."""
import json
V={f[0][2:]:f for f in json.load(open('www/vn.json'))['foods'] if f[0].startswith('VN')}
N=36
GROUPS=['Thực phẩm chế biến sẵn (tham khảo)','Đồ khô và thực phẩm đóng gói (tham khảo)']
ITEMS=[
 ('Giò lụa đóng gói (tham khảo)','07069',100,0),
 ('Giò thủ đóng gói (tham khảo)','07070',100,0),
 ('Chả quế đóng gói (tham khảo)','07065',100,0),
 ('Chả lợn đóng gói (tham khảo)','07064',100,0),
 ('Ruốc thịt lợn đóng lọ (tham khảo)','07074',30,0),
 ('Thịt bò khô đóng gói (tham khảo)','07075',30,0),
 ('Thịt trâu khô đóng gói (tham khảo)','07076',30,0),
 ('Xúc xích chế biến sẵn (tham khảo)','07077',70,0),
 ('Lạp xưởng đóng gói (tham khảo)','07071',100,0),
 ('Pate gan đóng hộp (tham khảo)','07063',50,0),
 ('Nem chua đóng gói (tham khảo)','07073',100,0),
 ('Đậu phụ đóng hộp (tham khảo)','03025',100,0),
 ('Đậu phụ nướng đóng gói (tham khảo)','03027',100,0),
 ('Miến dong khô đóng gói (tham khảo)','02015',50,1),
 ('Bánh đa nem khô (tham khảo)','01010',30,1),
 ('Bánh phở đóng gói (tham khảo bánh phở tươi)','01013',150,1),
 ('Lạc hạt đóng túi (tham khảo nguyên liệu sống)','03017',30,1),
 ('Vừng hạt đóng túi (tham khảo nguyên liệu sống)','03020',20,1),
 ('Hạt điều đóng gói (tham khảo loại chiên dầu)','03030',30,1),
 ('Hạt bí rang đóng gói (tham khảo)','03028',30,1),
 ('Đậu xanh khô đóng túi (tham khảo)','03010',50,1),
 ('Đậu đen khô đóng túi (tham khảo)','03004',50,1),
 ('Mộc nhĩ khô đóng gói (tham khảo)','04121',15,1),
 ('Nấm hương khô đóng gói (tham khảo)','04122',15,1),
 ('Măng khô đóng gói (tham khảo)','04051',50,1),
 ('Tôm khô đóng gói (tham khảo)','08053',30,1),
 ('Tép khô đóng gói (tham khảo)','08050',30,1),
 ('Mực khô đóng gói (tham khảo)','08039',50,1),
 ('Cá khô đóng gói (tham khảo)','08012',50,1),
 ('Bột sắn dây đóng gói (tham khảo)','02021',30,1),
 ('Bánh đậu xanh đóng hộp (tham khảo)','12005',50,1)
]
foods=[]
for i,(name,code,grams,g) in enumerate(ITEMS,1):
    assert code in V,(code,name)
    vec=[round(x*grams/100,2) if x is not None else None for x in V[code][4]]
    foods.append({'id':f'BG{i:03d}','vn':name,'g':g,'v':vec,'su':f'{grams} g (khối lượng tham khảo)','ing':[['VN'+code,grams]],
     'note':'Giá trị tham khảo tính từ nguyên liệu gần nhất trong Bảng thành phần thực phẩm Việt Nam. KHÔNG phải công bố dinh dưỡng của nhãn hàng; chế biến, nước, phụ gia và thành phần thật có thể khác. Khi có bao bì, ưu tiên số liệu nhà sản xuất.'})
json.dump({'groups':GROUPS,'foods':foods},open('scripts/packaged_reference.json','w'),ensure_ascii=False)
print('Packaged references',len(foods))
