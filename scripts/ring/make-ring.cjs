// Yüzük görsellerini üretir (özgün üç boyutlu çizim). Kullanım:
//   npm i --prefix <klasör> three @fontsource/great-vibes @fontsource/italianno
//   node scripts/ring/make-ring.cjs <klasör>/node_modules      (Playwright gerekir)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),mods=path.resolve(process.argv[2]);
const pose={roll:22},mark={line:true,roll:22,half:.42,thick:.26};
const type=f=>/js$/.test(f)?'text/javascript':/html$/.test(f)?'text/html':'application/octet-stream';
const server=http.createServer((q,r)=>{const f=q.url.startsWith('/node_modules/')?path.join(mods,path.normalize(q.url.slice(13))):path.join(__dirname,'ring.html');fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':type(f)});r.end(b)})}).listen(0,'127.0.0.1',async()=>{
 const {MOTTO}=await import('../../site-source/ring.mjs'),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),g=await b.newPage();
 await g.goto(`http://127.0.0.1:${server.address().port}/ring.html`);await g.waitForFunction('window.hazir');
 const webp={px:640,type:'image/webp'};
 for(const [names,o] of [[['ring-tr.webp'],{...pose,text:MOTTO.tr,fs:.6,out:[webp]}],[['ring-en.webp','icon-180.png'],{...pose,text:MOTTO.en,out:[webp,{px:180,square:true,bg:'#1f1f1f',pad:10}]}],[['ring-mark.png','icon-48.png'],{...mark,out:[{px:120,square:true},{px:48,square:true}]}]]){
  const r=await g.evaluate(o=>draw(o),o);r.forEach((x,i)=>{fs.writeFileSync(path.join(__dirname,'../../dist',names[i]),Buffer.from(x.url.split(',')[1],'base64'));console.log(names[i],x.w+'x'+x.h)})}
 await b.close();server.close()});
