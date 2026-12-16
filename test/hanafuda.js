// 花札こいこいの確かめ：node test/hanafuda.js [対局数]
// ① 役と点を手で作った例と照合 ② 進行の決まり（取り方・こいこい・倍）③ 段の強さ（初級<中級<上級<達人）
const fs=require('fs'),path=require('path');
const L=fs.readFileSync(path.join(__dirname,'..','hanafuda.html'),'utf8').split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{yaku,total,prog,newRound,playHand,draw,finishDraw,koi,win,matches,aiMove,aiPick,aiKoi,cfile,cname,instant,dealt,setMC:n=>MCN=n,setMT:t=>MCT=t,typ,mon}')();
let bad=0;const eq=(a,b,msg)=>{const A=JSON.stringify(a),B=JSON.stringify(b);if(A!=B){bad++;console.log('NG',msg,'\n  got ',A,'\n  want',B)}};
// 札の番号：月(1〜12)と月の中の順。たとえば id(3,0)＝桜に幕
const id=(m,i)=>(m-1)*4+i;
const KASU=[2,3,6,7,10,11,14,15,18,19,22,23,26,27,30,31,34,35,38,39,43,45,46,47];

// ① 役
eq(M.yaku([0,8,28,40,44]),[['五光',10]],'五光');
eq(M.yaku([0,8,28,44]),[['四光',8]],'四光');
eq(M.yaku([0,8,28,40]),[['雨四光',7]],'雨四光');
eq(M.yaku([0,8,44]),[['三光',5]],'三光');
eq(M.yaku([0,8,40]),[],'雨入りの光3枚は役なし');
eq(M.yaku([24,36,20]),[['猪鹿蝶',5]],'猪鹿蝶');
eq(M.yaku([24,36,20,4,12]),[['猪鹿蝶',7]],'猪鹿蝶＋たね2枚（任天堂：猪鹿蝶があればタネは無効）');
eq(M.yaku([1,5,9]),[['赤短',5]],'赤短');
eq(M.yaku([1,5,9,13]),[['赤短',6]],'赤短＋たん1枚');
eq(M.yaku([21,33,37]),[['青短',5]],'青短');
eq(M.yaku([1,5,9,21,33,37]),[['赤短・青短',10]],'赤短・青短の重複（任天堂：タンは無効）');
eq(M.yaku([1,5,9,13,17]),[['赤短',7]],'赤短＋たん2枚（タン5枚の1点は付かない）');
eq(M.yaku([8,32]),[['花見で一杯',5]],'花見で一杯');
eq(M.yaku([28,32]),[['月見で一杯',5]],'月見で一杯');
eq(M.yaku([8,28,32]),[['花見で一杯',5],['月見で一杯',5]],'花見と月見');
eq(M.yaku([4,12,16,29,41]),[['たね',1]],'たね5枚');
eq(M.yaku([4,12,16,29]),[],'たね4枚は役なし');
eq(M.yaku([13,17,25,42,1]),[['たん',1]],'たん5枚');
eq(M.yaku(KASU.slice(0,10)),[['かす',1]],'かす10枚');
eq(M.yaku(KASU.slice(0,9).concat(32)),[['かす',1]],'かす9枚＋菊に盃＝かす10枚');
eq(M.yaku(KASU.slice(0,12)),[['かす',3]],'かす12枚');
eq(M.total([0,8,28,44,24,36,20]),8+5,'四光＋猪鹿蝶＝13');
// 札の数と絵の名前
const cnt={h:0,t:0,r:0,k:0};for(let i=0;i<48;i++)cnt[M.typ(i)]++;
eq(cnt,{h:5,t:9,r:10,k:24},'札の種類の数');
eq([0,1,2,3,32,40,41,42,43,44,45,46,47].map(M.cfile),['01h','01r','01k1','01k2','09t','11h','11t','11r','11k1','12h','12k1','12k2','12k3'],'絵のファイル名');
// 絵：48枚と裏が hanafuda/ にあり、中身が SVG として完結し、同じ絵の取り違え（同じ中身）が無いこと
const dir=path.join(__dirname,'..','hanafuda'),want=[...Array(48).keys()].map(M.cfile).concat('back');
const svg=want.map(f=>{const p=path.join(dir,f+'.svg');return fs.existsSync(p)?fs.readFileSync(p,'utf8'):''});
eq(want.filter((f,i)=>!svg[i]),[],'絵48枚＋裏がそろう');
eq(want.filter((f,i)=>svg[i]&&!(/^\s*(<\?xml[^>]*>\s*)?<svg[^>]*\s(viewBox="[\d. ]+"|width="[\d.]+(px)?")/.test(svg[i])&&/<\/svg>\s*$/.test(svg[i])&&svg[i].length>300)),[],'絵の中身が SVG として完結している');
const hs=svg.map(t=>require('crypto').createHash('sha1').update(t).digest('hex'));
eq(want.filter((f,i)=>svg[i]&&hs.indexOf(hs[i])!==i),[],'同じ中身の絵が2枚ない');
eq(fs.readdirSync(dir).filter(f=>!want.includes(f.replace(/\.svg$/,''))),[],'規則外のファイルがない');
eq(/src="hanafuda\/\$\{cfile\(id\)\}\.svg"/.test(fs.readFileSync(path.join(__dirname,'..','hanafuda.html'),'utf8')),true,'画面は cfile の名前で絵を読む');
eq(M.instant([0,1,2,3,4,8,12,16]),'手四','手四');
eq(M.instant([0,1,4,5,8,9,12,13]),'くっつき','くっつき');
eq(M.instant([0,1,4,5,8,9,12,16]),'','手四・くっつきでない');

// ② 進行の決まり
const R0=()=>({oya:0,hands:[[],[]],field:[],deck:[],caps:[[],[]],koi:[0,0],base:[0,0],turn:0,phase:'play',drawn:-1,act:null,res:null});
{ // 場に同じ月3枚 → 4枚全部取る。めくった札が場の2枚に合う → 選ぶ
 const R=R0();R.hands[0]=[0,47];R.hands[1]=[46];R.field=[1,2,3,4,5];R.deck=[6,10];
 M.playHand(R,0,0,-1);eq(R.caps[0].sort((a,b)=>a-b),[0,1,2,3],'同じ月3枚は4枚とも取る');
 M.draw(R,0);eq(R.phase,'pick','場に同じ月2枚なら選ぶ');
 M.finishDraw(R,0,5);eq(R.caps[0].includes(5)&&R.field.includes(4),true,'選んだ方を取る');
 eq([R.turn,R.phase],[1,'play'],'役がなければ相手の番');
}
{ // 役ができたらこいこいを聞く。こいこい後に相手が勝負→相手の点が2倍。7点以上は2倍
 const R=R0();R.caps[0]=[0,8];R.hands[0]=[44,13];R.field=[45];R.deck=[16,17];R.hands[1]=[14,15];
 M.playHand(R,0,44,-1);M.draw(R,0);eq([R.phase,R.turn],['koi',0],'三光ができたら こいこい／勝負 を選ぶ');
 M.koi(R,0,true);eq([R.koi[0],R.base[0],R.turn,R.phase],[1,5,1,'play'],'こいこいすると相手の番、5点を覚える');
 const B=R0();B.caps[1]=[24,36,20];B.koi=[1,0];M.win(B,1);eq([B.res.pts,B.res.tot],[5,10],'こいこい返しは2倍');
 const C=R0();C.caps[0]=[0,8,28,44];M.win(C,0);eq([C.res.pts,C.res.tot],[8,16],'7点以上は2倍');
 const D=R0();D.caps[0]=[0,8,28,44];D.koi=[0,2];M.win(D,0);eq(D.res.tot,32,'7点以上で相手がこいこい→4倍');
 const E=R0();E.caps[0]=[0,8];E.base[0]=5;E.caps[0].push(44);E.hands[0]=[13];E.hands[1]=[14];
 E.caps[0]=[0,8,44];M.finishDraw(Object.assign(E,{drawn:16,field:[]}),0,-1);eq(E.phase,'play','点が増えなければこいこいを聞かない');
}
{ // 手札がなくなっても誰も上がらなければ流れ
 const R=R0();R.hands=[[47],[]];R.field=[];R.deck=[46];R.turn=0;
 M.playHand(R,0,47,-1);M.draw(R,0);eq([R.phase,R.res&&R.res.w],['over',-1],'手札がなくなり役もなければ流れ');
}
{ // 配って手札・場・山の枚数、場に同じ月4枚はない
 for(let i=0;i<2000;i++){const R=R0();R.oya=i%2;M.newRound(R);
  const all=[...R.hands[0],...R.hands[1],...R.field,...R.deck].sort((a,b)=>a-b);
  if(all.join()!=[...Array(48).keys()].join()||R.hands[0].length!=8||R.field.length!=8||R.deck.length!=24){bad++;console.log('NG 配り');break}
  const c=Array(12).fill(0);R.field.forEach(x=>c[x>>2]++);if(c.includes(4)){bad++;console.log('NG 場に4枚');break}
  if(M.instant(R.field)){bad++;console.log('NG 場に手四・くっつき');break}
  if(R.phase=='over'&&!(R.res.inst&&R.res.tot==6||R.res.w<0)){bad++;console.log('NG 手四');break}}
}
{ // 配った手の手四・くっつき：片方だけなら6点、2人ともなら流れ
 const T=h=>{const R={hands:h,phase:'play'};M.dealt(R);return R.res&&[R.res.w,R.res.tot]};
 eq(T([[0,1,2,3,4,8,12,16],[5,9,13,17,20,24,28,32]]),[0,6],'席0だけ手四で6点');
 eq(T([[5,9,13,17,20,24,28,32],[0,1,4,5,8,9,12,13]]),[1,6],'席1だけくっつきで6点');
 eq(T([[0,1,2,3,4,8,12,16],[5,6,9,10,13,14,17,18]]),[-1,undefined],'2人とも手四・くっつきなら流れ');
}

// ③ 1か月を最後まで（両者 CPU）。毎手、札が増えも減りもしないことを確かめる
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function round(lvs,oya,seed){ // seed があれば配りだけ決まった並びにする（同じ配りで比べるため）
 const R={oya},mr=Math.random;if(seed)Math.random=rng(seed);M.newRound(R);Math.random=mr;
 for(let n=0;n<200&&R.phase!='over';n++){
  const p=R.turn,lv=lvs[p];
  if(R.phase=='play'){const m=M.aiMove(R,p,lv);if(!R.hands[p].includes(m.c))throw'手札にない札';M.playHand(R,p,m.c,m.t)}
  else if(R.phase=='draw')M.draw(R,p);
  else if(R.phase=='pick'){const t=M.aiPick(R,p,lv);if(!M.matches(R,R.drawn).includes(t))throw'選べない札';M.finishDraw(R,p,t)}
  else if(R.phase=='koi')M.koi(R,p,M.aiKoi(R,p,lv));
  const k=R.hands[0].length+R.hands[1].length+R.field.length+R.deck.length+R.caps[0].length+R.caps[1].length+(R.drawn>=0?1:0);
  if(k!=48)throw'札の数が'+k;
 }
 if(R.phase!='over')throw'終わらない';
 const r=R.res;return r.w<0?[0,0]:r.w==0?[r.tot,-r.tot]:[-r.tot,r.tot];
}
console.log(bad?`照合 NG ${bad}件`:'照合：役・点・進行 すべて合いました');
const N=+process.argv[2]||300;
function vs(a,b,n){ // n 組：同じ配りを席を入れ替えて2回打ち（親は組ごとに交互）、a 側の1か月あたりの平均点差。運の差が打ち消し合うので少ない月数で差が見える
 let d=0,d2=0,w=0,l=0;const t0=Date.now();
 for(let i=0;i<n;i++){const sd=i+1,o=i%2,x=(round([a,b],o,sd)[0]+round([b,a],o,sd)[1])/2;d+=x;d2+=x*x;if(x>0)w++;else if(x<0)l++}
 const m=d/n;return{n,avg:m.toFixed(2),se:Math.sqrt((d2/n-m*m)/n).toFixed(2),win:w,lose:l,ms:Math.round((Date.now()-t0)/n/2)};
}
M.setMT(Infinity); // 画面の上級・達人は Worker で時間を切らずに読むので、強さもそれで測る（時間で切ると、機械が混んでいるときに読みが浅くなり達人が弱く出る）
const LV=['初級','中級','上級','達人'];
// 達人は時間がかかるので組を減らす（大きく測るときは test/hanafuda-duel.js を並べて回す）
for(const[a,b,n]of[[1,0,N*2],[2,1,Math.ceil(N/2)],[3,2,Math.ceil(N/6)]]){const r=vs(a,b,n);console.log(`${LV[a]} 対 ${LV[b]}：同じ配り${r.n}組（${2*r.n}か月）で 1か月あたり ${r.avg>0?'+':''}${r.avg}点、95%の幅 ${(r.avg-1.96*r.se).toFixed(2)}〜${(+r.avg+1.96*r.se).toFixed(2)}（勝ち越し ${r.win}組／負け越し ${r.lose}組、1か月 ${r.ms}ms）`)}
process.exit(bad?1:0);
