const fs=require('fs');
const L=fs.readFileSync(process.argv[2],'utf8').split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{cls,beats,gen,aiPlay,aiBid}')();const {cls,beats}=M;
function play(d,land,lvs){
 const S={hands:[d.slice(0,17),d.slice(17,34),d.slice(34,51)],bid:3,land,last:null,out:[],bottom:d.slice(51)}; // 底札は本体と同じく皆に見える
 S.hands[land]=S.hands[land].concat(d.slice(51));
 let turn=land,passes=0,steps=0;
 while(true){
  if(++steps>600)throw new Error('loop');
  S.lv=lvs[turn];const cs=M.aiPlay(S,turn);
  if(!cs){if(!S.last)throw new Error('lead pass');if(++passes==2){S.last=null;passes=0}}
  else{const k=cls(cs,S.last&&S.last.k);if(!k||(S.last&&!beats(k,S.last.k))||!cs.every(x=>S.hands[turn].includes(x)))throw new Error('illegal');
   S.hands[turn]=S.hands[turn].filter(x=>!cs.includes(x));S.out.push(...cs);S.last={p:turn,k,cs};passes=0;
   if(!S.hands[turn].length)return turn==land;}
  turn=(turn+1)%3;
 }
}
const G=+process.argv[3]||1500,w={};
for(let i=0;i<G;i++){
 const d=[...Array(54).keys()].sort(()=>Math.random()-.5);const land=i%3;
 for(const a of[0,1,2])for(const b of[0,1,2]){const k=a+''+b;w[k]=(w[k]||0)+play(d,land,[0,1,2].map(p=>p==land?a:b))}
}
const N=['かんたん','ふつう','むずかし'];
console.log('地主の勝率（行=地主の難易度、列=農民の難易度）');
for(const a of[0,1,2])console.log(N[a].padEnd(5,'　'),[0,1,2].map(b=>(100*w[a+''+b]/G).toFixed(0).padStart(4)+'%').join(''));
