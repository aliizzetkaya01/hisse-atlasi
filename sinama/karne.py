"""Karne: her rapor 1/3/6/12 ay sonra. Vadesi gelmeyen boş kalır."""
import json,os,bisect,statistics as st,collections
from rapor_test import yukle
SEK={'Yarı iletken & IP':'SOXX','Ekipman & malzeme':'SOXX','Donanım & otomotiv':'XLK','Yazılım & güvenlik':'IGV','İnternet & medya':'XLC','E-ticaret & seyahat':'XLY','Finansal teknoloji':'XLF','Tüketim & diğer':'XLP','Sağlık':'XLV','Savunma':'ITA','Güç & altyapı':'XLU'}
GR={'Sabit tut':'Nötr','Ağırlığı artır':'Olumlu','Ağırlığı azalt':'Temkinli'}
def ay(g,m):
    y,a,d=map(int,g.split('-'));a+=m;y+=(a-1)//12;a=(a-1)%12+1
    s=[31,29 if y%4==0 else 28,31,30,31,30,31,31,30,31,30,31][a-1];return f'{y}-{a:02d}-{min(d,s):02d}'
_={}
def F(t):
    if t not in _:d=yukle(t);_[t]=(d,[x[0] for x in d['s']]) if d else None
    return _[t]
def getiri(t,a,b):
    """a günündeki (dahil) son kapanıştan b günü veya sonrasındaki ilk kapanışa, temettü dahil."""
    f=F(t)
    if not f:return None
    d,g=f;i=bisect.bisect_right(g,a)-1;j=bisect.bisect_left(g,b)
    return None if i<0 or j>=len(g) else d['s'][j][2]/d['s'][i][2]-1
def calis():
    K={r['id']:r for r in json.load(open('dist/catalog.json'))['reports']};U={};ILK={};O=[]
    for r in json.load(open('dist/data/market-reports.json')):U.setdefault((r['ticker'],r['date']),r);ILK[r['ticker'],r['date']]=r   # ILK: aynı günün ilk sürümü
    for (t,g),r in U.items():
        k=r['kpis'];h=(k.get('target') or {}).get('value');s=(k.get('spot') or {}).get('value');v=ILK[t,g]['kpis']['outlook']['value']   # görüş sonradan değişirse karne ilk görüşü sayar
        x=dict(id=r['id'],t=t,d=g,g=GR.get(v,v),v={})
        for m in(1,3,6,12):
            b=ay(g,m);p=getiri(t,g,b)
            if p is None:continue
            o=dict(p=p)
            if r['market']!='BIST':
                o['spy']=p-getiri('SPY',g,b);e=SEK.get(K[r['id']]['sector']);y=getiri(e,g,b) if e else None
                if y is not None:o['sek']=p-y
            if h and s:o['yon']=(p>=0)==(h>=s)
            x['v'][m]=o
        O.append(x)
    Z={}
    for m in(1,3,6,12):
        Z[m]={}
        for g in('Olumlu','Nötr','Temkinli'):
            L=[x['v'][m] for x in O if x['g']==g and m in x['v'] and 'spy' in x['v'][m]]
            if L:
                e=[y['sek'] for y in L if 'sek' in y];h=[y['yon'] for y in L if 'yon' in y]
                Z[m][g]=dict(n=len(L),p=st.mean(y['p'] for y in L),spy=st.mean(y['spy'] for y in L),sek=st.mean(e) if e else None,yon=sum(h),yn=len(h))
    return O,Z
if __name__=='__main__':
    O,Z=calis();json.dump(dict(rapor=O,ozet=Z),open(os.environ['SINAMA_CIKTI']+'/karne.json','w'),ensure_ascii=False)
    for m,z in Z.items():
        for g,v in z.items():print(m,'ay',g,{k:round(x,3) if isinstance(x,float) else x for k,x in v.items()})
