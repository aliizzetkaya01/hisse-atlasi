// Faiz bölümleri (TCMB, Fed, ABD Hazinesi) için ortak çizim ve ekran; TCMB'nin ayarları dosyanın sonunda, ABD'ninkiler market-us.mjs'te.
// tur 'karar': değişene kadar aynı kalan oran. Geçiş, yürürlük gününde başlar ve en çok üç haftalık (uzun dönemde 6 piksellik) bir eğriyle yeni düzeye iner/çıkar;
// düz kısımlar gerçek değerdir, ipucu ve tablo her zaman kesin değeri verir. 'gunluk'/'haftalik': gözlemler olduğu gibi çizilir.
const DAY=864e5,ts=d=>Date.parse(d+'T00:00:00Z');
export const valueAt=(s,day)=>{let v=null;for(const [d,x] of s.rows){if(d>day)break;v=x;}return s.tur!=='karar'&&v!=null&&ts(day)-ts(s.rows.findLast(r=>r[0]<=day)[0])>10*DAY?null:v;};
export function easedPath(points,xEnd,ease=26){
 let d='';points.forEach(([x,y],i)=>{
  if(!i){d=`M${x.toFixed(1)} ${y.toFixed(1)}`;return;}
  const prev=points[i-1][1],room=(points[i+1]?.[0]??xEnd)-x,e=Math.max(0,Math.min(ease,room*.8));
  d+=`H${x.toFixed(1)}C${(x+e*.5).toFixed(1)} ${prev.toFixed(1)} ${(x+e*.5).toFixed(1)} ${y.toFixed(1)} ${(x+e).toFixed(1)} ${y.toFixed(1)}`;
 });return d+`H${xEnd.toFixed(1)}`;
}
const nice=(lo,hi,n=5)=>{const raw=(hi-lo)/n||1,p=10**Math.floor(Math.log10(raw)),s=[1,2,2.5,5,10].find(k=>k*p>=raw)*p,a=Math.floor(lo/s)*s,b=Math.ceil(hi/s)*s,o=[];for(let v=a;v<=b+s/9;v+=s)o.push(+v.toFixed(6));return o;};
export function drawRates(el,series,{from,to,t,lang,n,esc,unit='%',money=false}){
 const W=Math.max(300,el.clientWidth||960),small=W<620,H=small?320:430,l=small?44:52,r=small?54:190,top=24,b=34,x0=ts(from),x1=Math.max(ts(to),x0+DAY);
 const x=d=>l+(ts(d)-x0)/(x1-x0)*(W-l-r),inside=s=>{const a=s.rows.filter(q=>q[0]>from&&q[0]<=to),v=valueAt(s,from);return v==null?a:[[from,v],...a];};
 const L=series.map(s=>({...s,pts:inside(s)})).filter(s=>s.pts.length);
 if(!L.length){el.innerHTML=`<p class="lab-note">${t('Bu dönemde seçili seri için gözlem yok.','No observations for the selected series in this period.')}</p>`;return;}
 const V=L.flatMap(s=>s.pts.map(q=>q[1])),lo0=Math.min(...V),hi0=Math.max(...V),pad=Math.max((hi0-lo0)*.15,.25),T=nice(money&&lo0<0||lo0<0?lo0-pad*.5:Math.max(0,lo0-pad),hi0+pad*.5),lo=T[0],hi=T.at(-1),y=v=>H-b-(v-lo)/(hi-lo)*(H-top-b);
 const df=(d,o)=>new Intl.DateTimeFormat(lang()==='en'?'en-US':'tr-TR',{timeZone:'UTC',...o}).format(new Date(d));
 let g=T.map(v=>`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text class="ax" x="${l-8}" y="${y(v)+4}" text-anchor="end">${n(v)}</text>`).join('');
 g+=`<text class="unit" x="${money?0:l-8}" y="${top-13}"${money?'':' text-anchor="end"'}>${esc(unit)}</text>`;
 if(lo<0&&hi>0)g+=`<line x1="${l}" x2="${W-r}" y1="${y(0)}" y2="${y(0)}" stroke="var(--grey)"/>`;
 const months=(x1-x0)/DAY/30.4,step=[1,2,3,6,12,24,36,60].find(s=>months/s<=(small?5:9))||120,D=new Date(x0);
 for(let k=new Date(Date.UTC(D.getUTCFullYear(),D.getUTCMonth()+1,1));+k<=x1;k=new Date(Date.UTC(k.getUTCFullYear(),k.getUTCMonth()+1,1))){const m=k.getUTCFullYear()*12+k.getUTCMonth();if(m%step)continue;const px=l+(k-x0)/(x1-x0)*(W-l-r);if(px>W-r-14||px<l+10)continue;g+=`<text class="ax" x="${px}" y="${H-10}" text-anchor="middle">${step>=12?k.getUTCFullYear():df(k,{month:'short',year:'2-digit'})}</text>`;}
 const paths=L.map(s=>{
  const P=s.pts.map(q=>[x(q[0]),y(q[1])]),stop=x(to);
  if(s.tur==='karar')return {s,d:easedPath(P,stop,Math.max(6,Math.min(small?22:38,(W-l-r)/(x1-x0)*DAY*21))),e:[stop,P.at(-1)[1]],a:P[0][0]};
  let d='';s.pts.forEach((q,i)=>d+=(i&&ts(q[0])-ts(s.pts[i-1][0])<=10*DAY?'L':'M')+P[i].map(v=>v.toFixed(1)).join(' '));return {s,d,e:P.at(-1)};
 });
 const main=paths.find(p=>p.s.ana&&p.s.tur==='karar');
 if(main)g+=`<defs><linearGradient id="rate-fill-${money?'m':'f'}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${main.s.renk}" stop-opacity=".22"/><stop offset="1" stop-color="${main.s.renk}" stop-opacity="0"/></linearGradient></defs><path d="${main.d}V${H-b}H${main.a}Z" fill="url(#rate-fill-${money?'m':'f'})"/>`;
 g+=paths.slice().sort((a,b)=>!!a.s.ana-!!b.s.ana).map(p=>`<path d="${p.d}" fill="none" stroke="${p.s.renk}" stroke-width="${p.s.ana?3.2:2}" stroke-linejoin="round" stroke-linecap="round"${p.s.kesik?' stroke-dasharray="6 5"':''}/>`).join('');
 const tags=paths.map(p=>({...p,py:p.e[1],at:p.e[1]})).sort((a,b)=>a.py-b.py);
 for(let i=1;i<tags.length;i++)tags[i].at=Math.max(tags[i].at,tags[i-1].at+17);
 for(let i=tags.length-1,max=H-b;i>=0;i--){tags[i].at=Math.min(tags[i].at,max);max=tags[i].at-17;}
 g+=tags.map(p=>`<circle cx="${p.e[0]}" cy="${p.py}" r="4" fill="${p.s.renk}" stroke="var(--bg)" stroke-width="2"/><path d="M${p.e[0]+6} ${p.py}L${W-r+10} ${p.at}" stroke="${p.s.renk}" fill="none"/><text class="end" x="${W-r+14}" y="${p.at+4}">${small?'':esc(p.s.kisa)+' '}${n(money&&hi>=100?Math.round(p.s.pts.at(-1)[1]):p.s.pts.at(-1)[1])}</text>`).join('');
 g+=`<line class="cross" y1="${top}" y2="${H-b}" stroke="var(--ink)" stroke-dasharray="3 3" visibility="hidden"/><rect class="hit" x="${l}" y="${top}" width="${W-l-r}" height="${H-top-b}" fill="transparent"/>`;
 el.className='cmp-plot rate-plot';el.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="${esc(t((money?'Tutar ve fark':'Faiz oranları')+' grafiği; kesin değerler aşağıdaki tabloda. Ok tuşlarıyla gün gün ilerleyin.',(money?'Amounts and spreads':'Interest rate')+' chart; exact values in the table below. Use arrow keys to move by day.'))}">${g}</svg><div class="cmp-tip" role="status" hidden></div>`;
 const tip=el.lastChild,cross=el.querySelector('.cross'),svg=el.firstChild;let cur=null;
 const show=ms=>{cur=Math.min(x1,Math.max(x0,ms));const day=new Date(cur).toISOString().slice(0,10),px=x(day);cross.setAttribute('x1',px);cross.setAttribute('x2',px);cross.setAttribute('visibility','visible');
  tip.innerHTML=`<b>${df(cur,{day:'numeric',month:'long',year:'numeric'})}</b>`+L.map(s=>[s,valueAt(s,day)]).filter(q=>q[1]!=null).sort((a,b)=>b[1]-a[1]).map(([s,v])=>`<div><i class="cmp-key" style="background:${s.renk}"></i><strong>${money?n(v)+' '+esc(unit):lang()==='en'?n(v)+'%':'%'+n(v)}</strong> ${esc(s.kisa)}</div>`).join('');tip.hidden=false;
  tip.style.left=Math.max(0,Math.min(px+14,W-tip.offsetWidth))+'px';if(px+14+tip.offsetWidth>W)tip.style.left=Math.max(0,px-14-tip.offsetWidth)+'px';};
 const hide=()=>{tip.hidden=true;cross.setAttribute('visibility','hidden');};
 el.onpointermove=el.onpointerdown=e=>{const px=(e.clientX-svg.getBoundingClientRect().left);if(px<l||px>W-r)return hide();show(x0+(px-l)/(W-l-r)*(x1-x0));};
 el.onpointerleave=hide;svg.onblur=hide;
 svg.onkeydown=e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(!k)return;e.preventDefault();show((cur??x1)+k*DAY*(e.shiftKey?30:1));};
}

const MAX=5;
// Paketli veri: aynı günlere düşen seriler tek tarih listesini paylaşır.
export function unpack(data){
 for(const s of Object.values(data.seriler))if(!s.rows){const D=data.gunler[s.tur];s.rows=[];s.v.forEach((v,i)=>v!=null&&s.rows.push([D[s.ilk+i],v]));delete s.v;}
 return data;
}
export function createRates(conf,{data,t,getLang,n,esc,opt,select,href,note,tabular,exportsMap}){
 unpack(data);
 const S=data.seriler,end=data.alindi,ALL=conf.groups.flatMap(g=>g[1]),info=new Map(ALL.map(r=>[r[0],r]));
 let slots=conf.presets[0][1].slice(),range='24',root;
 const back=m=>{const d=new Date(ts(end)),g=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-m);d.setUTCDate(Math.min(g,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return d.toISOString().slice(0,10);};
 const shown=()=>slots.map((id,i)=>id&&{...S[id],id,ana:id===conf.ana,renk:`var(--s${i+1})`,ad:t(info.get(id)[1],info.get(id)[2]),kisa:t(info.get(id)[3],info.get(id)[4])}).filter(Boolean);
 const funds=()=>conf.funds.list.map(([id,tr,en],i)=>({...S[id],id,ad:t(tr,en),kisa:t(tr,en).replace(/ \(.*/,''),renk:`var(--s${i+1})`}));
 const from=()=>range==='all'?data.baslangic:back(+range);
 const day=d=>new Intl.DateTimeFormat(getLang()==='en'?'en-US':'tr-TR',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(new Date(ts(d)));
 const pct=v=>getLang()==='en'?n(v)+'%':'%'+n(v);
 const api={S,data,t,n,esc,href,note,tabular,day,pct,back,exportsMap,lang:getLang,last:id=>S[id].rows.at(-1),csv:(slot,l)=>`<p><button class="lab-btn" type="button" data-export="${slot}">${l}</button></p>`,legend:list=>`<div class="cmp-legend">${list.map(s=>`<span><i class="cmp-key" style="background:${s.renk}"></i>${esc(s.ad)}</span>`).join('')}</div>`};
 const {csv,legend}=api;
 const longRows=list=>[[t('Tarih','Date'),t('Seri','Series'),t('Değer','Value'),t('Kaynak','Source')],...list.flatMap(s=>s.rows.filter(r=>r[0]>=from()).map(r=>[r[0],s.ad,r[1],s.kaynak]))];
 function charts(){
  const o={from:from(),to:end,t,lang:getLang,n,esc},list=shown(),F=funds();
  drawRates(root.querySelector('[data-plot=faiz]'),list,o);
  drawRates(root.querySelector('[data-plot=fon]'),F,{...o,unit:t(...conf.funds.unit),money:true});
  exportsMap.set('faiz',longRows(list));exportsMap.set('fon',longRows(F));
  conf.draw?.(root,api);
 }
 function draw(focus){
  const year=back(12),count=slots.filter(Boolean).length,full=count>=MAX;
  const chip=r=>{const i=slots.indexOf(r[0]);return `<button class="lab-btn" type="button" data-rate="${r[0]}" aria-pressed="${i>=0}"${full&&i<0?' disabled':''}>${i>=0?`<i class="cmp-key" style="background:var(--s${i+1})"></i>`:''}${esc(t(r[1],r[2]))}</button>`;};
  const freq={karar:t('Değiştikçe','On change'),gunluk:t('İş günü','Daily'),haftalik:t('Haftalık','Weekly')};
  const now=ALL.map(r=>{const s=S[r[0]],l=s.rows.at(-1),b=valueAt(s,year);return [t(r[1],r[2]),l[1],l[0],b,b==null?null:Math.round((l[1]-b)*100)/100,freq[s.tur],s.kaynak];});
  const H=[t('Oran','Rate'),t('Son değer (%)','Latest (%)'),t('Geçerlilik / gözlem','Effective / observed'),t('Bir yıl önce (%)','A year ago (%)'),t('Fark (puan)','Change (pts)'),t('Sıklık','Frequency'),t('Kaynak','Source')];
  root.innerHTML=`${conf.before?.(api)||''}<section class="lab-card"><h2>${t(...conf.title)}</h2>
  <p>${conf.lead(api)}</p>
  <div class="cmp-row"><b>${t('Hazır görünümler','Presets')}</b>${conf.presets.map(([l,ids],i)=>`<button class="lab-btn" type="button" data-rate-preset="${i}" aria-pressed="${ids.length===count&&ids.every(x=>slots.includes(x))}">${t(...l)}</button>`).join('')}</div>
  <details${root.dataset.open==='1'?' open':''}><summary>${t('Faizleri tek tek seç','Choose individual rates')} (${count}/${MAX})</summary>${conf.groups.map(([l,rs])=>`<div class="cmp-row"><b>${t(...l)}</b>${rs.map(chip).join('')}</div>`).join('')}</details>
  <div class="lab-controls">${select('rate-range',t('Dönem','Period'),[['12',t('1 yıl','1 year')],['24',t('2 yıl','2 years')],['60',t('5 yıl','5 years')],['all',t('2010’dan bugüne','Since 2010')]].map(([v,l])=>opt(v,l,range)).join(''))}</div>
  ${legend(shown())}<div data-plot="faiz"></div>${note(t(...conf.note))}
  ${csv('faiz',t('Grafikteki faizleri CSV indir','Download charted rates as CSV'))}</section>
  <section class="lab-card"><h2>${t(...conf.funds.title)}</h2>${note(t(...conf.funds.note))}
  ${legend(funds())}<div data-plot="fon"></div>${csv('fon',t('Bu grafiğin verisini CSV indir','Download this chart as CSV'))}</section>${conf.after?.(api)||''}
  <section class="lab-card"><h2>${t('Güncel oranlar','Current rates')}</h2>
  ${tabular(H,now.map(r=>[esc(r[0]),`<b>${n(r[1])}</b>`,day(r[2]),n(r[3]),r[4]==null?'—':(r[4]>0?'+':'')+n(r[4]),r[5],href(r[6],t('Kaynak','Source'))]),now)}
  ${note(conf.foot(api))}</section>`;
  charts();if(focus)root.querySelector(focus)?.focus();
 }
 addEventListener('resize',()=>{if(root?.isConnected)charts();});
 return {render(el){
  root=el;draw();
  root.addEventListener('toggle',e=>{if(e.target.matches('details'))root.dataset.open=e.target.open?'1':'0';},true);
  root.addEventListener('change',e=>{if(e.target.id==='rate-range'){range=e.target.value;draw('#rate-range');}});
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.ratePreset){slots=conf.presets[b.dataset.ratePreset][1].slice();draw(`[data-rate-preset="${b.dataset.ratePreset}"]`);}
   else if(b.dataset.rate){const id=b.dataset.rate,i=slots.indexOf(id);if(i>=0){if(slots.filter(Boolean).length>1)slots[i]=null;}else{const free=[0,1,2,3,4].find(k=>!slots[k]);if(free!=null)slots[free]=id;}draw(`[data-rate="${id}"]`);}
  });
 }};
}
// [kimlik, TR ad, EN ad, TR kısa, EN kısa]
const TCMB_RATES=[
 [['TCMB kararları','CBRT decisions'],[
  ['politika','Politika faizi (1 hafta repo)','Policy rate (1-week repo)','Politika faizi','Policy rate'],
  ['gecelik-verme','Gecelik borç verme (koridor üstü)','Overnight lending (corridor ceiling)','Gecelik borç verme','O/N lending'],
  ['gecelik-alma','Gecelik borçlanma (koridor altı)','Overnight borrowing (corridor floor)','Gecelik borçlanma','O/N borrowing'],
  ['glp-verme','Geç likidite penceresi, borç verme','Late liquidity window, lending','Geç likidite','Late liquidity'],
  ['reeskont','Reeskont iskonto oranı','Rediscount rate','Reeskont','Rediscount'],
  ['avans','Avans faiz oranı','Advance rate','Avans','Advance']]],
 [['Piyasa fonlaması','Market funding'],[
  ['aofm','TCMB ağırlıklı ortalama fonlama maliyeti (AOFM)','CBRT weighted average cost of funding','Fiilî fonlama (AOFM)','Actual funding (WACF)'],
  ['tlref','TLREF (gecelik referans faiz)','TLREF (overnight reference rate)','TLREF','TLREF'],
  ['bist-repo','Borsa İstanbul gecelik repo faizi','Borsa Istanbul overnight repo rate','BIST gecelik repo','BIST O/N repo']]],
 [['Bankaların uyguladığı faizler','Bank rates'],[
  ['mevduat','TL mevduat, toplam','TRY deposits, total','TL mevduat','TRY deposits'],
  ['mevduat-1ay','TL mevduat, 1 aya kadar','TRY deposits, up to 1 month','Mevduat 1 ay','Deposits 1m'],
  ['mevduat-3ay','TL mevduat, 3 aya kadar','TRY deposits, up to 3 months','Mevduat 3 ay','Deposits 3m'],
  ['ticari-kredi','TL ticari kredi','TRY commercial loans','Ticari kredi','Commercial loans'],
  ['ihtiyac-kredi','İhtiyaç kredisi','Personal loans','İhtiyaç kredisi','Personal loans'],
  ['konut-kredi','Konut kredisi','Housing loans','Konut kredisi','Housing loans'],
  ['tasit-kredi','Taşıt kredisi','Vehicle loans','Taşıt kredisi','Vehicle loans']]]];
const TCMB_FUNDS=[['net-fonlama','Net fonlama','Net funding'],['ihale-fonlama','İhaleyle fonlama (1 hafta repo)','Funding via auctions (1-week repo)'],['kotasyon-fonlama','Kotasyonla fonlama (gecelik)','Funding via quotations (overnight)'],['sterilizasyon','Sterilizasyon (çekilen TL)','Sterilisation (TRY drained)']];
const TCMB_PRESETS=[[['Politika ve koridor','Policy and corridor'],['politika','gecelik-verme','gecelik-alma','aofm']],[['Piyasa fonlaması','Market funding'],['politika','aofm','tlref','bist-repo']],[['Mevduat ve kredi','Deposits and loans'],['politika','mevduat','ticari-kredi','ihtiyac-kredi','konut-kredi']],[['Reeskont ve avans','Rediscount and advance'],['politika','reeskont','avans','glp-verme']]];
export const TCMB={ana:'politika',groups:TCMB_RATES,presets:TCMB_PRESETS,
 title:['Faiz oranları: politika faizi ve piyasa fonlaması','Interest rates: policy rate and market funding'],
 lead:({last,t,day,pct,n})=>{const p=last('politika')[1],a=last('aofm'),gap=a[1]-p;return t(`${day(a[0])}: politika faizi <b>${pct(p)}</b>, TCMB’nin bankaları fiilen fonladığı ortalama faiz <b>${pct(a[1])}</b>. ${Math.abs(gap)<.05?'İkisi aynı düzeyde.':`Fiilî faiz politika faizinin ${n(Math.abs(gap))} puan ${gap>0?'üstünde':'altında'}.`}`,`${day(a[0])}: policy rate <b>${pct(p)}</b>; average rate at which the CBRT actually funds banks <b>${pct(a[1])}</b>. ${Math.abs(gap)<.05?'The two are level.':`Actual funding is ${n(Math.abs(gap))} points ${gap>0?'above':'below'} the policy rate.`}`);},
 note:['Karar faizleri yürürlük gününde bir anda değişir. Grafikteki yumuşak geçiş yalnız görseldir; grafiğin üstüne gelince ya da dokununca o günün kesin oranı görünür. Mevduat ve kredi faizleri yeni açılan işlemlerin haftalık ortalamasıdır.','Decision rates change at once on the effective date. The smooth transition is visual only; hover or tap for the exact rate on that day. Deposit and loan rates are weekly averages of new business.'],
 funds:{list:TCMB_FUNDS,unit:['milyar TL','TRY bn'],title:['TCMB fonlaması: piyasaya verilen ve çekilen TL','CBRT funding: TRY supplied and drained'],note:['Milyar TL, iş günü sonu. Net fonlama = toplam fonlama − sterilizasyon. Eksi değer, TCMB’nin piyasadan verdiğinden çok TL çektiğini gösterir.','TRY billion, end of business day. Net funding = total funding − sterilisation. A negative value means the CBRT drains more TRY than it supplies.']},
 foot:({last,t,day,pct,data})=>{const g=last('glp-alma');return t(`Geç likidite penceresinde borçlanma faizi ${day(g[0])} tarihinden beri ${pct(g[1])}. Kaynak: TCMB ve TCMB EVDS. Veri ${day(data.alindi)} tarihinde alındı; sayfa canlı değildir. Haftalık kredi faizleri tek haftada çok oynayabilir; bir yıl önceki değer de tek haftanın ortalamasıdır.`,`The late liquidity borrowing rate has been ${pct(g[1])} since ${day(g[0])}. Source: CBRT and CBRT EVDS. Data retrieved on ${day(data.alindi)}; this page is not live. Weekly loan rates can swing sharply; the year-ago value is also a single-week average.`);}};
