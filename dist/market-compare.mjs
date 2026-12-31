// Finansal karşılaştırma: seçilen bütün göstergeler tek büyük grafikte, altında yıl yıl "ne oldu" tablosu.
// Çizgi renkleri beyaz zeminde renk körlüğü denetiminden geçmiştir; sıra sabittir, renk göstergede kalır.
const COLORS=['var(--s1)','var(--s2)','var(--s3)','var(--s4)','var(--s5)'];  /* tonlar style.css'te, temaya göre */
export const MAX_SERIES=COLORS.length;
const SHORT={cfo:['CFO','CFO'],fcf_ppe:['FCF','FCF'],fcf_company:['Şirket FCF','Company FCF'],fcf_including_prepaid:['FCF (ön ödeme sonrası)','FCF after prepayments'],capex_ppe:['Yatırım harcaması','Capex'],revenue:['Gelir','Revenue'],net_income:['Net kâr','Net income'],operating_income:['Faaliyet kârı','Operating income'],cfo_sales:['CFO / gelir','CFO / revenue'],cfo_revenue:['CFO / gelir','CFO / revenue'],cfo_ni:['CFO / net kâr','CFO / net income'],cash_unrestricted:['Nakit','Cash'],debt_carrying:['Borç','Debt'],eps_gaap:['Hisse başı kâr (GAAP)','EPS (GAAP)'],eps_adjusted:['Hisse başı kâr (düzeltilmiş)','EPS (adjusted)'],diluted_shares:['Pay sayısı','Share count'],dcf:['Stratejik DCF','Strategic DCF'],spot:['Rapor günü fiyatı','Price at report'],target:['12 aylık hedef','12-month target'],
 revenue_growth:['Gelir büyümesi','Revenue growth'],net_margin:['Net kâr marjı','Net margin'],fcf_margin:['FCF marjı','FCF margin'],capex_sales:['Yatırım harcaması / gelir','Capex / revenue'],sbc_sales:['Hisse bazlı ödeme / gelir','Stock comp / revenue'],net_cash:['Net nakit (nakit − borç)','Net cash (cash − debt)'],fcf_per_share:['Pay başı FCF','FCF per share']};
// Rapor tarihine göre dizilen değerler; mali yıl serilerinden ayrı bölümde çizilir.
const REPORT=['spot','target','dcf'], isReport=m=>REPORT.includes(m);
const GROUPS=[[['Büyüme ve kâr','Growth and profit'],['revenue','revenue_growth','gross_profit','operating_income','net_income']],
 [['Kârlılık','Profitability'],['gross_margin','gross_margin_proxy','operating_margin','core_op_margin','core_ebitda_margin','net_margin']],
 [['Nakit','Cash flow'],['cfo','fcf_ppe','fcf_company','fcf_including_prepaid','capex_ppe','cfo_sales','cfo_revenue','fcf_margin','broad_fcf_margin','capex_sales','cfo_ni','cfo_core_ebitda','fcf_core_ebitda','cfo_op_ebitda','fcf_op_ebitda']],
 [['Bilanço','Balance sheet'],['cash_unrestricted','debt_carrying','net_cash']],
 [['Pay başı ve seyrelme','Per share and dilution'],['eps_gaap','eps_adjusted','fcf_per_share','diluted_shares','share_dilution','stock_based_compensation','sbc_sales']],
 [['Rapor değerleri','Report values'],REPORT]];
// Kaynak satırlardan hesaplanan göstergeler: [gösterge, pay, payda, tür, formül]. Kaynakta zaten varsa yeniden hesaplanmaz.
const DERIVED=[['net_margin','net_income','revenue','%','Net kâr / gelir × 100'],['operating_margin','operating_income','revenue','%','Faaliyet kârı / gelir × 100'],['fcf_margin','fcf_ppe','revenue','%','FCF / gelir × 100'],['capex_sales','capex_ppe','revenue','%','Yatırım harcaması / gelir × 100'],['sbc_sales','stock_based_compensation','revenue','%','Hisse bazlı ödeme / gelir × 100'],['net_cash','cash_unrestricted','debt_carrying','-','Nakit − defter borcu'],['fcf_per_share','fcf_ppe','diluted_shares','pay','FCF / seyreltilmiş pay sayısı'],['revenue_growth','revenue',null,'yoy','Gelirin önceki mali yıla göre değişimi']];
export function derive(rows){
 const groups=new Map();
 for(const r of rows){if(!groups.has(r.reportId))groups.set(r.reportId,new Map());const g=groups.get(r.reportId);if(!g.has(r.metric))g.set(r.metric,new Map());g.get(r.metric).set(r.period,r);}
 const out=[];
 for(const g of groups.values())for(const [metric,a,b,kind,formula] of DERIVED){
  if(g.has(metric)||!g.has(a)||b&&!g.has(b))continue;
  for(const [period,x] of g.get(a)){
   const prior=period.replace(/\d+$/,y=>String(y-1)),y=kind==='yoy'?g.get(a).get(prior):g.get(b).get(period);
   if(!y||!Number.isFinite(x.value)||!Number.isFinite(y.value))continue;
   if((kind==='%'||kind==='-'||kind==='yoy')&&x.unit!==y.unit)continue;
   if(kind!=='-'&&y.value<=0)continue;
   const value=kind==='-'?x.value-y.value:kind==='%'?x.value/y.value*100:kind==='yoy'?(x.value/y.value-1)*100:x.value/y.value;
   const label=SHORT[metric]?.[0]||'Faaliyet marjı';
   out.push({...x,metric,label,value:Math.round(value*100)/100,unit:kind==='-'?x.unit:kind==='pay'?x.unit.replace('mn ','')+' / pay':'%',status:'hesaplandı: '+formula,definition:formula,formula,calculated:true});
  }
 }
 return out;
}
// 9A26, FY2025'ten sonra gelir; rapor tarihleri kendi sırasındadır.
export const periodKey=p=>{const m=p.match(/^(FY|9A)(\d+)$/);return m?String(Number(m[2])%100+2000)+(m[1]==='FY'?'-12':'-09'):p;};
export const byPeriod=(a,b)=>periodKey(a).localeCompare(periodKey(b));
export function niceTicks(lo,hi,count=5){
 if(lo===hi){hi+=Math.abs(hi)||1;}
 const raw=(hi-lo)/count,p=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(x=>x*p).find(x=>x>=raw*.999);
 const a=Math.floor(lo/step+1e-9),b=Math.ceil(hi/step-1e-9);
 return Array.from({length:b-a+1},(_,i)=>+((a+i)*step).toPrecision(12));
}
// Ölçek: 'absolute' kaynak birimi; 'index' ve 'change' yalnız bütün değerler pozitifse kurulur.
export function scaled(points,mode){
 const v=points.map(p=>p.value).filter(Number.isFinite);
 if(mode==='absolute')return {ok:true,points:points.map(p=>({...p,shown:Number.isFinite(p.value)?p.value:null}))};
 if(!v.length||v.some(x=>x<=0))return {ok:false,points:[]};
 return {ok:true,points:points.map(p=>({...p,shown:Number.isFinite(p.value)?(mode==='index'?p.value/v[0]*100:(p.value/v[0]-1)*100):null}))};
}
// Bir dönemde serilerin önceki döneme göre yönü: 'up', 'down', 'mixed' ya da (eksik/sabit veri) null.
export function direction(deltas){
 if(!deltas.length||deltas.some(d=>!Number.isFinite(d)))return null;
 if(deltas.every(d=>d>0))return 'up';
 if(deltas.every(d=>d<0))return 'down';
 return deltas.some(d=>d>0)&&deltas.some(d=>d<0)?'mixed':null;
}
export function createCompare({home,data,reports,t,getLang,n,esc,opt,select,href,note,tabular,translate,reportLabel,secOnly,exportsMap}){
 const byId=new Map(reports.map(r=>[r.id,r])),source0=data.filter(r=>byId.has(r.reportId)),rowsAll=[...source0,...derive(source0)];
 const defaults=home?['gross_margin','operating_margin','cfo_revenue']:['revenue','net_income','cfo','fcf_ppe'];
 const initial=()=>defaults.map((metric,slot)=>({ticker:'',reportId:'',metric,slot}));
 let series=initial(),pick={ticker:'',reportId:''},scale='absolute',from='',to='',page='',area=null,width=0;
 // Aynı gün birden çok sürüm varsa en yeni revizyon; para birimi değiştiyse son raporun para birimi kullanılır.
 const marks=(tk,m)=>{const all=reports.filter(r=>r.ticker===tk&&Number.isFinite(r.kpis?.[m]?.value)).sort((a,b)=>b.date.localeCompare(a.date)||(b.revisionNo||0)-(a.revisionNo||0)),cur=all[0]?.kpis[m].currency;
  return all.filter((r,i)=>r.kpis[m].currency===cur&&all.findIndex(q=>q.date===r.date)===i).map(r=>({period:r.date,value:r.kpis[m].value,unit:cur||'',reportDate:r.date,pdfUrl:'../'+r.file+(r.kpis[m].page?'#page='+r.kpis[m].page:''),status:r.kpis[m].status||''})).reverse();};
 const hasMarks=tk=>REPORT.some(m=>marks(tk,m).length);
 const reportsOf=tk=>[...new Set(rowsAll.filter(r=>r.ticker===tk).map(r=>r.reportId))].sort((a,b)=>byId.get(b).date.localeCompare(byId.get(a).date)||reports.indexOf(byId.get(a))-reports.indexOf(byId.get(b)));
 const metricsOf=(tk,rep)=>{const m=new Map(rowsAll.filter(r=>r.reportId===rep).map(r=>[r.metric,r]));for(const k of REPORT){const v=marks(tk,k);if(v.length)m.set(k,{metric:k,label:k,unit:'rapor '+v[0].unit});}return m;};
 const place=s=>{const tk=s.ticker||page,choices=reportsOf(tk);return {tk,rep:choices.includes(s.reportId)?s.reportId:choices[0]};};
 const name=(metric,label)=>SHORT[metric]?t(...SHORT[metric]):translate(label,getLang());
 function resolve(s){
  const {tk,rep}=place(s),info=metricsOf(tk,rep).get(s.metric);
  if(!info)return null;
  const rows=isReport(s.metric)?marks(tk,s.metric):rowsAll.filter(r=>r.reportId===rep&&r.metric===s.metric).sort((a,b)=>byPeriod(a.period,b.period));
  if(!rows.some(r=>Number.isFinite(r.value)))return null;
  const unit=rows.find(r=>Number.isFinite(r.value)).unit;
  return {...s,tk,rep,info,rows,unit,key:[tk,isReport(s.metric)?'':rep,s.metric].join('|'),color:COLORS[s.slot],short:name(s.metric,info.label)};
 }
 // Seçili göstergeler bu hissede yoksa aynı birimdeki ilk göstergeler gösterilir.
 function active(){
  const seen=new Set(),list=series.map(resolve).filter(s=>s&&!seen.has(s.key)&&seen.add(s.key));
  if(list.length||!series.length)return list;
  const {tk,rep}=place({ticker:'',reportId:''}),all=[...metricsOf(tk,rep).values()],same=all.filter(m=>m.unit===all[0].unit).slice(0,3);
  return same.map((m,slot)=>resolve({ticker:'',reportId:'',metric:m.metric,slot})).filter(Boolean);
 }
 // Menüde hiçbir gösterge dışarıda kalmasın diye gruplanmayanlar "Diğer"e düşer.
 const grouped=metrics=>{const used=new Set(GROUPS.flatMap(g=>g[1]));return [...GROUPS.map(([l,ms])=>[t(...l),ms.filter(m=>metrics.has(m)).map(m=>[m,metrics.get(m)])]),[t('Diğer','Other'),[...metrics].filter(([m])=>!used.has(m))]].filter(g=>g[1].length);};
 const store=list=>{series=list.map(({ticker,reportId,metric,slot})=>({ticker,reportId,metric,slot}));};
 const freeSlot=list=>COLORS.findIndex((_,i)=>!list.some(s=>s.slot===i));
 const many=list=>new Set(list.map(s=>s.tk)).size>1||new Set(list.map(s=>isReport(s.metric)?'':s.rep).filter(Boolean)).size>new Set(list.map(s=>s.tk)).size;
 const title=(s,list)=>(many(list)?s.tk+(reportsInUse(list,s.tk)>1&&!isReport(s.metric)?' '+reportLabel(byId.get(s.rep)):'')+' · ':'')+s.short;
 const reportsInUse=(list,tk)=>new Set(list.filter(s=>s.tk===tk&&!isReport(s.metric)).map(s=>s.rep)).size;
 const signed=v=>(v>0?'+':v<0?'−':'')+n(Math.abs(v));
 const val=v=>Number.isFinite(v)?(v<0?'−':'')+n(Math.abs(v)):'—';
 const tag=(s,list)=>`<i class="cmp-key" style="background:${s.color}"></i>${esc(title(s,list))}`;

 // Aynı birimdeki seriler aynı eksendedir; birim farklıysa ikinci eksen yerine alta ayrı bölüm açılır.
 function panelsOf(list,mode){
  const map=new Map();
  for(const s of list){
   const k=(isReport(s.metric)?'dcf|':'')+(mode==='absolute'?s.unit:'')+(mode==='absolute'?'':'|n');
   if(!map.has(k))map.set(k,{unit:mode==='absolute'?translate(s.unit,getLang()):mode==='index'?t('İlk dönem = 100','First period = 100'):t('İlk döneme göre değişim, %','Change from first period, %'),series:[],dcf:isReport(s.metric)});
   map.get(k).series.push(s);
  }
  const out=[...map.values()];
  out.forEach(p=>{p.periods=[...new Set((p.dcf?p.series:out.filter(q=>!q.dcf).flatMap(q=>q.series)).flatMap(s=>s.points.map(x=>x.period)))].sort(byPeriod);});
  return out;
 }
 function draw(p,index,list,W,main){
  const small=W<620,H=main?(small?330:470):(small?210:250),l=small?46:64,top=34,b=34;
  const ends=p.series.map(s=>{const pts=s.points.filter(x=>x.shown!=null),e=pts.at(-1);return {s,e};}).filter(x=>x.e);
  const labelOf=x=>small?val(x.e.shown):title(x.s,list)+' '+val(x.e.shown);
  const r=Math.min(small?64:290,Math.max(...ends.map(x=>labelOf(x).length))*(small?8:7.4)+22);
  const all=p.series.flatMap(s=>s.points.map(x=>x.shown)).filter(Number.isFinite);
  const base=scale==='index'?[]:[0],ticks=niceTicks(Math.min(...all,...base),Math.max(...all,...base),main?6:3),lo=ticks[0],hi=ticks.at(-1);
  const ww=W-l-r,hh=H-top-b,step=ww/p.periods.length,x=per=>l+(p.periods.indexOf(per)+.5)*step,y=v=>top+hh-(v-lo)/(hi-lo)*hh;
  let g=ticks.map(v=>`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" stroke="${v===0?'var(--ink)':'var(--grid)'}"/><text x="${l-8}" y="${y(v)+4}" text-anchor="end" class="ax">${esc(val(v))}</text>`).join('');
  const every=Math.ceil(p.periods.length*(p.dcf?84:52)/ww);
  g+=p.periods.map((per,i)=>(p.periods.length-1-i)%every?'':`<text x="${x(per)}" y="${H-10}" text-anchor="middle" class="ax">${esc(per)}</text>`).join('');
  g+=`<line class="cross" y1="${top}" y2="${top+hh}" stroke="var(--ink)" stroke-dasharray="3 3" visibility="hidden"/>`;
  for(const s of p.series){
   let d='',pen=false;
   for(const per of p.periods){const q=s.points.find(q=>q.period===per);if(!q)continue;if(q.shown==null){pen=false;continue;}d+=(pen?'L':'M')+x(per).toFixed(1)+' '+y(q.shown).toFixed(1);pen=true;}
   g+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round"/>`+s.points.filter(q=>q.shown!=null).map(q=>`<circle cx="${x(q.period)}" cy="${y(q.shown)}" r="5" fill="${s.color}" stroke="var(--bg)" stroke-width="2"/>`).join('');
  }
  // Uç etiketleri çakışmasın diye aralarına en az 18 px konur.
  const tags=ends.map(e=>({...e,py:y(e.e.shown),at:y(e.e.shown)})).sort((a,b)=>a.py-b.py);
  for(let i=1;i<tags.length;i++)tags[i].at=Math.max(tags[i].at,tags[i-1].at+18);
  for(let i=tags.length-1,max=top+hh;i>=0;i--){tags[i].at=Math.min(tags[i].at,max);max=tags[i].at-18;}
  g+=tags.map(e=>{const x0=x(e.e.period)+9,x1=W-r+6;return `<path d="M${x0} ${e.py}L${x1} ${e.at}" stroke="${e.s.color}" stroke-width="1" fill="none"/><text x="${x1+5}" y="${e.at+4}" class="end">${esc(labelOf(e))}</text>`;}).join('');
  g+=p.periods.map((per,i)=>`<rect data-hit="${index}|${i}" tabindex="0" role="img" aria-label="${esc(per+': '+p.series.map(s=>title(s,list)+' '+val(s.points.find(q=>q.period===per)?.shown)).join('; '))}" x="${l+i*step}" y="${top}" width="${step}" height="${hh}" fill="transparent"/>`).join('');
  return `<div class="cmp-plot" data-plot="${index}"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(p.series.map(s=>title(s,list)).join(', '))}"><text x="0" y="16" class="unit">${esc(p.unit)}</text>${g}</svg><div class="cmp-tip" hidden></div></div>`;
 }
 function story(p,list){
  const arrow=d=>!Number.isFinite(d)?'':d>0?'▲ ':d<0?'▼ ':'= ',pct=s=>s.unit==='%';
  const two=p.series.length===2;
  const cell=(s,per)=>s.points.find(q=>q.period===per)?.value;
  // Yalnız ardışık yıllar kıyaslanır; 9 aylık dönem yıllıkla kıyaslanmaz.
  const prevOf=per=>{const m=per.match(/^(FY|9A)(\d+)$/);if(!m)return p.dcf?p.periods[p.periods.indexOf(per)-1]:undefined;return m[1]+String(Number(m[2])-1).padStart(m[2].length,'0');};
  const diff=(s,per)=>{const a=cell(s,prevOf(per)),b=cell(s,per);return Number.isFinite(a)&&Number.isFinite(b)?b-a:NaN;};
  const change=(s,per)=>{const d=diff(s,per),a=cell(s,prevOf(per)),b=cell(s,per);if(!Number.isFinite(d))return '';
   return `<small>${arrow(d)}${pct(s)?signed(d)+' '+t('puan','pts'):a>0&&b>0?signed((b/a-1)*100)+'%':signed(d)}</small>`;};
  const words={up:t('Hepsi arttı','All rose'),down:t('Hepsi azaldı','All fell'),mixed:t('Ayrıştı','Diverged')};
  const both={up:t('İkisi de arttı','Both rose'),down:t('İkisi de azaldı','Both fell'),mixed:t('Ayrıştı','Diverged')};
  const dirs=p.periods.map(per=>direction(p.series.map(s=>diff(s,per))));
  const body=p.periods.map((per,i)=>`<tr${dirs[i]==='mixed'&&p.series.length>1?' class="split"':''}><th scope="row">${esc(per)}</th>${p.series.map(s=>`<td>${val(cell(s,per))} ${change(s,per)}</td>`).join('')}${two?`<td>${val(cell(p.series[0],per)-cell(p.series[1],per))}</td>`:''}${p.series.length>1?`<td>${dirs[i]?(two?both:words)[dirs[i]]:'—'}</td>`:''}</tr>`).reverse().join('');
  const lines=p.series.map(s=>{
   const v=s.points.filter(q=>Number.isFinite(q.value));if(v.length<2)return '';
   const a=v[0],z=v.at(-1),d=z.value-a.value,max=v.reduce((m,q)=>q.value>m.value?q:m),min=v.reduce((m,q)=>q.value<m.value?q:m),neg=v.filter(q=>q.value<0).length;
   return `<li>${tag(s,list)}: <b>${d>0?t('arttı','rose'):d<0?t('azaldı','fell'):t('değişmedi','unchanged')}</b>, ${val(a.value)} → ${val(z.value)} (${esc(a.period)} → ${esc(z.period)}). ${t('En yüksek','High')}: ${esc(max.period)}, ${val(max.value)}. ${t('En düşük','Low')}: ${esc(min.period)}, ${val(min.value)}.${neg?' '+t(`Negatif dönem: ${neg}/${v.length}.`,`Negative periods: ${neg}/${v.length}.`):''}</li>`;}).join('');
  const known=dirs.filter(Boolean),same=known.filter(d=>d!=='mixed').length;
  const sum=p.series.length>1&&known.length?`<p><b>${t('Aynı yönde hareket','Moved together')}: ${same}/${known.length} ${t('dönem','periods')}.</b> ${same<known.length?t('Ayrıştıkları dönemler','Diverged in')+': '+p.periods.filter((_,i)=>dirs[i]==='mixed').map(esc).join(', ')+'.':''}</p>`:'';
  return `<h3>${t('Ne oldu?','What happened?')} <span>${esc(translate(p.series[0].unit,getLang())+(p.dcf?' · '+t('rapor tarihine göre','by report date'):''))}</span></h3>${sum}<ul class="cmp-story">${lines}</ul><div class="lab-table cmp-table"><table><thead><tr><th scope="col">${t('Dönem','Period')}</th>${p.series.map(s=>`<th scope="col">${tag(s,list)}</th>`).join('')}${two?`<th scope="col">${t('Fark','Gap')}: ${esc(title(p.series[0],list)+' − '+title(p.series[1],list))}</th>`:''}${p.series.length>1?`<th scope="col">${t('Önceki döneme göre','Versus prior period')}</th>`:''}</tr></thead><tbody>${body}</tbody></table></div>`;
 }
 function render(target,ticker){
  if(ticker!==page){page=ticker;series=series.map(s=>s.ticker?s:{...s,reportId:''});if(!pick.ticker)pick.reportId='';from='';to='';}
  area=target;
  const shown=active(),full=shown.map(s=>({...s,points:s.rows.map(r=>({period:r.period,value:r.value,row:r}))}));
  const years=[...new Set(full.flatMap(s=>s.points.map(p=>p.period)))].sort(byPeriod);
  if(!years.includes(from))from='';if(!years.includes(to))to='';
  const inside=per=>(!from||byPeriod(per,from)>=0)&&(!to||byPeriod(per,to)<=0);
  const cut=full.map(s=>{const q=scaled(s.points.filter(p=>inside(p.period)),scale);return {...s,ok:q.ok,points:q.points};});
  const list=cut.filter(s=>s.ok&&s.points.length),blocked=cut.filter(s=>!s.ok);
  const plots=list.length?panelsOf(list,scale):[],stories=list.length?(scale==='absolute'?plots:panelsOf(list,'absolute')):[];
  const {tk,rep}=place(pick),metrics=metricsOf(tk,rep),choices=reportsOf(tk);
  const names=[...new Map(reports.filter(r=>rowsAll.some(x=>x.reportId===r.id)||hasMarks(r.ticker)).map(r=>[r.ticker,r.company]))].sort(([a],[b])=>a.localeCompare(b));
  const on=m=>shown.find(s=>s.tk===tk&&s.metric===m&&(isReport(m)||s.rep===rep));
  const presets=(home?[['gross_margin','operating_margin','cfo_revenue'],['cfo_revenue','cfo_ni'],['core_ebitda_margin','core_op_margin'],['cfo_core_ebitda','fcf_core_ebitda'],['cfo_op_ebitda','fcf_op_ebitda'],['spot','target'],['spot','target','dcf']]:[['revenue','net_income','cfo','fcf_ppe'],['revenue','operating_income','net_income'],['cfo','fcf_ppe'],['net_income','cfo'],['cfo','capex_ppe','fcf_ppe'],['gross_margin','operating_margin','net_margin'],['revenue_growth','operating_margin'],['cash_unrestricted','debt_carrying','net_cash'],['eps_gaap','eps_adjusted'],['eps_gaap','fcf_per_share'],['stock_based_compensation','net_income'],['spot','target'],['spot','target','dcf']]).filter(p=>p.every(m=>metrics.has(m)));
  const csv=[['ticker','metric','period','value','unit','chart_value','status','report_date','source'],...list.flatMap(s=>s.points.map(p=>[s.tk,s.metric,p.period,p.value,s.unit,p.shown,p.row.status,p.row.reportDate,new URL(secOnly(p.row)?p.row.secSource:p.row.pdfUrl,location.href).href]))];
  exportsMap.clear();exportsMap.set('compare',csv);
  const source=r=>(secOnly(r)?'':href(r.pdfUrl,'PDF'))+(r.secSource?(secOnly(r)?'':' · ')+href(r.secSource,'SEC 10-K'):'')+(r.correctionSource?' · '+href(r.correctionSource,t('SEC düzeltmesi','SEC correction')):'');
  const has=m=>list.some(s=>s.metric===m);
  const notes=[
   blocked.length&&t('Sıfır veya negatif değer içerdiği için bu ölçekte çizilmedi: ','Not drawn on this scale because of zero or negative values: ')+blocked.map(s=>title(s,cut)).join(', ')+'. '+t('Kaynak birimine dönün ya da ilk dönemi ileri alın.','Use source units or a later first period.'),
   scale==='absolute'&&plots.length>1&&t('Birimleri farklı göstergeler yanıltmasın diye ayrı eksende, alt alta çizilir.','Metrics in different units are drawn below on their own axis, not on a shared one.'),
   has('fcf_ppe')&&t('FCF = CFO − nakit PP&E harcaması; şirketin kendi FCF tanımından farklı olabilir.','FCF = CFO − cash PP&E spending; it can differ from the company’s own definition.'),
   has('gross_margin_proxy')&&t('Brüt fark vekili: (gelir − açıklanan satış maliyeti) / gelir. Açıklanmış brüt marj değildir.','Gross profit proxy margin: (revenue − disclosed cost of sales) / revenue. Not a reported gross margin.'),
   list.some(s=>isReport(s.metric))&&t('Rapor değerleri ayrı raporların kendi tarihindeki rakamlarıdır; hedef ve DCF gerçekleşen fiyat değildir. Bölünme ve temettü için düzeltilmemiştir.','Report values are the figures in each report on its own date; targets and DCF are not realised prices. Not adjusted for splits or dividends.'),
   list.some(s=>s.rows.some(r=>r.calculated))&&t('Hesaplanan göstergeler: ','Calculated metrics: ')+[...new Set(list.filter(s=>s.rows.some(r=>r.calculated)).map(s=>s.short+(getLang()==='en'?'':' = '+s.rows.find(r=>r.calculated).formula)))].join('; ')+'. '+t('Rapordaki satırlardan bu sitede hesaplanır, raporda ayrıca basılı olmayabilir.','Computed on this site from the report’s rows; they may not be printed in the report.'),
   has('dcf')&&list.some(s=>s.metric==='dcf'&&s.points.some(p=>p.row.status?.startsWith('koşullu')))&&t('Koşullu DCF, raporun model varsayımlarına bağlı bir uzun vadeli sınamadır.','Conditional DCF is a long-term test under the report’s model assumptions.'),
   new Set(list.map(s=>s.tk)).size>1&&t('Mali yıllar şirkete özgüdür; aynı FY etiketi farklı aylarda bitebilir.','Fiscal years are company-specific; the same FY label can end in different months.')].filter(Boolean);
  const press=(attr,label,active,extra='',dis=false)=>`<button type="button" class="lab-btn" ${attr} aria-pressed="${active}"${dis?' disabled':''}>${extra}${esc(label)}</button>`;
  area.innerHTML=`<div class="fin-title"><h2>${home?t('Şirket rasyolarını karşılaştır','Compare company ratios'):t('Finansal grafikleri karşılaştır','Compare financial charts')}</h2><button type="button" class="lab-btn" data-cmp="reset">${t('Sıfırla','Reset')}</button></div>
  ${presets.length?`<div class="cmp-row"><b>${t('Hazır karşılaştırmalar','Quick comparisons')}</b>${presets.map(p=>press(`data-preset="${p.join(',')}"`,p.map(m=>name(m,metrics.get(m).label)).join(' + '),shown.length===p.length&&p.every(on))).join('')}</div>`:''}
  <div class="lab-controls">${select('cmp-scale',t('Ölçek','Scale'),[['absolute',t('Kaynak birimi','Source unit')],['index',t('Başlangıç = 100','Start = 100')],['change',t('İlk döneme göre değişim (%)','Change from first period (%)')]].map(([v,l])=>opt(v,l,scale)).join(''))}
  ${select('cmp-from',t('İlk dönem','First period'),opt('',t('Tümü','All'),from)+years.map(v=>opt(v,v,from)).join(''))}
  ${select('cmp-to',t('Son dönem','Last period'),opt('',t('Tümü','All'),to)+years.map(v=>opt(v,v,to)).join(''))}</div>
  <section class="cmp-main"><div class="cmp-legend">${cut.map(s=>`<span>${tag(s,cut)}<button type="button" data-drop="${esc(s.key)}" aria-label="${esc(t('Grafikten çıkar','Remove from chart')+': '+title(s,cut))}">×</button></span>`).join('')}<small>${shown.length}/${MAX_SERIES}${shown.length>=MAX_SERIES?' · '+t('yeni gösterge için birini çıkarın','remove one to add another'):''}</small></div>
  <div class="cmp-plots"></div>${list.length?'':note(t('Grafikte gösterge yok. Aşağıdan bir gösterge seçin.','No metrics on the chart. Choose one below.'))}</section>
  ${notes.map(x=>note(esc(x))).join('')}
  <h3>${t('Grafiğe gösterge ekle','Add metrics to the chart')}</h3><div class="lab-controls">${select('cmp-ticker',t('Hisse','Ticker'),opt('',t('Üstteki hisse','Selected ticker')+' ('+page+')',pick.ticker)+names.map(([v,l])=>opt(v,v+' · '+l,pick.ticker)).join(''))}
  ${choices.length>1?select('cmp-report',t('Kaynak rapor','Source report'),choices.map(id=>opt(id,reportLabel(byId.get(id)),rep)).join('')):''}</div>
  ${metrics.size?`<div class="cmp-groups">${grouped(metrics).map(([label,items])=>`<div class="cmp-row"><b>${esc(label)}</b>${items.map(([m,i])=>{const s=on(m);return press(`data-metric="${m}"`,name(m,i.label),!!s,s?`<i class="cmp-key" style="background:${s.color}"></i>`:'',!s&&shown.length>=MAX_SERIES);}).join('')}</div>`).join('')}</div>`:note(t('Bu hissede kaynakla eşleştirilmiş grafik serisi yok. Listeden başka bir hisse seçebilirsiniz.','This ticker has no source-matched series. Choose another ticker from the list.'))}
  ${stories.map(p=>story(p,list)).join('')}
  ${list.length?`<details class="cmp-src"><summary>${t('Veriyi ve kaynaklarını göster','Show data and sources')}</summary>${tabular([t('Seri','Series'),t('Dönem','Period'),t('Kaynak değeri','Source value'),t('Birim','Unit'),t('Kaynak','Source')],list.flatMap(s=>s.points.map(p=>[esc(s.tk+' · '+s.short),esc(p.period),esc(val(p.value)),esc(translate(s.unit,getLang())),source(p.row)])),[],'compare')}</details>`:''}`;
  const box=area.querySelector('.cmp-plots');
  const paint=()=>{width=box.clientWidth;if(width)box.innerHTML=plots.map((p,i)=>draw(p,i,list,width,i===0)).join('');};
  paint();
  observer.disconnect();observer.observe(box);repaint=()=>{if(box.clientWidth!==width)paint();};
  const hide=()=>box.querySelectorAll('.cmp-tip,.cross').forEach(e=>e.matches('.cmp-tip')?e.hidden=true:e.setAttribute('visibility','hidden'));
  const show=e=>{
   const hit=e.target.closest?.('[data-hit]');if(!hit)return hide();
   const [pi,i]=hit.dataset.hit.split('|').map(Number),p=plots[pi],per=p.periods[i],wrap=hit.closest('.cmp-plot'),tip=wrap.querySelector('.cmp-tip'),line=wrap.querySelector('.cross');
   hide();const cx=+hit.getAttribute('x')+hit.getAttribute('width')/2;
   line.setAttribute('x1',cx);line.setAttribute('x2',cx);line.setAttribute('visibility','visible');
   tip.innerHTML=`<b>${esc(per)}</b>`+p.series.map(s=>{const q=s.points.find(q=>q.period===per);return `<div><i class="cmp-key" style="background:${s.color}"></i><strong>${val(q?.shown)}</strong> ${esc(title(s,list))}</div>`;}).join('');
   tip.hidden=false;const w=tip.offsetWidth;tip.style.left=Math.max(0,cx+14+w>width?cx-14-w:cx+14)+'px';
  };
  box.onpointermove=show;box.onpointerdown=show;box.onpointerleave=hide;box.addEventListener('focusin',show);box.addEventListener('focusout',hide);
 }
 let repaint=()=>{};const observer=new ResizeObserver(()=>repaint());
 const again=focus=>{render(area,page);(focus&&area.querySelector(focus))?.focus();};
 const inArea=e=>area?.isConnected&&area.contains(e.target);
 document.addEventListener('click',e=>{
  if(!inArea(e))return;const b=e.target.closest('button');if(!b)return;
  if(b.dataset.cmp==='reset'){series=initial();pick={ticker:'',reportId:''};scale='absolute';from='';to='';again('[data-cmp]');}
  else if(b.dataset.preset){store(b.dataset.preset.split(',').map((metric,slot)=>({...pick,metric,slot})));from='';to='';again(`[data-preset="${b.dataset.preset}"]`);}
  else if(b.dataset.drop){store(active().filter(s=>s.key!==b.dataset.drop));again('[data-cmp]');}
  else if(b.dataset.metric){
   const list=active(),{tk,rep}=place(pick),m=b.dataset.metric,found=list.find(s=>s.tk===tk&&s.metric===m&&(isReport(m)||s.rep===rep));
   if(found)store(list.filter(s=>s!==found));else if(list.length<MAX_SERIES)store([...list,{...pick,metric:m,slot:freeSlot(list)}]);
   again(`[data-metric="${m}"]`);
  }
 });
 document.addEventListener('change',e=>{
  if(!inArea(e))return;const v=e.target.value,id=e.target.id;
  if(id==='cmp-ticker')pick={ticker:v,reportId:''};else if(id==='cmp-report')pick.reportId=v;else if(id==='cmp-scale')scale=v;else if(id==='cmp-from')from=v;else if(id==='cmp-to')to=v;else return;
  again('#'+id);
 });
 return {render};
}
