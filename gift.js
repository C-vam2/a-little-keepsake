'use strict'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
let key,book,vid=-1,pn=-1,videoUrl,imgUrl,serial=0,pserial=0
const player=$('video'),tabs=$$('nav button')
function add(parent,tag,text){let el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
async function unlock(name){
 const res=await fetch('data/'+name+'.bin')
 if(!res.ok)throw Error()
 const bytes=new Uint8Array(await res.arrayBuffer())
 return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},key,bytes.subarray(12))
}
const blob=(data,type)=>URL.createObjectURL(new Blob([data],{type}))
function error(){$('#notice').textContent='Couldn’t load this memory. Check your connection and try again.'}
function show(n){
 $('#notice').textContent=''
 if(n!==1)player.pause()
 tabs.forEach((b,i)=>{b.classList.toggle('on',i===n);$$('main section')[i].hidden=i!==n})
 window.scrollTo(0,0)
}
async function watch(i,play=true){
 if(i<0||i>=57)return
 let request=++serial
 show(1);vid=i;player.pause();player.removeAttribute('src');player.load()
 if(videoUrl)URL.revokeObjectURL(videoUrl)
 $('#chapter').textContent='Memory '+(i+1)+' of 57'
 $('#title').textContent=book.chapters[i].title
 $('#prev').disabled=i===0;$('#next').disabled=i===56
 $$('#list button').forEach((b,j)=>b.classList.toggle('on',i===j))
 $('#progress').textContent='Loading film…'
 try{
 const data=await unlock('v'+i)
 if(request!==serial)return
 player.src=videoUrl=blob(data,'video/mp4')
 $('#progress').textContent=''
 if(play&&!player.closest('section').hidden)player.play().catch(()=>{$('#progress').textContent='Tap play to start.'})
 }catch{if(request===serial){$('#progress').textContent='';add($('#progress'),'button','Try again').onclick=()=>watch(i);error()}}
}
async function read(n){
 if(!Number.isInteger(n)||n<0||n>550)return
 show(2);pn=n;const id=++pserial
 $('#num').value=n+1
 $('#toc').value=[0,...book.chapters.map(c=>c.start)].filter(x=>x<=n).pop()
 $('#left').disabled=$('#before').disabled=!n;$('#right').disabled=$('#after').disabled=n===550
 $('#page').style.opacity='.2'
 try{let data=await unlock('p'+n)
 if(id!==pserial)return
 if(imgUrl)URL.revokeObjectURL(imgUrl)
 $('#page').src=imgUrl=blob(data,'image/webp')
 $('#page').style.opacity=1
 $('#page').alt='Comic page '+(n+1)
 }catch{if(id===pserial){error();add($('#notice'),'button','Retry').onclick=()=>read(n)}}
}
function setup(){
 const l=$('#letter')
 $$('.cards button').forEach((b,i)=>b.append(book.labels[i]))
 add(l,'h1',book.heading)
 book.note.forEach(p=>add(l,'p',p));add(l,'em',book.sign)
 $('#toc').add(new Option('Cover & contents',0))
 book.chapters.forEach((c,i)=>{
 let b=add($('#list'),'button','')
 add(b,'small',String(i+1).padStart(2,'0'));add(b,'span',c.title);add(b,'time',Math.floor(c.seconds/60)+':'+String(c.seconds%60).padStart(2,'0'))
 b.onclick=()=>watch(i)
 $('#toc').add(new Option((i+1)+' · '+c.title,c.start))
 })
 $('#search').oninput=e=>$$('#list button').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(e.target.value.trim().toLowerCase()))
 tabs[0].onclick=()=>show(0);tabs[1].onclick=()=>vid<0?watch(0,false):show(1);tabs[2].onclick=()=>read(Math.max(0,pn))
 $('#all').onclick=()=>watch(0);$('#read').onclick=()=>read(0)
 $$('.cards button').forEach((b,i)=>b.onclick=()=>watch([10,37,56][i]))
 $('#next').onclick=()=>watch(vid+1);$('#prev').onclick=()=>watch(vid-1)
 player.onended=()=>{if($('#auto').checked)watch(vid+1)}
 player.onplaying=()=>$('#progress').textContent=''
 $('#toc').onchange=e=>read(+e.target.value)
 $('#left').onclick=$('#before').onclick=()=>read(pn-1)
 $('#right').onclick=$('#after').onclick=()=>read(pn+1)
 $('#num').onchange=e=>{read(+e.target.value-1);e.target.value=pn+1}
 $('#num').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
 $('#open').onclick=()=>{$('#gate').hidden=true;$('#gift').hidden=false;show(0)}
 $('#open').disabled=false;$('#prompt').textContent='Tap to open'
 for(const i of [47,48])unlock('a'+i).then(data=>document.body.style.setProperty('--a'+i,'url('+blob(data,'image/png')+')')).catch(error)
}
;(async()=>{
 try{
 let secret=location.hash.slice(1)
 if(!/^[0-9a-f]{64}$/.test(secret))throw Error()
 key=await crypto.subtle.importKey('raw',Uint8Array.from(secret.match(/../g),h=>parseInt(h,16)),{name:'AES-GCM'},false,['decrypt'])
 book=JSON.parse(new TextDecoder().decode(await unlock('letter')))
 setup()
 }catch{$('#prompt').textContent='Sealed with love';$('#status').textContent='Open the full link from your message. If you already did, check your connection and refresh.'}
})()

window.addEventListener('hashchange',()=>location.reload())
