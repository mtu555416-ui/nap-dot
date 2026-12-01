"""Build audited Northern recipe estimates and crosschecked packaged SKU records.

Run from repository root. Ingredient quantities are edible raw/input mass, NOT
finished dish weight. Nutrient totals are estimates, not lab analyses.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
def load(p):
    return json.loads((ROOT / p).read_text(encoding='utf-8'))

def checksum(code):
    return isinstance(code,str) and len(code) == 13 and code.isascii() and code.isdigit() and (sum(int(c)*(1 if i%2==0 else 3) for i,c in enumerate(code[:12]))+int(code[-1]))%10==0

def extend(groups, foods):
    src=load('scripts/northern_expansion.json')
    skus=load('scripts/verified_skus.json')
    V={f[0]:f[4] for f in load('www/vn.json')['foods']}
    V.update({f['id']:f['v'] for f in src['ingredients']})
    def totals(ing):
        mass=sum(w for _,w in ing)
        solid=sum(w for c,w in ing if c!='water')
        assert solid>0
        result=[]
        for i in range(36):
            total=missing=0
            for c,w in ing:
                assert w>0
                if c=='water': continue
                x=V[c][i]
                if x is None: missing+=w
                else: total+=x*w/100
            result.append(None if (i<4 and missing>0) or (i>=4 and missing>solid*.15) else round(total,2))
        assert result[0] is not None
        return result, f'1 phần (~{mass:g} g nguyên liệu trước nấu)'
    byid={f['id']:f for f in foods}
    for f in foods:
        if f['id'].startswith(('NB','NS')) and f.get('ing'):
            f['source_type']='recipe_estimate'
            f['note']=src['note']
    for c in src['corrections']:
        f=byid[c['id']]
        if c.get('name'): f['vn']=c['name']
        if c.get('ing'): f['ing']=c['ing']
        f['v'],f['su']=totals(f['ing'])
        f['note']=src['note']+' Rà soát: '+c['reason']
        f['source_type']='recipe_estimate'
        if c.get('source'): f['source']=c['source']
    offset=len(groups)
    groups.extend(src['groups'])
    for e in src['entries']:
        v,su=totals(e['ing'])
        note=src['note']+(' '+e['limit'] if e.get('limit') else '')
        f=dict(id=e['id'],vn=e['name'],g=offset+e['g'],v=v,su=su,ing=e['ing'],note=note,source_type='recipe_estimate')
        for key in ('method','region','season','aliases','source'):
            if key in e: f[key]=e[key]
        foods.append(f)
    g=len(groups); groups.append(src['ingredientGroup'])
    for i in src['ingredients']:
        foods.append({**i,'g':g,'source_type':'reference_usda'})
    g=len(groups); groups.append(skus['group'])
    def product(r):
        assert checksum(r['bc']), r['bc']
        assert len(r['per100'])==36
        factor=r['qty']/100 if r['basis']=='100ml' else 1
        v=[None if x is None else round(x*factor,2) for x in r['per100']]
        note=f"{r['brand']} · Dinh dưỡng theo hãng ({r['basis']}); mã hàng đối chiếu siêu thị, ngày {r['checked']}. Chưa kiểm tra trực tiếp bao bì; đối chiếu nếu công thức/lô thay đổi."
        if r['basis']=='100ml':
            note+=' Giá trị hiển thị tính theo cả '+str(r['qty'])+' ml, không giả định 1 ml = 1 g.'
        if r.get('note'): note+=' '+r['note']
        f=dict(id=r['id'],vn=r['vn'],brand=r['brand'],bc=r['bc'],g=g,v=v,note=note,source_type=skus['verification'],source=r['manufacturer'],barcode_source=r['retailer'],checked=r['checked'],basis=r['basis'],pack_qty=r['qty'])
        if r['basis']=='100ml': f['su']=f"1 {r['unit']} {r['qty']} ml"
        elif r.get('su'): f['su']=r['su']
        else: f['w']=r.get('w',[])
        return f
    for r in skus['records']: foods.append(product(r))
    for r in skus['patches']:
        existing=byid[r['id']]
        item=product(r); item['g']=existing['g']
        existing.update(item)
    ids=[f['id'] for f in foods]
    assert len(ids)==len(set(ids))
    codes=[f['bc'] for f in foods if f.get('bc') and f.get('source_type')==skus['verification']]
    assert len(codes)==len(set(codes))
    for code in codes:
        assert sum(f.get('bc')==code for f in foods)==1, code
