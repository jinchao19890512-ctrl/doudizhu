// ブラックジャックの場面の問題（test/blackjack-puz.json）を段 0〜3 の CPU に解かせて数える。使い方：node test/blackjack-puz.js [-v]
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','blackjack.html'),'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{tot,legal,cpuAct,cpuIns,tcount}')();
const PZ=JSON.parse(fs.readFileSync(path.join(__dirname,'blackjack-puz.json'),'utf8'));
const N=20; // 初級は乱数で手が変わるので、各段 N 回解かせて ok の割合を数える
let seed=1;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647;
const card=ch=>('23456789TJQKA'.indexOf(ch))*4; // 札の id：上位が位（val は c>>2）
// 場面を組む：自分は席0、靴は5デッキ分残り、ランニングカウント＝TC×5
function build(P){
 const st=P.state,hand=[...st.hand].map(card),shoe=Array(260).fill(0);
 const S={phase:st.phase,tp:0,th:0,hands:[[{c:hand,b:50}]],chips:[1000],dl:[card(st.up),0],shoe,rc:st.tc*5,lvs:[2],ins:[null],act:[true]};
 if(Math.abs(M.tcount(S)-st.tc)>1e-9)throw Error(P.id+' TC が合わない');
 if(st.phase=='play'&&!M.legal(S,0))throw Error(P.id+' 打てない場面');
 return S;
}
const ans=(P,lv)=>{const S=build(P);return P.state.phase=='ins'?(M.cpuIns(S,0,lv)?'y':'n'):M.cpuAct(S,0,lv)};
const V=process.argv.includes('-v'),LV=['初級','中級','上級','達人'],tot={},miss=[];
for(const P of PZ){
 const row=[];
 for(let lv=0;lv<4;lv++){
  const tally={};let okn=0;
  for(let i=0;i<N;i++){const a=ans(P,lv);tally[a]=(tally[a]||0)+1;if(P.ok.includes(a))okn++}
  const top=Object.entries(tally).sort((a,b)=>b[1]-a[1])[0][0],k=P.ok.includes(top)?'ok':P.ng.includes(top)?'ng':'他';
  const T=tot[lv]=tot[lv]||{典型:0,難:0,悪:0};T[P.lvl]+=okn/N;if(k=='ng'&&P.lvl=='典型')T.悪++;
  row.push(`${k}(${top})`);if(k!='ok'&&lv==3)miss.push(`${P.id} 達人：${top}（${k}）`);
 }
 if(V)console.log(P.id,row.join(' '));
}
for(let lv=0;lv<4;lv++)console.log(LV[lv],'典型',tot[lv].典型.toFixed(1)+'/20','難',tot[lv].難.toFixed(1)+'/20','典型の悪手',tot[lv].悪,lv==0?'（初級は勘で引く・止めるので、数えないと外す難しい問題にたまたま当たる。強さの比べには使わない）':'');
const t3=tot[3],t2=tot[2],pass=t3.典型>=17&&t3.悪==0&&t3.難>=14&&t3.難-t2.難>=4;
console.log('合格（典型 達人17以上・悪手0／難しい 達人14以上・上級+4以上）：',pass?'合格':'不合格',miss.length?'\n外した：'+miss.join(' / '):'');
process.exit(pass?0:1);
