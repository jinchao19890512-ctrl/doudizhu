// 本人の機種で5場面を撮って測る：node all.mjs port url W H 出力の頭 スキン(''|cute|cool)
// 縦（W<H）は iPhone 12 の safe-area 上47・下34、横は左右47・下21、切り欠きを黒で描く
import fs from 'fs';const [port,url,W,H,out,skin='']=process.argv.slice(2);const sl=ms=>new Promise(r=>setTimeout(r,ms));const P=+W<+H;
const t=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const wait={},ex=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method=='Runtime.exceptionThrown')ex.push(m.params.exceptionDetails.exception?.description?.slice(0,200));if(m.method=='Debugger.paused'){globalThis.NP=(globalThis.NP||0)+1;const f=m.params.callFrames[0].callFrameId;(async()=>{if(globalThis.PEND){await call('Debugger.evaluateOnCallFrame',{callFrameId:f,expression:PEND});globalThis.PEND=null}await call('Debugger.resume')})()}if(wait[m.id]){wait[m.id](m);delete wait[m.id]}};const call=(method,params={})=>new Promise(r=>{const i=++id;wait[i]=r;ws.send(JSON.stringify({id:i,method,params}))});
const ev=async x=>(await call('Runtime.evaluate',{expression:x,returnByValue:true})).result?.result?.value;
const res={};const M=async sc=>{await ev(fs.readFileSync(new URL('./msr.js',import.meta.url),'utf8'));res[sc]=JSON.parse(await ev(`JSON.stringify(__msr('${sc}'))`))};
const shot=async sc=>{const r=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(`${out}_${sc}.png`,Buffer.from(r.result.data,'base64'))};
const HU={};const HUE=async sc=>{ /* 決めるボタンの上1/4・下1/4の色相（横は左25〜35%：縦の細い「出す」は左端だと丸い角の外の地を拾う）（色が割れていないか：差が30度を超えたら割れ） */
 const L=await ev(`[...document.querySelectorAll('#bs button:not(.no):not(#bh),.hub-res .go,#acts button.go')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!='hidden').map(b=>{const q=b.getBoundingClientRect();return [b.textContent.trim(),q.left,q.top,q.width,q.height]})`)||[];HU[sc]=[];
 for(const[tx,x,y,w,h]of L){const o={tx};for(const[k,y0]of[['上',y+h*.08],['下',y+h*.74]]){const c=await call('Page.captureScreenshot',{format:'png',clip:{x:x+w*.25,y:y0,width:Math.max(2,w*.1),height:Math.max(2,h*.16),scale:1}});
  o[k]=(await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{const b=new Image();b.src='data:image/png;base64,${c.result.data}';await b.decode();const v=new OffscreenCanvas(b.width,b.height).getContext('2d');v.drawImage(b,0,0);const d=v.getImageData(0,0,b.width,b.height).data;let r=0,g=0,B=0,n=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];B+=d[i+2];n++}r/=n*255;g/=n*255;B/=n*255;const M=Math.max(r,g,B),m=Math.min(r,g,B),c=M-m;let H=0;if(c){H=M==r?((g-B)/c)%6:M==g?(B-r)/c+2:(r-g)/c+4;H*=60;if(H<0)H+=360}return Math.round(H)})()`})).result?.result?.value}
  const d=Math.abs(o.上-o.下);o.差=Math.min(d,360-d);HU[sc].push(o)}};
await call('Runtime.enable');await call('Network.enable');await call('Network.setBypassServiceWorker',{bypass:true});
await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(!sessionStorage.__clr){sessionStorage.__clr=1;localStorage.clear();localStorage.setItem('ddz-skin',${JSON.stringify(skin)})}`});
await call('Page.addScriptToEvaluateOnNewDocument',{source:fs.readFileSync(new URL('../fake-firebase.js',import.meta.url),'utf8')});
await call('Emulation.setDeviceMetricsOverride',{width:+W,height:+H,deviceScaleFactor:2,mobile:true});
const ins=P?{left:0,right:0,top:47,bottom:34}:{left:47,right:47,top:0,bottom:21};await call('Emulation.setSafeAreaInsetsOverride',{insets:ins});
const notch=P?`position:fixed;left:50%;top:0;width:210px;height:30px;margin-left:-105px;border-radius:0 0 20px 20px`:`position:fixed;left:0;top:30%;height:40%;width:30px;border-radius:0 20px 20px 0`;
await call('Page.addScriptToEvaluateOnNewDocument',{source:`addEventListener('DOMContentLoaded',()=>{const d=document.createElement('div');d.style.cssText='${notch};background:#000;z-index:99999;pointer-events:none';document.documentElement.appendChild(d)})`});
await call('Page.navigate',{url});await sl(3000);console.log('skin',await ev(`(setSkin(${JSON.stringify(skin)}),document.body.className)`));for(let i=0;i<60&&!(await ev(`(c=>!!c&&!c.disabled)(document.querySelector('#solo'))`));i++)await sl(200);
await ev(`document.querySelector('#solo').click()`);await sl(150);await ev(`document.querySelector('.ent-yes')?.click()`);await sl(700);await shot('配る');await M('配る');
const bs=()=>ev(`[...document.querySelectorAll('#bs button')].map(b=>b.textContent.trim()).join('|')`);
let got={};for(let k=0;k<400&&!got.番;k++){await sl(250);const b=await bs();
 if(!got.決める&&/地主になる|奪う/.test(b)){await sl(400);await shot('地主を決める');await M('地主を決める');await HUE('地主を決める');got.決める=1;await ev(`[...document.querySelectorAll('#bs button')].find(b=>/^(地主になる|奪う)$/.test(b.textContent.trim())).click()`);continue}
 if(/^(奪う|しない|倍にする)/.test(b)||/\|しない/.test(b)){await ev(`(()=>{const b=[...document.querySelectorAll('#bs button')].find(b=>/^(倍にする|奪う)$/.test(b.textContent.trim()))||[...document.querySelectorAll('#bs button')].find(b=>/しない|奪わない/.test(b.textContent.trim()));b&&b.click()})()`);continue}
 if(/出す/.test(b)){await sl(600);await shot('自分の番');await M('番');await HUE('自分の番');got.番=1;
  {const L=fs.readFileSync(new URL('../../ddz.html',import.meta.url),'utf8').split(String.fromCharCode(10)).findIndex(l=>l.includes("const el=$('#hand'),h=S.hands[ME]"));await call('Debugger.enable');const B=(await call('Debugger.setBreakpointByUrl',{urlRegex:'ddz\.html',lineNumber:L}));console.log('bp',L,JSON.stringify(B.result||B.error).slice(0,200));const bp=B.result?.breakpointId;
  const redraw=async()=>{await ev(`(()=>{const h=document.querySelector('#hand');h.style.paddingRight='1px';setTimeout(()=>h.style.paddingRight='',200)})()`);await sl(800) /* 幅が変わると ResizeObserver が drawHand を呼ぶ */};
  globalThis.PEND=`window.__n0=S.hands[ME].length,__keep=S.hands[ME].slice(),0`;await redraw();
  for(const n of [20,10,5,1]){globalThis.PEND=`(()=>{const k=__keep;let h=k.slice(0,${n});while(h.length<${n})h.push(k[h.length%k.length]);S.hands[ME]=h;S.sel=[]})()`;await redraw();console.log('止まった回数',globalThis.NP,'手札',n,'枚 → 描いた札',await ev(`document.querySelectorAll('#hand .cd').length`));await M('番');res['手札'+n]=res['番'];await shot('手札'+n)}
  globalThis.PEND=`(S.hands[ME]=__keep,S.sel=[],0)`;await redraw();await call('Debugger.removeBreakpoint',{breakpointId:bp});await call('Debugger.disable');await M('番')}}}
await ev(fs.readFileSync(new URL('./auto.js',import.meta.url),'utf8'));
for(let k=0;k<3000&&!got.板;k++){await sl(60);const s=await ev(`(document.querySelector('.hub-win')?'帯':'')+(document.querySelector('.hub-res:not([hidden])')?'板':'')`);
 if(!got.帯&&/帯/.test(s)){got.帯=1;await sl(500);await M('結果1段目');await shot('結果1段目')}
 if(/板/.test(s)){await sl(1500);await shot('結果2段目');await M('結果2段目');await HUE('結果2段目');got.板=1;await ev(`document.querySelector('.hub-res .lk')?.click()`);await sl(700);await M('場を見る');await shot('場を見る')}}
fs.writeFileSync(out+'.json',JSON.stringify({got,res,ex,HU},null,0));
let n=0;for(const[k,v]of Object.entries(res)){n+=v.ov.length;console.log(k,v.ov.length?v.ov.join(' / '):'0件')}for(const[k,v]of Object.entries(HU))console.log('色の割れ',k,v.map(o=>`${o.tx} 上${o.上}°下${o.下}°差${o.差}`).join(' / ')||'ボタンなし');console.log('割れ（差>30）',Object.values(HU).flat().filter(o=>o.差>30).length,'件');console.log('場面',Object.keys(got).join(','),'重なり計',n,'エラー',ex.length,ex.join('|'));
await ev(`clearInterval(window.__auto)`);(await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`),process.exit(0));
