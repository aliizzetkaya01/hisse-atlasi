import fs from 'node:fs';
import assert from 'node:assert/strict';
import {financialRows,parseCloseCsv} from '../dist/market-financials.mjs';
import {byPeriod,niceTicks,scaled as scaledPoints,direction,derive} from '../dist/market-compare.mjs';
const read=p=>fs.readFileSync('dist/'+p,'utf8');
const ref=JSON.parse(read('data/markets-reference.json'));
const reports=JSON.parse(read('data/market-reports.json'));
const canon=JSON.parse(read('data/manifest.json')).reports;
assert.equal(reports.length,canon.length);
for(const {id,kpis,file} of reports){const r=canon.find(r=>r.id===id);assert.equal(r.file,file);assert.deepEqual(r.kpis,kpis);}
assert.equal(ref.repo.at(-1)[1],36);
{const {unpack}=await import('../dist/market-rates.mjs'),{FED,HAZINE,curveAt,latestAuctions}=await import('../dist/market-us.mjs');
 const official=/^https:\/\/(www\.federalreserve\.gov|www\.newyorkfed\.org|home\.treasury\.gov|www\.treasurydirect\.gov)\//;
 for(const [conf,file] of [[FED,'fed-rates'],[HAZINE,'us-treasuries']]){const d=unpack(JSON.parse(read(`data/${file}.json`))),S=d.seriler;
  for(const [k,s] of Object.entries(S)){assert.match(s.kaynak,official,k);assert(s.rows.length&&s.rows.every(([x,v],i)=>x<=d.alindi&&Number.isFinite(v)&&(!i||x>s.rows[i-1][0])),k);}
  const ids=conf.groups.flatMap(g=>g[1].map(r=>r[0]));assert.equal(new Set(ids).size,ids.length);
  for(const id of [...ids,...conf.funds.list.map(r=>r[0]),...conf.presets.flatMap(p=>p[1])])assert(S[id],id);
  assert(conf.presets.every(p=>p[1].includes(conf.ana)||p[0][0]==='Bonolar'||p[0][0]==='TIPS vadeleri'));
  if(conf===FED)for(const [x,v] of S['hedef-ust'].rows){const lo=S['hedef-alt'].rows.findLast(r=>r[0]<=x)[1];assert(Math.abs(v-lo-.25)<1e-9,x);}
  else{const c=curveAt(S,d.alindi);assert.equal(c.v.length,14);assert(c.v.every(Number.isFinite));const m=new Map(S.n2.rows);for(const [x,v] of S['f10-2'].rows)assert(Math.abs(new Map(S.n10.rows.slice(-1)).get(x)-m.get(x)-v||0)<.006);
   const L=latestAuctions(d.ihaleler);assert.equal(L.length,18);for(const {a} of L){assert.match(a[8],official);assert(a[4]>1);}}
 }}
{const {easedPath,valueAt}=await import('../dist/market-rates.mjs'),S=JSON.parse(read('data/tcmb-rates.json')).seriler;
 assert.deepEqual(S.politika.rows.filter(r=>r[0]>=ref.repo[0][0]),ref.repo);
 for(const [k,s] of Object.entries(S)){assert(/^https:\/\/(www|evds3)\.tcmb\.gov\.tr\//.test(s.kaynak),k);assert(s.rows.length&&s.rows.every(([d,v],i)=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(v)&&(!i||d>s.rows[i-1][0])),k);}
 for(const [d,v] of S['gecelik-verme'].rows)assert(v>valueAt(S['gecelik-alma'],d));
 for(const [d,v] of S['net-fonlama'].rows)assert(Math.abs(v-valueAt(S['toplam-fonlama'],d)+valueAt(S.sterilizasyon,d))<.03,d);
 assert.equal(valueAt(S.politika,'2026-10-22'),37);assert.equal(valueAt(S.politika,'2026-10-23'),36);
 assert.equal(valueAt({tur:'gunluk',rows:[['2026-01-01',5]]},'2026-02-01'),null);
 assert.equal(easedPath([[0,10],[50,30]],100),'M0.0 10.0H50.0C63.0 10.0 63.0 30.0 76.0 30.0H100.0');}
assert(ref.repo.every(([d,v],i)=>Number.isFinite(v)&&(!i||d>ref.repo[i-1][0])));
for(const group of ['government','corporate','bills'])for(const [date,isin,rate,source] of ref[group]){
 assert.match(date,/^\d{4}-\d{2}-\d{2}$/);assert.match(isin,/^TR[A-Z0-9]{10}$/);
 assert(Number.isFinite(rate));
 if(group==='bills')assert(Number.isFinite(source));else assert.match(source,/^https:\/\//);
}
assert.match(read('index.html'),/href="yurt-disi\/">Veri laboratuvarı/);
for(const page of ['yurt-disi','yurt-ici','explore']){
 const html=read(page+'/index.html');
 assert.match(html,/class="site-head"/);assert.match(html,/href="\.\.\/style\.css/);assert.match(html,new RegExp(`href="../${page}/" aria-current="page"`));
}
assert.match(read('explore/index.html'),/src="\.\.\/explorer\.mjs/);
assert.match(read('markets/index.html'),/url=\.\.\/yurt-disi\//);
assert.match(read('yurt-disi/index.html'),/data-market="yurt-disi"/);
assert.doesNotMatch(read('yurt-disi/index.html'),/ASELS ·/);
assert.match(read('yurt-ici/index.html'),/ASELS ·/);
const fin=JSON.parse(read('data/financial-series.json')).rows;
const indi=canon.find(r=>!r.revision&&r.ticker==='INDI'&&r.date==='2026-11-22');
assert.equal(indi?.pageCount,22);
assert.equal(indi.kpis.spot.value,1.52);
assert.equal(indi.kpis.target.value,null);
assert.equal(indi.kpis.target.status,'kurulamadı');
assert.equal(indi.kpis.dcf,undefined);
const indiRows=fin.filter(r=>r.reportId===indi.id);
assert.equal(indiRows.length,64);
assert(indiRows.every(r=>r.sourcePage===18&&r.pdfUrl.endsWith(indi.file+'#page=18')));
assert(indiRows.filter(r=>r.metric==='cfo_ni').every(r=>r.value===null&&r.status==='N/M'));
assert(indiRows.some(r=>r.metric==='gross_margin_proxy'));
assert(!indiRows.some(r=>r.metric==='gross_margin'));
const indiCfo=financialRows(fin,reports,{ticker:'INDI',reportId:indi.id,metric:'cfo',scale:'absolute'});
assert.deepEqual(indiCfo.display,[['FY2021',-55.819],['FY2022',-76.746],['FY2023',-104.385],['FY2024',-58.601],['FY2025',-57.13]]);
const built=JSON.parse(read('explore/data-app-build.json'));
const snapPath=built.snapshot?.path??read('explore/index.html').match(/name="data-app-local-snapshot" content="([^"]+)"/)?.[1];
assert.match(snapPath,/^snapshot\.[a-f0-9]{64}\.json$/);
const explorer=JSON.parse(read('explore/'+snapPath));
assert(explorer.queries.archive.rows.some(r=>r.id===indi.id&&r.target===null&&r.potential===null));
assert.equal(explorer.queries.financials.rows.filter(r=>r.reportId===indi.id).length,64);
const nvts=canon.find(r=>!r.revision&&r.ticker==='NVTS'&&r.date==='2026-11-23');
assert.equal(nvts?.pageCount,22);
assert.equal(nvts.kpis.spot.value,7.33);
assert.equal(nvts.kpis.target.value,null);
assert.match(nvts.kpis.dcf.status,/^koşullu/);
assert.equal(nvts.kpis.dcf.value,1.65);
const nvtsRows=fin.filter(row=>row.reportId===nvts.id);
assert.equal(nvtsRows.length,90);
assert(nvtsRows.every(row=>row.sourcePage===17&&row.pdfUrl.endsWith(nvts.file+'#page=17')&&/^FY202[1-5]$/.test(row.period)));
assert.equal(nvtsRows.filter(row=>row.metric==='cfo_ni'&&row.status==='N/M'&&row.value===null).length,4);
assert.deepEqual(financialRows(fin,reports,{ticker:'NVTS',reportId:nvts.id,metric:'cfo',scale:'absolute'}).display,
 [['FY2021',-41.7],['FY2022',-44.497],['FY2023',-40.098],['FY2024',-58.823],['FY2025',-42.891]]);
assert.deepEqual(financialRows(fin,reports,{ticker:'NVTS',metric:'dcf',scale:'absolute'}).display,[['2026-11-23',1.65]]);
assert(explorer.queries.archive.rows.some(r=>r.id===nvts.id&&r.target===null&&r.potential===null&&r.dcf===1.65));
assert.deepEqual(explorer.queries.financials.rows.filter(r=>r.reportId===nvts.id),nvtsRows);
assert.match(read('data/financial-series.csv'),/"NVTS","2026-11-23","FY2025","cfo"/);
assert.match(read('index.html'),new RegExp(`href="${nvts.file}"`));
const nvda=fin.find(r=>r.ticker==='NVDA').reportId;
const base={ticker:'NVDA',reportId:nvda,metric:'cfo',scale:'index',from:'FY2024',to:'FY2026'};
const scaled=financialRows(fin,reports,base);
assert.equal(scaled.rows.length,3);assert.equal(scaled.display[0][1],100);
const dcf=financialRows(fin,reports,{...base,metric:'dcf',from:'',to:''});
assert(dcf.rows.length);assert.equal(dcf.normalized,false);assert(dcf.rows.every(r=>/^20\d\d-/.test(r.period)));
const negatives=financialRows([{ticker:'NVDA',reportId:nvda,metric:'cfo',period:'FY2024',unit:'USD',value:-1}],reports,base);
assert.equal(negatives.blocked,true);
assert.deepEqual(parseCloseCsv('Tarih;Kapanış\n2026-01-05;12,4\n2026-01-02;11,5'),[['2026-01-02',11.5],['2026-01-05',12.4]]);
assert.throws(()=>parseCloseCsv('date,close\n2026-01-02,1\n2026-01-02,2'));
// Tek büyük karşılaştırma grafiği: dönem sırası, eksen, ölçek, yön ve hesaplanan göstergeler
assert.deepEqual(['FY2025','9A26','FY2024','9A25'].sort(byPeriod),['FY2024','9A25','FY2025','9A26']);
{const k=niceTicks(-1264,17738);assert(k[0]<=-1264&&k.at(-1)>=17738&&k.includes(0));}
assert.equal(scaledPoints([{value:-1},{value:2}],'index').ok,false);
assert.deepEqual(scaledPoints([{value:50},{value:null},{value:75}],'index').points.map(p=>p.shown),[100,null,150]);
assert.deepEqual([[1,2],[-1,-2],[1,-2],[1,NaN],[0,1]].map(direction),['up','down','mixed',null,null]);
{const vst=fin.filter(r=>r.ticker==='VST'),extra=derive(vst),id=vst[0].reportId;
 const pick=(m,p)=>extra.find(r=>r.reportId===id&&r.metric===m&&r.period===p);
 assert.equal(pick('net_margin','FY2025').value,5.32);assert.equal(pick('fcf_per_share','FY2025').value,3.81);assert.equal(pick('fcf_per_share','FY2025').unit,'USD / pay');
 assert.equal(pick('revenue_growth','FY2025').value,2.98);assert.equal(pick('revenue_growth','FY2021'),undefined);assert(!extra.some(r=>r.metric==='operating_margin'));
 assert(derive(fin).every(r=>Number.isFinite(r.value)&&r.calculated&&r.status.startsWith('hesaplandı')));}
// Sayfaların yüklediği her modül, içeriğiyle eşleşen bir sürüm taşımalı (eski önbellekle karışmasın).
{const {createHash}=await import('node:crypto'),sha=f=>createHash('sha256').update(fs.readFileSync('dist/'+f)).digest('hex').slice(0,10);
 const deps=f=>[...read(f).matchAll(/from '\.\/([^']+)'/g)].flatMap(m=>[m[1],...deps(m[1])]);
 for(const page of ['yurt-disi','yurt-ici','explore']){const h=read(page+'/index.html'),map=JSON.parse(h.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports,entry=h.match(/type="module" src="\.\.\/([^?"]+)\?v=([^"]+)"/);
  assert.equal(entry[2],sha(entry[1]),page);assert(h.indexOf('importmap')<h.indexOf('type="module"'));
  for(const f of deps(entry[1]))assert.equal(map['../'+f],`../${f}?v=${sha(f)}`,page+' '+f);}}
console.log('Market routing, archived values and reference observations validated.');
