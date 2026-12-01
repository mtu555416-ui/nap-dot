import json
src=json.load(open('scripts/northern_seasonal_recipes.json'))
V={f[0]:f[4] for f in json.load(open('www/vn.json'))['foods']}
def generate():
    foods=[]
    for e in src['entries']:
        ing=e['ing']; solid=sum(w for c,w in ing if c!='water'); mass=sum(w for c,w in ing)
        vec=[]
        for i in range(36):
            total=0; missing=0
            for c,w in ing:
                if c=='water': continue
                x=V[c][i]
                if x is None: missing+=w
                else: total+=x*w/100
            vec.append(None if i>=4 and missing>solid*.15 else round(total,2))
        foods.append(dict(id=e['id'],vn=e['name'],g=e['g'],v=vec,su=f'1 phần (~{mass} g nguyên liệu)',ing=ing,note=src['note']))
    return dict(groups=src['groups'],foods=foods)
