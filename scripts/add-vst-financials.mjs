// VST 30.12.2026 raporu ve revizyon 1 için yıllık seriler. Kaynak: SEC XBRL (data.sec.gov companyfacts, CIK 1692819; 31.12.2026'da okundu).
// Kullanım: node scripts/add-vst-financials.mjs [companyfacts.json] — dosya verilirse aşağıdaki sayılar SEC verisiyle yeniden karşılaştırılır.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const years=[2021,2022,2023,2024,2025];
const filing=(accession,doc)=>({accession,url:`https://www.sec.gov/Archives/edgar/data/1692819/${accession.replaceAll('-','')}/${doc}`});
const fy23=filing('0001692819-24-000012','vistra-20231231.htm'), fy25=filing('0001692819-26-000006','vistra-20251231.htm');
const filings={2021:fy23,2022:fy23,2023:fy25,2024:fy25,2025:fy25};
// [XBRL etiketi, birim, bölen, değerler]. Tutarlar mn USD, EPS USD/pay, pay sayısı mn.
const sec={
 revenue:['Revenues','USD',1e6,[12077,13728,14779,17224,17738]],
 operating_income:['OperatingIncomeLoss','USD',1e6,[-1515,-1177,2661,4081,1906]],
 net_income:['ProfitLoss','USD',1e6,[-1264,-1210,1492,2812,944]],
 eps_gaap:['EarningsPerShareDiluted','USD/shares',1,[-2.69,-3.26,3.58,7,2.18]],
 diluted_shares:['WeightedAverageNumberOfDilutedSharesOutstanding','shares',1e6,[482.214544,422.447074,375.19311,352.56706,345.656067]],
 cfo:['NetCashProvidedByUsedInOperatingActivities','USD',1e6,[-206,485,5453,4563,4070]],
 capex_ppe:['PaymentsToAcquirePropertyPlantAndEquipment','USD',1e6,[1033,1301,1676,2078,2752]]};
if(process.argv[2]){
 const facts=read(process.argv[2]);assert.equal(facts.cik,1692819);
 for(const [metric,[tag,unit,div,values]] of Object.entries(sec))years.forEach((y,i)=>{
  const found=facts.facts['us-gaap'][tag].units[unit].filter(f=>f.form==='10-K'&&f.start===`${y}-01-01`&&f.end===`${y}-12-31`);
  assert(found.some(f=>f.accn===filings[y].accession),`${metric} ${y}: 10-K kaydı yok`);
  for(const f of found)assert(Math.abs(f.val/div-values[i])<1e-9,`${metric} ${y}: ${f.val} (${f.accn})`);
 });
 console.log('SEC XBRL ile eşleşti:',Object.keys(sec).length*years.length,'gözlem');
}
const v=k=>sec[k][3], pct=(a,b)=>Math.round(a/b*1e4)/100;
const derived={
 fcf_ppe:['CFO − nakit PP&E harcaması',v('cfo').map((x,i)=>x-v('capex_ppe')[i])],
 operating_margin:['Faaliyet kârı / gelir × 100',v('operating_income').map((x,i)=>pct(x,v('revenue')[i]))],
 cfo_sales:['CFO / gelir × 100',v('cfo').map((x,i)=>pct(x,v('revenue')[i]))],
 cfo_ni:['CFO / konsolide net kâr × 100; net kâr negatifse hesaplanmaz',v('cfo').map((x,i)=>v('net_income')[i]>0?pct(x,v('net_income')[i]):null)]};
// Rapor sayfası ve değerin PDF'te (yuvarlanmış olarak) basılı olduğu yıllar; diğer satırlar yalnız SEC kaynağına dayanır.
const printed={revenue:[3,[2025]],cfo:[5,years],capex_ppe:[5,years],net_income:[5,years]};
const file='dist/data/financial-series.json', data=read(file);
const reports=read('dist/data/manifest.json').reports.filter(z=>z.ticker==='VST'&&z.date==='2026-12-30').sort((a,b)=>a.filename.length-b.filename.length);assert.equal(reports.length,2);
const modelSha256=createHash('sha256').update(JSON.stringify({sec,filings})).digest('hex');
for(const r of reports){
const rows=[], rev1=r.filename.endsWith('_rev1.pdf');
for(const metric of ['revenue','operating_income','net_income','eps_gaap','diluted_shares','cfo','capex_ppe','fcf_ppe','operating_margin','cfo_sales','cfo_ni']){
 const [label,unit]=data.metrics[metric], isDerived=metric in derived, [page,shown]=metric==='eps_gaap'&&rev1?[3,[2025]]:printed[metric]??[5,[]]; // rev1 s.3 GAAP HBK 2,18 $ basar
 (isDerived?derived[metric][1]:v(metric)).forEach((value,i)=>{
  const y=years[i], inPdf=shown.includes(y);
  const definition=label+' • US GAAP • SEC 10-K '+filings[y].accession+' • '+(isDerived?derived[metric][0]:'XBRL us-gaap:'+sec[metric][0])+(inPdf?metric==='eps_gaap'?'; raporda basılıdır':'; raporda milyar $ olarak yuvarlanır':'; raporda basılı değildir');
  rows.push({reportId:r.id,ticker:'VST',reportDate:r.date,period:'FY'+y,periodEnd:y+'-12-31',metric,label,unit,value,
   status:value===null?'N/M':inPdf?'rapor gerçekleşeni':'SEC 10-K',sourcePage:page,valueTextFound:inPdf,sourceLabel:isDerived?label:sec[metric][0],
   sourceValue:value===null?'N/M':String(value),pdfUrl:'https://aliizzetkaya01.github.io/hisse-atlasi/'+r.file+'#page='+page,
   definition,formula:definition,modelSha256,secSource:filings[y].url});
 });
}
data.rows=[...rows,...data.rows.filter(o=>o.reportId!==r.id)];
data.coverage=[{ticker:'VST',reportId:r.id,reportDate:r.date,periods:5,observations:rows.length},...data.coverage.filter(o=>o.reportId!==r.id)];
console.log('VST',rows.length,r.file);
}
const remark=' VST rows were read from SEC XBRL company facts on 2026-12-31; each row links its 10-K.';
if(!data.caveat.includes(remark))data.caveat+=remark;
data.generatedAt=new Date().toISOString();
fs.writeFileSync(file,JSON.stringify(data));
