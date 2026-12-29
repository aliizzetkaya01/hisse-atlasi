import fs from 'node:fs';
import {correctCatalog,correctSeries,catalogOrder} from './corrections.mjs';
const edit=(file,change,indent)=>{const d=JSON.parse(fs.readFileSync(file,'utf8'));change(d);fs.writeFileSync(file,JSON.stringify(d,null,indent));};
edit('dist/catalog.json',d=>{d.reports=d.reports.map(correctCatalog).sort(catalogOrder);},2);
edit('dist/data/financial-series.json',d=>{d.rows=d.rows.map(correctSeries);});
console.log('Katalog ve yıllık seri düzeltmeleri uygulandı.');
