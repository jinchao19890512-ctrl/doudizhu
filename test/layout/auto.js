window.__auto=setInterval(()=>{const bs=[...document.querySelectorAll('#bs button')],f=re=>bs.find(b=>re.test(b.textContent.trim()));
const x=f(/^(ならない|奪わない|しない)$/)||null;if(x)return x.click();
if(f(/^出す/)){document.querySelector('#bh').click();setTimeout(()=>{const o=document.querySelector('#bo');if(o&&!o.disabled&&!o.classList.contains('dim'))o.click();else (document.querySelector('#bp')||{click(){}}).click()},150)}},500);
