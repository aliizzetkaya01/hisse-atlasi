"""Bağımsız sızıntı testi: karar gününden sonraki her veri silinir; hedef aynı çıkmalı."""
import json,os
import gecmis as G
R=json.load(open(os.environ['SINAMA_CIKTI']+'/gecmis.json'))['kayit'];bad=0
for x in R:
    f,p=G.Finans(x['t']),G.Fiyat(x['t']);a=f"{x['yil']}-12-31"
    f.f={t:[y for y in v if y['filed']<=a] for t,v in f.f.items()};p.s=[y for y in p.s if y[0]<=a];p.g=[y[0] for y in p.s]
    k=G.karar(f,p,a)[0]
    if abs(k['hedef']-x['hedef'])>1e-3*max(1,x['hedef']) or k['gorus']!=x['gorus']:bad+=1;print(x['t'],a,k['hedef'],x['hedef'])
print(len(R),'karar; farklı çıkan:',bad)
