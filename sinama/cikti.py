"""Sınama çıktılarını sitenin okuduğu tek dosyaya indirir. Ham fiyat yayımlanmaz."""
import json,os,bisect,statistics as st,collections
S=os.environ['SINAMA_CIKTI'];F=os.environ.get('SINAMA_FIYAT','sinama/ham/fiyat')
g=json.load(open(S+'/gecmis.json'));r=json.load(open(S+'/rapor.json'));P=json.load(open(F+'/SPY.json'))['s'];G=[x[0] for x in P]
E=[-1+.1*i for i in range(31)]                 # hedef/sonuç − 1: −%100 … +%200, uçlar son kutuda
import gecmis as M
def hist(k):
    h=[0]*30
    for x in g['kayit']:
        if x['t'] in k:h[min(29,max(0,int((x['hata']+1)/.1)))]+=1
    return h
J={x['ticker'] for x in json.load(open('dist/data/market-reports.json'))}-{'KO'}   # KO arşive 02.01.2027'de girdi; geçmiş testi ondan önce kuruldu, orada yalnız Dow kontrolünde
for a,k in(('arsiv',J),('kontrol',set(M.DOW))):g['ozet'][a]['hist']=hist(k)
U={};ILK={}
for x in r['rapor']:U.setdefault((x['t'],x['d']),x);ILK[x['t'],x['d']]=x['g']      # U: aynı günün son revizyonu, ILK: ilk sürümün görüşü
B=collections.defaultdict(list)
for x in U.values():
    t=x['test'][4]
    if t[0]!='ölçülemez':
        f=float(t[1].split('%')[1])/100;B[(lambda v:{'Sabit tut':'Nötr'}.get(v,v))(ILK[x['t'],x['d']])].append((f,f-(P[-1][1]/P[bisect.bisect_right(G,x['d'])-1][1]-1),t[0]=='geçti'))
say=[dict(collections.Counter(x['test'][i][0] for x in U.values())) for i in range(5)]
R=lambda o:{k:R(v) for k,v in o.items()} if isinstance(o,dict) else [R(v) for v in o] if isinstance(o,list) else round(o,4) if isinstance(o,float) else o
o=dict(tarih=P[-1][0],arsiv=g['ozet']['arsiv'],kontrol=g['ozet']['kontrol'],
 rapor=[{k:x[k] for k in('id','t','ad','d','rev','dosya','g','sp','h','test')} for x in U.values()],say=say,
 gorus={k:dict(n=len(v),ort=st.mean(a[0] for a in v),fark=st.mean(a[1] for a in v),gecti=sum(a[2] for a in v)) for k,v in B.items()},risk=r['risk'])
kt=json.load(open(S+'/kart.json'));mu=json.load(open(S+'/mutasyon.json'))
for x in kt:
    x['yayin']=os.path.exists(f"dist/reports/{x['rev_id']}.pdf")
    try:f=json.load(open(f"{F}/{x['t']}.json"))
    except FileNotFoundError:x['simdi']=None;continue      # borsadan çıkan hisse: güncel fiyat yok
    x['simdi']=f['s'][-1][1]     # karttan sonra bölünme olursa cikti yeniden kurulmalı
    for _,k in [y for y in f['bol'] if y[0]>x['d']]:x['simdi']*=k
o['kart']=kt;o['mutasyon']=mu;o['karne']=json.load(open(S+'/karne.json'))['ozet']
json.dump(R(o),open('dist/data/sinama.json','w'),ensure_ascii=False,separators=(',',':'))
print(os.path.getsize('dist/data/sinama.json'),len(o['rapor']),say,R(o['gorus']))
