// 四川麻雀（sichuan.html）のロジックを手で作った例と照合する。使い方：node test/sichuan.test.js
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','sichuan.html'),'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{shanten,isHu,waits,fanOf,newHand,needs,doSwap,doQue,doAct,doClaim,actOpts,cpuMove,cnt27,hasQ,su}')();
// '123m 456p' → 種類ごとの枚数
const C=s=>{const c=Array(27).fill(0);for(const g of s.split(' ').filter(Boolean)){const o='mps'.indexOf(g.slice(-1))*9;for(const d of g.slice(0,-1))c[o+ +d-1]++}return c};
const P=t=>({k:'pon',t:'mps'.indexOf(t.slice(-1))*9+ +t[0]-1}),K=t=>({...P(t),k:'kan'});
let n=0,bad=0;
const eq=(name,got,want)=>{n++;const g=JSON.stringify(got),w=JSON.stringify(want);if(g!==w){bad++;console.log('NG',name,'got',g,'want',w)}else console.log('OK',name,g)};
const fan=(h,ms=[],x={})=>{const f=M.fanOf(C(h),ms,x);return f&&{f:f.f,pts:f.pts,ys:f.ys.map(y=>y[0]).sort().join('+')}};
// アガリ判定と欠一門（q＝欠く色 0萬 1筒 2索）
eq('1 平和の形はアガリ（欠く色=索）',M.isHu(C('123m 456m 234p 678p 55m'),0,2),true);
eq('2 欠く色の索が1枚でも残るとアガれない',M.isHu(C('123m 456m 234p 678p 5m 5s'),0,2),false);
eq('3 同じ形でも欠く色が萬ならアガれない',M.isHu(C('123m 456m 234p 678p 55m'),0,0),false);
eq('4 七対子はアガリ',M.isHu(C('11m 33m 55m 22p 44p 66p 88p'),0,2),true);
eq('5 同じ牌4枚を2対に数える龍七対',M.isHu(C('1111m 55m 22p 44p 66p 88p'),0,2),true);
eq('6 鳴き1つ＋11枚',M.isHu(C('123m 456m 789p 55p'),1,2),true);
eq('7 バラバラはアガリでない',M.isHu(C('139m 258m 147p 369p 55m'),0,2),false);
eq('8 待ち 23m 456m… は 1・4・6・7萬（2345556m は4通りに読める）',M.waits(C('23m 456m 234p 678p 55m'),0,2),[0,3,5,6]);
eq('9 単騎の金鉤釣待ち 5m',M.waits(C('5m'),4,2),[4]);
eq('10 欠く色が残るとテンパイなし',M.waits(C('23m 456m 234p 678p 5m 5s'),0,2),[]);
// 向聴数
eq('11 アガリ形は -1',M.shanten(C('123m 456m 234p 678p 55m'),0,4),-1);
eq('12 テンパイは 0',M.shanten(C('23m 456m 234p 678p 55m'),0,4),0);
eq('13 4面子＋欠く色1枚は1向聴（雀頭がない）',M.shanten(C('123m 456m 234p 678p 5s'),0,4),1);
// 役・番・点（欢乐麻将：平和1番、点＝2^(番−1)、基本役は高いもの1つ＋加番、6番32点で頭打ち）
eq('14 平和 1番1点',fan('123m 456m 234p 678p 55m'),{f:1,pts:1,ys:'平和'});
eq('15 対々和 2番2点',fan('111m 555m 777p 999p 22p'),{f:2,pts:2,ys:'対々和'});
eq('16 清一色 3番4点',fan('123m 345m 567m 789m 99m'),{f:3,pts:4,ys:'清一色'});
eq('17 七対 3番4点',fan('11m 33m 55m 22p 44p 66p 88p'),{f:3,pts:4,ys:'七対'});
eq('18 龍七対 5番16点（根を1つ含む）',fan('1111m 55m 22p 44p 66p 88p'),{f:5,pts:16,ys:'龍七対'});
eq('19 清七対 5番16点',fan('11m 22m 33m 55m 66m 77m 99m'),{f:5,pts:16,ys:'清七対'});
eq('20 金鉤釣（4鳴き＋単騎）対々和2＋1 で3番4点',fan('55m',[P('1m'),P('3m'),P('7p'),P('9p')]),{f:3,pts:4,ys:'対々和+金鉤釣'});
eq('21 根：手の中に同じ牌4枚',fan('1111m 23m 234p 678p 55m'),{f:2,pts:2,ys:'平和+根'});
eq('22 根：ポンと手の中の4枚目',fan('234m 456p 678p 99p',[P('4m')]),{f:2,pts:2,ys:'平和+根'});
eq('23 カン2つ＋対々和 4番8点',fan('555m 22p',[K('1m'),K('3p'),P('7p')]),{f:4,pts:8,ys:'対々和+根'});
eq('24 清対＋根2＋金鉤釣 で7番、点は上限32',fan('99m',[K('1m'),K('3m'),P('5m'),P('7m')]),{f:7,pts:32,ys:'根+清対+金鉤釣'});
eq('25 嶺上開花：平和＋ツモ＋1 で3番',fan('123m 456m 234p 678p 55m',[],{ts:1,gsh:1}),{f:3,pts:4,ys:'ツモ+嶺上開花+平和'});
eq('26 海底砲 +1',fan('123m 456m 234p 678p 55m',[],{hd:1}),{f:2,pts:2,ys:'平和+海底砲'});
eq('27 七対と平和の両方に読める形は高いほう（七対）',fan('11m 22m 33m 44p 55p 66p 77p'),{f:3,pts:4,ys:'七対'});
eq('27a 帯幺九 3番',fan('123m 789m 111p 789p 99p'),{f:3,pts:4,ys:'帯幺九'});
eq('27b 1か9の無い組があれば帯幺九でない',fan('123m 789m 234p 789p 99p'),{f:1,pts:1,ys:'平和'});
eq('27c 将対 4番（2・5・8だけの対々和）',fan('222m 555m 888p 222p 55p'),{f:4,pts:8,ys:'将対'});
eq('27d 清対 4番',fan('111m 333m 555m 777m 99m'),{f:4,pts:8,ys:'清対'});
eq('27e 十八羅漢 7番（根・金鉤釣は含む）上限32',fan('55p',[K('1m'),K('3m'),K('7p'),K('9p')]),{f:7,pts:32,ys:'十八羅漢'});
eq('27f 天和 6番＋自摸で上限32',fan('123m 456m 234p 678p 55m',[],{ts:1,th:1}),{f:7,pts:32,ys:'ツモ+天和'});

// 進行：ツモ・ロン・カン・流局の精算を、山と手を決めた局面で確かめる
const id=(t,k=0)=>t*4+k,T=s=>{const o='mps'.indexOf(s.slice(-1))*9;return o+ +s[0]-1};
const ids=s=>{const r=[],u={};for(const g of s.split(' ').filter(Boolean)){const o='mps'.indexOf(g.slice(-1))*9;for(const d of g.slice(0,-1)){const t=o+ +d-1;u[t]=(u[t]||0);r.push(id(t,u[t]++))}}return r};
function base(hs,wall){const S=M.newHand([0,0,0,0],0,1);S.hands=hs.map(ids);S.wall=wall;S.phase='play';S.que=[2,2,2,2];S.turn=0;S.st='act';S.swp=[1,1,1,1];return S}
{ // ロン：0 が 5m を捨て、1 がロン（平和1点）
 const S=base(['123m 456m 234p 678p 5m 9p','34m 789m 234p 678p 99p','111p','222p'],[id(T('9m'),3),id(T('8m'),3)]);
 M.doAct(S,0,{k:'dis',id:S.hands[0].find(x=>x>>2==T('5m'))});
 eq('28 ロンの選択肢',S.cl&&S.cl.op[1],['hu']);
 M.doClaim(S,1,'hu');
 eq('29 ロンの点：捨てた人が1点払う',S.d,[-1,1,0,0]);
}
{ // ツモ：残り3人がそれぞれ 1点＋1
 const S=base(['34m 789m 234p 678p 99p 9m','111p','222p','333p'],[]);
 S.hands[0]=ids('345m 789m 234p 678p 99p');S.drawn=S.hands[0][2];S.river[0]=[id(T('9s'),0)];
 eq('30 ツモできる',M.actOpts(S,0).hu,true);
 M.doAct(S,0,{k:'hu'});
 eq('31 ツモの点：平和1＋自摸1＋海底撈月1 で3番、各4点',S.d,[12,-4,-4,-4]);
}
{ // 暗カン：他の3人から2点ずつ
 const S=base(['1111m 23m 456p 789p 9p','111p','222p','333p'],[id(T('5p'),3),id(T('6p'),3)]);
 M.doAct(S,0,{k:'ankan',t:T('1m')});
 eq('32 暗カン（下雨）で各2点',S.d,[6,-2,-2,-2]);
}
{ // 流局：花猪とノーテン
 const S=base(['23m 456m 234p 678p 55m','123m 456m 234p 678p 5s','1m 3m 5m 7m 9m 2p 4p 6p 8p 1p 3p 5p 7p','159m 159p 26m 37p 48m 2p'],[]);
 S.turn=3;S.st='act';
 S.hands[3]=ids('159m 159p 26m 37p 48m 2p');
 M.doAct(S,3,{k:'dis',id:S.hands[3].find(x=>x>>2==T('2p'))});
 // 0：テンパイ（1m・4m待ち、平和0番→1点）、1：欠く色の索が残る＝花猪、2・3：ノーテン
 eq('33 流局で終わる',S.phase,'over');
 eq('34 花猪は16点ずつ、ノーテンはテンパイの人に払う',S.d,[16+1+1,-48,16-1,16-1]);
}
{ // 呼叫転移：0 が暗カン（各2点）→カンのあとの捨て牌で 1 がロン（槓上放銃）→カンの6点が 1 へ
 const S=base(['1111m 23m 456p 789p 9p','34m 789m 234p 678p 99p','111p','222p'],[id(T('9m'),3),id(T('5m'),0)]);
 M.doAct(S,0,{k:'ankan',t:T('1m')});
 M.doAct(S,0,{k:'dis',id:S.hands[0].find(x=>x>>2==T('5m'))});
 M.doClaim(S,1,'hu');
 eq('35 槓上放銃：平和1＋1 で2点、カンの6点も渡す',S.d,[6-2-6,-2+2+6,-2,-2]);
}
{ // 一炮多響：次の親は放銃した人
 const S=base(['123m 456m 234p 678p 5m 9p','34m 789m 234p 678p 99p','34m 789m 345p 678p 99p','111p'],[id(T('9m'),3),id(T('8m'),3)]);
 M.doAct(S,0,{k:'dis',id:S.hands[0].find(x=>x>>2==T('5m'))});
 M.doClaim(S,1,'hu');M.doClaim(S,2,'hu');
 eq('36 同じ牌で2人ロン',S.d,[-2,1,1,0]);
 eq('37 一炮多響の次の親は放銃した人',S.nd0,0);
}
// 鳴かれた・ロンされた捨て牌：河からは外し（残り枚数の数えは変えない）、S.tk に元の位置と牌を覚える
{let ok=1,hits=0;for(let g=0;g<40;g++){const S=M.newHand([0,0,0,0],g%4,1);S.lvs=[1,1,1,1];for(let n=0;S.phase!='over'&&n<3000;n++)for(const p of M.needs(S))if(S.phase!='over')M.cpuMove(S,p);
 for(let p=0;p<4;p++)for(const[i,x]of(S.tk&&S.tk[p])||[]){hits++;if(S.river.some(r=>r.includes(x)))ok=0;if(i<0||i>S.river[p].length+S.tk[p].length)ok=0}}
 eq('44 鳴かれた牌は河に無く、S.tk に元の位置つきで残る',[hits>0,ok],[true,1])}

console.log(`\n${n-bad}/${n} 一致`);
if(bad)process.exit(1);
