import assert from 'node:assert/strict';
import fs from 'node:fs';
import {batch,digest,read} from './add-december-archive.mjs';

// One reviewed historical table per report. Do not choose by a numeric hit
// anywhere on a page: check exact row, fiscal-year column and model precision.
const pages={MRAM:17,AXTI:16,ACMR:15,NVEC:14,VECO:16,LFUS:15,PDFS:16,IMOS:16,
  AEHR:16,PI:17,AAOI:17,VICR:16,IPGP:16,SYNA:16,SNDK:16};
const aliases={
 revenue:['Net satış','Satış','Gelir'],
 cfo:['CFO','İşletme nakdi','Nakit faaliyet (CFO)','Faaliyet nakdi','Faaliyet nakdi / RCF'],
 gross_profit:['Brüt kâr','GAAP brüt kâr'],
 operating_income:['Faaliyet kârı','Faaliyet EBIT','GAAP faaliyet kârı'],
 net_income:['Konsolide net kâr','Kons. net kâr'],
 eps_gaap:['GAAP seyreltilmiş EPS','Seyreltilmiş GAAP EPS','Seyreltilmiş EPS (GAAP)','GAAP seyr. EPS','Seyreltilmiş EPS'],
 eps_adjusted:['Düzeltilmiş EPS','Düzeltilmiş EPS · şirket','Yönetim düzeltilmiş EPS','Yönetim adjusted EPS','Yönetim düz. seyr. EPS','Yönetim düz. EPS','Yönetim adj. EPS','Şirket adjusted EPS'],
 capex_ppe:['PP&E CapEx','Dar PP&E CapEx','PP&E harcaması','Nakit PP&E alımı','Nakit CapEx','Brüt nakit CapEx','Nakit brüt CapEx','Brüt CapEx','CapEx'],
 fcf_ppe:['Dar FCF','PP&E FCF','FCF: CFO - PP&E','FCF','CFO - CapEx'],
 fcf_including_prepaid:['CFO - CapEx'],
 cash_unrestricted:['Nakit ve benzerleri','Kullanımı serbest nakit','Nakit','Dönem sonu nakit','Likit nakit','Kasa ve eşdeğer','Serbest nakit'],
 gross_margin:['Brüt marj','GAAP brüt marj'],
 operating_margin:['Faaliyet marjı','Faaliyet marjı (GAAP)'],
 cfo_sales:['CFO/net satış','CFO/satış','CFO / satış','CFO / net satış','CFO / gelir'],
 cfo_ni:['CFO / konsolide net kâr','CFO/konsolide kâr','CFO/net kâr','CFO / net kâr','CFO / kons. net kâr'],
 fcf_margin:['FCF marjı']
};
const defs={
 gross_profit:['Brüt kâr','mn USD'],
 fcf_including_prepaid:['FCF: PP&E ve ön ödemeler sonrası','mn USD'],
 cash_unrestricted:['Nakit (kısıtlı hariç)','mn USD'],
 capex_ppe:['Nakit PP&E harcaması','mn USD'],
 fcf_margin:['FCF marjı','%']
};
const descriptions={
 revenue:'Kaynak raporda kullanılan tam yıl satış/gelir.',
 cfo:'Faaliyetlerden sağlanan raporlanmış net nakit (CFO).',
 gross_profit:'Kaynak rapordaki konsolide brüt kâr.',
 cash_unrestricted:'Mali yıl sonunda nakit ve nakit benzerleri; ayrı menkul kıymet ve kısıtlı nakit hariç.',
 operating_income:'Konsolide faaliyet kârı; finansman tanımlı EBIT değil.',
 net_income:'Konsolide net kâr, kontrol gücü olmayan paylar dahil.',
 eps_gaap:'Raporlanan seyreltilmiş hisse başına kâr.',
 eps_adjusted:'Yönetim tarafından raporlanan düzeltilmiş seyreltilmiş hisse başına kâr.',
 capex_ppe:'Raporun dar FCF tanımındaki maddi duran varlık nakit alımı.',
 fcf_ppe:'Faaliyet nakdi − maddi duran varlık nakit alımı.',
 fcf_including_prepaid:'PDF Solutions rapor tanımı: faaliyet nakdi − nakit CapEx ve ekipman ön ödemeleri; dar PP&E FCF ile aynı değildir.',
 gross_margin:'Brüt kâr / satış × 100; yalnız aynı mali yıla ait pay ve payda.',
 operating_margin:'Faaliyet kârı / satış × 100.',
 fcf_margin:'(CFO − nakit PP&E) / satış × 100.',
 cfo_sales:'CFO / satış × 100.',
 cfo_ni:'CFO / pozitif konsolide net kâr × 100; sıfır veya negatif kâr N/M.'
};
const separate={PDFS:new Set(['capex_ppe','fcf_ppe','fcf_margin','cash_unrestricted'])};
const decimal=s=>{
 const v=s.replaceAll('−','-').replaceAll('%','').replace(/\s/g,'');
 if(!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(v))return null;
 return {value:Number(v.replaceAll('.','').replace(',','.')),places:v.split(',')[1]?.length??0};
};
const first=(z,...keys)=>keys.map(k=>z[k]).find(Number.isFinite);
const ratio=(a,b)=>Number.isFinite(a)&&b>0?100*a/b:null;
const synced=(cell,v)=>cell&&Number.isFinite(v)&&Math.abs(cell.value-v)<=.5*10**-cell.places+1e-8;
const file='dist/data/financial-series.json',series=read(file),m=read('dist/data/manifest.json');
const rows=[],coverage=[],skipped=[];
for(const [ticker,reportDate] of batch){
 const report=m.reports.find(r=>r.ticker===ticker&&r.date===reportDate);
 assert(report?.pageCount>0);
 const modelPath='../../work/'+ticker.toLowerCase()+'_'+reportDate+'/central.json';
 const bytes=fs.readFileSync(modelPath),model=read(modelPath),hist=model.H??model.hist;
 const pdf=read('dist/'+report.dataFile);
 const sourcePage=pages[ticker],table=pdf.tables.find(z=>z.page===sourcePage);
 assert.equal(pdf.report.sha256,report.sha256);
 const header=table.rows.find(r=>r.cells.slice(1,5).every(y=>/^20\d{2}$/.test(y))).cells;
 const fiscal=header.slice(1).filter(y=>/^20\d{2}$/.test(y));
 assert.deepEqual(fiscal,Object.keys(hist).filter(y=>/^20\d{2}$/.test(y)),ticker);
 const currency=ticker==='IMOS'?'TWD':'USD';
 assert(ticker!=='IMOS'||header[0].startsWith('TWD mn'));
 const modelSha256=digest(bytes),before=rows.length;
 for(const year of fiscal){
  const x=hist[year],idx=header.indexOf(year);
  const rev=x.rev,gp=x.gp??x.gross,op=x.op,ni=first(x,'ni','net'),cfo=x.cfo,cap=first(x,'cap_ppe','cap','capex'),
   fcf=Number.isFinite(cap)?cfo-cap:undefined;
  const values={revenue:rev,cfo,gross_profit:gp,operating_income:op,net_income:ni,
   eps_gaap:first(x,'eps','epsd'),eps_adjusted:x.adj_eps,capex_ppe:cap,
   fcf_ppe:fcf,fcf_including_prepaid:ticker==='PDFS'?x.fcf:null,cash_unrestricted:x.cash,
   gross_margin:ratio(gp,ticker==='VICR'?x.gaap_revenue_total:rev),
   operating_margin:ratio(op,ticker==='VICR'?x.gaap_revenue_total:rev),cfo_sales:ratio(cfo,rev),cfo_ni:ratio(cfo,ni),fcf_margin:ratio(fcf,rev)};
  const accepted=new Map();
  for(const metric of Object.keys(aliases)){
   if(separate[ticker]?.has(metric)||metric==='fcf_including_prepaid'&&ticker!=='PDFS')continue;
   const row=table.rows.find(r=>r.cells.length===header.length&&aliases[metric].includes(r.cells[0]));
   const core=['revenue','cfo','gross_profit','operating_income','net_income'].includes(metric);
   const cell=row?.cells[idx],v=values[metric],num=decimal(cell??'');
   let sourceLabel=row?.cells[0];
   // CFO/FCF rates without a printed ratio require two independently matched base rows.
   const components={gross_margin:['gross_profit','revenue'],operating_margin:['operating_income','revenue'],cfo_sales:['cfo','revenue'],cfo_ni:['cfo','net_income'],fcf_margin:['fcf_ppe','revenue']}[metric];
   const derived=!row&&components?.every(k=>accepted.has(k));
   if(derived)sourceLabel=components.map(k=>accepted.get(k)).join(' / ');
   const nm=metric==='cfo_ni'&&Number.isFinite(ni)&&ni<=0&&(derived||cell==='N/M');
   if(!(nm||synced(num,v)||derived&&Number.isFinite(v))){
    if(core)throw Error(ticker+' FY'+year+' '+metric+' mismatch: '+cell+' vs '+v);
    if(row&&Number.isFinite(v)&&cell!=='N/A'&&cell!=='N/M')skipped.push([ticker,year,metric,cell,v]);
    continue;
   }
   const [label,standardUnit]=series.metrics[metric]??defs[metric];
   series.metrics[metric]??=[label,standardUnit];
   const unit=standardUnit.replace('USD',currency);
   let definition=descriptions[metric];
   if(ticker==='IMOS'&&metric==='eps_gaap')definition+=' IFRS, TWD/adi pay; Nasdaq ADS başına USD değildir.';
   if(ticker==='SNDK'&&metric.startsWith('eps_'))definition+=' 8:1 bölünme sonrası; FY23–24 ayrıştırılmış geçmiş.';
   if(ticker==='VICR'&&['gross_margin','operating_margin'].includes(metric))definition='Kaynak rapordaki GAAP marjı; FY25 payda 45 mn USD patent uzlaşmasını da içerir.';
   if(ticker==='SYNA'&&metric==='cfo')definition+=' Raporun FY etiketi Haziran kapanışlıdır.';
   rows.push({reportId:report.id,ticker,reportDate,period:'FY'+year,periodEnd:x.end??null,metric,label,unit,
    value:nm?null:v,status:nm?'N/M':'rapor gerçekleşeni',sourcePage,valueTextFound:nm?null:!derived,
    sourceLabel,sourceValue:cell??null,pdfUrl:'https://aliizzetkaya01.github.io/hisse-atlasi/'+report.file+'#page='+sourcePage,
    definition,formula:definition,modelSha256});
   accepted.set(metric,sourceLabel);
  }
 }
 assert(rows.length-before>=fiscal.length*8,ticker);
 coverage.push({ticker,reportId:report.id,reportDate,periods:fiscal.length,observations:rows.length-before});
}
const newIds=new Set(coverage.map(r=>r.reportId)),key=r=>[r.reportId,r.period,r.metric].join(':');
assert.equal(new Set(rows.map(key)).size,rows.length);
series.rows=[...rows,...series.rows.filter(r=>!newIds.has(r.reportId))];
series.coverage=[...coverage,...series.coverage.filter(r=>!newIds.has(r.reportId))];
series.generatedAt=new Date().toISOString();
series.units='Mali dönem tutarları mn USD; IMOS mn TWD. EPS USD/pay; IMOS TWD/adi pay. Oranlar yüzde; mali yıllar takvim dönemiyle aynı olmak zorunda değildir.';
fs.writeFileSync(file,JSON.stringify(series));
console.log(JSON.stringify({coverage,observations:rows.length,excludedMismatches:skipped},null,2));
