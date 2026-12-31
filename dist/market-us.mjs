// ABD bölümleri: Fed faizleri ve ABD Hazine kâğıtları. Çizim ve ekran market-rates.mjs'te; burada seri listeleri, metinler, getiri eğrisi ve ihaleler var.
const RESMI=['Karar faizleri yürürlük gününde bir anda değişir; yumuşak geçiş yalnız görseldir. Grafiğin üstüne gelince ya da dokununca o günün kesin oranı görünür.','Decision rates change at once on the effective date; the smooth transition is visual only. Hover or tap for the exact rate on that day.'];
export const FED={ana:'hedef-ust',
 title:['Fed faizleri: hedef aralık ve piyasa faizleri','Fed rates: target range and market rates'],
 lead:({S,last,t,day,pct,n})=>{const u=last('hedef-ust'),a=last('hedef-alt')[1],e=last('effr'),s=last('sofr'),p=S['hedef-ust'].rows.at(-2)[1],up=u[1]>p;
  return t(`Fed hedef aralığı <b>${pct(a)} – ${pct(u[1])}</b>. Son değişiklik ${day(u[0])} tarihinden geçerli: ${n(Math.abs(u[1]-p))} puan ${up?'artış':'indirim'}. ${day(e[0])} itibarıyla gerçekleşen federal fon faizi <b>${pct(e[1])}</b>, SOFR <b>${pct(s[1])}</b>.`,
  `Fed target range <b>${pct(a)} – ${pct(u[1])}</b>. Latest change effective ${day(u[0])}: a ${n(Math.abs(u[1]-p))}-point ${up?'increase':'cut'}. As of ${day(e[0])}, the effective federal funds rate is <b>${pct(e[1])}</b> and SOFR <b>${pct(s[1])}</b>.`);},
 groups:[
  [['Fed kararları','Fed decisions'],[
   ['hedef-ust','Hedef aralık, üst sınır','Target range, upper limit','Hedef üst sınır','Target upper'],
   ['hedef-alt','Hedef aralık, alt sınır','Target range, lower limit','Hedef alt sınır','Target lower'],
   ['iorb','Rezervlere ödenen faiz (IORB)','Interest on reserve balances (IORB)','IORB','IORB'],
   ['on-rrp','Gecelik ters repo faizi (ON RRP)','Overnight reverse repo rate (ON RRP)','ON RRP','ON RRP'],
   ['srf','Daimi repo faizi (SRF)','Standing repo rate (SRF)','Daimi repo','Standing repo'],
   ['iskonto','İskonto penceresi (birincil kredi)','Discount window (primary credit)','İskonto','Discount']]],
  [['Gecelik piyasa','Overnight market'],[
   ['effr','Gerçekleşen federal fon faizi (EFFR)','Effective federal funds rate (EFFR)','EFFR','EFFR'],
   ['obfr','Bankalar gecelik fonlama faizi (OBFR)','Overnight bank funding rate (OBFR)','OBFR','OBFR'],
   ['sofr','Teminatlı gecelik faiz (SOFR)','Secured overnight financing rate (SOFR)','SOFR','SOFR'],
   ['bgcr','Genel teminatlı repo (BGCR)','Broad general collateral rate (BGCR)','BGCR','BGCR'],
   ['tgcr','Üç taraflı repo (TGCR)','Tri-party general collateral rate (TGCR)','TGCR','TGCR'],
   ['sofr-30','SOFR 30 günlük ortalama','SOFR 30-day average','SOFR 30 gün','SOFR 30d'],
   ['sofr-90','SOFR 90 günlük ortalama','SOFR 90-day average','SOFR 90 gün','SOFR 90d'],
   ['sofr-180','SOFR 180 günlük ortalama','SOFR 180-day average','SOFR 180 gün','SOFR 180d']]],
  [['Banka ve şirket faizleri','Bank and corporate rates'],[
   ['prime','Prime rate (bankaların baz kredi faizi)','Bank prime loan rate','Prime rate','Prime rate'],
   ['fb-reel-1ay','Finansman bonosu, sanayi, 1 ay (AA)','Commercial paper, nonfinancial, 1 month (AA)','Bono sanayi 1 ay','CP nonfin. 1m'],
   ['fb-reel-3ay','Finansman bonosu, sanayi, 3 ay (AA)','Commercial paper, nonfinancial, 3 months (AA)','Bono sanayi 3 ay','CP nonfin. 3m'],
   ['fb-fin-1ay','Finansman bonosu, finans, 1 ay (AA)','Commercial paper, financial, 1 month (AA)','Bono finans 1 ay','CP financial 1m'],
   ['fb-fin-3ay','Finansman bonosu, finans, 3 ay (AA)','Commercial paper, financial, 3 months (AA)','Bono finans 3 ay','CP financial 3m']]]],
 presets:[[['Hedef aralık','Target range'],['hedef-ust','hedef-alt','effr','sofr']],[['Fed araçları','Fed tools'],['hedef-ust','iorb','on-rrp','srf','iskonto']],[['Gecelik piyasa','Overnight market'],['hedef-ust','effr','sofr','obfr','tgcr']],[['Banka ve şirket','Bank and corporate'],['hedef-ust','prime','fb-reel-1ay','fb-fin-1ay']]],
 note:[RESMI[0]+' Finansman bonosu faizi, yeterli işlem olmayan günlerde yayımlanmaz; o günler boş kalır.',RESMI[1]+' Commercial paper rates are not published on days with too few trades; those days stay blank.'],
 funds:{list:[['bilanco','Toplam varlık (Fed bilançosu)','Total assets (Fed balance sheet)'],['hazine','Hazine kâğıtları','Treasury holdings'],['mbs','MBS (konut kredisi tahvilleri)','MBS (mortgage-backed securities)'],['rezerv','Banka rezervleri','Bank reserves'],['rrp-tutar','Gecelik ters repo (ON RRP)','Overnight reverse repo (ON RRP)']],unit:['milyar $','$ bn'],
  title:['Fed bilançosu ve likidite','Fed balance sheet and liquidity'],note:['Milyar dolar. Bilanço kalemleri çarşamba günü düzeyidir; ters repo iş günü tutarıdır. Bilanço büyürken Fed piyasaya para verir, küçülürken çeker.','USD billion. Balance sheet items are Wednesday levels; reverse repo is a business-day amount. A growing balance sheet adds money to markets, a shrinking one drains it.']},
 foot:({t,day,data,last,n})=>{const g=last('tga'),r=last('srf-tutar');return t(`Hazine’nin Fed’deki nakdi ${day(g[0])} tarihinde ${n(g[1])} milyar $; daimi repodan ${day(r[0])} tarihinde ${n(r[1])} milyar $ kullanıldı. Kaynak: Federal Reserve (H.15, H.4.1) ve New York Fed. Veri ${day(data.alindi)} tarihinde alındı; sayfa canlı değildir.`,`The Treasury’s cash at the Fed was $${n(g[1])} bn on ${day(g[0])}; $${n(r[1])} bn was drawn from the standing repo facility on ${day(r[0])}. Source: Federal Reserve (H.15, H.4.1) and New York Fed. Data retrieved on ${day(data.alindi)}; this page is not live.`);}};

const CURVE=[['n1a','1 ay','1m'],['n1.5a','1,5 ay','1.5m'],['n2a','2 ay','2m'],['n3a','3 ay','3m'],['n4a','4 ay','4m'],['n6a','6 ay','6m'],['n1','1 yıl','1y'],['n2','2 yıl','2y'],['n3','3 yıl','3y'],['n5','5 yıl','5y'],['n7','7 yıl','7y'],['n10','10 yıl','10y'],['n20','20 yıl','20y'],['n30','30 yıl','30y']];
const NAMES={Bill:['Hazine bonosu (Bill)','Bill'],Note:['Orta vadeli tahvil (Note)','Note'],Bond:['Uzun vadeli tahvil (Bond)','Bond'],TIPS:['Enflasyona endeksli (TIPS)','TIPS'],FRN:['Değişken faizli (FRN)','FRN']};
// Her gün için o güne ait ya da en çok 10 gün önceki gözlem gününün eğrisi; bütün noktalar aynı günden alınır.
export function curveAt(S,day){
 const d=S.n10.rows.findLast(r=>r[0]<=day)?.[0];if(!d||Date.parse(day)-Date.parse(d)>864e6)return null;
 return {gun:d,v:CURVE.map(([id])=>S[id].rows.find(r=>r[0]===d)?.[1]??null)};
}
function drawCurve(root,{S,data,t,n,esc,day,pct,back,exportsMap}){
 const el=root.querySelector('[data-plot=egri]'),L=[data.alindi,back(1),back(12),back(60)].map((d,i)=>({c:curveAt(S,d),renk:`var(--s${i+1})`})).filter(q=>q.c);
 root.querySelector('[data-egri-ad]').innerHTML=L.map(q=>`<span><i class="cmp-key" style="background:${q.renk}"></i>${day(q.c.gun)}</span>`).join('');
 const W=Math.max(300,el.clientWidth||960),small=W<620,H=small?300:380,l=small?40:48,r=16,top=24,b=36,V=L.flatMap(q=>q.c.v).filter(v=>v!=null),lo=Math.max(0,Math.floor(Math.min(...V)-.3)),hi=Math.ceil(Math.max(...V)+.1),x=i=>l+14+i/(CURVE.length-1)*(W-l-r-28),y=v=>H-b-(v-lo)/(hi-lo)*(H-top-b);
 let g=`<text class="unit" x="${l-8}" y="11" text-anchor="end">%</text>`;
 for(let v=lo;v<=hi;v+=hi-lo>7?2:1)g+=`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text class="ax" x="${l-8}" y="${y(v)+4}" text-anchor="end">${n(v)}</text>`;
 CURVE.forEach((c,i)=>{if(!small||[0,3,6,7,9,11,13].includes(i))g+=`<text class="ax" x="${x(i)}" y="${H-10}" text-anchor="middle">${esc(t(small?c[1].replace(' yıl','Y').replace(' ay','A'):c[1],c[2]))}</text>`;});
 for(const [k,q] of [...L.entries()].reverse()){let d='';q.c.v.forEach((v,i)=>{if(v!=null)d+=(d?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1);});g+=`<path d="${d}" fill="none" stroke="${q.renk}" stroke-width="${k?2:3.2}" stroke-linejoin="round"/>`+q.c.v.map((v,i)=>v==null?'':`<circle cx="${x(i)}" cy="${y(v)}" r="${k?3:4.5}" fill="${q.renk}" stroke="var(--bg)" stroke-width="1.5"/>`).join('');}
 el.className='cmp-plot rate-plot';el.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="${esc(t('Hazine getiri eğrisi; değerler aşağıdaki tabloda. Ok tuşlarıyla vade vade ilerleyin.','Treasury yield curve; values in the table below. Use arrow keys to move by maturity.'))}">${g}<line class="cross" y1="${top}" y2="${H-b}" stroke="var(--ink)" stroke-dasharray="3 3" visibility="hidden"/></svg><div class="cmp-tip" role="status" hidden></div>`;
 const svg=el.firstChild,tip=el.lastChild,cross=el.querySelector('.cross');let cur=null;
 const show=i=>{cur=Math.min(CURVE.length-1,Math.max(0,i));cross.setAttribute('x1',x(cur));cross.setAttribute('x2',x(cur));cross.setAttribute('visibility','visible');tip.innerHTML=`<b>${esc(t(CURVE[cur][1],CURVE[cur][2]))}</b>`+L.map(q=>`<div><i class="cmp-key" style="background:${q.renk}"></i><strong>${q.c.v[cur]==null?'—':pct(q.c.v[cur])}</strong> ${day(q.c.gun)}</div>`).join('');tip.hidden=false;const px=x(cur);tip.style.left=Math.max(0,px+14+tip.offsetWidth>W?px-14-tip.offsetWidth:px+14)+'px';};
 const hide=()=>{tip.hidden=true;cross.setAttribute('visibility','hidden');};
 el.onpointermove=el.onpointerdown=e=>show(Math.round((e.clientX-svg.getBoundingClientRect().left-l-14)/(W-l-r-28)*(CURVE.length-1)));el.onpointerleave=hide;svg.onblur=hide;
 svg.onkeydown=e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(!k)return;e.preventDefault();show((cur??-1)+k);};
 exportsMap.set('egri',[[t('Vade','Maturity'),...L.map(q=>q.c.gun)],...CURVE.map((c,i)=>[t(c[1],c[2]),...L.map(q=>q.c.v[i]??'')])]);
}
const r3=(v,lang)=>new Intl.NumberFormat(lang==='en'?'en-US':'tr-TR',{maximumFractionDigits:3}).format(v);
export function latestAuctions(list){
 const m=new Map();for(const a of list){const k=a[1]+'|'+a[2];if(!m.has(k))m.set(k,[a]);else m.get(k).push(a);}
 const len=s=>{const [q,u]=s.split('-');return +q*(u==='Week'?7:365);},order=Object.keys(NAMES);
 return [...m.values()].map(([a,p])=>({a,p})).sort((x,y)=>order.indexOf(x.a[1])-order.indexOf(y.a[1])||len(x.a[2])-len(y.a[2]));
}
function auctions({data,t,n,esc,href,day,tabular,exportsMap,lang}){
 const L=latestAuctions(data.ihaleler),term=s=>{const [q,u]=s.split('-');return u==='Week'?t(q+' hafta',q+'-week'):t(q+' yıl',q+'-year');};
 const H=[t('Kâğıt','Security'),t('Vade','Term'),t('Son ihale','Latest auction'),t('Faiz (%)','Yield (%)'),t('Önceki ihale (%)','Previous (%)'),t('Talep / satış','Bid-to-cover'),t('Tutar (milyar $)','Amount ($ bn)'),t('İtfa','Maturity'),t('Sonuç','Result')];
 const raw=L.map(({a,p})=>[t(...NAMES[a[1]]),term(a[2]),a[0],a[3],p?.[3]??null,a[4],a[5],a[6],a[8]]);
 exportsMap.set('ihale',[H,...raw]);
 return tabular(H,raw.map(r=>[esc(r[0]),esc(r[1]),day(r[2]),`<b>${r3(r[3],lang())}</b>`,r[4]==null?'—':r3(r[4],lang()),n(r[5]),n(r[6]),day(r[7]),href(r[8],'PDF')]),raw,'ihale');
}
const nom=CURVE.map(([id,tr,en])=>[id,'Hazine getirisi, '+tr,'Yield, '+en,tr,en]);
export const HAZINE={ana:'n10',
 title:['Hazine getirileri zaman içinde','Treasury yields over time'],
 lead:({last,t,day,pct,n})=>{const a=last('n2'),b=last('n10'),c=last('n30'),f=last('f10-2')[1];return t(`${day(b[0])}: 2 yıllık <b>${pct(a[1])}</b>, 10 yıllık <b>${pct(b[1])}</b>, 30 yıllık <b>${pct(c[1])}</b>. 10 yıllık getiri 2 yıllığın ${n(Math.abs(f))} puan ${f<0?'altında; eğri ters.':'üstünde.'}`,`${day(b[0])}: 2-year <b>${pct(a[1])}</b>, 10-year <b>${pct(b[1])}</b>, 30-year <b>${pct(c[1])}</b>. The 10-year yields ${n(Math.abs(f))} points ${f<0?'less than the 2-year; the curve is inverted.':'more than the 2-year.'}`);},
 groups:[
  [['Sabit vadeli getiri (nominal)','Constant-maturity yields (nominal)'],nom],
  [['Hazine bonoları (Bill), ikincil piyasa','Treasury bills, secondary market'],[4,6,8,13,17,26,52].map(w=>['b'+w,`Bono, ${w} hafta`,`Bill, ${w}-week`,`Bono ${w} hafta`,`Bill ${w}w`])],
  [['Enflasyona endeksli (TIPS), reel getiri','Inflation-protected (TIPS), real yield'],[5,7,10,20,30].map(y=>['r'+y,`TIPS reel, ${y} yıl`,`TIPS real, ${y}-year`,`TIPS ${y} yıl`,`TIPS ${y}y`])],
  [['Piyasanın enflasyon beklentisi (hesaplanan)','Market-implied inflation (calculated)'],[['be5','Başabaş enflasyon, 5 yıl','Breakeven inflation, 5-year','Başabaş 5 yıl','Breakeven 5y'],['be10','Başabaş enflasyon, 10 yıl','Breakeven inflation, 10-year','Başabaş 10 yıl','Breakeven 10y']]]],
 presets:[[['Ana vadeler','Key maturities'],['n10','n2','n5','n30']],[['Kısa vade','Short end'],['n10','n3a','n6a','n1','n2']],[['Bonolar','Bills'],['b4','b13','b26','b52']],[['TIPS ve enflasyon','TIPS and inflation'],['n10','r10','be10']],[['TIPS vadeleri','TIPS maturities'],['r10','r5','r7','r20','r30']]],
 note:['Getiriler ABD Hazinesi’nin gün sonu eğrisidir. Bono faizleri yıllık eşdeğerdir. Başabaş enflasyon = normal tahvil getirisi − aynı vadeli TIPS getirisi; bizim hesabımızdır.','Yields are the US Treasury’s end-of-day curve. Bill rates are coupon equivalents. Breakeven inflation = nominal yield − TIPS yield of the same maturity; our calculation.'],
 funds:{list:[['f10-2','10 yıl − 2 yıl','10-year − 2-year'],['f10-3a','10 yıl − 3 ay','10-year − 3-month'],['f30-5','30 yıl − 5 yıl','30-year − 5-year']],unit:['puan','points'],
  title:['Vade farkları','Yield spreads'],note:['Yüzde puan; Hazine getirilerinden hesaplanır. Sıfırın altı ters eğridir: kısa vade uzun vadeden çok kazandırır. Geçmişte birçok resesyondan önce görüldü, ama kesin bir işaret değildir.','Percentage points, calculated from Treasury yields. Below zero the curve is inverted: short maturities yield more than long ones. This preceded many past recessions but is not a certain signal.']},
 before:({t,csv,note})=>`<section class="lab-card"><h2>${t('Getiri eğrisi: bütün vadeler','Yield curve: all maturities')}</h2><div class="cmp-legend" data-egri-ad></div><div data-plot="egri"></div>${note(t('Vadeler eşit aralıkla dizilmiştir. 1,5, 2 ve 4 aylık vadeler sonradan eklendiği için eski eğrilerde yoktur.','Maturities are evenly spaced. The 1.5-, 2- and 4-month points were introduced later and are missing from older curves.'))}${csv('egri',t('Eğriyi CSV indir','Download curve as CSV'))}</section>`,
 draw:drawCurve,
 after:api=>`<section class="lab-card"><h2>${api.t('Son Hazine ihaleleri','Latest Treasury auctions')}</h2>${api.note(api.t('Her kâğıdın son ihalesi. TIPS faizi reeldir; FRN’de yazan oran, 13 haftalık bono faizinin üstüne eklenen farktır. Yeniden açılan ihaleler ilk vadesinde gösterilir. Olağan takvim dışı kısa bonolar (CMB) dahil değildir.','The latest auction of each security. TIPS yields are real; the FRN figure is the spread over the 13-week bill. Reopenings are shown under the original term. Cash management bills are excluded.'))}${auctions(api)}</section>`,
 foot:({t,day,data})=>t(`Kaynak: ABD Hazinesi ve TreasuryDirect. Veri ${day(data.alindi)} tarihinde alındı; sayfa canlı değildir.`,`Source: US Treasury and TreasuryDirect. Data retrieved on ${day(data.alindi)}; this page is not live.`)};
