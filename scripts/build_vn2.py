"""Gộp món 3 miền + đồ đóng gói + hạt, ngũ cốc, sữa bò + món thường ngày + đồ ăn nhanh chuỗi thành www/vn2.json (app tải thêm sau vn.json)."""
import json, subprocess
subprocess.run(['python3', 'scripts/build_regional.py'], check=True, capture_output=True)
subprocess.run(['python3', 'scripts/build_packaged.py'], check=True, capture_output=True)
subprocess.run(['python3', 'scripts/build_nutsmilk.py'], check=True, capture_output=True)
subprocess.run(['python3', 'scripts/build_dishes.py'], check=True, capture_output=True)
subprocess.run(['python3', 'scripts/build_northern.py'], check=True, capture_output=True)
subprocess.run(['python3', 'scripts/build_packaged_reference.py'], check=True, capture_output=True)
subprocess.run(['python3', 'scripts/build_chains.py'], check=True, capture_output=True)
R = json.load(open('scripts/regional.json')); P = json.load(open('scripts/packaged.json')); N = json.load(open('scripts/nutsmilk.json'))
M = json.load(open('scripts/dishes.json')); B = json.load(open('scripts/northern.json')); C = json.load(open('scripts/chains.json'))
BG = json.load(open('scripts/packaged_reference.json'))
groups = R['groups'] + P['groups'] + N['groups'] + M['groups'] + C['groups'] + B['groups'] + BG['groups']; off = len(R['groups']); foods = []
REG = {0: 'miền Bắc', 1: 'miền Trung', 2: 'miền Nam'}
for code, name, en, g, v, rf, dish, su, ing in R['foods']:
    foods.append({'id': code, 'vn': name, 'g': g, 'v': v, 'su': su, 'ing': ing,
                  'note': f'Món {REG[g]} · tính theo công thức chuẩn từ Bảng thành phần thực phẩm Việt Nam (Viện Dinh dưỡng) — ước tính, quán có thể khác'})
for f in P['foods']: f = dict(f); f['g'] += off; foods.append(f)
off2 = off + len(P['groups'])
for f in N['foods']: f = dict(f); f['g'] += off2; foods.append(f)
off3 = off2 + len(N['groups'])
for f in M['foods']: f = dict(f); f['g'] += off3; foods.append(f)
off4 = off3 + len(M['groups'])
for f in C['foods']: f = dict(f); f['g'] += off4; foods.append(f)
off5 = off4 + len(C['groups'])
for f in B['foods']: f = dict(f); f['g'] += off5; foods.append(f)
off6 = off5 + len(B['groups'])
for f in BG['foods']: f = dict(f); f['g'] += off6; foods.append(f)
from build_northern_seasonal import generate
S=generate(); offset=len(groups); groups+=S['groups']
for f in S['foods']: f['g']+=offset; foods.append(f)
from build_northern_expansion import extend
extend(groups, foods)
ids = [f['id'] for f in foods]; assert len(ids) == len(set(ids)), 'trùng mã'
json.dump({'groups': groups, 'foods': foods}, open('www/vn2.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(groups), 'groups', len(foods), 'foods')
