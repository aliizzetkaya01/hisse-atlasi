#!/usr/bin/env python3
"""TCMB faiz ve fonlama verisini resmî sayfalardan indirir: dist/data/tcmb-rates.json.
Karar serileri tcmb.gov.tr tablolarından, günlük/haftalık seriler EVDS'den gelir. Eksik gözlem yazılmaz, sıfır sayılmaz.
Kullanım: python3 scripts/fetch_tcmb_rates.py"""
import concurrent.futures as cf,datetime as dt,html,json,pathlib,re,urllib.request
UA={'User-Agent':'Mozilla/5.0 research-audit'}
PP='https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Temel+Faaliyetler/Para+Politikasi/'
EV='https://evds3.tcmb.gov.tr/igmevdsms-dis/fe'
START='2010-05-20';TODAY=dt.date.today()
PAGES={'repo':PP+'Merkez+Bankasi+Faiz+Oranlari/1+Hafta+Repo','on':PP+'Merkez+Bankasi+Faiz+Oranlari/faiz-oranlari',
 'glp':PP+'Merkez+Bankasi+Faiz+Oranlari/Gec+Likidite+Penceresi+%28LON%29','rees':PP+'Reeskont+ve+Avans+Faiz+Oranlari'}
DECISIONS=[('politika','repo',2),('gecelik-verme','on',2),('gecelik-alma','on',1),('glp-verme','glp',2),('glp-alma','glp',1),('reeskont','rees',1),('avans','rees',2)]
G='https://evds3.tcmb.gov.tr/tumSeriler/'
# (kimlik, EVDS kodu, frekans [2 iş günü, 3 haftalık], EVDS birleştirme, kaynak sayfası)
EVDS=[('aofm','TP.APIFON4',2,'last',G+'3002/bie_apifon'),('tlref','TP.BISTTLREF.ORAN',2,'avg',G+'3002/bie_bisttlref'),('bist-repo','TP.AOFOBAP',2,'avg',G+'3002/bie_onrepofbap'),
 ('mevduat','TP.TRY.MT06',3,'avg',G+'450501/bie_mt100h'),('mevduat-1ay','TP.TRY.MT01',3,'avg',G+'450501/bie_mt100h'),('mevduat-3ay','TP.TRY.MT02',3,'avg',G+'450501/bie_mt100h'),
 ('ticari-kredi','TP.KTF17',3,'avg',G+'450501/bie_kt100h'),('ihtiyac-kredi','TP.KTF10',3,'avg',G+'450501/bie_kt100h'),('konut-kredi','TP.KTF12',3,'avg',G+'450501/bie_kt100h'),('tasit-kredi','TP.KTF11',3,'avg',G+'450501/bie_kt100h'),
 ('net-fonlama','TP.APIFON3',2,'last',G+'3002/bie_apifon'),('toplam-fonlama','TP.APIFON1.TOP',2,'last',G+'3002/bie_apifon'),('ihale-fonlama','TP.APIFON1.IHA',2,'last',G+'3002/bie_apifon'),('kotasyon-fonlama','TP.APIFON1.KOT.T',2,'last',G+'3002/bie_apifon'),
 ('sterilizasyon','TP.APIFON2.TOP',2,'last',G+'3002/bie_apifon'),('likidite-senedi','TP.APIFON2.LIK',2,'last',G+'3002/bie_apifon')]
def get(url,data=None):
 for k in range(3):
  try:return urllib.request.urlopen(urllib.request.Request(url,data,{**UA,**({'Content-Type':'application/json'} if data else {})}),timeout=50).read().decode('utf-8','replace')
  except Exception:
   if k==2:raise
def num(s):
 s=s.strip().replace(',','.')
 return float(s) if re.fullmatch(r'-?\d+(\.\d+)?',s) else None
def table(url):
 out=[]
 for r in re.findall(r'(?s)<tr.*?</tr>',get(url)):
  c=[re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>',' ',x))).strip() for x in re.findall(r'(?s)<t[dh][^>]*>(.*?)</t[dh]>',r)]
  m=re.fullmatch(r'(\d\d)\.(\d\d)\.(\d{2}|\d{4})',c[0]) if c else None
  if m:out.append([f"{m[3] if len(m[3])==4 else '20'+m[3]}-{m[2]}-{m[1]}",*map(num,c[1:3])])
 out.sort();assert len(out)>40,url;return out
def evds(code,freq,agg):
 out={}
 y=int(START[:4])
 while y<=TODAY.year:   # EVDS satır sınırına takılmamak için dörder yıllık dilimler
  a,b=(dt.date.fromisoformat(START) if y==int(START[:4]) else dt.date(y,1,1)),min(dt.date(y+3,12,31),TODAY)
  q={"type":"json","series":code,"aggregationTypes":agg,"formulas":"0","startDate":a.strftime('%d-%m-%Y'),"endDate":b.strftime('%d-%m-%Y'),"frequency":str(freq),"decimalSeperator":".","decimal":"2","dateFormat":"0","lang":"tr","yon":"yatay","sira":"true","ozelFormuller":[],"groupSeperator":False,"isRaporSayfasi":False}
  d=json.loads(get(EV,json.dumps(q).encode()));k=code.replace('.','_')
  assert d['totalCount']==len(d['items']),(code,y,d['totalCount'],len(d['items']))
  for it in d['items']:
   v=it.get(k)
   if v in(None,''):continue
   x=num(str(v))
   assert x is not None,(code,it)
   out['-'.join(reversed(it['Tarih'].split('-')))]=x
  y+=4
 return sorted(map(list,out.items()))
def main():
 with cf.ThreadPoolExecutor(4) as ex:
  T=dict(zip(PAGES,ex.map(table,PAGES.values())));E=list(ex.map(lambda e:evds(*e[1:4]),EVDS))
 S={}
 for id_,p,c in DECISIONS:
  R=[[r[0],r[c]] for r in T[p] if r[c] is not None];before=[r for r in R if r[0]<START]
  rows=([[START,before[-1][1]]] if before else [])+[r for r in R if r[0]>=START]
  rows=[r for i,r in enumerate(rows) if not i or r[1]!=rows[i-1][1]]
  S[id_]={'tur':'karar','kaynak':PAGES[p],'rows':rows}
 for (id_,code,f,_,src),rows in zip(EVDS,E):
  assert rows,code
  S[id_]={'tur':'gunluk' if f==2 else 'haftalik','kod':code,'kaynak':src,'rows':rows}
 for k in('net-fonlama','toplam-fonlama','ihale-fonlama','kotasyon-fonlama','sterilizasyon','likidite-senedi'):
  S[k]['rows']=[[d,round(v/1000,2)] for d,v in S[k]['rows']]   # milyon TL → milyar TL
 p=pathlib.Path(__file__).resolve().parents[1]/'dist/data/tcmb-rates.json'
 p.write_text(json.dumps({'alindi':TODAY.isoformat(),'baslangic':START,'seriler':S},ensure_ascii=False,separators=(',',':')))
 print(p.stat().st_size);[print(f"{k:17}{len(s['rows']):5} {s['rows'][0]} … {s['rows'][-1]}") for k,s in S.items()]
if __name__=='__main__':main()
