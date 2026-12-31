"""Veri kartı üzerinde sekiz hesap testi. Kurallar PROTOKOL.md. Kart: raporda basılı sayılar, basıldıkları gibi."""
import os,sys,json,re,ast,copy,glob,statistics as st
from datetime import date
SEC=os.environ.get('SINAMA_SEC','sinama/ham/sec')
AD=['Kart','Hedef','DCF','Duyarlılık','Emsal','SEC','Yan hesaplar','Görüş']
OK,KO,NA='geçti','kaldı','ölçülemez'
SAYI=r'\d[\d.]*(?:,\d+)?'
def n(s):return float(s.replace('−','-').replace('.','').replace(',','.'))
def yari(s):return .5*10**-(len(s.split(',')[1]) if ',' in s else 0)
def tr(x,k=2):return f'{x:,.{k}f}'.replace(',','_').replace('.',',').replace('_','.')
def hesap(ifade):
    t=ast.parse(re.sub(SAYI,lambda m:repr(n(m[0])),ifade),mode='eval').body
    def f(a):
        if isinstance(a,ast.Constant):return a.value
        if isinstance(a,ast.Call) and a.func.id=='med':return st.median(map(f,a.args))
        if isinstance(a,ast.BinOp):
            l,r=f(a.left),f(a.right);return {ast.Add:lambda:l+r,ast.Sub:lambda:l-r,ast.Mult:lambda:l*r,ast.Div:lambda:l/r,ast.Pow:lambda:l**r}[type(a.op)]()
        raise ValueError(ifade)
    return f(t)
def yakin(x,s,oran):return abs(x-n(s))<=max(yari(s)*1.02,abs(n(s))*oran)
def sayfalar(pdf):
    import pymupdf
    return [' '.join(w[4] for w in p.get_text('words')) for p in pymupdf.open(pdf)]
def kart(d,S):
    if S is None:return NA,'PDF yok'
    T=[set(re.findall(r'[-−]?'+SAYI,s))|set(re.findall(SAYI,s)) for s in S];hep=set().union(*T);G=[]
    G+=[d['spot'],d['hedef']]
    s=d['senaryo'];G+=[(x,s['s']) for x in s['deger']+s['olasilik']+[s['agirlikli']]]
    c=d['dcf'];g=d['grid']
    if c:G+=[(x,c['s']) for x in c['fcff']+c['pv']+c.get('faktor',[])]+[(c['wacc'],0),(c['g'],0),(c['pay'][0],c['pay_s']),(c['sonuc'],0)]+[(x,c['net_s']) for x,_ in c['net']]
    if g:G+=[(x,g['s']) for x in g['wacc']+g.get('g_basili',g['g'])+' '.join(g['h']).split()]
    for e in d['emsal'] or []:G+=[(x,e['s']) for x in e['v']]+[(e['m'],e.get('sm',e['s']))]
    if d['sec']:
        G+=[(x,d['sec']['s']) for k,v in d['sec'].items() if isinstance(v,list) for x in v if x]
        if d['sec'].get('ttm_fcf'):G.append((d['sec']['ttm_fcf'],d['sec']['s']))
    ser={'0','1','2','100','1000'};Y=[]
    for y in d['yan']+[d['formul'] or {'ifade':''}]:
        for x in re.findall(SAYI,y['ifade'])+([y['sonuc']] if 'sonuc' in y else []):
            # ağırlık (0,25) raporda yüzde (25) olarak da basılı olabilir
            if x not in ser:Y.append(x if x in hep or not x.startswith('0,') else str(round(n(x)*100)))
    G+=[(x,0) for x in Y];yok=[]
    for x,p in G:
        # −$4,5 gibi yazımda işaret sayıya bitişik değildir
        if not {x,x.lstrip('−')}&(hep if not p else T[p-1]):yok.append(f'{x} (s.{p})')
    return (KO if yok else OK),(f'{len(G)} sayının {len(yok)} tanesi sayfada yok: '+', '.join(yok[:5]) if yok else f'{len(G)} sayı sayfasında bulundu')
def hedef(d,S):
    if not d['formul']:return NA,'hedefin formülü raporda basılı değil'
    x=hesap(d['formul']['ifade']);h=d['hedef'][0];a=d['formul'].get('adim')
    if a:return (OK if abs(x-n(h))<=n(a)*.51 and n(h)%n(a)==0 else KO),f"formül {tr(x)}, {a} USD adımla yuvarlanmış rapor hedefi {h}"
    return (OK if yakin(x,h,.005) else KO),f"formül {tr(x)}, rapor {h}"
def deger(d,w=None,g=None):
    c=d['dcf'];w=n(w or c['wacc'])/100;g=n(g or c['g'])/100;F=[n(x) for x in c['fcff']];o=.5 if c['donem']=='orta' else 0
    u=F[-1]*(1+g)
    if 'uc' in c:u=n(c['uc']['nopat'])/(1+n(c['g'])/100)*(1+g)*(1-g*100/n(c['uc']['roic']))/(1000 if c['pay'][1]=='mn' and d['birim']=='mlr' else 1)
    ev=sum(f/(1+w)**(i+1-o) for i,f in enumerate(F))+u/(w-g)/(1+w)**len(F)
    return (ev+sum(n(x)*(1 if y=='+' else -1) for x,y in c['net']))/(n(c['pay'][0])/(1000 if c['pay'][1]=='mn' and d['birim']=='mlr' else 1))
def dcf(d,S):
    if not d['dcf']:return NA,'yıllık nakit akışı raporda basılı değil'
    c=d['dcf'];w=n(c['wacc'])/100;o=.5 if c['donem']=='orta' else 0;k=[]
    for i,(f,p) in enumerate(zip(c['fcff'],c['pv'])):
        x=n(f)/(1+w)**(i+1-o)
        # basılı nakit akışının ve bugünkü değerin yuvarlama payları toplanır
        if abs(x-n(p))>(yari(p)+yari(f)/(1+w)**(i+1-o))*1.02:k.append(f'{i+1}. yıl bugünkü değer {tr(x,3)}, rapor {p}')
    for i,q in enumerate(c.get('faktor',[])):
        x=1/(1+w)**(i+1-o)
        # basılı hanesine yuvarlanınca en çok bir birim fark kabul edilir
        if abs(n(tr(x,len(q.split(',')[1])))-n(q))>2.04*yari(q):k.append(f'{i+1}. yıl iskonto katsayısı {tr(x,4)}, rapor {q}')
    x=deger(d);s=c['sonuc']
    if k:return KO,'; '.join(k[:3])
    return (OK if yakin(x,s,.005) else KO),f"yeniden hesap {tr(x)}, rapor {s}"
def duyarlilik(d,S):
    if not d['dcf'] or not d['grid']:return NA,'yıllık nakit akışı raporda basılı değil'
    g=d['grid'];k=[];c=d['dcf']
    for w,r in zip(g['wacc'],g['h']):
        for q,v in zip(g['g'],r.split()):
            x=deger(d,w,q)
            if abs(x-n(v))>max(1,.01*n(v)):k.append(f'%{w}/%{q}: {tr(x,0)}, rapor {v}')
    b=g['h'][[n(x) for x in g['wacc']].index(n(c['wacc']))].split()[[n(x) for x in g['g']].index(n(c['g']))];bz=abs(n(b)-n(d['dcf']['sonuc']))<=max(1,.01*n(b))
    return (OK if not k and bz else KO),(f"{len(k)} hücre tutmuyor; "+'; '.join(k[:3]) if k else f"{sum(len(r.split()) for r in g['h'])} hücre tuttu" if bz else f"baz hücre {b}, baz DCF {c['sonuc']}")
def emsal(d,S):
    if not d['emsal']:return NA,'raporda emsal medyanı basılı değil'
    k=[f"{e['ad']}: medyan {tr(st.median(map(n,e['v'])))}, rapor {e['m']}" for e in d['emsal'] if abs(st.median(map(n,e['v']))-n(e['m']))>yari(e['m'])*1.02]
    return (KO if k else OK),('; '.join(k) if k else f"{len(d['emsal'])} medyan tuttu")
ET=dict(gelir=['RevenueFromContractWithCustomerExcludingAssessedTax','Revenues','RevenueFromContractWithCustomerIncludingAssessedTax'],faal=['OperatingIncomeLoss'],net=['NetIncomeLoss','NetIncomeLossAvailableToCommonStockholdersBasic','ProfitLoss'],
 cfo=['NetCashProvidedByUsedInOperatingActivities','NetCashProvidedByUsedInOperatingActivitiesContinuingOperations'],capex=['PaymentsToAcquirePropertyPlantAndEquipment','PaymentsToAcquireProductiveAssets'])
def sec(d,S):
    if not d['sec']:return NA,'SEC’te yıllık XBRL verisi yok'
    try:f=json.load(open(f"{SEC}/{d['hisse']}.json"))['f']
    except FileNotFoundError:return NA,'SEC verisi indirilmedi'
    c=d['sec'];y0=c.get('yil',2021);b=1e6 if c['birim']=='mn' else 1e9;k=[];m=0;u=[]
    for a,V in c.items():
        if not isinstance(V,list):continue
        v=[n(x) if x else 0 for x in V]
        for i in range(len(v)-1):
            p,q=abs(v[i]),abs(v[i+1])
            if min(p,q)>0 and max(p,q)/min(p,q)>50:k.append(f'{a} {y0+i}-{y0+i+1}: birim hatası ({V[i]} ve {V[i+1]})')
        if a not in ET or a=='capex' and c.get('capex_farkli'):continue
        for i,x in enumerate(V):
            if not x:continue
            A=[y['val']/b for t in ET[a] for y in f.get(t,[]) if 'start' in y and y['filed']<=d['tarih'] and 340<=(date.fromisoformat(y['end'])-date.fromisoformat(y['start'])).days<=380 and mali(y['end'])==y0+i]
            if not A:u.append(f'{a} {y0+i}');continue
            m+=1
            if not any(yakin(z,x,.01) for z in A):k.append(f'{a} {y0+i}: SEC {tr(min(A,key=lambda z:abs(z-n(x))))}, rapor {x}')
    if c.get('ttm_fcf'):
        from finans import Finans
        F=Finans(d['hisse']);x=(F.ttm('cfo',d['tarih'])[1]-F.ttm('capex',d['tarih'])[1])/b;m+=1
        if abs(x-n(c['ttm_fcf']))>yari(c['ttm_fcf'])*1.02:k.append(f"son 12 ay FCF: SEC {tr(x,3)}, rapor {c['ttm_fcf']}")
    return (KO if k else OK),('; '.join(k[:4]) if k else f'{m} rakam tuttu')+(f"; SEC’te bulunamayan: {', '.join(u)}" if u else '')+(' — '+c['aciklama'] if k and c.get('aciklama') else ''),bool(c.get('aciklama'))
def mali(e):return int(e[:4])-(1 if e[5:]<'01-15' else 0)
def yan(d,S):
    k=[];a=[];c=d['sec'] or {};m=len(d['yan'])
    for i,(o,x,f) in enumerate(zip(c.get('cfo',[]),c.get('capex',[]),c.get('fcf',[]))):
        m+=1;e=(c.get('fcf_diger') or [None]*9)[i]     # raporda basılı, şirket tanımına giren üçüncü kalem
        if abs(n(o)-abs(n(x))-(n(e) if e else 0)-n(f))>(yari(o)+yari(x)+yari(f)+(yari(e) if e else 0))*1.02:k.append(f"{c.get('yil',2021)+i} FCF: {o} − {x} = {tr(n(o)-abs(n(x)),3)}, rapor {f}");a.append(None)
    for i,(g,f,q) in enumerate(zip(c.get('gelir',[]),c.get('faal',[]),c.get('marj',[]))):
        m+=1;x=n(f)/n(g)*100
        if abs(x-n(q))>(yari(q)+abs(x)*(yari(f)/max(abs(n(f)),1e-9)+yari(g)/n(g)))*1.02:k.append(f"{c.get('yil',2021)+i} faaliyet marjı: %{tr(x)}, rapor %{q}");a.append(None)
    for y in d['yan']:
        x=hesap(y['ifade'])
        if not yakin(x,y['sonuc'],y.get('pay',.01)):k.append(f"{y['ad']}: {tr(x)}, rapor {y['sonuc']}");a.append(y.get('aciklama'))
    return (KO if k else OK),('; '.join(k)+(' — '+' '.join(filter(None,a)) if any(a) else '') if k else f"{m} hesap tuttu"),bool(k) and all(a)
def gorus(d,S):
    from rapor_test import uyum
    s,h=n(d['spot'][0]),n(d['hedef'][0]);return (OK if uyum(d['gorus'],h,s) else KO),f"{d['gorus']}; hedef farkı %{tr((h/s-1)*100,1)}"
TEST=[kart,hedef,dcf,duyarlilik,emsal,sec,yan,gorus]
def ilkhal(d):
    d=copy.deepcopy(d)
    for p,v in d['ilk'].items():
        o=d;*a,z=p.split('.')
        for x in a:o=o[int(x) if isinstance(o,list) else x]
        o[int(z) if isinstance(o,list) else z]=v
    return d
def calis(pdfbul):
    R=[]
    for f in sorted(glob.glob('sinama/kart/*.json')):
        d=json.load(open(f));p=pdfbul(d);S=sayfalar(p) if p else None
        r=[t(d,S) for t in TEST];i=ilkhal(d);q=[t(i,None) for t in TEST[1:]]
        R.append(dict(t=d['hisse'],d=d['tarih'],ilk_id=d['ilk_id'],rev_id=d['rev_id'],rev=d.get('rev',1),g=d['gorus'],sp=n(d['spot'][0]),h=n(d['hedef'][0]),ilk_h=n(i['hedef'][0]),
          alt=n(d['senaryo']['deger'][0]),ust=n(d['senaryo']['deger'][2]),test=[x[:2] for x in r],
          engel=any(x[0]==KO and not(len(x)>2 and x[2]) for x in r[:7]),ilk_kalan=[[AD[j+1],x[1]] for j,x in enumerate(q) if x[0]==KO],
          olculemez=d['olculemez'],nt=d['not'],bulgu=d.get('bulgu')))
    return R
if __name__=='__main__':
    P=os.environ.get('SINAMA_PDF')     # taslak PDF klasörü; yoksa yayımlanmış dosya
    def bul(d):
        for p in ([f"{P}/{d['hisse']}_{d['tarih'][8:]}{d['tarih'][5:7]}2026_rev{d.get('rev',1)}.pdf"] if P else [])+[f"dist/reports/{d['rev_id']}.pdf"]:
            if os.path.exists(p):return p
    R=calis(bul);json.dump(R,open(os.environ['SINAMA_CIKTI']+'/kart.json','w'),ensure_ascii=False)
    for r in R:
        print('==',r['t'],'YAYIN ENGELİ' if r['engel'] else 'yayınlanabilir')
        for a,(x,y) in zip(AD,r['test']):print('  ',x,a,'|',y)
        print('   ilk raporda yakalanan:',r['ilk_kalan'])
