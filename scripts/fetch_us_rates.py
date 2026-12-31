#!/usr/bin/env python3
"""Fed faizleri ve ABD Hazine kâğıtları: dist/data/fed-rates.json ve dist/data/us-treasuries.json.
Yalnız resmî kaynak: Federal Reserve (H.15, PRATES, H.4.1), New York Fed, ABD Hazinesi, TreasuryDirect. Eksik gözlem yazılmaz, sıfır sayılmaz.
Kullanım: python3 scripts/fetch_us_rates.py"""
import concurrent.futures as cf,csv,datetime as dt,io,json,pathlib,re,time,urllib.request,zipfile
UA={'User-Agent':'Mozilla/5.0 research-audit'};START='2010-01-04';TODAY=dt.date.today().isoformat();YEARS=range(int(START[:4]),int(TODAY[:4])+1)
NY='https://markets.newyorkfed.org/api/';FRB='https://www.federalreserve.gov/datadownload/Output.aspx?filetype=zip&rel='
TR='https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/%d/all?field_tdr_date_value=%d&_format=csv&type=%s'
P={'h15':'https://www.federalreserve.gov/releases/h15/','iorb':'https://www.federalreserve.gov/monetarypolicy/reserve-balances.htm','h41':'https://www.federalreserve.gov/releases/h41/','effr':'https://www.newyorkfed.org/markets/reference-rates/effr','obfr':'https://www.newyorkfed.org/markets/reference-rates/obfr','sofr':'https://www.newyorkfed.org/markets/reference-rates/sofr','bgcr':'https://www.newyorkfed.org/markets/reference-rates/bgcr','tgcr':'https://www.newyorkfed.org/markets/reference-rates/tgcr','sofrai':'https://www.newyorkfed.org/markets/reference-rates/sofr-averages-and-index','rrp':'https://www.newyorkfed.org/markets/desk-operations/reverse-repo','srf':'https://www.newyorkfed.org/markets/desk-operations/repo'}
TP='https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=%s&field_tdr_date_value='+TODAY[:4]
def get(u):
 for k in range(4):
  try:return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
  except Exception:
   if k==3:raise
   time.sleep(1+2*k)
def frb(rel,codes):
 z=zipfile.ZipFile(io.BytesIO(get(FRB+rel)));out={}
 cur=None
 with z.open(rel+'_data.xml') as f:
  for l in io.TextIOWrapper(f,'utf-8'):
   if 'SERIES_NAME="' in l:
    n=re.search(r'SERIES_NAME="([^"]*)"',l)[1];cur=out.setdefault(n,[]) if n in codes else None
   elif cur is not None and 'OBS_VALUE' in l:
    v,d=re.search(r'OBS_VALUE="([^"]*)"',l)[1],re.search(r'TIME_PERIOD="([^"]*)"',l)[1]
    if START<=d<=TODAY and not re.match(r'-9+$',v):cur.append([d,float(v)])
 assert set(out)==set(codes) and all(out.values()),(rel,set(codes)-set(out));return out
def nyrate(kind,name):return json.loads(get(f'{NY}rates/{kind}/{name}/search.json?startDate={START}&endDate={TODAY}'))['refRates']
def ops(y):return json.loads(get(f'{NY}rp/results/search.json?startDate={y}-01-01&endDate={min(f"{y}-12-31",TODAY)}'))['repo']['operations']
def treas(a):
 y,k=a;return list(csv.DictReader(io.StringIO(get(TR%(y,y,k)).decode('utf-8-sig'))))
def steps(rows):
 rows=sorted(rows);return [r for i,r in enumerate(rows) if not i or r[1]!=rows[i-1][1]]
def fed(ex):
 H={'RIFSRP_F02_N.B':'iskonto','RIFSPBLP_N.B':'prime','RIFSPPNAAD30_N.B':'fb-reel-1ay','RIFSPPNAAD90_N.B':'fb-reel-3ay','RIFSPPFAAD30_N.B':'fb-fin-1ay','RIFSPPFAAD90_N.B':'fb-fin-3ay'}
 A={'RESPPA_N.WW':'bilanco','RESPPALGUM_N.WW':'hazine','RESPPALGASMO_N.WW':'mbs','RESH4R_N.WW':'rezerv','RESPPLLDT_N.WW':'tga'}
 fh,fa,fp=ex.submit(frb,'H15',set(H)),ex.submit(frb,'H41',set(A)),ex.submit(frb,'PRATES',{'RESBM_N.D','RESBME_N.D'})
 fr={n:ex.submit(nyrate,k,n) for k,n in(('unsecured','effr'),('unsecured','obfr'),('secured','sofr'),('secured','bgcr'),('secured','tgcr'),('secured','sofrai'))}
 op=[o for r in ex.map(ops,range(2013,YEARS[-1]+1)) for o in r];S={}
 def put(k,tur,src,rows,kod=''):
  rows=sorted(rows);assert rows and len({r[0] for r in rows})==len(rows),k;S[k]={'tur':tur,'kod':kod,'kaynak':P[src],'rows':steps(rows) if tur=='karar' else rows}
 R={n:f.result() for n,f in fr.items()}
 put('hedef-ust','karar','effr',[[r['effectiveDate'],r['targetRateTo']] for r in R['effr'] if r.get('targetRateTo') is not None])
 put('hedef-alt','karar','effr',[[r['effectiveDate'],r['targetRateFrom']] for r in R['effr'] if r.get('targetRateFrom') is not None])
 pr=fp.result();put('iorb','karar','iorb',[r for r in pr['RESBME_N.D'] if r[0]<'2021-07-29']+pr['RESBM_N.D'],'RESBM_N.D')
 h=fh.result()
 for c,k in H.items():put(k,'karar' if k in('iskonto','prime') else 'gunluk','h15',h[c],c)
 rate,vol,srf,srfv={},{},{},{}
 for o in op:
  d=o['operationDate']
  if o.get('auctionStatus')!='Results' or o.get('term')!='Overnight':continue
  x=[q for q in o['details'] if q['securityType']=='Treasury']
  if o['operationType']=='Reverse Repo' and o['operationMethod']=='Fixed Rate' and x and x[0].get('percentOfferingRate',x[0].get('percentAwardRate')) is not None:
   rate[d]=x[0].get('percentOfferingRate',x[0].get('percentAwardRate'));vol[d]=vol.get(d,0)+o['totalAmtAccepted']/1e9
  if o['operationType']=='Repo' and d>='2021-07-29' and x:
   v=x[0].get('percentOfferingRate',x[0].get('minimumBidRate'))
   srfv[d]=srfv.get(d,0)+o['totalAmtAccepted']/1e9
   if v is not None:srf[d]=v
 put('on-rrp','karar','rrp',map(list,rate.items()));put('srf','karar','srf',map(list,srf.items()))
 for n in('effr','obfr','sofr','bgcr','tgcr'):put(n,'gunluk',n,[[r['effectiveDate'],r['percentRate']] for r in R[n] if r.get('percentRate') is not None])
 for a in(30,90,180):put(f'sofr-{a}','gunluk','sofrai',[[r['effectiveDate'],round(r[f'average{a}day'],2)] for r in R['sofrai'] if r.get(f'average{a}day') is not None])
 for c,k in A.items():put(k,'haftalik','h41',[[d,round(v/1000,1)] for d,v in fa.result()[c]],c)
 put('rrp-tutar','gunluk','rrp',[[d,round(v,2)] for d,v in vol.items()]);put('srf-tutar','gunluk','srf',[[d,round(v,2)] for d,v in srfv.items()])
 return S
CUR={'1 Mo':'n1a','1.5 Month':'n1.5a','2 Mo':'n2a','3 Mo':'n3a','4 Mo':'n4a','6 Mo':'n6a','1 Yr':'n1','2 Yr':'n2','3 Yr':'n3','5 Yr':'n5','7 Yr':'n7','10 Yr':'n10','20 Yr':'n20','30 Yr':'n30'}
REAL={f'{y} YR':f'r{y}' for y in(5,7,10,20,30)};BILL={f'{w} WEEKS COUPON EQUIVALENT':f'b{w}' for w in(4,6,8,13,17,26,52)}
def hazine(ex):
 S={}
 for kind,cols in(('daily_treasury_yield_curve',CUR),('daily_treasury_real_yield_curve',REAL),('daily_treasury_bill_rates',BILL)):
  acc={v:{} for v in cols.values()};unknown=set()
  for rows in ex.map(treas,[(y,kind) for y in YEARS]):
   for r in rows:
    m,d,y=r['Date'].split('/');day=f'{y}-{m}-{d}';unknown|={c for c in r if c!='Date' and c not in cols and 'DISCOUNT' not in c}
    for c,k in cols.items():
     if day>=START and (r.get(c) or '').strip() not in('','N/A'):acc[k][day]=float(r[c])
  assert not unknown,unknown
  for k,v in acc.items():assert v,k;S[k]={'tur':'gunluk','kod':kind,'kaynak':TP%kind,'rows':sorted(map(list,v.items()))}
 def calc(k,a,b,f):
  x,y=dict(S[a]['rows']),dict(S[b]['rows']);S[k]={'tur':'gunluk','kod':f,'kaynak':S[a]['kaynak'],'rows':[[d,round(x[d]-y[d],2)] for d in sorted(x) if d in y]}
 calc('f10-2','n10','n2','10 yıl − 2 yıl');calc('f10-3a','n10','n3a','10 yıl − 3 ay');calc('f30-5','n30','n5','30 yıl − 5 yıl');calc('be5','n5','r5','5 yıl − 5 yıl TIPS');calc('be10','n10','r10','10 yıl − 10 yıl TIPS')
 return S
def ihale():
 out=[];num=lambda r,k:float(r[k]) if r.get(k) else None
 for r in json.loads(get('https://www.treasurydirect.gov/TA_WS/securities/auctioned?format=json&days=400')):
  if not r.get('bidToCoverRatio'):continue
  tip,term,ot=r['type'],r['securityTerm'],r.get('originalSecurityTerm','')
  if r.get('cashManagementBillCMB')=='Yes' or tip=='CMB':continue
  vade=term if tip=='Bill' else ot   # yeniden açılışlar ilk vadesiyle gruplanır
  faiz=num(r,'highDiscountMargin') if tip=='FRN' else num(r,'investmentRate') if tip=='Bill' else num(r,'highYield')
  assert faiz is not None,(r['cusip'],tip)
  day=r.get('competitiveAuctionCloseDate',r.get('auctionDate'))[:10]
  f=r.get('treasuryAuctionResultsPressReleaseFileName')
  out.append([day,tip,vade,faiz,float(r['bidToCoverRatio']),round(float(r['offeringAmount'])/1e9,1),r['maturityDate'][:10],r['cusip'],'https://www.treasurydirect.gov/instit/annceresult/press/preanre/%s/%s'%(day[:4],f) if f else 'https://www.treasurydirect.gov/auctions/announcements-data-results/'])
 return sorted(out,reverse=True)
def pack(S):
 """Aynı günlere düşen seriler tek tarih listesini paylaşır; boş gün null kalır."""
 dates={t:sorted({r[0] for s in S.values() if s['tur']==t for r in s['rows']}) for t in('gunluk','haftalik')};out={}
 for k,s in S.items():
  if s['tur']=='karar':out[k]=s;continue
  D=dates[s['tur']];m=dict(s['rows']);i=D.index(s['rows'][0][0]);out[k]={**{a:b for a,b in s.items() if a!='rows'},'ilk':i,'v':[m.get(d) for d in D[i:]]}
 return {'alindi':TODAY,'baslangic':START,'gunler':dates,'seriler':out}
def main():
 with cf.ThreadPoolExecutor(5) as ex:
  a=ex.submit(ihale)
  with cf.ThreadPoolExecutor(4) as e2:F=fed(ex);T=hazine(e2)
  A=a.result()
 root=pathlib.Path(__file__).resolve().parents[1]/'dist/data'
 for name,S,extra in(('fed-rates.json',F,{}),('us-treasuries.json',T,{'ihaleler':A})):
  p=root/name;p.write_text(json.dumps({**pack(S),**extra},ensure_ascii=False,separators=(',',':')));print(name,p.stat().st_size)
  for k,s in S.items():print(f"  {k:12}{len(s['rows']):5} {s['rows'][0]} … {s['rows'][-1]}")
 print('ihale',len(A),A[0],A[-1][:3])
if __name__=='__main__':main()
