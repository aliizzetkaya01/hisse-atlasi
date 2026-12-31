"""Geçmiş testi: yıl sonu kararı -> 12 ay sonrası. Kurallar PROTOKOL.md."""
import os,sys,json,bisect,random,statistics as st
from datetime import date
from concurrent.futures import ProcessPoolExecutor
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.environ.get('SINAMA_MOTOR','../hisse-atlasi-motor/engine')]
from finans import Finans,D
from engine import Company,Anchor,value_v2
from history import anchor_from_history
from methods import dcf_fcff
import sec_indir
FY=os.environ.get('SINAMA_FIYAT','sinama/ham/fiyat')
DOW='AAPL AMGN BA CAT CRM CSCO CVX DIS DOW HD HON IBM INTC JNJ KO MCD MMM MRK MSFT NKE PG UNH VZ WBA WMT'.split()
YIL=range(2021,2026);SC=('bear','base','bull');GOR=('Ağırlığı artır','Sabit tut','Ağırlığı azalt')
class Fiyat:
    def __init__(s,t):
        d=json.load(open(f'{FY}/{t}.json'));s.s=d['s'];s.g=[x[0] for x in d['s']];s.bol=d['bol'];s.temettu=d.get('temettu',True);s.para=d['para']
    def k(s,g):
        i=bisect.bisect_right(s.g,g)-1
        return i if i>=0 and (D(g)-D(s.g[i])).days<=10 else None
    def carp(s,veri):
        """Yahoo fiyatı bugünkü paya göre düzeltilmiş: verilişten sonraki bölünmeleri paya uygula."""
        c=1.0
        for g,o in s.bol:
            if g>veri:c*=o
        return c
def ceyrek(y,n=12):
    o=[]
    a,m=y,9
    while len(o)<n:
        o.append(f'{a}-{m:02d}-{30 if m in(6,9) else 31}');m-=3
        if m==0:a,m=a-1,12
    return o
def borcsuz(f,asof):
    alt=date.fromordinal(D(asof).toordinal()-400).isoformat()
    return not any(x['filed']<=asof and x['end']>=alt and x['val']>0 for t in f.f if 'Debt' in t or 'Borrow' in t or 'CommercialPaper' in t or 'Convertible' in t for x in f.f[t])
def temel(f,p,asof):
    o=f.ozet(asof);i=p.k(asof)
    if i is None or not o['pay'] or not o['gelir'] or o['gelir']<=0:return None
    while o['gelir']/o['pay']>1e4:o['pay']*=1e3      # SEC'e bin/milyon biriminde verilmiş pay sayısı
    o['fiyat']=p.s[i][1];o['i']=i;o['payd']=o['pay']*p.carp(o['pay_tarih'])
    o['nn_ok']=o['netnakit'] is not None and (o['borc_var'] or borcsuz(f,asof))
    pd=o['fiyat']*o['payd'];ev=pd-o['netnakit'] if o['nn_ok'] else None
    o['fk']=pd/o['net'] if o['net'] and o['net']>0 else None
    o['fds']=ev/o['gelir'] if ev and ev>0 else None;o['ev_pay']=ev/pd if ev else None
    return o
def dcf(o,w0=.095):
    if None in(o['cfo'],o['capex'],o['sbc'],o['buyume']) or not o['nn_ok']:return None
    c0=o['cfo']-o['capex']-o['sbc']
    if c0<=0:return None
    g0=min(.25,max(-.05,o['buyume']));v={};ts=None
    for s,(k,dw) in zip(SC,((.5 if g0>=0 else 1.3,.01),(1,0),(1.3 if g0>=0 else .5,-.01))):
        c=c0;cf=[]
        for t in range(10):
            c*=1+g0*k+(.03-g0*k)*t/9;cf.append(c)
        r=dcf_fcff(cf,w0+dw,.03,-o['netnakit'],o['payd']);v[s]=r['ps']
        if s=='base':ts=r['terminal_share']
    return v,ts
def karar(f,p,asof,w0=.095,gec=None):
    o=temel(f,p,asof)
    if not o or not o['faal'] and o['faal']!=0:return None,gec,o
    if gec is None:
        q=[temel(f,p,c) for c in ceyrek(int(asof[:4]))];gec=[x['fk'] if x else None for x in q],[x['fds'] if x else None for x in q]
        o['veri_max']=max([o['veri_son']])
    yas=(D(asof)-D(o['veri_son'])).days;A=[]
    for ad,cur,h,sc in(('pe',o['fk'],gec[0],1),('ev_sales',o['fds'],gec[1],o['ev_pay'])):
        a,_=anchor_from_history(ad,cur,h,o['fiyat'],ev_to_cap=sc or 1,source='model',data_age_days=yas)
        if a:A.append(a)
    d=dcf(o,w0)
    if d:A.append(Anchor('dcf',d[0],terminal_share=d[1],data_age_days=yas))
    c=Company(f.t,o['fiyat'],o['gelir'],o['faal']/o['gelir'],o['buyume'],profit=o['net'],as_of=asof,scenario_definition='p10p90')
    r=value_v2(c,A) if A else {}
    if not r.get('target'):return None,gec,o
    return dict(hedef=r['pw'],gorus=r['rating'],yontem=sorted(r['weights']),r=r),gec,o
def sirket(t):
    out=[]
    try:f,p=Finans(t),Fiyat(t)
    except FileNotFoundError:return [dict(t=t,yil=y,neden='fiyat yok') for y in YIL]
    for y in YIL:
        a=f'{y}-12-31';b=f'{y+1}-12-31'
        i,j=p.k(a),p.k(b)
        if i is None or i<250:out.append(dict(t=t,yil=y,neden='fiyat geçmişi kısa'));continue
        if j is None:out.append(dict(t=t,yil=y,neden='12 ay sonraki fiyat yok'));continue
        k,g,o=karar(f,p,a)
        if not k:out.append(dict(t=t,yil=y,neden='finansal veri veya yöntem yetersiz'));continue
        assert o['veri_son']<=a
        alt=[karar(f,p,a,w,g)[0]['gorus'] for w in(.085,.105)]
        s0,s1=p.s[i],p.s[j]
        out.append(dict(t=t,yil=y,spot=round(s0[1],4),hedef=round(k['hedef'],4),gorus=k['gorus'],yontem=k['yontem'],sonuc=round(s1[1],4),
            bek=k['hedef']/s0[1]-1,ger=s1[1]/s0[1]-1,top=s1[2]/s0[2]-1,hata=k['hedef']/s1[1]-1,veri_son=o['veri_son'],karar=s0[0],sonuc_gun=s1[0],alt=alt,
            cap={x['name']:x['values']['base'] for x in k['r']['layers']['anchors']}))
    return out
def rank(v):
    s=sorted(range(len(v)),key=lambda i:v[i]);r=[0]*len(v);i=0
    while i<len(v):
        j=i
        while j+1<len(v) and v[s[j+1]]==v[s[i]]:j+=1
        for k in range(i,j+1):r[s[k]]=(i+j)/2
        i=j+1
    return r
def kor(a,b):
    ma,mb=st.mean(a),st.mean(b);x=sum((p-ma)*(q-mb) for p,q in zip(a,b));y=(sum((p-ma)**2 for p in a)*sum((q-mb)**2 for q in b))**.5
    return x/y if y else 0
def olc(R,tohum=42,N=5000):
    yil={}
    for y in YIL:
        r=[x for x in R if x['yil']==y]
        if len(r)<8:continue
        yil[y]=dict(n=len(r),ic=kor(rank([x['bek'] for x in r]),rank([x['ger'] for x in r])),medyan_hata=st.median(abs(x['hata']) for x in r),
          naif=st.median(abs(x['spot']/x['sonuc']-1) for x in r),yon=st.mean((x['bek']>=0)==(x['ger']>=0) for x in r),yukselen=st.mean(x['ger']>=0 for x in r),ort_getiri=st.mean(x['top'] for x in r))
    ic=st.mean(v['ic'] for v in yil.values());rn=random.Random(tohum)
    P=[(rank([x['bek'] for x in R if x['yil']==y]),rank([x['ger'] for x in R if x['yil']==y])) for y in yil];b=0
    for _ in range(N):
        t=0
        for a,c in P:
            c=c[:];rn.shuffle(c);t+=kor(a,c)
        b+=t/len(P)>=ic
    G={}
    for g in GOR:
        r=[x for x in R if x['gorus']==g]
        if r:
            G[g]=dict(n=len(r),ort=st.mean(x['top'] for x in r),medyan=st.median(x['top'] for x in r),kazanan=st.mean(x['top']>0 for x in r),
              fark=st.mean(x['top']-yil[x['yil']]['ort_getiri'] for x in r if x['yil'] in yil))
    n=len(R);C={}
    for a in('pe','ev_sales','dcf'):
        r=[x for x in R if a in x['cap']]
        if r:C[a]=dict(n=len(r),medyan_hata=st.median(abs(x['cap'][a]/x['sonuc']-1) for x in r),ic=kor(rank([x['cap'][a]/x['spot'] for x in r]),rank([x['ger']-yil[x['yil']]['ort_getiri'] if x['yil'] in yil else x['ger'] for x in r])))
    return dict(n=n,sirket=len({x['t'] for x in R}),yil=yil,ic=ic,p=(b+1)/(N+1),medyan_hata=st.median(abs(x['hata']) for x in R),naif=st.median(abs(x['spot']/x['sonuc']-1) for x in R),
      sapma=st.median(x['hata'] for x in R),yon=st.mean((x['bek']>=0)==(x['ger']>=0) for x in R),yukselen=st.mean(x['ger']>=0 for x in R),
      ayni=st.mean(all(a==x['gorus'] for a in x['alt']) for x in R),gorus=G,cap=C,bakma=max(x['veri_son'] for x in R) and all(x['veri_son']<=x['karar'] or x['veri_son']<=f"{x['yil']}-12-31" for x in R))
def testler(m):
    y=lambda v:f'%{v*100:.0f}'
    return [dict(ad='Geleceğe bakmama',gecti=bool(m['bakma']),olcu=f"{m['n']} kararın hiçbirinde sonradan verilmiş rakam yok"),
     dict(ad='Hata',gecti=m['medyan_hata']<m['naif'],olcu=f"medyan hata {y(m['medyan_hata'])}, \"fiyat değişmez\" tahmini {y(m['naif'])}"),
     dict(ad='Yön',gecti=m['yon']>m['yukselen'],olcu=f"isabet {y(m['yon'])}, \"hepsi yükselir\" {y(m['yukselen'])}"),
     dict(ad='Sıralama',gecti=m['ic']>0 and m['p']<.05,olcu=f"sıra korelasyonu {m['ic']:.2f}, p = {m['p']:.3f}".replace('.',',')),
     dict(ad='Tutarlılık',gecti=m['ayni']>=.8,olcu=f"iskonto ±1 puan oynayınca görüşlerin {y(m['ayni'])}'i aynı")]
def calis():
    T=sorted(set(sec_indir.CIK));J=json.load(open('dist/data/market-reports.json'));ars={r['ticker'] for r in J}&set(T)
    with ProcessPoolExecutor() as e:R=[x for r in e.map(sirket,T) for x in r]
    ok=[x for x in R if 'hedef' in x];yok=[x for x in R if 'neden' in x]
    out={}
    for ad,k in(('arsiv',ars),('kontrol',set(DOW)),('hepsi',set(T))):
        m=olc([x for x in ok if x['t'] in k]);m['testler']=testler(m);m['olculemeyen']=sum(x['t'] in k for x in yok);out[ad]=m
    return out,ok,yok
if __name__=='__main__':
    o,ok,yok=calis();json.dump(dict(ozet=o,kayit=ok,yok=yok),open(os.environ['SINAMA_CIKTI']+'/gecmis.json','w'),ensure_ascii=False)
    for a,m in o.items():
        print('==',a,m['n'],m['sirket'],'ölçülemeyen',m['olculemeyen'])
        for t in m['testler']:print('  ','GEÇTİ' if t['gecti'] else 'KALDI',t['ad'],'|',t['olcu'])
        for g,v in m['gorus'].items():print('    ',g,{k:round(x,3) for k,x in v.items()})
        for g,v in m['yil'].items():print('    ',g,{k:round(x,3) for k,x in v.items()})
        print('     ',m['cap'],'sapma',round(m['sapma'],3))
