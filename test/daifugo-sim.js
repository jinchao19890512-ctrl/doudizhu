// 大富豪の CPU を node で回す：反則手が出ないか・段の強さ（初級<中級<上級<達人）を95%の幅つきで見る
// 使い方：node test/daifugo-sim.js daifugo.html [各組の回数] [組：01,12,23 のように。省くと全部]
const fs=require('fs'),assert=require('assert');
const L=fs.readFileSync(process.argv[2]||'daifugo.html','utf8').split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{kinds,beats,pick,gen,step,newRound,giveBack,nBack,aiPlay,aiBack,actv,cpuAll,foul,JK,PTS}')();
const {kinds,pick,gen,step,newRound,giveBack,nBack,aiPlay,aiBack,actv,JK,PTS}=M;
const id=(r,s)=>r*4+s; // r: 0=3 … 12=2、s: 0♠1♥2♣3♦
// ── 決まりの確かめ ──
const k1=cs=>pick(cs,null,0);
assert(pick([id(0,0)],k1([JK]),0),'スペ3はジョーカー1枚に勝つ');
assert(!pick([id(0,1)],k1([JK]),0),'♥3はジョーカーに勝てない');
assert(!pick([id(12,0)],k1([JK]),0),'2はジョーカーに勝てない');
assert(pick([JK],k1([id(12,0)]),0)&&pick([JK],k1([id(0,0)]),1),'ジョーカー1枚は革命中でも最強');
assert(pick([id(0,1)],k1([id(12,1)]),1)&&!pick([id(12,1)],k1([id(0,1)]),1),'革命中は3が2に勝つ');
assert(k1([id(4,1),JK,id(6,1)]).t=='seq','ジョーカーで間を埋めた階段');
assert(!kinds([id(4,1),id(5,2),id(6,1)]).length,'マーク違いは階段でない');
assert(!kinds([id(12,1),id(0,1),id(1,1)]).length,'2と3はつながらない');
assert(k1([id(9,1),id(10,1),id(11,1),id(12,1)]).t=='seq','Q K A 2 は階段');
assert(k1([id(7,0),id(7,1),JK]).t=='grp'&&k1([id(7,0),id(7,1),JK]).m==7,'7・7・ジョーカー＝7が3枚');
assert(!pick([id(3,0),id(3,1)],k1([id(5,0)]),0),'枚数違いは出せない');
{const S={hands:[[id(5,0),id(1,1)],[id(9,0)],[id(10,0)],[id(11,0)]],fin:[],ochi:-1,rich:-1,out:[],rev:0,last:null,passes:0,phase:'play',turn:0};
 const E=step(S,0,[id(5,0)]);assert(E.cut=='8'&&S.turn==0&&!S.last,'8切りで同じ人がもう一度');}
{const S={hands:[[id(1,0),id(1,1),id(1,2),id(1,3),id(2,0)],[id(9,0)],[id(10,0)],[id(11,0)]],fin:[],ochi:-1,rich:-1,out:[],rev:0,last:null,passes:0,phase:'play',turn:0};
 const E=step(S,0,[id(1,0),id(1,1),id(1,2),id(1,3)]);assert(E.rev==1&&S.rev==1,'4枚で革命');}
{const S={hands:[[id(1,0)],[id(9,0),id(2,0)],[id(10,0),id(2,1)],[id(11,0),id(2,2)]],fin:[],ochi:-1,rich:3,out:[],rev:0,last:null,passes:0,phase:'play',turn:0};
 const E=step(S,0,[id(1,0)]);assert(E.fin&&E.ochi==3&&S.ochi==3,'大富豪より先に上がると都落ち');
 step(S,1,null);step(S,2,null);assert(!S.last&&S.turn==1,'上がった人の札が流れたら次の人から');}
{const R=newRound([3,0,1,2]);const top=R.pend[0].cs;assert(R.pend[0].f==0&&R.pend[0].t==1&&top.length==2,'大貧民→大富豪に2枚');
 assert(R.hands[0].filter(x=>!top.includes(x)).every(x=>x<Math.min(...top)),'渡すのはいちばん強い2枚');assert(R.phase=='xchg'&&R.turn==1);
 const b=aiBack(R,1);assert(b.length==2&&!top.some(x=>R.hands[1].includes(x)),'大富豪は受け取る前に返す札を選ぶ');giveBack(R,1,b);assert(R.turn==2&&nBack(R,2)==1,'次は富豪が1枚');
 giveBack(R,2,aiBack(R,2));assert(R.phase=='play'&&R.turn==0&&R.hands.every(h=>h.length==13)&&top.every(x=>R.hands[1].includes(x))&&b.every(x=>R.hands[0].includes(x)),'同時に入れ替えて大貧民から');}
{const S=newRound(null);S.lvs=[2,0,0,0];const a=M.cpuAll(S,S.turn);assert(a.length==4&&M.cpuAll(S,S.turn,3).length==3&&a.every(cs=>cs&&pick(cs,null,0)),'各段の手');assert(S.lvs[0]==2,'cpuAll は S を変えない')}
// 公式ルール（日本大富豪連盟）に合わせた分
const P0=()=>({fin:[],ochi:-1,rich:-1,out:[],rev:0,last:null,passes:0,phase:'play',turn:0});
assert(!k1([id(4,1),id(5,1),id(6,1)]).e,'8を含む階段は8切りにならない');
assert(k1([id(5,0),JK]).e,'ジョーカーで8の代わりをした組は8切り');
{const S={...P0(),hands:[[id(1,1),id(2,1),id(3,1),id(4,1),id(6,1),id(0,0)],[id(9,0)],[id(10,0)],[id(11,0)]]};
 const E=step(S,0,[id(1,1),id(2,1),id(3,1),id(4,1)]);assert(!E.rev&&!S.rev,'階段では革命しない')}
{const S={...P0(),hands:[[id(3,0),id(0,1)],[id(4,0),id(6,0)],[id(5,1),id(7,0)],[id(8,0),id(9,0)]]};
 step(S,0,[id(3,0)]);step(S,1,null);assert(S.turn==2,'パスの次の人');step(S,2,[id(7,0)]);assert(S.turn==3,'');step(S,3,[id(9,0)]);
 assert(S.turn==0);step(S,0,null);assert(S.turn==2,'パスした席1は飛ばす');step(S,2,null);assert(!S.last&&S.turn==3,'全員パスで流れ、最後に出した席3から')}
{const S={...P0(),hands:[[id(1,1),id(9,1),id(0,0)],[id(3,1),id(10,1),id(11,0)],[id(4,1),id(12,0)],[id(5,2),id(6,2)]]};
 step(S,0,[id(1,1)]);const E=step(S,1,[id(3,1)]);assert(E.lock=='1'&&S.last.k.b=='1','同じマークが2回続くとしばり');
 assert(!pick([id(4,2)],S.last.k,0)&&pick([id(9,1)],S.last.k,0),'しばり中は同じマークだけ');assert(pick([JK],S.last.k,0),'しばり中もジョーカーは出せる')}
{const S={...P0(),hands:[[id(12,0)],[id(9,0),id(1,1)],[id(10,0),id(1,2)],[id(11,0),id(1,3)]]};
 const E=step(S,0,[id(12,0)]);assert(E.foul&&S.bad[0]==0&&!S.fin.length,'2で上がると反則上がり');
 step(S,1,null);step(S,2,null);step(S,3,null);assert(!S.last&&S.turn==1,'流れて次の人から');
 step(S,1,[id(9,0)]);step(S,2,null);step(S,3,null);step(S,1,[id(1,1)]);assert(S.fin[0]==1);step(S,2,[id(10,0)]);step(S,3,null);step(S,2,[id(1,2)]);assert(S.phase=='over'&&S.fin.join()=='1,2,3,0','反則上がりは最下位：'+S.fin)}
assert(M.foul([id(0,0)],0)&&M.foul([id(0,0)],1)&&!M.foul([id(1,0)],1)&&!M.foul([id(12,0),id(12,1)],1)&&M.foul([id(0,1)],1)&&M.foul([id(5,0),id(5,1)],0)&&!M.foul([id(4,1),id(5,1),id(6,1)],0),'反則上がりの判定');
// ジョーカー2枚・ブラインド（公式ルールブック17・20・34・38条の2・80条）
const J2=JK+1;
assert(k1([JK,J2]).jj&&pick([JK,J2],k1([id(12,0),id(12,1)]),0)&&pick([JK,J2],k1([id(0,0),id(0,1)]),1),'ジョーカー2枚の組は2の組にも（革命中は3の組にも）勝つ');
assert(!pick([id(12,2),JK],k1([JK,J2]),0)&&!pick([id(0,0),id(0,1)],k1([JK,J2]),1),'ジョーカー2枚の組には誰も勝てない');
assert(!pick([J2],k1([JK]),0),'ジョーカーにジョーカーは重ねられない');
assert(k1([id(7,0),JK,J2]).t=='grp'&&k1([id(7,0),JK,J2]).m==7,'7・ジョーカー2枚＝7が3枚');
assert(k1([id(11,0),id(12,0),JK]).m==11&&pick([id(11,0),id(12,0),JK],null,1).m==10,'2の上にジョーカーを置く階段は革命中は使えない');
assert(pick([JK,id(0,0),id(1,0)],null,1).m==-1,'革命中は3の下にジョーカーを置ける');
{const S={...P0(),hands:[[JK,J2,id(1,0)],[id(9,0)],[id(10,0)],[id(11,0)]]};const E=step(S,0,[JK,J2]);assert(E.cut=='top'&&S.turn==0&&!S.last,'ジョーカー2枚の組で場が流れる')}
{const S={...P0(),hands:[[id(11,0),id(12,0),JK,id(1,0)],[id(9,0)],[id(10,0)],[id(11,1)]]};const E=step(S,0,[id(11,0),id(12,0),JK]);assert(E.cut=='top'&&S.turn==0,'2の上にジョーカーの階段で場が流れる')}
{const S={...P0(),hands:[[id(2,0),id(2,1),id(2,2),id(2,3),JK,J2,id(1,0)],[id(9,0)],[id(10,0)],[id(11,1)]]};const E=step(S,0,[id(2,0),id(2,1),id(2,2),id(2,3),JK,J2]);assert(E.cut=='top'&&E.rev,'6枚の組は革命して場が流れる')}
assert(gen([id(1,0),JK,J2],null,0).some(cs=>cs.length==2&&cs.every(x=>x>=JK)),'ジョーカー2枚の組を候補に出す');
{const R=newRound(null);assert(R.hands.every(h=>h.length==13)&&R.bl.length==2&&R.bl.every(x=>x<JK&&!R.hands.some(h=>h.includes(x))),'ブラインド2枚を抜いて13枚ずつ');
 assert(R.hands[R.turn].includes(R.f0)&&R.f0<=7,'♦3（抜かれていれば次に弱い札）の人から');
 assert(newRound(null,[3,2]).f0==1,'♦3・♣3が抜かれたら♥3から')}
console.log('決まりの確かめ：すべて通りました');

// ── 対局を回す。毎手、反則でないかを確かめる ──
let moves=0,ms=[0,0,0,0],cnt=[0,0,0,0];
function round(lvs,title,deal){
 const S=newRound(title);
 if(deal){S.hands=deal.hands.map(h=>h.slice());S.bl=deal.bl;S.f0=deal.f0;S.turn=deal.turn} // 同じ配りで席を入れ替えて打つ用
 while(S.phase=='xchg'){const p=S.turn,cs=aiBack(S,p);assert(cs.length==nBack(S,p)&&cs.every(x=>S.hands[p].includes(x)),'返す札が反則');giveBack(S,p,cs)}
 assert.equal(S.hands.reduce((a,h)=>a+h.length,0),52);
 for(let n=0;S.phase!='over';n++){
  assert(n<2000,'終わらない');
  const p=S.turn;S.lv=lvs[p];
  assert(actv(S).includes(p),'抜けた人の番');assert(!(S.pd||[]).includes(p),'パスした人の番（場が流れるまで出せない）');
  const t0=Date.now(),cs=aiPlay(S,p);ms[lvs[p]]+=Date.now()-t0;cnt[lvs[p]]++;
  if(!cs){assert(S.last,'場が空なのにパス');assert(!gen(S.hands[p],S.last.k,S.rev).some(()=>false))}
  else{
   assert(new Set(cs).size==cs.length&&cs.every(x=>S.hands[p].includes(x)),'持っていない札');
   assert(pick(cs,S.last&&S.last.k,S.rev),'出せない札：'+cs);
  }
  step(S,p,cs);moves++;
 }
 assert.equal(S.fin.length,4);assert.equal(new Set(S.fin).size,4);
 const t=[0,0,0,0];S.fin.forEach((q,i)=>t[q]=i);return t;
}
const G=+process.argv[3]||200,N=['初級','中級','上級','達人'],PR=(process.argv[4]||'01,12,23').split(',').map(x=>[+x[0],+x[1]]);
// 札の交換つきで続けて回す（反則の確かめ用）
// RAW=1 のときは交換つきの確かめを飛ばし、回ごとの差を JSON で出す（いくつかの node に分けて回し、あとで合わせる用）
{let title=null;for(let i=0;i<(process.env.RAW?0:Math.min(G,100));i++)title=round(i%2?[0,1,2,3]:[3,2,1,0],i%5?title:null);if(!process.env.RAW)console.log(`交換つきで ${Math.min(G,100)} 回、${moves} 手：反則なし`)}
// 段の強さ：A の2人と B の2人を交互の席に座らせ、交換なしの回で平均の点（4人同じなら1.5点）を比べる。
// 同じ配りを席を入れ替えて2回打ち（札の運を打ち消す）、その2回の差の平均を1組とする。
// 組ごとの差（B の平均点−A の平均点）の平均と、95%の幅（±1.96×標準誤差）。幅が0をまたがなければ B がはっきり強い
for(const[a,b]of PR){
 const d=[];
 for(let i=0;i<G;i++){const deal=newRound(null);let x=0;for(const lvs of[[b,a,b,a],[a,b,a,b]]){const t=round(lvs,null,deal),pt={[a]:0,[b]:0};lvs.forEach((l,q)=>pt[l]+=PTS[t[q]]/2);x+=(pt[b]-pt[a])/2}d.push(x)}
 if(process.env.RAW)console.log('RAW'+JSON.stringify({a,b,d}));
 const m=d.reduce((x,y)=>x+y,0)/G,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(G-1)/G);
 console.log(`${N[a]} 対 ${N[b]}（${G}組＝${2*G}回）：${N[b]}が1回あたり ${m.toFixed(3)} 点多い、95%の幅 ${(m-1.96*se).toFixed(3)}〜${(m+1.96*se).toFixed(3)}${m-1.96*se>0?'（はっきり強い）':'（差ははっきりしない）'}`);
}
console.log('1手の考える時間（平均ms）：'+N.map((x,i)=>x+' '+(ms[i]/Math.max(1,cnt[i])).toFixed(1)).join('、'));
