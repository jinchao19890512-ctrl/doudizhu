// 効果音と背景音楽（8ゲーム共通）。既定はどちらもオフ。上の列の右端の ≡ で切り替え、localStorage に覚える
// ゲームからは SND.play('deal') の1行で呼ぶ。オフのときは何もしない（音のファイルも取りに行かない）
// 札の音：Kenney「Casino Audio」CC0（snd/*.wav）。背景音楽：OpenGameArt の CC0 2曲（snd/bgm-*.mp3）。掛け声：端末の日本語の読み上げ。ほかは WebAudio で合成。出典は _台帳\資料\音.md
(()=>{
const K={se:'snd-se',bgm:'snd-bgm'},on=k=>localStorage.getItem(K[k])=='1';
const FILE={deal:'fan',play:'place',draw:'slide',chip:'chip'}; // 名前→snd/<ファイル>.wav
let ac=null,buf={},bg=null;
const ctx=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A()}if(ac.state!='running'&&ac.state!='closed')ac.resume().catch(()=>{});return ac}; // iPhone は電話・画面ロックのあと 'interrupted' になる。次のタップで開け直す
// iPhone Safari は人のタップの中で鳴らし始めるまで音が出ないので、最初のタップで空の音を鳴らして開ける
const unlock=()=>{if(!on('se')&&!on('bgm'))return;const c=ctx();if(!c)return;const s=c.createBufferSource();s.buffer=c.createBuffer(1,1,22050);s.connect(c.destination);s.start();if(on('bgm'))bgOn();if(on('se')&&SY&&!unlock.sy){unlock.sy=1;SY.speak(new SpeechSynthesisUtterance(''))}}; // 読み上げも最初のタップで開ける
addEventListener('pointerdown',unlock,true);addEventListener('touchend',unlock,true);
addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&!b.disabled&&b.id!='sndm'&&!b.closest('#sndp'))play('tap')},true); // 押したボタンの音（音の切り替え自体は鳴らさない）
const vis=()=>{if(!ac)return;if(document.hidden)ac.suspend();else if(on('se')||on('bgm'))ac.resume().catch(()=>{})};document.addEventListener('visibilitychange',vis);addEventListener('pageshow',vis); // 戻るで復元されたときも開け直す。消音スイッチ中は鳴らさない（iPhone の既定に従う）
const load=(n,x='wav')=>buf[n]||(buf[n]=fetch('snd/'+n+'.'+x).then(r=>{if(!r.ok)throw r;return r.arrayBuffer()}).then(a=>new Promise((ok,ng)=>ctx().decodeAudioData(a,ok,ng))).catch(()=>{delete buf[n]}));
const tone=(c,t,f,d,v,type='sine',f2)=>{const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.02)};
const noise=(c,t,d,v,hz)=>{const b=c.createBuffer(1,c.sampleRate*d|0,c.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**2;
 const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=hz;g.gain.value=v;s.connect(f).connect(g).connect(c.destination);s.start(t)};
const SYN={
 turn:(c,t)=>{tone(c,t,880,.18,.25);tone(c,t+.12,1175,.25,.22)}, // 自分の番
tap:(c,t)=>tone(c,t,1200,.04,.06,'triangle'), // ボタンを押した（8ゲーム共通、控えめ）
 tick:(c,t)=>tone(c,t,1500,.05,.2,'square'), // 時計の残り5秒
 pass:(c,t)=>tone(c,t,330,.12,.3,'triangle',250),
 yaku:(c,t)=>[784,988,1175,1568].forEach((f,i)=>tone(c,t+i*.06,f,.35,.19,'triangle')), // 役・ロン・ツモ・リーチなど
 bomb:(c,t)=>{tone(c,t,140,.6,.5,'sine',40);noise(c,t,.5,.5,900)}, // 爆弾・ロケット・大きい役
 win:(c,t)=>[523,659,784,1047].forEach((f,i)=>tone(c,t+i*.12,f,i==3?.7:.25,.26,'triangle')),
 lose:(c,t)=>[392,330,262].forEach((f,i)=>tone(c,t+i*.18,f,i==2?.6:.3,.25,'triangle')),
};
// 掛け声：その遊びの本場の短い掛け声を、端末の読み上げで言う（ファイルなし。iPhone には日本語・中国語・韓国語の声が入っている）
// 鳴らす名前と言語ごとの言葉を分けて持つ。効果音の設定に従う。長い文は言わない（12-16 本人「短い掛け声は本場の言葉でよい」）
// 男女2声：その言語の声が2つ以上あれば席ごとに替え、1つなら席ごとに声の高さを変える。声が無い言語では合成の yaku の音
const VOICE={
 ja:{pon:'ポン',chi:'チー',kan:'カン',ron:'ロン',tsumo:'ツモ',riichi:'リーチ',kakumei:'革命',kakumeigaeshi:'革命返し',yagiri:'はちぎり',supe3:'スペさん返し',shibari:'しばり',agari:'あがり',miyakoochi:'都落ち',koikoi:'こいこい',shoubu:'勝負',goko:'ごこう',shiko:'しこう',ameshiko:'あめしこう',sanko:'さんこう',inoshikacho:'いのしかちょう',akaao:'あかたん あおたん',akatan:'あかたん',aotan:'あおたん',hanami:'はなみでいっぱい',tsukimi:'つきみでいっぱい',tane:'たね',tan:'たん',kasu:'かす'},
 zh:{jiao:'叫地主',bujiao:'不叫',qiang:'抢地主',buqiang:'不抢',jiabei:'加倍',bujiabei:'不加倍',buyao:'不要',zhadan:'炸弹',wangzha:'王炸',feiji:'飞机',shunzi:'顺子',liandui:'连对',chuntian:'春天',peng:'碰',gang:'杠',hu:'胡',zimo:'自摸'},
 en:{check:'Check',call:'Call',raise:'Raise',bet:'Bet',allin:'All in',fold:'Fold',blackjack:'Blackjack',bust:'Bust'},
 ko:{go1:'원 고',go2:'투 고',go3:'쓰리 고',bisamgwang:'비삼광',go:'고',stop:'스톱',godori:'고도리',hongdan:'홍단',cheongdan:'청단',chodan:'초단',jjok:'쪽',ppeok:'뻑',ttadak:'따닥',poktan:'폭탄',heundeulgi:'흔들기',chongtong:'총통',sseul:'쓸',ppeokmeokgi:'뻑 먹기',jappeok:'자뻑',sooryutan:'수류탄',pibak:'피박',gwangbak:'광박',meongbak:'멍박',gobak:'고박',nagari:'나가리',bonus:'보너스',cheotppeok:'첫뻑',yeonppeok:'연뻑',cheotttadak:'첫따닥',samgwang:'삼광',sagwang:'사광',ogwang:'오광'}
},SY=window.speechSynthesis;
// 手本（欢乐斗地主の実況、12-16 文字起こしで確認）で聞き取れた札の形の声
Object.assign(VOICE.zh,{sandaiyi:'三带一',sandaiyidui:'三带一对'});
const vs=l=>SY?SY.getVoices().filter(v=>v.lang.toLowerCase().replace('_','-').startsWith(l)):[];if(SY){SY.getVoices();SY.addEventListener&&SY.addEventListener('voiceschanged',()=>SY.getVoices())}
// 言語の設定：localStorage 'hub-lang'（既定 ja）。⚙の「言語」は hub-ui と決める。今は ja だけ、zh・ko・en は言語を切り替えたときの辞書
const LANG=()=>{try{return localStorage.getItem('hub-lang')||'ja'}catch(e){return 'ja'}};
// 日本語の辞書に8ゲームの名前を全部。マッコはカタカナの音写でなく意味の日本語（12-17 本人「カタカナだとわからん、言葉作っていい」、表はマッコ担当の matgo-用語-日本語）。読み上げにはかなで渡す（漢字・数字は読み違える。12-17 本人「8切りがはちぎりになってる、やぎりのはず」）
Object.assign(VOICE.ja,{jiao:'じぬしになる',bujiao:'ならない',qiang:'うばう',buqiang:'うばわない',jiabei:'ばいにする',bujiabei:'ばいにしない',buyao:'パス',zhadan:'ばくだん',wangzha:'ロケット',feiji:'ひこうき',shunzi:'かいだん',liandui:'にまいぐみのかいだん',chuntian:'かんぷう',sandaiyi:'さんまいといちまい',sandaiyidui:'さんまいとにまいぐみ',peng:'ポン',gang:'カン',hu:'ロン',zimo:'ツモ',go1:'いっかいぞっこう',go2:'にかいぞっこう',go3:'さんかいぞっこう',go:'ぞっこう',stop:'あがり',godori:'ごとり',hongdan:'あかたん',cheongdan:'あおたん',chodan:'くさたん',jjok:'おきどり',ppeok:'くっつき',ttadak:'よんまいどり',poktan:'ばくだん',heundeulgi:'さんまいみせ',chongtong:'よんまいそろい',sseul:'ばさらい',ppeokmeokgi:'くっつきどり',jappeok:'じぶんどり',bisamgwang:'あめいりさんこう',check:'チェック',call:'コール',raise:'レイズ',bet:'ベット',allin:'オールイン',fold:'フォールド',blackjack:'ブラックジャック',bust:'バースト',kakumei:'かくめい',kakumeigaeshi:'かくめいがえし',yagiri:'やぎり',supe3:'すぺさんがえし',miyakoochi:'みやこおち',shoubu:'しょうぶ',sooryutan:'こばくだん',pibak:'かすまけ',gwangbak:'ひかりまけ',meongbak:'たねまけ',gobak:'ぞっこうまけ',nagari:'ながれ',bonus:'おまけふだ',cheotppeok:'はつくっつき',yeonppeok:'れんぞくくっつき',cheotttadak:'はつのよんまいどり',samgwang:'さんこう',sagwang:'しこう',ogwang:'ごこう'});
function say(n,l='ja',seat=0){
 if(!on('se'))return;l=LANG();const t=(VOICE[l]||{})[n]||(l!='ja'&&VOICE.ja[n]),V=vs(VOICE[l]&&VOICE[l][n]?l:'ja'); // 掛け声は設定の言語で言う。ゲームが渡す言語（本場）は使わない（12-17 本人「日本語設定は全部日本語、切り替えたらその言語」）
 if(!t||!V.length)return play('yaku');
 const u=new SpeechSynthesisUtterance(t);u.voice=V[seat%V.length];u.lang=u.voice.lang;u.rate=1.1;u.pitch=V.length>1?1:[1,.7,1.35,.85][seat%4];SY.cancel();SY.speak(u);
}
function play(n){
 if(!on('se'))return;const c=ctx();if(!c)return;
 if(SYN[n])return SYN[n](c,c.currentTime+.01);
 const f=FILE[n];if(!f)return;
 Promise.resolve(load(f)).then(b=>{if(!b)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=.7;s.connect(g).connect(c.destination);s.start()});
}
// 背景音楽：ゲームの種類ごとに1曲（CC0、OpenGameArt）。トランプ＝bgm-card（JRPG Piano）、花札・麻雀＝bgm-wa（Menu Music）。音楽オンのときだけ取りに行く
// 取れないとき（電波なしで未保存など）は、静かな和音と5音の旋律をその場で鳴らす
const BGF=/^(ddz|daifugo|poker|blackjack)\.html$/.test(location.pathname.split('/').pop())?'card':'wa';
const PROG=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],PENT=[0,2,4,7,9],hz=m=>440*2**((m-69)/12),BEAT=.5;
function synth(c,out){
 let step=0,t0=c.currentTime+.1;out.gain.value=.05;
 const tick=()=>{while(t0<c.currentTime+1){const ch=PROG[(step>>3)%4],t=t0;
   if(step%8==0)ch.forEach(m=>{const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=hz(m);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.4);g.gain.linearRampToValueAtTime(0,t+BEAT*8);o.connect(g).connect(out);o.start(t);o.stop(t+BEAT*8+.05)});
   if(Math.random()<.6){const m=72+PENT[Math.random()*5|0]+(Math.random()<.3?-12:0),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=hz(m);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+BEAT*1.8);o.connect(g).connect(out);o.start(t);o.stop(t+BEAT*2)}
   step++;t0+=BEAT}};
 tick();bg.iv=setInterval(tick,250);
}
function bgOn(){
 if(bg||!on('bgm'))return;const c=ctx();if(!c)return;
 const out=c.createGain();out.gain.value=BGF=='card'?.5:.1;out.connect(c.destination);const me=bg={out}; // 2曲の大きさをそろえる（平均 card −25.6dB×.5、wa −11.6dB×.1 でどちらも約 −31.6dB。効果音のファイル×.7 の約 −24.5dB より 7dB 小さい）
 load('bgm-'+BGF,'mp3').then(b=>{if(bg!==me)return;if(!b)return synth(c,out);const s=c.createBufferSource();s.buffer=b;s.loop=true;s.connect(out);s.start();me.src=s});
}
function bgOff(){if(!bg)return;clearInterval(bg.iv);if(bg.src)bg.src.stop();bg.out.disconnect();bg=null}
// ≡ に足す2項目。hub-ui の共通の ≡（HUB.menu(名前, 関数)）があればそこへ入れる。押すと切り替えて、新しい名前を返す
const set=(k,v)=>{localStorage.setItem(K[k],v?'1':'0');if(k=='bgm')v?bgOn():bgOff();else if(v)play('play')};
const ITEMS=[['se','効果音'],['bgm','音楽']].map(([k,t])=>{const name=()=>`${t}：${on(k)?'オン':'オフ'}`;return{name,fn:()=>{set(k,!on(k));return name()}}});
// shortcut: HUB.menu が無い版では自前の ≡ を出す。lobby.js の ≡ が全ゲームに入ったら menu() を消す
function menu(){
 if(window.HUB&&HUB.menu){for(const i of ITEMS)HUB.menu(i.name(),i.fn);return}
 const top=document.getElementById('top');if(!top||document.getElementById('sndm'))return;
 const b=document.createElement('button');b.className='sm';b.id='sndm';b.type='button';b.textContent='≡';b.setAttribute('aria-label','メニュー');b.style.marginLeft='auto';b.style.minWidth=b.style.minHeight='44px'; // 押せる大きさは 44px 以上（日本麻雀で 17×44 だった）
 const p=document.createElement('div');p.id='sndp';p.hidden=true;
 p.innerHTML='<label><input type="checkbox" data-k="se"> 効果音</label><label><input type="checkbox" data-k="bgm"> 音楽</label>';
 const st=document.createElement('style');st.textContent='#sndp{position:absolute;right:8px;top:100%;z-index:60;background:#fff;color:#14212c;border-radius:14px;box-shadow:0 6px 24px #0006;padding:6px 14px;min-width:150px}#sndp label{display:flex;align-items:center;gap:10px;min-height:44px;font-size:16px;cursor:pointer}#sndp input{width:22px;height:22px;margin:0}';
 document.head.appendChild(st);top.append(b,p);
 for(const i of p.querySelectorAll('input')){i.checked=on(i.dataset.k);i.onchange=()=>set(i.dataset.k,i.checked)}
 b.onclick=e=>{e.stopPropagation();p.hidden=!p.hidden};
 document.addEventListener('pointerdown',e=>{if(!p.hidden&&!p.contains(e.target)&&e.target!==b)p.hidden=true},true);
}
// トップの ⚙（#dcf。題は hub-ui が「設定」にする）にも同じ2つを置く。保存は全ゲーム共通の snd-se・snd-bgm（12-16 本人「トップの歯車でオン/オフ」）
function topCfg(){
 const d=document.getElementById('dcf'),f=d&&d.querySelector('.btns');if(!f||d.querySelector('.snd-t'))return;
 const w=document.createElement('div');w.className='snd-t';w.innerHTML='<h3>音</h3>'+ITEMS.map((it,i)=>`<label><input type="checkbox" data-i="${i}"> ${['効果音','音楽'][i]}</label>`).join('')+'<p>既定はオフ。オンにすると、どのゲームでも鳴ります。iPhone の消音スイッチ中は鳴りません。</p>';
 const st=document.createElement('style');st.textContent='.snd-t label{display:flex;align-items:center;gap:10px;min-height:44px;font-size:16px;cursor:pointer}.snd-t input{width:22px;height:22px;margin:0}';
 document.head.appendChild(st);d.insertBefore(w,f);
 const ks=['se','bgm'],sync=()=>w.querySelectorAll('input').forEach(x=>x.checked=on(ks[x.dataset.i]));
 w.querySelectorAll('input').forEach(x=>x.onchange=()=>{const k=ks[x.dataset.i];localStorage.setItem(K[k],x.checked?'1':'0');if(k=='se'&&x.checked)play('play')}); // トップでは音楽は流さない（ゲームを開くと流れる）
 new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['open']});sync();
}
const boot=()=>{menu();topCfg()};
if(document.readyState=='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.SND={play,say,lang:LANG,menu:ITEMS};
})();
// net.js が読めなかった時（電波が弱い・読み込みの失敗）でも、ゲームが NET.lobby などを呼ぶ所で止まらないように、「つながらない」形の NET を置く。
// net.js は sound.js より先に読まれるので、読めていればこの行は何もしない。どのゲームも sound.js を net.js の後に読む（ポーカー担当：卓が「接続中…」のまま押せなかった）
if(!window.NET){const E='接続できませんでした（1人での対局は可能です）',no=()=>Promise.reject(new Error(E));window.NET={stub:1,fb:no,join:no,here:()=>Promise.resolve(),counts:cb=>{setTimeout(()=>cb(null,E));return()=>{}},lobby:(g,cb)=>{setTimeout(()=>cb(null,E));return()=>{}},GAMES:['ddz','daifugo','poker','hanafuda','matgo','riichi','sichuan','blackjack'],uid:()=>null}}
// 開いた直後に隠した本体（common.css の body:has(#dlb):not(.hub-ready)）を、lobby.js が読めなくても3秒で必ず出す。
// CSS の animation だけだと「動きを減らす」の設定や古い写しで効かないことがあるので、JS でも止め綱を張る（点検役・指示役）
setTimeout(()=>{if(document.body)document.body.classList.add('hub-ready')},3000);
