import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';

// One reviewed historical series. Keep forecast, terminal tests and archive
// metadata separate from the annual actuals, and preserve every other series.
const modelFile=process.argv[2];
assert(modelFile,'Path to the reviewed INDI central.json is required');
const bytes=fs.readFileSync(modelFile);
const model=JSON.parse(bytes.toString('utf8'));
const modelSha256=crypto.createHash('sha256').update(bytes).digest('hex');
const date='2026-11-22', ticker='INDI', sourcePage=18;
const manifest=JSON.parse(fs.readFileSync('dist/data/manifest.json','utf8'));
const report=manifest.reports.find(r=>r.ticker===ticker&&r.date===date);
assert(report);
assert.equal(report.sha256,'a1462f713c2843adac1ac32c4e5577c83ae859dcd73cfca1e1e5cbf87de71294');
const payload=JSON.parse(fs.readFileSync('dist/'+report.dataFile,'utf8'));
const text=payload.pages[sourcePage-1].text;
assert(text.includes('Gerçekleşen finansallar ve oranlar'));
const lines=text.split('\n').map(s=>s.trim());
const years=['2021','2022','2023','2024','2025'];
const fields=[
 ['revenue','rev','Gelir','Gelir','mn USD'],
 ['cfo','cfo','CFO','Faaliyet nakit akışı (CFO)','mn USD'],
 ['fcf_ppe','fcf','CFO - CapEx','FCF vekili: CFO − nakit PP&E','mn USD',1,'CFO − cash purchases of PP&E.'],
 ['operating_income','op','Faaliyet kârı','Faaliyet kârı','mn USD'],
 ['net_income','net','Konsolide kâr','Konsolide net kâr','mn USD'],
 ['eps_gaap','eps','GAAP temel / seyreltilmiş USD','GAAP seyreltilmiş EPS','USD / pay',1,null,2],
 ['gross_margin_proxy','gm','Brüt fark vekili','Brüt fark vekili','%',100,'(Revenue − disclosed cost of goods sold) / revenue × 100; not a reported gross margin. Some contract costs are included in R&D.'],
 ['operating_margin','om','Faaliyet marjı','Faaliyet marjı','%',100,'Operating income / revenue × 100.'],
 ['cfo_sales','cfo_m','CFO / satış','CFO / gelir','%',100,'CFO / revenue × 100.'],
 ['cfo_ni','cfo_ni','CFO / konsolide net kâr','CFO / konsolide net kâr','%',100,'CFO / positive consolidated net income × 100; nonpositive denominator is N/M.'],
 ['capex_ppe','capex','Nakit PP&E','Nakit PP&E harcaması','mn USD'],
 ['cash_unrestricted','cash','Nakit (kısıtlı hariç)','Nakit (kısıtlı hariç)','mn USD'],
 ['debt_carrying','debt','Defter brüt borcu','Defter brüt borcu','mn USD'],
];
const format=(v,d)=>v.toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d});
const results=[];
const file='dist/data/financial-series.json';
const series=JSON.parse(fs.readFileSync(file,'utf8'));
for(const [metric,key,pageLabel,label,unit,scale=1,formula,decimals=1] of fields){
 const i=lines.indexOf(pageLabel);
 assert(i>=0,'Missing source table row: '+pageLabel);
 assert.deepEqual(series.metrics[metric]??[label,unit],[label,unit]);
 series.metrics[metric]=[label,unit];
 for(const [offset,y] of years.entries()){
  assert(model.hist[y], 'Missing reviewed FY'+y);
  const input=model.hist[y][key];
  assert(input===null||Number.isFinite(input));
  const published=lines[i+offset+1];
  if(input===null&&published==='N/A')continue;
  const value=input===null?null:input*scale;
  if(value===null)assert(metric==='cfo_ni'&&model.hist[y].net<0&&published==='N/M');
  else assert.equal(published,(unit==='%'?'%':'')+format(value,decimals),pageLabel+' FY'+y);
  results.push({reportId:report.id,ticker,reportDate:date,period:'FY'+y,periodEnd:y+'-12-31',metric,label,unit,value,
   status:value===null?'N/M':'rapor gerçekleşeni',sourcePage,valueTextFound:value===null?null:true,
   pdfUrl:'https://aliizzetkaya01.github.io/hisse-atlasi/'+report.file+'#page='+sourcePage,
   formula:formula||'Historical field from the matching published report and reviewed report model.',modelSha256});
 }
}
assert.equal(results.length,64);
series.rows=[...results,...series.rows.filter(r=>r.ticker!==ticker)];
series.coverage=[{ticker,reportId:report.id,reportDate:date,periods:years.length,observations:results.length},...series.coverage.filter(r=>r.ticker!==ticker)];
series.generatedAt=new Date().toISOString();
fs.writeFileSync(file,JSON.stringify(series));
console.log(JSON.stringify({ticker,reportId:report.id,annualObservations:results.length,sourcePage}));
