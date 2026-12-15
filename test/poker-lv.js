// 段の強さ：2つの段を3人ずつ交互に座らせて長く回し、100ハンドあたりの大ブラインド数（BB/100）の差を 95% の幅つきで出す
// 使い方：node test/poker-lv.js [ハンド数/組=20000] [並べる数=10] [組 例 3-1,2-0]。組：達人−上級、上級−中級、中級−初級
const fs=require('fs'),path=require('path'),{fork}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'..','poker.html'),'utf8');
const P=new Function(src.split('//LOGIC-START')[1].split('//LOGIC-END')[0]+';return{newGame,startHand,act,nextStreet,aiAct,BUY,BB}')();
const NM=['初級','中級','上級','達人'],BLK=250;
if(process.argv[2]=='w'){ // 子：決まった数を回して、区切りごとの差を返す
 const[a,b,M]=JSON.parse(process.argv[3]),lvs=[a,b,a,b,a,b],g=P.newGame(lvs);g.trials=150;
 const net=()=>g.chips.map((c,i)=>c-P.BUY*(1+g.rb[i])),d=[];let last=net();
 for(let n=1;n<=M;n++){
  P.startHand(g);
  while(g.phase!='over'){if(g.turn==-2){P.nextStreet(g);continue}const x=P.aiAct(g,g.turn);P.act(g,g.turn,x.a,x.to)}
  if(n%BLK==0){const now=net(),ch=now.map((v,i)=>v-last[i]);last=now;
   const m=l=>ch.filter((_,i)=>lvs[i]==l).reduce((s,v)=>s+v,0)/3;d.push((m(a)-m(b))/P.BB/BLK*100)}
 }
 process.send(d);return;
}
const M=+process.argv[2]||20000,W=+process.argv[3]||10;
const run=(a,b)=>Promise.all([...Array(W)].map(()=>new Promise(res=>{const c=fork(__filename,['w',JSON.stringify([a,b,Math.ceil(M/W/BLK)*BLK])]);c.on('message',res)}))).then(r=>{
 const d=r.flat(),n=d.length,m=d.reduce((s,v)=>s+v,0)/n,sd=Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)),h=1.96*sd/Math.sqrt(n);
 console.log(`${NM[a]}−${NM[b]}：${m>0?'+':''}${m.toFixed(1)} BB/100（95% の幅 ${(m-h).toFixed(1)}〜${(m+h).toFixed(1)}、${n*BLK} ハンド）${m-h>0?'… はっきり勝ち':'… 差ははっきりしない'}`);
 return m-h>0});
(async()=>{const t0=Date.now();let ok=true;for(const[a,b]of(process.argv[4]?process.argv[4].split(",").map(x=>x.split("-").map(Number)):[[3,2],[2,1],[1,0]]))ok=await run(a,b)&&ok;console.log(((Date.now()-t0)/1000).toFixed(0)+'秒',ok?'OK':'NG');process.exit(ok?0:1)})();
