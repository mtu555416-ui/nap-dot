"""Gộp món 3 miền + đồ đóng gói + hạt, ngũ cốc, sữa bò thành www/vn2.json (app tải thêm sau vn.json)."""
import json, subprocess
subprocess.run(['python3', 'scripts/build_regional.py'], check=True, capture_output=True)
subprocess.run(['python3', 'scripts/build_packaged.py'], check=True, capture_output=True)
subprocess.run(['python3', 'scripts/build_nutsmilk.py'], check=True, capture_output=True)
R = json.load(open('scripts/regional.json')); P = json.load(open('scripts/packaged.json')); N = json.load(open('scripts/nutsmilk.json'))
groups = R['groups'] + P['groups'] + N['groups']; off = len(R['groups']); foods = []
REG = {0: 'miền Bắc', 1: 'miền Trung', 2: 'miền Nam'}
for code, name, en, g, v, rf, dish, su in R['foods']:
    foods.append({'id': code, 'vn': name, 'g': g, 'v': v, 'su': su,
                  'note': f'Món {REG[g]} · tính theo công thức chuẩn từ Bảng thành phần thực phẩm Việt Nam (Viện Dinh dưỡng) — ước tính, quán có thể khác'})
for f in P['foods']: f = dict(f); f['g'] += off; foods.append(f)
off2 = off + len(P['groups'])
for f in N['foods']: f = dict(f); f['g'] += off2; foods.append(f)
json.dump({'groups': groups, 'foods': foods}, open('www/vn2.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(groups), 'groups', len(foods), 'foods')
