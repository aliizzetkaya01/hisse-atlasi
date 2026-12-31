"""Yahoo günlük fiyat: ham=bölünmeye göre düzeltilmiş kapanış, top=temettü dahil, bol=bölünmeler."""
import json,urllib.request,time,os,sys
from datetime import datetime,timezone
from concurrent.futures import ThreadPoolExecutor
F=os.environ.get('SINAMA_FIYAT','sinama/ham/fiyat');os.makedirs(F,exist_ok=True)
SON=os.environ.get('SINAMA_SON','2026-12-31')            # bu gün dahil değil: seans kapanmamış olabilir
def al(a):
    k,sym=a;p=f'{F}/{k}.json'
    if os.path.exists(p):return k,'var'
    e=''
    for i in range(4):
        try:
            u=f'https://query1.finance.yahoo.com/v8/finance/chart/{sym}?period1=1514764800&period2={int(datetime.fromisoformat(SON).replace(tzinfo=timezone.utc).timestamp())}&interval=1d&events=split'
            r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40))['chart']['result'][0]
            off=r['meta']['gmtoffset'];g=lambda t:datetime.fromtimestamp(t+off,timezone.utc).strftime('%Y-%m-%d')
            q=r['indicators']['quote'][0];adj=(r['indicators'].get('adjclose') or [{}])[0].get('adjclose');ad=adj or q['close']
            s=[[g(t),q['close'][i],ad[i],q['low'][i],q['high'][i]] for i,t in enumerate(r['timestamp']) if q['close'][i] and ad[i] and q['low'][i] and q['high'][i] and g(t)<SON]
            b=[[g(x['date']),x['numerator']/x['denominator']] for x in r.get('events',{}).get('splits',{}).values()]
            json.dump(dict(sym=sym,temettu=bool(adj),ad=r['meta'].get('longName'),para=r['meta']['currency'],s=s,bol=sorted(b)),open(p,'w'));return k,f'{len(s)} {s[0][0]} {s[-1][0]} {r["meta"]["currency"]}'
        except Exception as x:e=repr(x);time.sleep(2*(i+1))
    return k,'HATA '+e
if __name__=='__main__':
    import sec_indir
    R=json.load(open('dist/data/market-reports.json'))
    L={r['ticker']:r['ticker']+('.IS' if r['market']=='BIST' else '') for r in R}|{t:t for t in sec_indir.CIK}|{t:t for t in 'SPY SOXX XLK IGV XLC XLY XLF XLP XLV ITA XLU'.split()}
    with ThreadPoolExecutor(3) as e:
        for k,m in e.map(al,L.items()):print(k,m,end=' | ')
