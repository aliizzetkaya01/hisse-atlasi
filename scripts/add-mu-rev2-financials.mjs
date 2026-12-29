// MU rev2 (29.12.2026): rev1 yıllık serisi, PDF'i artık doğru GAAP marjını basan rev2'ye eşlenir. Rev1 satırları korunur.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const file='dist/data/financial-series.json', data=read(file), all=read('dist/data/manifest.json').reports;
const find=n=>all.find(r=>r.ticker==='MU'&&r.date==='2026-12-29'&&r.filename.endsWith(`_rev${n}.pdf`));
const old=find(1), next=find(2);
assert(old&&next);
const sec='Faaliyet marjı • US GAAP • SEC 8-K (FY2023 4. çeyrek açıklaması): ';
const figures={FY2022:'9.702 / 30.758 mn USD',FY2023:'−5.745 / 15.540 mn USD'};
const rows=data.rows.filter(r=>r.reportId===old.id).map(({correctionSource,...r})=>{
 const definition=correctionSource?sec+figures[r.period]+'; raporda yuvarlanarak gösterilir':r.definition;
 return {...r,reportId:next.id,status:'rapor gerçekleşeni',valueTextFound:true,pdfUrl:r.pdfUrl.replace(old.file,next.file),definition,formula:definition};
});
assert.equal(rows.length,15);
data.rows=[...rows,...data.rows.filter(r=>r.reportId!==next.id)];
data.coverage=[{ticker:'MU',reportId:next.id,reportDate:next.date,periods:5,observations:rows.length},...data.coverage.filter(c=>c.reportId!==next.id)];
data.generatedAt=new Date().toISOString();
fs.writeFileSync(file,JSON.stringify(data));
console.log('MU rev2',rows.length,next.file);
