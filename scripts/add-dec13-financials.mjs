// Append reviewed annual figures only. Original PDFs and prior observations are immutable.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {financialRows} from '../dist/market-financials.mjs';
import {financialSeries} from '../explorer-source/watch-utils.mjs';
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const hash=data=>createHash('sha256').update(data).digest('hex');
const file='dist/data/financial-series.json', data=read(file), all=read('dist/data/manifest.json').reports;
const group=[
 ['MBLY','2026-12-10',16,4.39,4,4.61],
 ['LITE','2026-12-12',16,574.78,650,415.57],
 ['PENG','2026-12-13',17,35.86,41,33.18]
];
const fields=[
 ['revenue','rev','Net satış','Satış','Net satış'],
 ['gross_profit','gp','Brüt kâr','Brüt kâr','Brüt kâr'],
 ['operating_income','op','Faaliyet kârı','Faaliyet kârı','Faaliyet kârı'],
 ['net_income','ni','Konsolide net kâr','Konsolide net kâr','Konsolide kâr'],
 ['cfo','cfo','CFO','CFO','CFO • süren'],
 ['capex_ppe','cap','Nakit PP&E','CapEx','CapEx • süren'],
 ['fcf_ppe','fcf','Dar FCF','Dar FCF','FCF • süren'],
 ['cash_unrestricted','cash','Nakit ve benzerleri','Kasa','Nakit'],
 ['stock_based_compensation','sbc','SBC / CFO','CFO SBC','Hisse ücreti • SBC'],
 ['eps_gaap','eps','Seyreltilmiş GAAP EPS','Seyr. GAAP EPS','GAAP seyreltilmiş'],
 ['eps_adjusted','adj_eps',null,'Yönetim düzeltilmiş EPS','Düz. EPS'],
 ['diluted_shares','ds','Seyreltilmiş ağırlıklı','Seyr. ağırlıklı mn pay','Seyreltilmiş • mn'],
 ['debt_carrying','debt_book','Fonlanmış borç',null,'Borç • defter']
];
for(const [index,[ticker,reportDate,basePage,spot,target,dcf]] of group.entries()){
 const root='../../work/'+ticker.toLowerCase()+'_'+reportDate+'/';
 const proof=read(root+'verified_delivery_'+reportDate+'.json');
 const r=all.find(z=>z.ticker===ticker&&z.date===reportDate);
 const log=proof.gmail??proof.gmail_sent;
 assert(log.labels.includes('SENT'));
 assert.equal(log.file,r.filename);assert.equal(r.bytes,log.bytes);
 assert.equal(hash(fs.readFileSync('dist/'+r.file)),r.sha256);assert.equal(r.sha256,proof.sha256);
 assert.deepEqual([r.kpis.spot.value,r.kpis.target.value,r.kpis.dcf.value],[spot,target,dcf]);
 const pdf=read('dist/'+r.dataFile);
 const model=fs.readFileSync(root+'actual.json'), modelSha256=hash(model);
 const H=JSON.parse(model).H,rows=[];
 const years=Object.keys(H);
 assert.equal(years.length,5);
 const pageRows=page=>pdf.tables.find(z=>z.page===page).rows.filter(z=>z.cells.length>=6);
 for(const [i,y] of years.entries()){
  const x=H[y], periodEnd=x.end??x.period_end;
  assert.equal(periodEnd.slice(0,4),y);
  const getCell=(page,name,value)=>{
   const candidates=pageRows(page).filter(row=>row.cells[0]===name);
   assert.equal(candidates.length,1,ticker+' '+name);
   const cell=candidates[0].cells[1+i].replaceAll('−','-');
   if(value===null){assert.equal(cell,'N/M');return cell}
   const numeric=Number(cell.replaceAll('.','').replace(',','.').replace('%',''));
   const tolerance=.5*10**-(cell.split(',')[1]?.length??0)+1e-7;
   assert(Number.isFinite(value)&&Math.abs(value-numeric)<=tolerance,JSON.stringify({ticker,y,name,value,cell}));
   return cell;
  };
  const add=(metric,value,sourcePage,sourceLabel,sourceValue,definition)=>{
   const [label,unit]=data.metrics[metric];
   const pdfUrl='https://aliizzetkaya01.github.io/hisse-atlasi/'+r.file+'#page='+sourcePage;
   rows.push({reportId:r.id,ticker,reportDate,period:'FY'+y,periodEnd,metric,label,unit,value,
    status:value==null?'N/M':'rapor gerçekleşeni',sourcePage,valueTextFound:value===null?null:sourceValue!==null,
    sourceLabel,sourceValue,pdfUrl,definition,formula:definition,modelSha256});
  };
  for (const [metric,key,...labels] of fields){
   const name=labels[index];if(!name)continue;
   const page=ticker==='PENG'&&['eps','adj_eps','ds','sbc'].includes(key)?18:basePage;
   const cell=getCell(page,name,x[key]);
   add(metric,x[key],page,name,cell,name+' • '+data.metrics[metric][0]+(ticker==='PENG'&&['rev','gp','op','cfo','cap','fcf'].includes(key)?' (süren faaliyetler)':''));
  }
  assert(Math.abs(x.cfo-x.cap-x.fcf)<.001);
  for(const [metric,num,den,formula,tag] of [
   ['gross_margin',x.gp,x.rev,'Brüt kâr / satış','Brüt marj'],
   ['operating_margin',x.op,x.rev,'Faaliyet kârı / satış','Faaliyet marjı'],
   ['fcf_margin',x.fcf,x.rev,'Dar FCF / satış','FCF marjı'],
   ['cfo_sales',x.cfo,x.rev,'CFO / satış','CFO / satış'],
   ['cfo_ni',ticker==='PENG'?x.cfo_total:x.cfo,x.ni,'Konsolide CFO / pozitif konsolide net kâr','CFO / net kâr']]){
   const value=den>0?num/den*100:null;
   const peng=ticker==='PENG';
   if(peng&&metric==='cfo_ni')getCell(basePage,'CFO • konsolide',num);
   const cell=peng?getCell(basePage,tag,value):null;
   add(metric,value,basePage,peng?tag:formula,cell,formula+' × 100'+(peng&&metric!=='cfo_ni'?' (süren faaliyetler)':''));
  }
 }
 assert.equal(new Set(rows.map(x=>x.metric+':'+x.period)).size,rows.length);
 for(const metric of new Set(rows.map(x=>x.metric))){
  const opt={ticker,reportId:r.id,metric,scale:'absolute'};
  const values=financialRows(rows,[r],opt).display;
  assert.equal(values.length,5);
  if(metric==='revenue')assert.equal(financialSeries(rows,{...opt,mode:'index'}).rows[0].displayValue,100);
 }
 data.rows=[...rows,...data.rows.filter(o=>o.reportId!==r.id)];
 data.coverage=[{ticker,reportId:r.id,reportDate,periods:years.length,observations:rows.length},...data.coverage.filter(o=>o.reportId!==r.id)];
 console.log(ticker,rows.length,r.file);
}
data.generatedAt=new Date().toISOString();
fs.writeFileSync(file,JSON.stringify(data));
