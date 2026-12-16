const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const {cls,beats,gen,aiPlay,aiBid,rk}=new Function(L+';return{cls,beats,gen,aiPlay,aiBid,rk}')();
const id=(r,s=0)=>r<13?r*4+s:39+r; const H=a=>a.map(([r,s])=>id(r,s));
const t=(cs,ty)=>{const k=cls(H(cs));const got=k?k.t:null;if(got!==ty)throw new Error('cls '+JSON.stringify(cs)+' got '+got+' want '+ty)};
t([[0]],'single');t([[0],[0,1]],'pair');t([[13],[14]],'rocket');t([[0],[1]],null);
t([[2],[2,1],[2,2],[2,3]],'bomb');t([[2],[2,1],[2,2],[5]],'trio1');t([[2],[2,1],[2,2],[5],[5,1]],'trio2');
t([[0],[1],[2],[3],[4]],'straight');t([[8],[9],[10],[11],[12]],null);t([[7],[8],[9],[10],[11]],'straight');
t([[0],[0,1],[1],[1,1],[2],[2,1]],'pairs');t([[0],[0,1],[0,2],[1],[1,1],[1,2]],'plane');
t([[0],[0,1],[0,2],[1],[1,1],[1,2],[5],[7]],'plane1');t([[0],[0,1],[0,2],[1],[1,1],[1,2],[5],[5,1],[7],[7,1]],'plane2');
t([[4],[4,1],[4,2],[4,3],[0],[1]],'four2');t([[11],[11,1],[11,2],[12],[12,1],[12,2]],null);
// 2通りに読める札は前の手の形で読む（444555666777 で 333444555＋789 に、88889999 で 4444＋55＋66 に返せる）
const T3=r=>[[r],[r,1],[r,2]],tb=(a,b,g=1)=>{const kb=cls(H(b)),ka=cls(H(a),kb);if(!ka||!beats(ka,kb)||g&&!gen(H(a),kb).some(o=>o.length==a.length))throw new Error('読み直し '+JSON.stringify(a))};
tb([...T3(1),...T3(2),...T3(3),...T3(4)],[...T3(0),...T3(1),...T3(2),[4],[5],[6]]);
// 定番で出せない形（Pagat）：翼に王2枚・翼が本体と同じ数字・対の翼が同じ数字・4枚＋王2枚・4枚＋同じ数字2枚・4枚＋同じ数字2組
t([[0],[0,1],[0,2],[1],[1,1],[1,2],[13],[14]],null);t([[0],[0,1],[0,2],[0,3],[1],[1,1],[1,2],[2]],null);
t([[0],[0,1],[0,2],[1],[1,1],[1,2],[2],[2,1],[2,2],[2,3]],null);t([[2],[2,1],[2,2],[2,3],[13],[14]],null);
t([[2],[2,1],[2,2],[2,3],[4],[4,1]],null);t([[2],[2,1],[2,2],[2,3],[6],[6,1],[6,2],[6,3]],null);
t([[2],[2,1],[2,2],[2,3],[4],[13]],'four2');t([[2],[2,1],[2,2],[2,3],[4],[4,1],[6],[6,1]],'four22');t([[0],[0,1],[0,2],[1],[1,1],[1,2],[5],[5,1]],'plane1');
t([...T3(1),...T3(2),...T3(3),...T3(4)],'plane');
console.log('分類テスト OK');
let games=0,plays=0,bombs=0,landWins=0;
for(let g=0;g<300;g++){
 const d=[...Array(54).keys()].sort(()=>Math.random()-.5);
 const S={hands:[d.slice(0,17),d.slice(17,34),d.slice(34,51)],bid:0,land:-1,last:null};
 let bidder=-1;for(let i=0;i<3;i++){const v=aiBid(S,i);if(v>S.bid){S.bid=v;bidder=i}}
 if(!S.bid)continue;S.land=bidder;S.hands[bidder].push(...d.slice(51));
 let turn=bidder,passes=0,steps=0;
 while(true){
  if(++steps>500)throw new Error('終わらない');
  const cs=aiPlay(S,turn);
  if(!cs){if(!S.last)throw new Error('親なのにパス');if(++passes==2){S.last=null;passes=0}}
  else{const k=cls(cs,S.last&&S.last.k);if(!k)throw new Error('不正な形');if(S.last&&!beats(k,S.last.k))throw new Error('弱い札');
   if(!cs.every(x=>S.hands[turn].includes(x))||new Set(cs).size!=cs.length)throw new Error('手札に無い札');
   S.hands[turn]=S.hands[turn].filter(x=>!cs.includes(x));S.last={p:turn,k,cs};passes=0;plays++;if(k.t=='bomb'||k.t=='rocket')bombs++;
   if(!S.hands[turn].length){games++;if(turn==S.land)landWins++;break}}
  turn=(turn+1)%3;
 }
}
console.log(`通し ${games}局 完走、出した回数 ${plays}、爆弾・ロケット ${bombs}、地主の勝ち ${landWins}`);
