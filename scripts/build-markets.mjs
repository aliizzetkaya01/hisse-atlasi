import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {revisionNo} from './corrections.mjs';
import {bi,header,footer,labTabs,styles} from '../site-source/shell.mjs';
const {reports}=JSON.parse(fs.readFileSync('dist/data/manifest.json','utf8'));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dataset=reports.map(({id,ticker,company,market,date,revision,filename,type,file,kpis,interactive})=>({id,ticker,company,market,date,revision,revisionNo:revisionNo({revision,filename}),type,file,kpis,interactive}));
fs.writeFileSync('dist/data/market-reports.json',JSON.stringify(dataset));
// Sürüm, dosyanın içeriğinden gelir: içerik değişince adres de değişir. Alt modüller importmap ile sürümlenir;
// yoksa tarayıcı yeni sayfayı önbellekteki eski modülle birleştirir ve sayfa "Veri yükleniyor"da kalır.
const v=f=>f+'?v='+createHash('sha256').update(fs.readFileSync('dist/'+f)).digest('hex').slice(0,10);
const MODULES=['i18n.mjs','market-compare.mjs','market-rates.mjs','market-us.mjs'];
const importmap=`<script type="importmap">${JSON.stringify({imports:Object.fromEntries(MODULES.map(f=>['../'+f,'../'+v(f)]))})}</script>`;
const pages=[
 ['yurt-disi','Yurt dışı piyasalar:','hisseler, Fed faizleri ve ABD Hazine kâğıtları','International markets:','equities, Fed rates and US Treasuries'],
 ['yurt-ici','Yurt içi piyasalar:','BIST hisseleri, tahviller ve TCMB verileri','Türkiye:','BIST equities, bonds and central bank data'],
 ['explore','Rapor içinde ara:','metni oku, raporları karşılaştır','Search inside reports:','read the text, compare reports']];
for(const [slug,a,b,enA,enB] of pages){
 const rows=slug==='explore'?dataset:dataset.filter(r=>(r.market==='BIST')===(slug==='yurt-ici'));
 const fallback=rows.map(r=>`<li>${esc(r.ticker)} · ${esc(r.company)} · <a href="../${esc(r.file)}">${esc(r.date)} PDF</a></li>`).join('');
 const loading=`<p role="status">${bi('Veri yükleniyor…','Loading data…')}</p>`;
 const body=slug==='explore'?`<div id="explorer">${loading}</div>`:`<div id="lab-controls"></div><div id="lab-view">${loading}</div>`;
 fs.mkdirSync('dist/'+slug,{recursive:true});
 fs.writeFileSync('dist/'+slug+'/index.html',`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${a.replace(':','')} · Hisse Atlası</title>${styles('../')}<link rel="stylesheet" href="../${v('market-lab.css')}">${importmap}</head>
<body>${header('../','lab')}
<main class="market-lab" data-market="${slug}">${labTabs(slug)}<div class="page-head"><h1><span class="tr" lang="tr"><b>${a}</b> ${b}</span><span class="en" lang="en"><b>${enA}</b> ${enB}</span></h1></div>${body}<noscript><ul>${fallback}</ul></noscript></main>
${footer('../')}<script type="module" src="../${v(slug==='explore'?'explorer.mjs':'market-lab.mjs')}"></script></body></html>`);
}
fs.mkdirSync('dist/markets',{recursive:true});
fs.writeFileSync('dist/markets/index.html','<!doctype html><html lang="tr"><meta charset="utf-8"><title>Hisse Atlası · Veri Laboratuvarı</title><meta http-equiv="refresh" content="0; url=../yurt-disi/"><a href="../yurt-disi/">Yurt Dışı / International</a><script>const u=new URL("../yurt-disi/",location.href);u.search=location.search;location.replace(u)</script></html>');
