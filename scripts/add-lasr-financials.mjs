// Append reviewed annual figures only. Original PDFs and prior observations are immutable.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {financialRows} from '../dist/market-financials.mjs';
import {financialSeries} from '../explorer-source/watch-utils.mjs';
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const hash=data=>createHash('sha256').update(data).digest('hex');
const file='dist/data/financial-series.json', data=read(file), all=read('dist/data/manifest.json').reports;
const group=[['LASR','2026-12-21',12,45.82,null,null]];
const fields=[
 ['revenue','rev','Gelir'],['operating_income','op','Faaliyet kârı'],
 ['net_income','ni','Net kâr'],['cfo','cfo','CFO'],['capex_ppe','cap','CapEx'],['fcf_ppe','fcf','FCF'],
 ['cash_unrestricted','cash','Nakit'],['stock_based_compensation','sbc','Pay bazlı gider'],
 ['gross_profit','gp','Brüt kârı'],['eps_adjusted','adj_eps','Düzeltilmiş EPS'],['eps_gaap','eps','Seyreltilmiş EPS'],
 ['diluted_shares','ds','Seyreltilmiş (mn)'],['debt_carrying','debt','Finansal borç']
];
for(const [index,[ticker,reportDate,basePage,spot,target,dcf]] of group.entries()){
 const root='../../work/'+ticker.toLowerCase()+'_'+reportDate+'/';
 const proof=read(root+'verified_delivery_'+reportDate+'.json');
 const r=all.find(z=>z.ticker===ticker&&z.date===reportDate);
 const log=proof.gmail??proof.gmail_sent;
 assert(log.labels.includes('SENT'));
 assert.equal(log.file,r.filename);assert.equal(r.bytes,log.bytes);
 assert.equal(hash(fs.readFileSync('dist/'+r.file)),r.sha256);assert.equal(r.sha256,proof.sha256);
 assert.deepEqual([r.kpis.spot.value,r.kpis.target?.value??null,r.kpis.dcf?.value??null],[spot,target,dcf]);
 const pdf=read('dist/'+r.dataFile);
 const model=fs.readFileSync(root+'clean.json'), modelSha256=hash(model);
 assert.deepEqual([r.kpis.target.conditionalLow,r.kpis.target.conditionalHigh],[24,53]);
 const H=Object.fromEntries(Object.entries(JSON.parse(model)).slice(0,5).map(([k,x])=>['20'+k.slice(-2),{...x,rev:x.sales,ni:x.profit,ds:x.diluted,cap:x.capex}])),rows=[];
 const adjusted=read(root+'adjusted.json'); for(const [y,x] of Object.entries(H))x.adj_eps=adjusted['FY'+y.slice(-2)].eps;
 const years=Object.keys(H);
 assert.equal(years.length,5);
 for(const [i,y] of years.entries()){
  const x=H[y], periodEnd=x.end;
  assert.equal(periodEnd.slice(0,4),y);
  const getCell=(page,name,value)=>{
   const cells=pdf.pages[page-1].text.split('\n'),start=cells.indexOf(name);
   assert(start>0 && cells.includes('FY'+y.slice(-2)));
   const cell=cells[start+1+i].replaceAll('−','-');
   if(value===null){assert(['N/M','N/A'].includes(cell));return cell}
   const numeric=Number(cell.replaceAll('.','').replace(',','.').replace('%',''));
   const tolerance=.5*10**-(cell.split(',')[1]?.length??0)+1e-7;
   assert(Number.isFinite(value)&&Math.abs(value-numeric)<=tolerance,JSON.stringify({ticker,y,name,value,cell}));
   return cell;
  };
  const add=(metric,value,sourcePage,sourceLabel,sourceValue,definition)=>{
   const [label,unit]=data.metrics[metric];
   const pdfUrl='https://aliizzetkaya01.github.io/hisse-atlasi/'+r.file+'#page='+sourcePage;
   rows.push({reportId:r.id,ticker,reportDate,period:'FY'+y,periodEnd,metric,label,unit,value,
    status:value==null?sourceValue:'rapor gerçekleşeni',sourcePage,valueTextFound:value===null?null:sourceValue!==null,
    sourceLabel,sourceValue,pdfUrl,definition,formula:definition,modelSha256});
  };
  for (const [metric,key,...labels] of fields){
   const name=labels[index];if(!name)continue;
   const page=['eps','adj_eps','ds','sbc'].includes(key)?13:basePage;
   const cell=getCell(page,name,x[key]);
   add(metric,x[key],page,name,cell,name+(key==='adj_eps'?' • non-GAAP • ':' • US GAAP • ')+data.metrics[metric][0]);
  }
  assert(Math.abs(x.cfo-x.cap-x.fcf)<.001);
  for(const [metric,num,den,formula,tag] of [
   ['gross_margin',x.gp,x.rev,'Brüt kâr / satış','Brüt marjı'],['operating_margin',x.op,x.rev,'Faaliyet kârı / satış','Faaliyet marjı'],
   ['fcf_margin',x.fcf,x.rev,'Dar FCF / satış','FCF marjı'],
   ['cfo_sales',x.cfo,x.rev,'CFO / satış','CFO / satış'],
   ['cfo_ni',x.cfo,x.ni,'Konsolide CFO / pozitif konsolide net kâr','CFO / net kâr']]){
   const value=num!==null&&den>0?num/den*100:null;
   const cell=getCell(basePage,tag,value);
   add(metric,value,basePage,tag,cell,formula+' × 100');
  }
 }
 assert.equal(new Set(rows.map(x=>x.metric+':'+x.period)).size,rows.length);
 for(const metric of new Set(rows.map(x=>x.metric))){
  const opt={ticker,reportId:r.id,metric,scale:'absolute'};
  const values=financialRows(rows,[r],opt).display;
  assert.equal(values.length,5);
  if(metric==='revenue'){
    assert.equal(financialSeries(rows,{...opt,mode:'index'}).allowed,true);
    assert.equal(financialSeries(rows,{...opt,mode:'index',from:'FY2023'}).rows[0].displayValue,100);
   }
 }
 data.rows=[...rows,...data.rows.filter(o=>o.reportId!==r.id)];
 data.coverage=[{ticker,reportId:r.id,reportDate,periods:years.length,observations:rows.length},...data.coverage.filter(o=>o.reportId!==r.id)];
 console.log(ticker,rows.length,r.file);
}
data.generatedAt=new Date().toISOString();
fs.writeFileSync(file,JSON.stringify(data));
