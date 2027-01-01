"""Gerekçe kuralının sınanması: doğru alıntı "açıklamalı", bozulan alıntı veya yanlış sayfa "kaldı" vermeli. Eşikler ayrıca sabitlenir."""
import json,glob,copy,os
from kart_test import gorus,sayfalar,KO,AC
from rapor_test import uyum
assert [uyum('Nötr',x,100) for x in(125,125.1,75,74.9)]==[True,False,True,False] and [uyum('Temkinli',x,100) for x in(109.9,110.1)]==[True,False] and [uyum('Olumlu',x,100) for x in(100.1,100)]==[True,False]
m=b=0
for f in sorted(glob.glob(os.environ.get('SINAMA_KART','sinama/kart')+'/*.json')):
    d=json.load(open(f))
    if not d.get('gerekce'):continue
    S=sayfalar(f"dist/reports/{d['rev_id']}.pdf");a=d['gerekce']['alinti'];s=d['gerekce']['s'];w=a.split();m+=1
    assert gorus(d,S)[0]==AC,(d['hisse'],gorus(d,S))
    bozuk=[dict(alinti=a,s=x) for x in range(0,len(S)+2) if x!=s]+[dict(alinti=x,s=s) for x in(a[:30],'',a+' ek',' '.join(w[1:3]+w[:1]+w[3:]),a.replace(w[len(w)//2],'bozuk',1))]+[None]
    for g in bozuk:
        x=copy.deepcopy(d);x['gerekce']=g;b+=1;assert gorus(x,S)[0]==KO,(d['hisse'],g)
    assert gorus(d,None)[0]==KO
print(f'{m} gerekçe doğrulandı; {b} bozuk gerekçenin tamamı kaldı')
