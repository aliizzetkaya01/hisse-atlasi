import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {batch,digest,read} from './add-december-archive.mjs';
import {financialRows} from '../dist/market-financials.mjs';
import {financialSeries} from '../explorer-source/watch-utils.mjs';
import {correctCatalog,correctKpis,correctSeries,catalogOrder} from './corrections.mjs';

const previous=f=>JSON.parse(execFileSync('git',['show','8d5fe6f:'+f],{encoding:'utf8',maxBuffer:20*1024*1024}));
const catalog=read('dist/catalog.json'),manifest=read('dist/data/manifest.json'),fin=read('dist/data/financial-series.json');
const base=previous('dist/catalog.json'), prior=previous('dist/data/financial-series.json');
const ids=new Set(base.reports.map(r=>r.id));
assert(catalog.reports.length>=base.reports.length+batch.length);
assert.deepEqual(catalog.reports.filter(r=>ids.has(r.id)),base.reports.map(correctCatalog).sort(catalogOrder));
assert.deepEqual(fin.rows.filter(r=>ids.has(r.reportId)),prior.rows.map(correctSeries));
assert.deepEqual(manifest.reports.filter(r=>ids.has(r.id)),previous('dist/data/manifest.json').reports.map(r=>({...correctCatalog(r),kpis:correctKpis(r.id,r.kpis)})).sort(catalogOrder));
const build=read('dist/explore/data-app-build.json');
const snapshotPath='dist/explore/'+build.snapshot.path, snapshot=read(snapshotPath);
assert.equal(digest(fs.readFileSync(snapshotPath)),build.snapshot.sha256);
assert.equal(digest(fs.readFileSync('dist/explore/'+build.html.path)),build.html.sha256);
assert.deepEqual(snapshot.queries.financials.rows,fin.rows);
const coverage=[];
for(const [ticker,date] of batch){
 const r=manifest.reports.find(x=>x.ticker===ticker&&x.date===date);
 const raw=fs.readFileSync('dist/'+r.file);
 assert.equal(digest(raw),r.sha256);assert.equal(raw.length,r.bytes);
 const page=read('dist/'+r.dataFile);
 assert(page.pages.length===r.pageCount&&r.pageCount>0);
 assert.equal(snapshot.queries.archive.rows.find(x=>x.id===r.id).ticker,ticker);
 const rows=fin.rows.filter(x=>x.reportId===r.id),cols=Object.groupBy(rows,x=>x.metric);
 const n=cols.revenue.length;assert(n>=4&&n<=5);
 assert.equal(new Set(rows.map(x=>x.period+':'+x.metric)).size,rows.length);
 for(const x of rows){
  const t=page.tables.find(p=>p.page===x.sourcePage);
  const roi=(x.valueTextFound||x.sourceValue!==null)?t.rows.find(y=>y.cells[0]===x.sourceLabel):null;
  assert(x.pdfUrl.endsWith(r.file+'#page='+t.page));
  if(roi)assert(roi.cells.includes(x.sourceValue));
  assert(!x.periodEnd||x.periodEnd.startsWith(x.period.slice(2))||
   (x.ticker==='LFUS'&&x.period==='FY2021'&&x.periodEnd==='2022-01-01'));
  assert.equal(x.reportDate,r.date);
  if(x.metric==='cfo_ni'&&x.value===null)assert(cols.net_income.find(y=>y.period===x.period).value<=0);
 }
 const opt={ticker,reportId:r.id,metric:'revenue',scale:'absolute'};
 assert.equal(financialRows(fin.rows,manifest.reports,opt).display.length,n);
 assert.equal(financialSeries(fin.rows,{...opt,mode:'index'}).rows[0].displayValue,100);
 const k=cols.revenue[1].period;
 assert.equal(financialRows(fin.rows,manifest.reports,{...opt,from:k,to:k}).display[0][1],cols.revenue[1].value);
 assert.equal(cols.revenue[0].unit,ticker==='IMOS'?'mn TWD':'mn USD');
 if(ticker==='IMOS')assert.equal(cols.eps_gaap[0].unit,'TWD / pay');
 if(ticker==='VICR')assert(Math.abs(cols.gross_margin.find(x=>x.period==='FY2025').value-57.3069)<.0001);
 if(ticker==='PDFS')assert(!cols.fcf_ppe&&cols.fcf_including_prepaid.length===n);
 if(ticker==='SNDK')assert(r.kpis.spot.value===90.83&&r.kpis.target.value===110&&r.kpis.dcf.value===54.8);
 if(ticker==='SYNA')assert(r.kpis.target.value===55&&r.kpis.target.status.includes('bağımsız'));
 coverage.push({ticker,rows:rows.length});
}
console.log({oldReportsPreserved:ids.size,newPdfs:coverage.length,newObservations:coverage.reduce((s,r)=>s+r.rows,0),coverAndChartFiltersChecked:true});
