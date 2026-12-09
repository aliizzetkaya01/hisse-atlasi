import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {financialRows} from '../dist/market-financials.mjs';
import {financialSeries} from '../explorer-source/watch-utils.mjs';

const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const ticker='AIP', reportDate='2026-12-09', sourcePage=16;
const work='../../work/aip_2026-12-09/';
const qa=read(work+'verified_delivery_2026-12-09.json');
const report=read('dist/data/manifest.json').reports.find(r=>r.ticker===ticker&&r.date===reportDate);
assert.equal(report?.sha256,qa.sha256);
const raw=fs.readFileSync('dist/'+report.file);
assert.equal(hash(raw),qa.sha256);
assert.equal(raw.length,qa.byte_count);
assert.equal(qa.gmail_sent.bytes,qa.byte_count);
assert.equal(report.pageCount,qa.pages_a4);
assert.equal(report.kpis.spot.value,17.77);
assert.equal(report.kpis.target.value,null);
assert.equal(report.kpis.target.conditionalLow,14.8);
assert.equal(report.kpis.target.conditionalHigh,20);
assert.equal(report.kpis.dcf.value,4.8);
assert.equal(report.kpis.dcf.status,'koşullu stratejik DCF; 12A hedef değil');
const pdf=read('dist/'+report.dataFile);
const table=pdf.tables.find(z=>z.page===sourcePage);
const years=['2021','2022','2023','2024','2025'];
const header=['USD mn / oran',...years,'TTM'];
assert.deepEqual(table.rows[0].cells,header);
assert.equal(pdf.report.sha256,qa.sha256);
const modelBytes=fs.readFileSync(work+'central.json');
const modelSha256=hash(modelBytes), {H}=JSON.parse(modelBytes);
const file='dist/data/financial-series.json';
const series=read(file), rows=[];
const pdfUrl='https://aliizzetkaya01.github.io/hisse-atlasi/'+report.file+'#page='+sourcePage;
const fields=[
 ['revenue','rev','Net satış','Raporlanan konsolide net satış.'],
 ['gross_profit','gp','Brüt kâr','Raporlanan konsolide brüt kâr.'],
 ['operating_income','op','Faaliyet EBIT','GAAP faaliyet kârı; finansman tanımlı EBIT değildir.'],
 ['net_income','ni','Konsolide net kâr','Raporlanan konsolide net kâr veya zarar.'],
 ['cfo','cfo','CFO','Faaliyetlerden sağlanan raporlanmış net nakit.'],
 ['capex_ppe','cap_ppe','Nakit PP&E','Nakit maddi duran varlık alımı.'],
 ['fcf_ppe','fcf','Dar FCF','CFO − nakit PP&E.'],
 ['stock_based_compensation','sbc','SBC','Nakit akışı mutabakatındaki hisse bazlı ödeme.'],
 ['cash_unrestricted','cash','Nakit ve benzerleri','Mali yıl sonu; kısıtlı nakit ve menkul kıymet hariç.'],
 ['debt_carrying','debt_book','Brüt finansal borç','Defter brüt borcu; faaliyet kiraları hariç.'],
 ['eps_gaap','eps','Seyreltilmiş GAAP EPS','Raporlanan GAAP seyreltilmiş hisse başına kâr veya zarar.'],
 ['eps_adjusted','adj_eps','Yönetim düzeltilmiş EPS','Yönetimin raporladığı düzeltilmiş seyreltilmiş hisse başına kâr veya zarar.'],
 ['diluted_shares','ds','Seyreltilmiş ağırlıklı pay','Mali yıl ağırlıklı seyreltilmiş pay sayısı; zarar halinde antidilütif ödüller hariç.']
];
const derived=[
 ['gross_margin',x=>100*x.gp/x.rev,['gross_profit','revenue'],'Brüt kâr / satış × 100.'],
 ['operating_margin',x=>100*x.op/x.rev,['operating_income','revenue'],'Faaliyet kârı / satış × 100.'],
 ['fcf_margin',x=>100*x.fcf/x.rev,['fcf_ppe','revenue'],'Dar FCF / satış × 100.'],
 ['cfo_sales',x=>100*x.cfo/x.rev,['cfo','revenue'],'CFO / satış × 100.'],
 ['cfo_ni',x=>x.ni>0?100*x.cfo/x.ni:null,['cfo','net_income'],'CFO / pozitif konsolide net kâr × 100; sıfır veya zararda N/M.']
];
for(const [i,year] of years.entries()){
 const x=H[year];
 assert.equal(x.end,year+'-12-31');
 const row=(metric,value,sourceLabel,sourceValue,definition)=>{
  const [label,unit]=series.metrics[metric];
  return {reportId:report.id,ticker,reportDate,period:'FY'+year,periodEnd:x.end,metric,label,unit,value,
   status:value===null?'N/M':'rapor gerçekleşeni',sourcePage,valueTextFound:value===null?null:sourceValue!==null,
   sourceLabel,sourceValue,pdfUrl,definition,formula:definition,modelSha256};
 };
 const available=new Map();
 for(const [metric,key,sourceLabel,definition] of fields){
  const matches=table.rows.filter(r=>r.cells.length===header.length&&r.cells[0]===sourceLabel);
  assert.equal(matches.length,1,sourceLabel);
  const cell=matches[0].cells[i+1], value=x[key];
  assert.match(cell,/^-?\d+,\d{2,3}$/);
  assert(Number.isFinite(value)&&Math.abs(value-Number(cell.replace(',','.')))<=.5*10**-(cell.split(',')[1].length)+1e-9,sourceLabel+' FY'+year+': '+value+' ≠ '+cell);
  rows.push(row(metric,value,sourceLabel,cell,definition));available.set(metric,sourceLabel);
 }
 for(const [metric,calculate,components,definition] of derived) {
  assert(components.every(k=>available.has(k)));
  const v=calculate(x);
  assert(v===null?metric==='cfo_ni'&&x.ni<=0:Number.isFinite(v));
  rows.push(row(metric,v,components.map(k=>available.get(k)).join(' / '),null,definition));
 }
}
assert.equal(new Set(rows.map(x=>x.period+':'+x.metric)).size,90);
const opt={ticker,reportId:report.id,metric:'revenue',scale:'absolute'};
assert.equal(financialRows(rows,[report],opt).display.length,5);
assert.equal(financialRows(rows,[report],{...opt,from:'FY2025'}).display[0][1],H['2025'].rev);
assert.equal(financialSeries(rows,{...opt,mode:'index'}).rows[0].displayValue,100);
assert(financialRows(rows,[report],{...opt,metric:'cfo_ni'}).display.every(([,v])=>v===null));
series.rows=[...rows,...series.rows.filter(r=>r.reportId!==report.id)];
series.coverage=[{ticker,reportId:report.id,reportDate,periods:years.length,observations:rows.length},...series.coverage.filter(r=>r.reportId!==report.id)];
series.generatedAt=new Date().toISOString();
fs.writeFileSync(file,JSON.stringify(series));
console.log(JSON.stringify({ticker,reportId:report.id,annualObservations:rows.length,sourcePage}));
