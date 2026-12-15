const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const L=s.split('//LOGIC-START')[1].split('//LOGIC-END')[0];const {cls,NAME}=new Function(L+';return{cls,NAME}')();
const a=s.indexOf('const EX=')+9,b=s.indexOf(']]];',a)+3;
const ex=eval(s.slice(a,b));
for(const [t,d,cs] of ex){const k=cls(cs);console.log(t,'→',k?NAME[k.t]:'不成立')}
