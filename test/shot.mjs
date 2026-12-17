// ヘッドレス Chrome を CDP で動かし、JS を順に実行して写す（四川の担当が作った物を test/ に。全担当で使う）
// 使い方: node test/shot.mjs URL 幅x高さ 出力の頭 steps.json
// 毎回新しい user-data-dir の Chrome を立てて閉じる（古い html を写さない）。偽の Firebase（test/fake-firebase.js）と、確かめの窓は自動で「はい」を先に入れる（本番に書かない）
// steps.json = [{"js":"..."} | {"shot":"name"} | {"wait":ms}]
import {spawn,spawnSync} from 'node:child_process';const kill=c=>{try{spawnSync('taskkill',['/PID',String(c.pid),'/T','/F'])}catch{}}; /* 自分が立てた Chrome を子まで止める（kill(ch) は親だけで子が残った） */import fs from 'node:fs';
const [url,wh,out,stepsF]=process.argv.slice(2),[W,H]=wh.split('x').map(Number),steps=JSON.parse(fs.readFileSync(stepsF,'utf8'));
const port=9400+Math.floor(Math.random()*400),dir=fs.mkdtempSync(process.env.TEMP+'/hc-');
const ch=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--mute-audio',`--remote-debugging-port=${port}`,`--user-data-dir=${dir}`,`--window-size=${W},${H}`,'about:blank']);
process.on('exit',()=>kill(ch));process.on('uncaughtException',e=>{console.error(e);process.exit(1)});process.on('unhandledRejection',e=>{console.error(e);process.exit(1)}); // 途中で落ちても立てた Chrome を子まで止める（点検役）
const z=t=>new Promise(r=>setTimeout(r,t));let tabs;for(let i=0;i<50;i++){try{tabs=await (await fetch(`http://127.0.0.1:${port}/json`)).json();break}catch{await z(200)}}
if(!tabs){console.error('Chrome が立ち上がらない（C:/Program Files/Google/Chrome/Application/chrome.exe・ポート '+port+'）');kill(ch);process.exit(1)}
const ws=new WebSocket(tabs.find(t=>t.type=='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend={};ws.onmessage=e=>{const m=JSON.parse(e.data);if(pend[m.id]){pend[m.id](m);delete pend[m.id]}};
const cmd=(method,params={})=>new Promise(r=>{pend[++id]=r;ws.send(JSON.stringify({id,method,params}))});
await cmd('Page.enable');await cmd('Network.setCacheDisabled',{cacheDisabled:true});
await cmd('Page.addScriptToEvaluateOnNewDocument',{source:fs.readFileSync(new URL('./fake-firebase.js',import.meta.url),'utf8')+';window.confirm=()=>true;window.alert=()=>{};'});
await cmd('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<600});
await cmd('Page.navigate',{url});await z(2000);
for(const s of steps){
 if(s.js){const r=await cmd('Runtime.evaluate',{expression:s.js,awaitPromise:true,returnByValue:true});console.log('js:',JSON.stringify(r.result?.result?.value??r.result?.exceptionDetails?.exception?.description))}
 if(s.wait)await z(s.wait);
 if(s.shot){const r=await cmd('Page.captureScreenshot',{format:'jpeg',quality:80});fs.writeFileSync(`${out}-${s.shot}.jpg`,Buffer.from(r.result.data,'base64'));console.log('shot',s.shot)}
}
ws.close();kill(ch);await z(800);try{fs.rmSync(dir,{recursive:true,force:true})}catch{} // 使い捨ての Chrome の設定フォルダを消す
process.exit(0);
