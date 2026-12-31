// Site simgesi: üç boyutlu altın yüzük. Görselleri scripts/ring/make-ring.cjs üretir.
export const MOTTO={tr:'Hepsine yatırım yapacak tek yüzük',en:'One ring to invest them all'};
export const ringMark=(root,v)=>`<img src="${root}ring-mark.png?v=${v}" width="40" height="40" alt="">`;
export const ringBig=(lang,v)=>`<img src="ring-${lang}.webp?v=${v}" width="640" height="557" alt="${MOTTO[lang]}" loading="lazy">`;
