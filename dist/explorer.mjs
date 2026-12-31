// Rapor içinde arama, okuma ve karşılaştırma. Kaynak: data/manifest.json, data/search-index.json, data/reports/*.json
import {getLanguage,saveLanguage,translate} from './i18n.mjs';
const $=s=>document.querySelector(s), root=$('#explorer');
let lang=getLanguage();
const t=(tr,en)=>lang==='en'?en:tr, tl=s=>translate(s,lang);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=(x,d=2)=>Number(x).toLocaleString(lang==='en'?'en-US':'tr-TR',{maximumFractionDigits:d});
const fold=s=>String(s??'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
const money=k=>k?.value==null?null:n(k.value)+' '+k.currency;
const gap=r=>{const s=r.kpis.spot,g=r.kpis.target;return s?.value>0&&g?.value>0&&s.currency===g.currency?(g.value/s.value-1)*100:null};
const pct=v=>(v>0?'+':'')+n(v,1)+'%';
const target=r=>{const g=r.kpis.target;
 if(g?.value!=null)return money(g);
 if(Number.isFinite(g?.conditionalLow))return n(g.conditionalLow)+'–'+n(g.conditionalHigh)+' '+g.conditionalCurrency+t(' (koşullu aralık)',' (conditional range)');
 return g?t('Kurulamadı','Not established'):t('Eşleştirilemedi','Not matched')};
const label=r=>r.ticker+' · '+r.date+(r.revision?' · rev'+(r.filename.match(/_rev(\d+)/i)?.[1]??''):'');
const read=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()};
const query=new URLSearchParams(location.search);
let all=[],texts=null,loading=null,doc=null,textError=false;
const s={q:query.get('q')||'',sector:'',from:'',to:'',id:query.get('report')||'',ids:[],inside:'',page:0,mode:'text'};
const named=r=>fold([r.company,r.ticker,r.sector,r.sectorDetail].join(' ')).includes(fold(s.q));
const filtered=()=>all.filter(r=>(!s.sector||r.sector===s.sector)&&(!s.from||r.date>=s.from)&&(!s.to||r.date<=s.to)&&(!s.q||named(r)||texts?.get(r.id)?.includes(fold(s.q))));
// 5 MB'lık metin dizini yalnız arama yapılınca indirilir.
function loadTexts(){return loading??=read('../data/search-index.json').then(d=>{texts=new Map(d.map(r=>[r.id,fold(r.text)]))}).catch(()=>{textError=true}).then(renderList)}
const field=(id,name,html,cls='')=>`<label class="${cls}">${name}${html.replace('>',` id="x-${id}">`)}</label>`;
const options=(list,value)=>list.map(([v,l])=>`<option value="${esc(v)}"${String(v)===String(value)?' selected':''}>${esc(l)}</option>`).join('');
const hbars=(rows,fmt)=>{const max=Math.max(...rows.map(r=>Math.abs(r[1])),1e-9);return `<div class="hbars">${rows.map(([l,v],i)=>`<span>${esc(l)}</span><span class="hbar${i?'':' hi'}"><i style="width:${(Math.abs(v)/max*78).toFixed(1)}%"></i>${esc(fmt(v))}</span>`).join('')}</div>`};
const table=(caption,head,rows)=>`<div class="lab-table"><table><caption>${caption}</caption><thead><tr>${head.map(([h,c])=>`<th scope="col" class="${c||''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${head[i][1]||''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

function skeleton(){
 root.innerHTML=`<section aria-label="${t('Arşiv filtreleri','Archive filters')}"><div class="lab-controls">
 ${field('q',t('Bütün raporlarda ara','Search all reports'),`<input type="search" value="${esc(s.q)}" placeholder="${t('Şirket, hisse kodu veya raporda geçen kelime','Company, ticker or a word in a report')}">`,'wide')}
 ${field('sector',t('Sektör','Sector'),`<select>${options([['',t('Tüm sektörler','All sectors')],...[...new Set(all.map(r=>r.sector))].sort((a,b)=>a.localeCompare(b,'tr')).map(v=>[v,tl(v)])],s.sector)}</select>`)}
 ${field('from',t('Başlangıç','From'),`<input type="date" value="${s.from}">`)}${field('to',t('Bitiş','To'),`<input type="date" value="${s.to}">`)}
 <button type="button" class="lab-btn" data-reset>${t('Temizle','Clear')}</button></div>
 <p id="x-status" role="status"></p><div id="x-list"></div></section>
 <section class="lab-card" id="oku"></section><section class="lab-card" id="karsilastir"></section><section class="lab-card" id="kapsam"></section>`;
 renderList();renderReader();renderCompare();
}
function renderList(){
 if(!$('#x-list'))return;
 const rows=filtered(),scroll=$('.report-list')?.scrollTop||0;
 $('#x-status').textContent=`${rows.length} ${t('rapor','reports')} · ${new Set(rows.map(r=>r.ticker)).size} ${t('şirket','companies')} · ${n(rows.reduce((a,r)=>a+r.pageCount,0))} ${t('sayfa','pages')}`+(s.q&&!texts?' · '+(textError?t('Rapor metinleri yüklenemedi; yalnız şirket ve hisse adlarında arandı.','Report text could not load; only company and ticker names were searched.'):t('Rapor metinleri taranıyor…','Searching report text…')):'');
 $('#x-list').innerHTML=rows.length?table(t('Okumak için hisse koduna basın. Karşılaştırmaya en fazla 5 rapor eklenir.','Select a ticker to read its report. Compare up to 5 reports.'),[[t('Hisse','Ticker')],[t('Şirket','Company')],[t('Tarih','Date')],[t('Sektör','Sector')],[t('Karşılaştır','Compare')]],rows.map(r=>{const on=s.ids.includes(r.id);return [`<button type="button" class="link-btn" data-open="${r.id}" aria-label="${esc(label(r))} ${t('raporunu oku','read report')}">${esc(r.ticker)}</button>`,esc(r.company),r.date+(r.revision?` <span class="badge rev">rev${esc(r.filename.match(/_rev(\d+)/i)?.[1]??'')}</span>`:''),esc(tl(r.sector)),`<button type="button" class="lab-btn" data-compare="${r.id}" aria-pressed="${on}" aria-label="${esc(label(r))} ${t('karşılaştırmaya ekle','add to comparison')}"${!on&&s.ids.length>=5?' disabled':''}>${on?t('✓ Eklendi','✓ Added'):t('+ Ekle','+ Add')}</button>`]})):`<p class="lab-warn">${t('Bu aramaya uyan rapor yok. Kelimeyi kısaltın veya filtreleri temizleyin.','No report matches. Shorten the word or clear the filters.')}</p>`;
 const box=$('#x-list .lab-table');
 if(box){box.classList.add('report-list');box.tabIndex=0;box.scrollTop=scroll;box.querySelector(`[data-open="${s.id}"]`)?.closest('tr').setAttribute('aria-current','true')}
 const count=Object.entries(Object.groupBy(rows,r=>r.sector)).map(([k,v])=>[tl(k),v.length]).sort((a,b)=>b[1]-a[1]);
 const has=f=>rows.filter(f).length;
 $('#kapsam').innerHTML=`<h2><b>${t('Kapsam:','Coverage:')}</b> ${t('hangi sektörde kaç rapor var?','how many reports per sector?')}</h2><div class="two"><div>${count.length?hbars(count,v=>n(v)):''}</div><div><div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="kpi"><strong>${has(r=>r.kpis.spot?.value!=null)}</strong><span>${t('spot fiyatı okunan','with a spot price')}</span></div><div class="kpi"><strong>${has(r=>r.kpis.target?.value!=null)}</strong><span>${t('12 aylık hedefi olan','with a 12-month target')}</span></div><div class="kpi"><strong>${has(r=>r.kpis.dcf?.value!=null)}</strong><span>${t('kapağında DCF olan','with a cover DCF')}</span></div></div><p class="lab-note">${t('Eksik değer sıfır sayılmaz. Sayılar seçili filtreye uyan raporları gösterir; sektör ağırlığı veya yatırım puanı değildir.','Missing values are never zero. Counts follow the active filters; they are not sector weights or investment scores.')}</p><p><button type="button" class="lab-btn" data-json>${t('Listedeki raporları JSON indir','Download listed reports as JSON')}</button></p><p><a href="../data/catalog.csv" download>${t('Bütün arşiv, CSV','Full archive, CSV')}</a> · <a href="../data/financial-series.csv" download>${t('Yıllık finansal seriler, CSV','Annual financial series, CSV')}</a> · <a href="../data/manifest.json">${t('Veri kapsamı, JSON','Data coverage, JSON')}</a></p></div></div>`;
}
function history(r){
 const rows=all.filter(x=>x.ticker===r.ticker).sort((a,b)=>a.date.localeCompare(b.date)||Number(a.revision)-Number(b.revision));
 if(rows.length<2)return '';
 return `<h3>${t('Bu şirketin raporları','Reports on this company')}</h3>`+table(t('Her satır kendi rapor tarihine aittir; fiyat serisi değildir.','Each row belongs to its own report date; this is not a price series.'),[[t('Rapor','Report')],['Spot','num'],[t('12 aylık hedef','12-month target'),'num'],['DCF','num'],[t('Görüş','View')]],rows.map(x=>[x.id===r.id?`<b>${esc(label(x))}</b>`:`<button type="button" class="link-btn" data-open="${x.id}">${esc(label(x))}</button>`,esc(money(x.kpis.spot)??'—'),esc(target(x)),esc(money(x.kpis.dcf)??'—'),esc(tl(x.kpis.outlook?.value??'—'))]));
}
function renderReader(){
 const r=all.find(x=>x.id===s.id),box=$('#oku');if(!r||!box)return;
 const k=r.kpis,g=gap(r),charts=r.market==='BIST'?'../yurt-ici/':'../yurt-disi/';
 const cards=[[target(r),t('12 aylık hedef','12-month target')+(k.target?.status==='olasılık ağırlıklı hedef'?' · '+t('olasılık ağırlıklı','probability-weighted'):'')],[money(k.spot)??'—',t('rapor tarihindeki fiyat','price at report date')],[g==null?'—':pct(g),t('hedefin fiyata farkı','target versus price')],[tl(k.outlook?.value??'—'),t('görüş','view')]];
 const why=k.outlook?.reason?`<li>${t('Görüşün gerekçesi','Reason for the view')}: ${esc(t(k.outlook.reason,k.outlook.reasonEn))} (${t('sayfa','page')} ${k.outlook.reasonPage})</li>`:'';
 const quotes=why+['target','spot','dcf'].filter(x=>k[x]?.quote).map(x=>`<li>${t('Kapak alıntısı','Cover quote')}: ${esc(k[x].quote.replace(/\s+/g,' '))}</li>`).join('');
 box.innerHTML=`<p class="eyebrow">${esc(r.ticker)} · ${r.date} · ${esc(r.market)}</p><h2><b>${esc(r.company)}:</b> ${esc(tl(r.sectorDetail??r.sector))}</h2>
 <div class="kpis" style="margin-block:16px">${cards.map(([v,l],i)=>`<div class="kpi text${i?'':' hi'}"><strong>${esc(v)}</strong><span>${l}</span></div>`).join('')}</div>
 <p class="lab-warn">${t('Bu değerler raporun kendi tarihine aittir; güncel fiyat veya güncel görüş değildir.','These values belong to the report date; they are not current prices or views.')}${k.dcf?.value!=null?' DCF: '+esc(money(k.dcf))+'.':''}</p>
 <p class="lab-links"><a class="btn" href="../${esc(r.file)}">${t('PDF’yi aç','Open PDF')}</a><a href="${charts}?ticker=${encodeURIComponent(r.ticker)}">${t('Fiyat ve finansal grafikler','Price and financial charts')}</a><a href="../${esc(r.dataFile)}" download>${t('Rapor verisi, JSON','Report data, JSON')}</a></p>
 <ul class="quotes">${quotes}</ul>${history(r)}<h3 style="margin-top:26px">${t('Rapor metni','Report text')}</h3><div id="x-reader"></div>`;
 renderPage(true);
}
function renderPage(controls){
 const box=$('#x-reader');if(!box)return;
 if(!doc||doc.report.id!==s.id){box.innerHTML=`<p role="status">${doc===false?t('Rapor metni yüklenemedi. Yukarıdaki PDF bağlantısını kullanın.','Report text could not load. Use the PDF link above.'):t('Rapor yükleniyor…','Loading report…')}</p>`;return}
 const needle=fold(s.inside.trim()),pages=doc.pages.filter(p=>!needle||fold(p.text).includes(needle)),p=pages.find(p=>p.page===s.page)||pages[0];
 const list=options(pages.map(q=>[q.page,t('Sayfa ','Page ')+q.page+(q.sections?.length?' · '+q.sections.map(tl).join(' / ').slice(0,60):'')]),p?.page);
 if(controls||!$('#x-body'))box.innerHTML=`<div class="lab-controls">${field('inside',t('Bu raporda ara','Search this report'),`<input type="search" value="${esc(s.inside)}" placeholder="${t('Örn. nakit, risk, marj','e.g. cash, risk, margin')}">`,'wide')}${field('page',t('Kaynak sayfası','Source page'),'<select></select>')}${field('mode',t('Görünüm','View'),`<select>${options([['text',t('Sayfa metni','Page text')],['tables',t('Otomatik tablo adayları','Automatic table candidates')]],s.mode)}</select>`)}</div><div id="x-body"></div>`;
 $('#x-page').innerHTML=list;$('#x-page').disabled=!p;
 if(!p){$('#x-body').innerHTML=`<p role="status">${t('Bu kelime raporda geçmiyor.','This word does not appear in the report.')}</p>`;return}
 const r=doc.report,info=`<p role="status">${needle?pages.length+' '+t('sayfada bulundu','matching pages')+' · ':''}<a href="../${esc(r.file)}#page=${p.page}" target="_blank" rel="noopener">${t('PDF’de aç, sayfa ','Open in PDF, page ')+p.page}</a></p>`;
 if(s.mode==='tables'){
  const found=doc.tables.filter(x=>x.page===p.page);
  $('#x-body').innerHTML=info+`<p class="lab-note">${t('Otomatik çıkarılan satırlardır, denetlenmiş mali tablo değildir. Hesap yapmadan önce PDF’den doğrulayın.','Automatically extracted rows, not audited financial tables. Check the PDF before using them.')}</p>`+(found.length?found.map(x=>`<div class="lab-table"><table><tbody>${x.rows.map(q=>`<tr>${q.cells.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join(''):`<p>${t('Bu sayfada tablo adayı yok.','No table candidates on this page.')}</p>`);
 }else $('#x-body').innerHTML=info+`<div class="page-text" lang="tr" tabindex="0">${mark(p.text,needle)}</div>`;
}
// Eşleşmeyi harf harf katlanmış metinde arar, vurguyu özgün metinde yapar.
function mark(text,needle){
 if(!needle)return esc(text);
 let folded='';const at=[];
 [...text].reduce((pos,ch)=>{for(const f of fold(ch)){folded+=f;at.push(pos)}return pos+ch.length},0);
 let out='',last=0,i=0;
 while((i=folded.indexOf(needle,i))>=0){const a=at[i],b=at[i+needle.length]??text.length;out+=esc(text.slice(last,a))+'<mark>'+esc(text.slice(a,b))+'</mark>';last=b;i+=needle.length}
 return out+esc(text.slice(last));
}
function renderCompare(){
 const rows=s.ids.map(id=>all.find(r=>r.id===id)),gaps=rows.filter(r=>gap(r)!=null).map(r=>[label(r),gap(r)]).sort((a,b)=>b[1]-a[1]);
 $('#karsilastir').innerHTML=`<h2><b>${t('Karşılaştırma:','Comparison:')}</b> ${t('seçili raporların kapak değerleri','cover values of selected reports')}</h2>`+(rows.length?table(t('Fiyatlar kendi para biriminde ve kendi rapor tarihindedir.','Prices are in their own currency and at their own report date.'),[[t('Rapor','Report')],['Spot','num'],[t('12 aylık hedef','12-month target'),'num'],[t('Fark','Gap'),'num'],['DCF','num'],[t('Görüş','View')],['']],rows.map(r=>[`<b>${esc(label(r))}</b>`,esc(money(r.kpis.spot)??'—'),esc(target(r)),gap(r)==null?'—':pct(gap(r)),esc(money(r.kpis.dcf)??'—'),esc(tl(r.kpis.outlook?.value??'—')),`<button type="button" class="link-btn" data-compare="${r.id}">${t('Çıkar','Remove')}</button>`]))+(gaps.length>1?`<h3 style="margin-top:22px">${t('Hedefin rapor fiyatına farkı','Target versus report price')}</h3>${hbars(gaps,pct)}`:'')+`<p class="lab-note">${t('Fark = hedef / spot − 1; yalnız aynı rapordaki ve aynı para birimindeki değerlerle hesaplanır. Bugünkü potansiyel veya sıralama değildir.','Gap = target / spot − 1, using values from the same report and currency only. It is not today’s upside or a ranking.')}</p>`:`<p>${t('Yukarıdaki listeden “+ Ekle” ile rapor seçin.','Pick reports with “+ Add” in the list above.')}</p>`);
}
async function open(id,scroll){
 s.id=id;s.page=0;
 const hit=s.q&&texts&&!named(all.find(r=>r.id===id));s.inside=hit?s.q:'';
 doc=null;const url=new URL(location.href);url.searchParams.set('report',id);globalThis.history.replaceState(null,'',url);
 renderList();renderReader();if(scroll)$('#oku').scrollIntoView();
 const r=all.find(r=>r.id===id);
 const next=await read('../'+r.dataFile).catch(()=>false);
 if(s.id===id){doc=next;renderPage(true)}
}
function toggle(id){s.ids=s.ids.includes(id)?s.ids.filter(x=>x!==id):s.ids.length<5?[...s.ids,id]:s.ids;renderList();renderCompare()}
const langButtons=()=>{document.documentElement.lang=lang;document.querySelectorAll('[data-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===lang)))};
langButtons();
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.language){lang=d.language;saveLanguage(lang);langButtons();if(all.length)skeleton()}
 else if(d.open)open(d.open,true);
 else if(d.compare){const inList=b.closest('#x-list');toggle(d.compare);if(inList)root.querySelector(`#x-list [data-compare="${d.compare}"]`)?.focus()}
 else if('reset' in d){Object.assign(s,{q:'',sector:'',from:'',to:''});skeleton();$('#x-q').focus()}
 else if('json' in d){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(filtered(),null,2)],{type:'application/json'}));a.download='hisse-atlasi-raporlar.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
});
root.addEventListener('input',({target:x})=>{
 if(x.id==='x-q'){s.q=x.value.trim();if(s.q)loadTexts();renderList()}
 if(x.id==='x-inside'){s.inside=x.value;s.page=0;renderPage(false)}
});
root.addEventListener('change',({target:x})=>{
 const k=x.id.slice(2);
 if(['sector','from','to'].includes(k)){s[k]=x.value;renderList()}
 if(k==='page'){s.page=Number(x.value);renderPage(false)}
 if(k==='mode'){s.mode=x.value;renderPage(false)}
});
try{
 all=(await read('../data/manifest.json')).reports;
 if(!all.some(r=>r.id===s.id))s.id=all[0].id;
 skeleton();if(s.q)loadTexts();
 open(s.id,query.has('report'));
}catch{root.innerHTML=`<p class="lab-warn" role="alert">${t('Veri yüklenemedi. Sayfayı yenileyin veya rapor arşivine dönün.','Data could not load. Refresh or return to the report archive.')} <a href="../">${t('Raporlar','Reports')}</a></p>`}
