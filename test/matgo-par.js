// 段の強さを12並列で測る。使い方：node test/matgo-par.js <組の数> <段a> <段b>  （a の1局あたりの点と95%の幅）
const {execFile}=require('child_process'),os=require('os'),path=require('path');
const [N,a,b]=process.argv.slice(2).map(Number),J=os.cpus().length,per=Math.ceil(N/J),t=Date.now();
const LVN=['初級','中級','上級','達人'];
Promise.all([...Array(J)].map((_,j)=>Math.min(per,N-per*j)).filter(k=>k>0).map((k,j)=>new Promise((ok,ng)=>execFile('node',[path.join(__dirname,'matgo.js'),k,a,b,j+1,'json'],{maxBuffer:1e8},(e,o)=>e?ng(e):ok(JSON.parse(o.trim().split('\n').pop())))))).then(r=>{
 const xs=r.flat();if(process.env.OUT)require('fs').writeFileSync(process.env.OUT,JSON.stringify(xs));const n=xs.length,m=xs.reduce((x,y)=>x+y,0)/n,sd=Math.sqrt(xs.reduce((x,y)=>x+(y-m)**2,0)/(n-1)),h=1.96*sd/Math.sqrt(n);
 console.log(`${LVN[a]} 対 ${LVN[b]}：${n}組${2*n}局（同じ配りで席を入れ替え）、1局あたり ${m.toFixed(2)} 点（95%の幅 ${(m-h).toFixed(2)}〜${(m+h).toFixed(2)}）、標準偏差 ${sd.toFixed(1)}（${((Date.now()-t)/1000).toFixed(0)}秒）`)}).catch(e=>{console.error('失敗：'+e.message);process.exit(1)});
