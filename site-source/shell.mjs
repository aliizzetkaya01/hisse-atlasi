// Bütün sayfaların ortak üst menüsü ve alt bilgisi. root: sayfadan site köküne göreli yol.
export const bi=(tr,en)=>`<span class="tr" lang="tr">${tr}</span><span class="en" lang="en">${en}</span>`;
export const CSS_VERSION='20261230-1';
export const styles=root=>`<link rel="stylesheet" href="${root}style.css?v=${CSS_VERSION}">`;
const mark=(key,active)=>key===active?' aria-current="page"':'';
export const header=(root,active)=>`<header class="site-head"><div class="wrap"><a class="brand" href="${root||'./'}" aria-label="Hisse Atlası ana sayfa"><span class="logo" aria-hidden="true">h<i>↗</i></span><span class="brand-name">HİSSE ATLASI</span></a>`+
`<nav class="site-nav" aria-label="Ana menü"><a href="${active==='archive'?'':root||'./'}#arsiv"${mark('archive',active)}>${bi('Raporlar','Reports')}</a><a href="${root}yurt-disi/"${mark('lab',active)}>${bi('Veri laboratuvarı','Data lab')}</a><a href="${active==='archive'?'':root||'./'}#yontem">${bi('Yöntem','Methodology')}</a></nav>`+
`<div class="language-switch" role="group" aria-label="Arayüz dili"><button type="button" data-language="tr" lang="tr" aria-pressed="true">Türkçe</button><button type="button" data-language="en" lang="en" aria-pressed="false">English</button></div></div></header>`;
export const labTabs=active=>`<nav class="lab-nav" aria-label="Veri laboratuvarı / Data lab">${[['yurt-disi','Yurt dışı hisseler','International'],['yurt-ici','Yurt içi piyasalar','Türkiye'],['explore','Rapor içinde ara ve karşılaştır','Search and compare reports']].map(([slug,tr,en])=>`<a href="../${slug}/"${mark(slug,active)}>${bi(tr,en)}</a>`).join('')}</nav>`;
export const footer=(root,extra='')=>`<footer class="site-foot"><div class="wrap"><span>© 2026 Ali İzzet KAYA · Hisse Atlası</span><a href="${root}license.html">${bi('Kod: MIT · İçerik: CC BY-NC 4.0','Code: MIT · Content: CC BY-NC 4.0')}</a><span>${bi('Yatırım tavsiyesi değildir.','Not investment advice.')}</span>${extra}</div></footer>`;
