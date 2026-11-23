import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';

const modelPath=process.argv[2];
assert(modelPath,'Pass the reviewed NVTS central.json');
const bytes=fs.readFileSync(modelPath);
const model=JSON.parse(bytes);
const modelSha256=crypto.createHash('sha256').update(bytes).digest('hex');
const ticker='NVTS', reportDate='2026-11-23', sourcePage=17;
const manifest=JSON.parse(fs.readFileSync('dist/data/manifest.json','utf8'));
const report=manifest.reports.find(r=>r.ticker===ticker&&r.date===reportDate);
assert.equal(report?.sha256,'29818a44f557aeaf893d3e9cad61f7026881b0cf54248db4697508769fb7d0f4');
assert.equal(report.kpis.target.value,null);
assert.equal(report.kpis.dcf.value,1.65);
const page=JSON.parse(fs.readFileSync('dist/'+report.dataFile,'utf8')).pages[sourcePage-1];
const lines=page.text.split('\n').map(s=>s.trim());
const years=['2021','2022','2023','2024','2025'];
const heading=lines.indexOf('Metrik');
assert.equal(page.page,sourcePage);
assert.deepEqual(lines.slice(heading+1,heading+7),[...years,'TTM']);
const fields=[
 ['revenue','rev','Net gelir','Gelir','mn USD','Net revenue as reported.'],
 ['cfo','cfo','Faaliyet nakit akışı','Faaliyet nakit akışı (CFO)','mn USD','Net cash from operating activities.'],
 ['fcf_ppe','fcf','FCF (CFO-CapEx)','FCF vekili: CFO − nakit PP&E','mn USD','CFO − cash purchases of PP&E.'],
 ['operating_income','op','Faaliyet kârı','Faaliyet kârı','mn USD','GAAP operating income.'],
 ['net_income','net','Konsolide net kâr','Konsolide net kâr','mn USD','Consolidated GAAP net income, including NCI; not attributable income.'],
 ['eps_gaap','epsd','GAAP seyreltilmiş EPS','GAAP seyreltilmiş EPS','USD / pay','Reported diluted GAAP EPS.'],
 ['eps_adjusted','adj','Düzeltilmiş EPS (IR)','Yönetim düzeltilmiş seyreltilmiş EPS','USD / pay','Diluted non-GAAP EPS disclosed by the company.'],
 ['gross_margin','gm','Brüt marj','Brüt marj','%','GAAP gross profit / net revenue × 100; preserves the report’s period definitions.'],
 ['operating_margin','om','Faaliyet marjı','Faaliyet marjı','%','Operating income / net revenue × 100.'],
 ['fcf_margin','fm','FCF marjı','FCF marjı','%','(CFO − cash PP&E) / net revenue × 100.'],
 ['cfo_sales','cm','CFO / net satış','CFO / gelir','%','CFO / net revenue × 100.'],
 ['cfo_ni','cq','CFO / konsolide kâr','CFO / konsolide net kâr','%','CFO / positive consolidated net income × 100; nonpositive denominator is N/M.'],
 ['capex_ppe','capex','Nakit CapEx','Nakit PP&E harcaması','mn USD','Cash purchases of PP&E.'],
 ['cash_unrestricted','cash','Serbest nakit bakiyesi','Nakit (kısıtlı hariç)','mn USD','Period-end unrestricted cash and cash equivalents.'],
 ['debt_carrying','debt','Finansal borç / kira2','Defter brüt borcu','mn USD','Financial debt including finance leases, excluding operating leases.'],
 ['stock_based_compensation','sbc','Hisse bazlı ödeme','Hisse bazlı ödeme','mn USD','Stock-based compensation in the cash flow reconciliation.'],
 ['diluted_shares','diluted','Seyreltilmiş pay mn','Seyreltilmiş ağırlıklı pay','mn pay','GAAP weighted-average diluted shares in millions.'],
 ['share_dilution','dil_rate','GAAP pay dilüsyonu','GAAP pay seyrelmesi','%','(Weighted diluted shares − weighted basic shares) / weighted basic shares × 100.'],
];
const file='dist/data/financial-series.json';
const series=JSON.parse(fs.readFileSync(file,'utf8'));
const rows=[];
for(const [metric,key,sourceLabel,label,unit,definition] of fields){
 const i=lines.indexOf(sourceLabel);
 assert(i>=0,`Missing PDF row: ${sourceLabel}`);
 assert.deepEqual(series.metrics[metric]??[label,unit],[label,unit]);
 series.metrics[metric]=[label,unit];
 const percent=unit==='%';
 for(const [j,y] of years.entries()){
  const x=model.hist[y]?.[key], published=lines[i+j+1];
  assert(x===null||Number.isFinite(x),`${metric} FY${y}`);
  const value=x===null?null:percent?x*100:x;
  if(value===null)assert(metric==='cfo_ni'&&model.hist[y].net<=0&&published==='N/M');
  else {
   assert.match(published,percent?/^%-?[\d.]+,\d$/:/^-?[\d.]+,\d{2}$/);
   const printed=Number(published.replace('%','').replaceAll('.','').replace(',','.'));
   assert(Math.abs(printed-value)<=(percent?.05:.005)+1e-9,`${sourceLabel} FY${y}: ${published} vs ${value}`);
  }
  rows.push({reportId:report.id,ticker,reportDate,period:'FY'+y,periodEnd:y+'-12-31',metric,label,unit,value,
   status:value===null?'N/M':'rapor gerçekleşeni',sourcePage,valueTextFound:value===null?null:true,
   pdfUrl:'https://aliizzetkaya01.github.io/hisse-atlasi/'+report.file+'#page='+sourcePage,definition,formula:definition,modelSha256});
 }
}
assert.equal(rows.length,90);
series.rows=[...rows,...series.rows.filter(r=>r.reportId!==report.id)];
series.coverage=[{ticker,reportId:report.id,reportDate,periods:years.length,observations:rows.length},...series.coverage.filter(r=>r.reportId!==report.id)];
series.generatedAt=new Date().toISOString();
fs.writeFileSync(file,JSON.stringify(series));
console.log(JSON.stringify({ticker,annualObservations:rows.length,sourcePage}));
