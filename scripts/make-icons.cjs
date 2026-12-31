// Yüzük simgesinin PNG boyları: node scripts/make-icons.cjs (Playwright gerekir)
const {chromium}=require('playwright');(async()=>{const {ringMark,ringBig}=await import('../site-source/ring.mjs'),b=await chromium.launch();
for(const [n,svg,bg] of [[48,ringMark(),''],[180,ringBig('en'),'#1f1f1f']]){const g=await b.newPage({viewport:{width:n,height:n}});await g.setContent(`<body style="margin:0;background:${bg||'transparent'}"><div style="width:${bg?n-16:n}px;padding:${bg?8:0}px">${svg}</div>`);await g.screenshot({path:`dist/icon-${n}.png`,omitBackground:!bg});}
await b.close()})();
