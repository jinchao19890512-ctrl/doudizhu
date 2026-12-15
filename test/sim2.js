const fs=require('fs');
const load=f=>{const L=fs.readFileSync(f,'utf8').split('//LOGIC-START')[1].split('//LOGIC-END')[0];return new Function(L+';return{cls,beats,gen,aiPlay,aiBid}')()};
const N=load(process.argv[2]),O=load(process.argv[3]);const {cls,beats}=N;
function play(d,land,ai){ // ai[p]= module
 const S={hands:[d.slice(0,17),d.slice(17,34),d.slice(34,51)],bid:3,land,last:null,out:[]};
 S.hands[land]=S.hands[land].concat(d.slice(51));
 let turn=land,passes=0,steps=0;
 while(true){
  if(++steps>600)throw new Error('loop');
  const cs=ai[turn].aiPlay(S,turn);
  if(!cs){if(!S.last)throw new Error('lead pass');if(++passes==2){S.last=null;passes=0}}
  else{const k=cls(cs,S.last&&S.last.k);if(!k||(S.last&&!beats(k,S.last.k))||!cs.every(x=>S.hands[turn].includes(x)))throw new Error('illegal');
   S.hands[turn]=S.hands[turn].filter(x=>!cs.includes(x));S.out.push(...cs);S.last={p:turn,k,cs};passes=0;
   if(!S.hands[turn].length)return turn==land;}
  turn=(turn+1)%3;
 }
}
const G=+process.argv[4]||400;let r={oo:0,no:0,on:0,nn:0},t0=Date.now(),g=0;
for(let i=0;i<G;i++){
 const d=[...Array(54).keys()].sort(()=>Math.random()-.5);
 const S={hands:[d.slice(0,17),d.slice(17,34),d.slice(34,51)],bid:0};let land=-1;
 for(let p=0;p<3;p++){const v=N.aiBid(S,p);if(v>S.bid){S.bid=v;land=p}}
 if(land<0)land=0;g++;
 const A=(l,f)=>[0,1,2].map(p=>p==land?l:f);
 r.oo+=play(d,land,A(O,O));r.no+=play(d,land,A(N,O));r.on+=play(d,land,A(O,N));r.nn+=play(d,land,A(N,N));
}
const pc=x=>(100*x/g).toFixed(1)+'%';
console.log(`${g}局 地主の勝率  旧vs旧 ${pc(r.oo)} / 新地主vs旧農民 ${pc(r.no)} / 旧地主vs新農民 ${pc(r.on)} / 新vs新 ${pc(r.nn)}  (${((Date.now()-t0)/g/4).toFixed(0)}ms/局)`);
