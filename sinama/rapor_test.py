"""Her rapora beş test ve her hisseye risk ölçümü. Kurallar PROTOKOL.md."""
import os,sys,json,math,bisect,collections,glob
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from concurrent.futures import ProcessPoolExecutor
FY=os.environ.get('SINAMA_FIYAT','sinama/ham/fiyat');BLK=21;N=5000
OLUMLU={'Olumlu','Ağırlığı artır'};TEM={'Temkinli','Ağırlığı azalt'}
AD=['Spot','Görüş uyumu','Oynaklığa göre makul','Dayanıklılık','Bugüne kadarki yön']
def yukle(t):
    try:return json.load(open(f'{FY}/{t}.json'))
    except FileNotFoundError:return None
def risk(t,kes=None,dag=True):
    d=yukle(t)
    if not d:return None
    s=[x for x in d['s'] if not kes or x[0]<=kes][-757:]
    if len(s)<120:return dict(n=len(s),neden='fiyat geçmişi kısa')
    a=np.array([x[2] for x in s]);r=np.diff(np.log(a));b=np.expm1(r)
    o=dict(n=len(r),bas=s[0][0],son=s[-1][0],oyn=float(r.std(ddof=1)*math.sqrt(252)))
    if not dag:return o
    q=np.quantile(b,.05);dd=a/np.maximum.accumulate(a)-1
    m={x[0]:x[2] for x in yukle('SPY')['s']};g=[i for i,x in enumerate(s) if x[0] in m]
    if d['para']=='USD':
        y=np.diff(np.log([m[s[i][0]] for i in g]));x=np.diff(np.log(a[g]));o['beta']=float(np.cov(x,y)[0,1]/y.var(ddof=1))
    h,k=np.histogram(np.clip(b,-.15,.15),bins=np.linspace(-.15,.15,31))
    rn=np.random.default_rng(42);z=r-r.mean();n=len(z);i=rn.integers(0,n-BLK+1,(N,12))
    w=np.expm1(sum(z[i+j] for j in range(BLK)).sum(1))
    H,_=np.histogram(np.clip(w,-1,2),bins=np.linspace(-1,2,31))
    o.update(var95=float(-q),es95=float(-b[b<=q].mean()),maxdd=float(-dd.min()),enkotu=float(-b.min()),gun=h.tolist(),yil=H.tolist(),
      y5=float(np.quantile(w,.05)),y50=float(np.quantile(w,.5)),y95=float(np.quantile(w,.95)),p20=float((w<=-.2).mean()))
    return o
def uyum(g,t,s):
    u=t/s-1
    return u>0 if g in OLUMLU else u<=.10 if g in TEM else abs(u)<=.25
def aciklama(r):
    """Raporun kartındaki gerekçe PDF'te doğrulanıyorsa sayfası. Kart bu sürüme ait olmalı."""
    from kart_test import gerekce,sayfalar
    for f in glob.glob(f"{os.environ.get('SINAMA_KART','sinama/kart')}/{r['ticker']}_{r['date']}.json"):
        d=json.load(open(f))
        if d['rev_id']==r['id'] and d.get('gerekce'):return gerekce(d,sayfalar('dist/'+r['file']))
def test(r):
    k=r['kpis'];sp=(k.get('spot') or {}).get('value');h=(k.get('target') or {}).get('value');g=(k.get('outlook') or {}).get('value')
    d=yukle(r['ticker']);T=[];O='ölçülemez'
    sp=sp if isinstance(sp,(int,float)) else None;h=h if isinstance(h,(int,float)) and h>0 else None
    s=d['s'] if d else [];i=bisect.bisect_right([x[0] for x in s],r['date'])          # rapor günü dahil son seans
    boll=1.0
    for a,b in(d or {}).get('bol',[]):
        if a>r['date']:boll*=b
    w=s[max(0,i-6):i]
    if sp and w:
        lo,hi=min(x[3] for x in w)*boll,max(x[4] for x in w)*boll;ok=lo*.99<=sp<=hi*1.01
        T.append(('geçti' if ok else 'kaldı',f'{sp:g}; bant {lo:.2f}–{hi:.2f}'))
    else:T.append((O,'fiyat veya spot yok'))
    if h and sp and g:
        u=uyum(g,h,sp);p=None if u else aciklama(r);T.append(('geçti' if u else 'açıklamalı' if p else 'kaldı',f'{g}; hedef farkı %{(h/sp-1)*100:.1f}'+(f'; gerekçe s.{p}' if p else '')))
        v=risk(r['ticker'],r['date'],False)
        if v and 'oyn' in v:
            z=abs(math.log(h/sp))/v['oyn'];T.append(('geçti' if z<=1.28 else 'kaldı',f"{z:.2f} yıllık oynaklık (%{v['oyn']*100:.0f})"))
        else:T.append((O,'fiyat geçmişi kısa'))
        T.append(('geçti' if all(uyum(g,h,sp*c) for c in(.95,1.05)) else 'kaldı','fiyat ±%5'))
        n=len(s)-i
        if n>=20:
            f=s[-1][1]*boll/sp-1;T.append(('geçti' if (f>=0)==(h>=sp) else 'kaldı',f'{n} seans; fiyat %{f*100:.1f}'))
        else:T.append((O,f'{n} seans geçti'))
    else:T+=[(O,'sayısal hedef yok')]*4
    v=dict(id=r['id'],t=r['ticker'],ad=r['company'],d=r['date'],rev=r['revision'],dosya=r['file'],g=g,sp=sp,h=h,test=T)
    return v
def hisse(t):
    o=risk(t)
    return t,o
if __name__=='__main__':
    J=json.load(open('dist/data/market-reports.json'));L=sorted({r['ticker'] for r in J}|{'SPY'})
    with ProcessPoolExecutor() as e:R=list(e.map(test,J));K=dict(e.map(hisse,L))
    json.dump(dict(rapor=R,risk=K),open(os.environ['SINAMA_CIKTI']+'/rapor.json','w'),ensure_ascii=False)
    for i,a in enumerate(AD):print(a,dict(collections.Counter(x['test'][i][0] for x in R)))
    print([(x['t'],x['d'],x['g'],x['h'],x['test'][0][1]) for x in R if x['test'][0][0]=='kaldı'])
    print([(x['t'],x['d'],x['test'][1][1]) for x in R if x['test'][1][0]=='kaldı'])
    print([(x['t'],x['d'],x['h'],x['sp'],x['test'][2][1]) for x in R if x['test'][2][0]=='kaldı'])
    print({t:(None if not k else k.get('neden') or [round(k[a],2) for a in('oyn','var95','es95','maxdd','y5','y95','p20')]) for t,k in list(K.items())[:200:12]},K['SPY'])
    print([t for t,k in K.items() if not k or k.get('neden')])
