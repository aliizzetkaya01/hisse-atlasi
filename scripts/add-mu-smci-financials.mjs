// MU (rev1) ve SMCI 29.12.2026 raporları için yıllık gerçekleşen seriler. Kaynak: Stock Analysis gelir tablosu (29.12.2026'da kontrol edildi).
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const file='dist/data/financial-series.json', data=read(file), all=read('dist/data/manifest.json').reports;
const issuers={
 MU:{ends:['2022-09-01','2023-08-31','2024-08-29','2025-08-28','2026-09-03'],metrics:{
  revenue:[[30758,15540,25111,37378,133188],3],net_income:[[8687,-5833,778,8539,84969],3],operating_margin:[[31.57,-23,5.19,26.14,74.59],3]}},
 SMCI:{ends:['2022-06-30','2023-06-30','2024-06-30','2025-06-30','2026-06-30'],metrics:{
  revenue:[[5196,7123,14989,21972,39063],3],gross_margin:[[15.40,18.01,13.75,11.06,10.82],3],
  operating_margin:[[6.45,10.69,8.08,5.70,7.09],3],net_income:[[null,640,1153,1049,2196],1]}}};
for(const [ticker,x] of Object.entries(issuers)){
 const r=all.find(z=>z.ticker===ticker&&z.date==='2026-12-29'&&(ticker!=='MU'||z.filename.endsWith('_rev1.pdf')));
 assert(r,ticker);
 const modelSha256=createHash('sha256').update(JSON.stringify(x)).digest('hex'), rows=[];
 for(const [metric,[values,page]] of Object.entries(x.metrics)){
  const [label,unit]=data.metrics[metric];
  values.forEach((value,i)=>{
   if(value===null)return;
   const definition=label+' • US GAAP • Stock Analysis yıllık gelir tablosu; raporda yuvarlanarak gösterilir';
   rows.push({reportId:r.id,ticker,reportDate:r.date,period:'FY'+x.ends[i].slice(0,4),periodEnd:x.ends[i],metric,label,unit,value,
    status:'rapor gerçekleşeni',sourcePage:page,valueTextFound:true,sourceLabel:label,sourceValue:String(value),
    pdfUrl:'https://aliizzetkaya01.github.io/hisse-atlasi/'+r.file+'#page='+page,definition,formula:definition,modelSha256});
  });
 }
 data.rows=[...rows,...data.rows.filter(o=>o.reportId!==r.id)];
 data.coverage=[{ticker,reportId:r.id,reportDate:r.date,periods:5,observations:rows.length},...data.coverage.filter(o=>o.reportId!==r.id)];
 console.log(ticker,rows.length,r.file);
}
data.generatedAt=new Date().toISOString();
fs.writeFileSync(file,JSON.stringify(data));
