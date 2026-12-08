import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const month = (tick, n, name, sector) => [tick, '2026-' + (n >= 24 ? '11-' : '12-') + String(n).padStart(2,'0'), name, sector];
export const batch = [
  month('MRAM',24,'Everspin Technologies','Yarı iletken · MRAM'),
  month('AXTI',25,'AXT, Inc.','Yarı iletken · bileşik altlık'),
  month('ACMR',26,'ACM Research','Yarı iletken ekipmanı'),
  month('NVEC',27,'NVE Corporation','Yarı iletken · spintronik'),
  month('VECO',28,'Veeco Instruments','Yarı iletken ekipmanı'),
  month('LFUS',29,'Littelfuse','Elektronik · devre koruma'),
  month('PDFS',30,'PDF Solutions','Yarı iletken · üretim yazılımı'),
  month('IMOS',1,'ChipMOS Technologies','Yarı iletken · test ve paketleme'),
  month('AEHR',2,'Aehr Test Systems','Yarı iletken test ekipmanı'),
  month('PI',3,'Impinj','Yarı iletken · RAIN RFID'),
  month('AAOI',4,'Applied Optoelectronics','Optik ağ · yarı iletken'),
  month('VICR',5,'Vicor Corporation','Yarı iletken · güç modülleri'),
  month('IPGP',6,'IPG Photonics','Fotonik · fiber lazer'),
  month('SYNA',7,'Synaptics Incorporated','Yarı iletken · bağlantı ve arayüz'),
  month('SNDK',8,'Sandisk Corporation','Yarı iletken · NAND depolama')
];
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const read = file => JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const archive=process.argv[2];
if(archive) {
 const catalog=read('dist/catalog.json');
 const staged=[];
 for(const [ticker,date,company,sector] of batch) {
  const filename=`${ticker}_Gunluk_Hisse_Analizi_${date}.pdf`;
  const input=path.join(archive,filename), raw=fs.readFileSync(input);
  assert(raw.subarray(0,5).toString()==='%PDF-'&&raw.length>500000,filename);
  const sha256=digest(raw),id=sha256.slice(0,16),file='reports/'+id+'.pdf';
  const old=catalog.reports.find(r=>r.filename===filename||r.ticker===ticker&&r.date===date);
  if(old) {assert.equal(old.sha256,sha256,filename);continue;}
  assert(!catalog.reports.some(r=>r.id===id),filename);
  assert(!fs.existsSync('dist/'+file),filename);
  const wp=path.join('../../work',ticker.toLowerCase()+'_'+date);
  const checks=fs.readdirSync(wp).filter(n=>n.startsWith('verified_delivery_')&&n.endsWith('.json'));
  assert(checks.length>=1,`Missing QA delivery record: ${ticker}`);
  const check=read(path.join(wp,checks.at(-1)));
  const reportHash=check.sha256??check.archive_sha256;
  if(reportHash) assert.equal(reportHash.toLowerCase(),sha256,filename);
  staged.push({input,report:{id,ticker,company,date,sector,market:'NASDAQ / ABD',type:'Tam rapor',revision:false,filename,bytes:raw.length,sha256,file,origin:'Şirket araştırması'}});
 }
 for(const {input,report} of staged)fs.copyFileSync(input,'dist/'+report.file,fs.constants.COPYFILE_EXCL);
 catalog.reports.push(...staged.map(z=>z.report));
 catalog.reports.sort((a,b)=>b.date.localeCompare(a.date)||a.company.localeCompare(b.company,'tr'));
 catalog.catalogDate='2026-12-08';
 fs.writeFileSync('dist/catalog.json',JSON.stringify(catalog,null,2));
 console.log({added:staged.length,total:catalog.reports.length});
}
