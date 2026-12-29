// Yayımlanmış PDF'lere dokunmadan site dizinindeki okuma/etiket hatalarını düzeltir.
import fs from 'node:fs';
export const corrections=JSON.parse(fs.readFileSync('corrections/archive-corrections.json','utf8'));
const seriesFixes=new Map(corrections.series.map(x=>[[x.reportId,x.period,x.metric].join('|'),x.set]));
export const correctCatalog=r=>({...r,...corrections.catalog[r.id]});
export const correctKpis=(id,kpis)=>({...kpis,...corrections.kpis[id]});
export const correctSeries=r=>{
 const set=seriesFixes.get([r.reportId,r.period,r.metric].join('|'));
 if(!set)return r;
 const next={...r,...set};
 if(set.sourcePage)next.pdfUrl=r.pdfUrl.replace(/#page=\d+$/,'#page='+set.sourcePage);
 return next;
};
// Aynı gün yayımlananlarda en yeni revizyon önce gelir (rev2, rev1, ilk rapor).
export const revisionNo=r=>Number(r.filename.match(/_rev(\d+)\.pdf$/i)?.[1]??(r.revision?1:0));
export const catalogOrder=(a,b)=>b.date.localeCompare(a.date)||a.company.localeCompare(b.company,'tr')||revisionNo(b)-revisionNo(a);
