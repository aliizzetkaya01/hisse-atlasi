const d=await fetch('../data/sinama.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
const $=s=>document.querySelector(s),EN=()=>document.documentElement.lang==='en',L=(t,e)=>EN()?e:t;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pc=(v,k=0)=>{const s=Math.abs(v*100).toFixed(k),m=v<0&&+s?'−':'';return EN()?m+s+'%':m+'%'+s.replace('.',',')};
const gun=s=>EN()?s:s.split('-').reverse().join('.');
const AD=()=>[L('Spot fiyat','Spot price'),L('Görüş uyumu','View fits target'),L('Oynaklığa göre makul','Plausible for volatility'),L('Dayanıklılık','Robustness'),L('Bugüne kadarki yön','Direction so far')];
const DU={'geçti':['ok','✓','Geçti','Passed'],'kaldı':['no','✕','Kaldı','Failed'],'ölçülemez':['na','–','Ölçülemez','Not measurable']};
const GE={Olumlu:'Positive','Nötr':'Neutral',Temkinli:'Cautious','Sabit tut':'Hold','Ağırlığı artır':'Overweight','Ağırlığı azalt':'Underweight'};
/* Tek serili histogram: x = getiri/hata, y = adet. red(x) kırmızı kutuları, cizgi=[değer,etiket] dikey çizgileri verir. */
function hist(el,h,a,b,{red=()=>false,cizgi=[],tik,birim,k=0,uc='',xad}){
 const W=Math.max(300,Math.min(620,el.clientWidth||560)),H=236,l=44,t=44,B=H-46,n=h.length,w=(W-l-6)/n,m=Math.max(...h),st=[1,2,5,10,20,50,100,200,500,1000,2000].find(s=>m/s<=4)||5000,top=Math.ceil(m/st)*st;
 const x=v=>l+(Math.min(b,Math.max(a,v))-a)/(b-a)*(W-l-6),y=v=>B-v/top*(B-t),lim=i=>a+(b-a)*i/n;let s='';
 for(let v=0;v<=top;v+=st)s+=`<line x1="${l}" x2="${W-6}" y1="${y(v)}" y2="${y(v)}" stroke="${v?'var(--line)':'var(--ink)'}"/><text x="${l-7}" y="${y(v)+5}" text-anchor="end">${v.toLocaleString(EN()?'en':'tr')}</text>`;
 h.forEach((c,i)=>{if(c)s+=`<rect x="${l+i*w+1}" y="${y(c)}" width="${w-2}" height="${Math.max(1,B-y(c))}" fill="${red((lim(i)+lim(i+1))/2)?'var(--red)':'var(--dark)'}"/>`});
 if(W<430&&tik.length>5)tik=tik.filter((_,i)=>i%2===0);
 for(const v of tik)s+=`<text x="${x(v)}" y="${B+20}" text-anchor="middle">${v===b&&uc?uc:pc(v)}</text>`;
 cizgi.forEach(([v,e],i)=>{const r=x(v)>W*.6,yy=14+i*17;s+=`<line x1="${x(v)}" x2="${x(v)}" y1="${yy-10}" y2="${B}" stroke="var(--ink)" stroke-dasharray="4 3"/><text class="k" x="${x(v)+(r?-6:6)}" y="${yy}" text-anchor="${r?'end':'start'}">${e}</text>`});
 s+=`<text x="${(l+W)/2}" y="${H-4}" text-anchor="middle">${xad}</text>`;
 h.forEach((c,i)=>s+=`<rect class="hit" data-i="${i}" x="${l+i*w}" y="${t}" width="${w}" height="${B-t}" fill="transparent"/>`);
 el.className='sn-h';el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(xad)}">${s}</svg><div class="sn-tip" hidden></div>`;
 const tip=el.lastChild;el.onpointermove=e=>{const i=e.target.dataset?.i;if(i==null){tip.hidden=true;return}tip.hidden=false;
  tip.textContent=`${pc(lim(+i),k)} … ${+i===n-1&&uc?uc:pc(lim(+i+1),k)}: ${h[i].toLocaleString(EN()?'en':'tr')} ${birim}`;const R=el.getBoundingClientRect(),X=e.clientX-R.left;tip.style.left=Math.max(0,Math.min(X+12,R.width-tip.offsetWidth))+'px'};el.onpointerleave=()=>tip.hidden=true;
}
function hata(){for(const g of['arsiv','kontrol']){const m=d[g];hist($('#h-'+g),m.hist,-1,2,{cizgi:[[m.sapma,L('medyan ','median ')+pc(m.sapma)]],tik:[-1,-.5,0,.5,1,1.5,2],uc:EN()?'200%+':'%200+',birim:L('karar','decisions'),xad:L('hedef ÷ gerçekleşen fiyat − 1','target ÷ actual price − 1')})}}
function raporlar(){
 const A=AD(),G=Object.entries(d.gorus).sort((a,b)=>['Olumlu','Nötr','Temkinli'].indexOf(a[0])-['Olumlu','Nötr','Temkinli'].indexOf(b[0]));
 $('#r-ozet').innerHTML=`<div class="lab-table"><table><thead><tr><th>${L('Test','Test')}</th>${Object.values(DU).map(x=>`<th class="num">${L(x[2],x[3])}</th>`).join('')}</tr></thead><tbody>${A.map((a,i)=>`<tr><th scope="row">${a}</th>${Object.keys(DU).map(k=>`<td class="num">${d.say[i][k]||0}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <h3>${L('Raporlardan bugüne ortalama fiyat değişimi','Average price change since the reports')}</h3><div class="lab-table"><table><thead><tr><th>${L('Görüş','View')}</th><th class="num">${L('Rapor','Reports')}</th><th class="num">${L('Ortalama değişim','Average change')}</th><th class="num">${L('S&P 500 fonuna (SPY) göre','Versus the S&P 500 fund (SPY)')}</th><th class="num">${L('Hedef yönünde','In target direction')}</th></tr></thead><tbody>${G.map(([g,v])=>`<tr><th scope="row">${L(g==='Nötr'?'Nötr / Sabit tut':g,g==='Nötr'?'Neutral / Hold':GE[g])}</th><td class="num">${v.n}</td><td class="num">${pc(v.ort,1)}</td><td class="num">${pc(v.fark,1)}</td><td class="num">${v.gecti} / ${v.n}</td></tr>`).join('')}</tbody></table></div>`;
 const s=$('#r-suz'),v=s.value;s.innerHTML=[['',L('Hepsi','All')],['kal',L('En az bir “kaldı”','At least one failure')],['d4',L('İlk dört testten kalan','Failed one of the first four')]].map(([a,b])=>`<option value="${a}">${b}</option>`).join('');s.value=v;liste()}
const eng=s=>s.replace('fiyat veya spot yok','no price or spot').replace('sayısal hedef yok','no numeric target').replace('fiyat geçmişi kısa','price history too short').replace('yıllık oynaklık','annual volatilities').replace('hedef farkı','target gap').replace('seans geçti','sessions elapsed').replace('seans; fiyat','sessions; price').replace('fiyat','price').replace('bant','range').replace(/%(-?[\d.]+)/g,'$1%').replace(/^(Olumlu|Nötr|Temkinli|Sabit tut|Ağırlığı artır|Ağırlığı azalt)/,m=>GE[m]);
const tur=s=>s.replace(/%-/g,'−%').replace(/(\d)\.(\d)/g,'$1,$2');
function liste(){
 const q=$('#r-ara').value.trim().toLocaleLowerCase('tr'),z=$('#r-suz').value;
 const R=d.rapor.filter(r=>(!q||(r.t+' '+r.ad).toLocaleLowerCase('tr').includes(q)||r.t.toLowerCase().includes(q))&&(!z||r.test.slice(0,z==='d4'?4:5).some(t=>t[0]==='kaldı')));
 $('#r-say').textContent=L(`${R.length} rapor`,`${R.length} reports`);
 $('#r-tablo').innerHTML=`<table><thead><tr><th>${L('Rapor','Report')}</th>${AD().map(a=>`<th>${a}</th>`).join('')}</tr></thead><tbody>${R.map(r=>`<tr><th scope="row"><a href="../${r.dosya}">${esc(r.t)}</a><small>${gun(r.d)}</small></th>${r.test.map(([a,b])=>`<td><span class="sn-d ${DU[a][0]}">${DU[a][1]} ${L(DU[a][2],DU[a][3])}</span><small>${esc(EN()?eng(b):tur(b))}</small></td>`).join('')}</tr>`).join('')}</tbody></table>`}
function risk(){
 const t=$('#k-sec').value,k=d.risk[t],E=$('#k-gor');
 if(!k||k.neden){E.innerHTML=`<p>${L('Bu hisse için yeterli fiyat geçmişi yok; risk hesaplanmadı.','Not enough price history for this stock; risk was not calculated.')}</p>`;return}
 const r=d.rapor.find(x=>x.t===t&&x.h&&x.sp),K=[[pc(k.oyn),L('yıllık oynaklık','annual volatility')],[pc(k.var95,1),L('20 günde bir bundan fazla kayıp','a loss larger than this 1 day in 20')],[pc(k.es95,1),L('o kötü günlerin ortalama kaybı','average loss on those bad days')],[pc(k.maxdd),L('zirveden en büyük düşüş','largest fall from a peak')],...(k.beta==null?[]:[[k.beta.toFixed(2).replace('.',EN()?'.':','),L('S&P 500’e duyarlılık (beta)','sensitivity to the S&P 500 (beta)')]]),[pc(k.p20),L('12 ayda en az %20 kayıp (benzetim)','12-month loss of 20% or more (simulated)')]];
 E.innerHTML=`<div class="sn-k">${K.map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('')}</div><div class="sn-two"><div><h3>${L('Günlük getiriler','Daily returns')}</h3><div id="k-g"></div></div><div><h3>${L('12 aylık olası sonuçlar (benzetim)','Possible 12-month outcomes (simulated)')}</h3><div id="k-y"></div></div></div><p class="lab-note">${gun(k.bas)} – ${gun(k.son)}, ${k.n} ${L('işlem günü.','trading days.')} ${L(`Kırmızı: solda en kötü %5’lik günler, sağda %20 ve üstü kayıp. Benzetim, geçmiş günleri 21 günlük bloklarla 5.000 kez yeniden dizer; geçmiş yükselişi geleceğe taşımaz. 100 sonucun 90’ı ${pc(k.y5)} ile ${pc(k.y95)} arasında.`,`Red: the worst 5% of days on the left, losses of 20% or more on the right. The simulation reshuffles past days 5,000 times in 21-day blocks and does not carry past gains forward. 90 of 100 outcomes fall between ${pc(k.y5)} and ${pc(k.y95)}.`)}${k.n<700?' '+L('Geçmiş üç yıldan kısa; rakamlar daha belirsiz.','Less than three years of history; figures are less certain.'):''}</p>`;
 hist($('#k-g'),k.gun,-.15,.15,{red:x=>x<=-k.var95,cizgi:[[-k.var95,L('en kötü %5','worst 5%')]],tik:[-.15,-.1,-.05,0,.05,.1,.15],uc:EN()?'15%+':'%15+',birim:L('gün','days'),xad:L('günlük getiri','daily return')});
 hist($('#k-y'),k.yil,-1,2,{red:x=>x<=-.2,cizgi:r?[[r.h/r.sp-1,L(`rapor hedefi ${pc(r.h/r.sp-1)}`,`report target ${pc(r.h/r.sp-1)}`)]]:[],tik:[-1,-.5,0,.5,1,1.5,2],uc:EN()?'200%+':'%200+',birim:L('sonuç','outcomes'),xad:L('12 aylık getiri','12-month return')})}
$('#k-sec').innerHTML=Object.keys(d.risk).map(t=>`<option>${t}</option>`).join('');const q=new URLSearchParams(location.search).get('hisse');$('#k-sec').value=d.risk[q]!==undefined?q:'NVDA';
$('#k-sec').onchange=risk;$('#r-ara').oninput=liste;$('#r-suz').onchange=liste;
const ciz=()=>{hata();raporlar();risk()};ciz();new MutationObserver(ciz).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
let gen=innerWidth;addEventListener('resize',()=>{if(innerWidth!==gen){gen=innerWidth;hata();risk()}});
