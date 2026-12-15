// 段の比べ方（同じ配牌で比べる）：A=段 B=段 node test/sichuan.duel.js 局数。全員 B の卓と、1席だけ A にした卓を同じ配牌・同じ乱数で打ち、
// その席の点の差の平均と95%幅を出す。S0＝乱数の始まり、PATCH＝LOGIC を書き換える js（試し用）
const fs=require('fs');
const src=fs.readFileSync(process.env.SRC||require('path').join(__dirname,'..','sichuan.html'),'utf8');
let L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
L=L.split(String.fromCharCode(13)).join('');for(const P of (process.env.PATCH||'').split(',').filter(x=>x))L=require(require('path').resolve(P))(L);
let seed=1;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;let x=seed;x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)%1e9)/1e9};
const M=new Function('Math',L+';return{newHand,needs,cpuMove}')(Object.assign(Object.create(Math),{random:rnd}));
const G=+process.argv[2]||500,A=+(process.env.A||2),B=+(process.env.B||1);
function play(lvs,sd){seed=sd;const S=M.newHand([0,0,0,0],sd%4,1);S.lvs=lvs;for(let n=0;S.phase!='over';n++){if(n>3000)throw 'loop';for(const p of M.needs(S))if(S.phase!='over')M.cpuMove(S,p)}return S}
function st(S,p,o){o.n++;o.d+=S.d[p];if(S.won[p]){o.w++;o.wp+=S.won[p].f.pts;if(S.won[p].how=='ts')o.ts++}
 for(const [why,f,t,a] of S.log){if(f==p&&(why=='ron'||why=='qg')){o.di++;o.dip+=a}}
 if(S.hz&&S.hz.includes(p))o.hz++; if(S.tp&&S.tp[p]!=null)o.tp++; if(!S.won[p]&&S.nwon<3)o.nt++;}
const z=()=>({n:0,d:0,w:0,wp:0,ts:0,di:0,dip:0,hz:0,tp:0,nt:0});
const a=z(),b=z();let sq=0,sm=0;
for(let g=0;g<G;g++){const sd=(+(process.env.S0||1000))+g*7919,seat=g%4;
 const l1=[B,B,B,B],l2=l1.slice();l2[seat]=A;
 const S1=play(l1,sd),S2=play(l2,sd);st(S1,seat,b);st(S2,seat,a);const df=S2.d[seat]-S1.d[seat];sm+=df;sq+=df*df}
const m=sm/G,se=Math.sqrt(sq/G-m*m)/Math.sqrt(G);
const f=o=>`平均${(o.d/o.n).toFixed(2)} アガリ${(o.w/o.n*100).toFixed(0)}% 打点${(o.wp/o.w).toFixed(2)} ツモ${(o.ts/o.w*100).toFixed(0)}% 放銃${(o.di/o.n).toFixed(2)}回/局 放銃点${(o.dip/Math.max(1,o.di)).toFixed(2)} 花猪${(o.hz/o.n*100).toFixed(1)}% 流局テンパイ${(o.tp/Math.max(1,o.nt)*100).toFixed(0)}%`;
console.log('段'+A+'：'+f(a));console.log('段'+B+'：'+f(b));console.log(`差 ${m.toFixed(2)}±${(1.96*se).toFixed(2)}`);
