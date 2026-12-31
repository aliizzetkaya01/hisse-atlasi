"""Testlerin sınanması: kartlardaki her sayı tek tek bozulur; hesap testlerinin (PDF karşılaştırması olmadan) kaçını yakaladığı sayılır.
Üç bozma: +%5, son iki farklı rakamın yer değiştirmesi, ondalık kayması (×10)."""
import json,glob,copy,collections,os
from kart_test import *
def yaz(x,s):return tr(x,len(s.split(',')[1]) if ',' in s else 0) if x>=0 else '−'+yaz(-x,s)
def takas(s):
    L=list(s)
    for i in range(len(L)-1,0,-1):
        for j in range(i-1,-1,-1):
            if L[i].isdigit() and L[j].isdigit():
                if L[i]!=L[j]:L[i],L[j]=L[j],L[i];return ''.join(L)
                break
    return None
def yollar(d):
    if d['hedef']:yield 'Hedef',('hedef',0)
    if d['dcf']:
        for i in range(len(d['dcf']['fcff'])):yield 'Nakit akışı',('dcf','fcff',i)
        for i in range(len(d['dcf'].get('faktor',[]))):yield 'İskonto katsayısı',('dcf','faktor',i)
        for a in('wacc','g','sonuc') if d['dcf']['sonuc'] else ('wacc',):yield 'DCF girdisi',('dcf',a)
        if d['dcf']['sonuc']:yield 'DCF girdisi',('dcf','pay',0)
        for i in range(len(d['dcf']['net'])):yield 'DCF girdisi',('dcf','net',i,0)
    for i,e in enumerate(d['emsal'] or []):
        yield 'Emsal medyanı',('emsal',i,'m')
        for j in range(len(e['v'])):yield 'Tek emsal değeri',('emsal',i,'v',j)
    for a in ET:
        for i in [j for j,x in enumerate((d['sec'] or {}).get(a,[])) if x]:yield 'Geçmiş rakam',('sec',a,i)
    for i in [j for j,x in enumerate((d['sec'] or {}).get('borc',[])) if x]:yield 'Geçmiş borç',('sec','borc',i)
    for i in range(len(d['yan'])):yield 'Yan hesap sonucu',('yan',i,'sonuc')
def al(d,p):
    for x in p:d=d[x]
    return d
def koy(d,p,v):al(d,p[:-1])[p[-1]]=v
def say():
    C=collections.defaultdict(lambda:[0,0])
    for f in sorted(glob.glob(os.environ.get('SINAMA_KART','sinama/kart')+'/*.json')):
        d=json.load(open(f));taban=[t(d,None)[:2] for t in TEST[1:]]
        L=[(g,p,al(d,p)) for g,p in yollar(d)]+[('Duyarlılık hücresi',(i,j),v) for i,r in enumerate(d['grid']['h'] if d['grid'] else []) for j,v in enumerate(r.split())]
        for g,p,s in L:
            if n(s)==0:continue
            for b in(yaz(n(s)*1.05,s),takas(s),yaz(n(s)*10,s)):
                if not b or b==s:continue
                m=copy.deepcopy(d)
                if g=='Duyarlılık hücresi':r=m['grid']['h'][p[0]].split();r[p[1]]=b;m['grid']['h'][p[0]]=' '.join(r)
                else:koy(m,p,b)
                try:y=[t(m,None)[:2] for t in TEST[1:]]
                except (ZeroDivisionError,OverflowError,ValueError):y=None
                C[g][0]+=1;C[g][1]+=y is None or any(a[0]==KO and a!=c for a,c in zip(y,taban))
    return {k:dict(n=a,yakalanan=b) for k,(a,b) in C.items()}
if __name__=='__main__':
    C=say();json.dump(C,open(os.environ['SINAMA_CIKTI']+'/mutasyon.json','w'),ensure_ascii=False)
    for k,v in C.items():print(k,v,round(v['yakalanan']/v['n'],3))
    print('toplam',sum(v['n'] for v in C.values()),sum(v['yakalanan'] for v in C.values())/sum(v['n'] for v in C.values()))
