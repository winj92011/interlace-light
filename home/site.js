'use strict';
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
const book=JSON.parse($('payload').textContent);
let english=document.documentElement.lang==='en';
const copy=(en,zh)=>english?en:zh;
const viewer=()=>copy('walk.html','walk-zh.html');
const data={...book.entries[copy('en','zh')],plan:book.plan};
const pad=n=>String(n).padStart(2,'0');
const pressed=(el,val)=>el.setAttribute('aria-pressed',String(val));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone=matchMedia('(max-width: 920px), (pointer: coarse) and (max-width:1199px)').matches;
const svgIcon=(id)=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const tc=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
const wrap=(n,m)=>(n+m)%m;
function animateIn(el){
 if(!reduced && el.animate)el.animate([{opacity:.6},{opacity:1}],{duration:340,easing:'ease-out'});
}
function swipe(target,go){
 let start;
 target.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 target.addEventListener('touchmove',e=>{if(e.touches.length>1)start=null},{passive:true});
 target.addEventListener('touchend',e=>{
  if(!start||!e.changedTouches.length)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.9)go(dx<0?1:-1);start=null;
 },{passive:true});
}
// No model or film data is required to display the cover.
const covers=['arc','lane','gate','terrace','blue'];
let cover=0,serial=0;
function turn(d){
 const n=++serial;cover=wrap(cover+d,covers.length);
 const key=covers[cover],buf=new Image();
 buf.onload=()=>{
  if(n!==serial)return;
  $('scene').src=buf.src;$('scene').alt='The Interlace · '+data.places[key][0];
  $('heroPlace').textContent=data.places[key][0];$('heroCount').textContent=pad(cover+1)+' / 05';
  $('world').href=viewer()+'?view='+key;animateIn($('scene'))
 };
 buf.src='images/'+key+'.webp';
}
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
swipe(document.querySelector('.hero'),turn);
const movie=$('movie'),route=data.plan,plan=$('plan');
let chapters=data.chapters;
const captions=$('captions');
// WebKit also exposes the film's embedded chapters as a third, hidden text track.
const subtitleTracks=()=>Array.from(movie.querySelectorAll('track[kind="subtitles"]'),el=>el.track);
function setCaptions(show){
 const lang=copy('en','zh-Hans');
 subtitleTracks().forEach(t=>t.mode=show&&t.language===lang?'showing':'disabled');
 syncCaptions()
}
function syncCaptions(){
 const on=subtitleTracks().some(t=>t.mode==='showing');
 pressed(captions,on);
 const label=on?copy('Hide captions','隐藏沿途字幕'):copy('Show captions','显示沿途字幕');
 captions.title=label;captions.setAttribute('aria-label',label)
}
captions.onclick=()=>setCaptions(captions.getAttribute('aria-pressed')!=='true');
movie.textTracks.addEventListener('change',syncCaptions);
syncCaptions();
const coords=v=>v.map(x=>x[0]+','+x[1]).join(' ');
const paths=route.path,origins=paths.map(q=>q[0]+','+q[1]);
function draw(){
 const poly=(v,fill,stroke,alpha=1,w=.67)=>`<polygon points="${coords(v)}" fill="${fill}" stroke="${stroke}" opacity="${alpha}" stroke-width="${w}"/>`;
 let svg=poly(route.site,'#294e41','#84a99a')+poly(route.court,'#506e5e','#678374');
 for(const v of route.water)svg+=poly(v,'#398d8d','#78c1bd');
 for(const [l,v] of route.slabs.slice().sort((a,b)=>a[0]-b[0]))svg+=poly(v,l===1?'#153c32':'#abc3b6','#94b1a0',l===1?.88:.21,l===1?.58:.44);
 const ink={theatre:'#8ba28c',shaft:'#112924',well:'#204638',arrival:'#415f51'};
 for(const [k,x,y,r] of route.circles)if(k!=='pool')svg+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${ink[k]||'#43655c'}" stroke="#a3bdad" stroke-width=".48"/>`;
 svg+=`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><polyline points="${origins.join(' ')}" stroke="#e4f0df" stroke-width="1.8" stroke-dasharray="2 3"/>
 <polyline id="trail" stroke="#dafa9b" stroke-width="2.8"/></g>`;
 for(const c of chapters){const [x,y]=paths[Math.round(c[0]*6)];svg+=`<circle cx="${x}" cy="${y}" r="2.95" fill="#e5fab4" stroke="#143931" stroke-width=".6"/>`}
 svg+=`<text x="-50" y="6">226</text><text x="-76" y="-5">${copy('Theatre Plaza','剧场广场')}</text><text x="36" y="43">${copy('Central Square','中央广场')}</text>
 <text x="48" y="91">${copy('Drop-off','落客区')}</text><text x="-4" y="122">${copy('Gate','入口')}</text>
 <text x="-65" y="152" class="road" transform="rotate(-5 -65 152)">DEPOT ROAD</text>
 <g id="pointer"><path d="M0 0 -11 -20 Q0 -25 11 -20Z" fill="#d8f99d" opacity=".48"/>
 <path d="M0 -12 5 5 0 3 -5 5Z" fill="#f4ffd2" stroke="#163d31" stroke-width="1.15"/></g>`;
 plan.innerHTML=svg;
}
draw();
let mode=phone?'720':'1080',station=-1,lastIdx=-1,point=0,frame=0,revision=0;
const urlFor=q=>'media/walk-'+q+'.mp4';
function mark(t){
 point=Math.min(180,Math.max(0,t||0));
 let j=0;
 while(j<chapters.length-1&&chapters[j+1][0]<=point+.0001)j++;
 if(j!==station){
  station=j;$('stop').textContent=chapters[j][1];$('position').textContent=pad(j+1)+'　/　08';$('what').textContent=chapters[j][2];
  const strip=$('chapters');
  Array.from(strip.children).forEach((el,k)=>pressed(el,k===j));
  const chip=strip.children[j],r=chip.getBoundingClientRect(),s=strip.getBoundingClientRect();
  if(r.left<s.left||r.right>s.right)strip.scrollBy({left:(r.left+r.right-s.left-s.right)/2,behavior:reduced?'auto':'smooth'})
 }
 const x=point*6,i=Math.floor(x),a=x-i,p=paths[i],q=paths[Math.min(i+1,paths.length-1)];
 if(lastIdx!==i){
  lastIdx=i;$('trail').setAttribute('points',origins.slice(0,i+1).join(' '));
  $('elapsed').textContent=tc(point);$('distance').textContent=Math.round(p[3])+' / 240 m';
 }
 const [east,north,yaw]=p.map((v,k)=>v+a*(q[k]-v));
 $('pointer').setAttribute('transform','translate('+east+' '+north+') rotate('+yaw+')');
 $('enterAt').href=viewer()+'?route='+Math.min(179.99,point).toFixed(3)+'&pause';
}
function run(){
 cancelAnimationFrame(frame);
 if(mode==='still')return;
 mark(movie.currentTime);
 if(!movie.paused&&!movie.ended)frame=requestAnimationFrame(run)
}
function selectMode(next){
 mode=next;
 for(const b of all('[data-level]'))pressed(b,b.dataset.level===mode);
 const image=mode==='still';
 captions.disabled=image;movie.hidden=image;$('stillImage').hidden=!image;$('slow').hidden=true;
 $('screenPlay').hidden=image||!!movie.getAttribute('src');
 $('mediaFile').href=image?$('stillImage').src:urlFor(mode);
 $('mediaFile').innerHTML=(image?copy('Open image','单独打开图片'):copy('Open video','单独打开影片'))+svgIcon('out');
}
function see(i){
 ++revision;movie.pause();cancelAnimationFrame(frame);
 $('stillImage').src='images/walk'+(i+1)+'.webp';$('stillImage').alt=chapters[i][1];
 selectMode('still');mark(chapters[i][4]);
}
function openMovie(t,play,reset=false){
 const id=++revision;
 movie.controls=true;
 $('screenPlay').hidden=true;$('slow').hidden=true;
 const path=urlFor(mode);
 const target=Math.min(179.96,Math.max(0,t||0));
 if(reset||movie.getAttribute('src')!==path){
  movie.pause();movie.src=path;movie.preload='auto';movie.load();
 }
 const seek=()=>{
  if(id!==revision||mode==='still')return;
  if(Math.abs(movie.currentTime-target)>.016)movie.currentTime=target;
  mark(target);
 };
 if(movie.readyState>=1)seek();else movie.addEventListener('loadedmetadata',seek,{once:true});
 if(play)movie.play().catch(e=>{
  if(id===revision&&e.name!=='AbortError'&&$('slow').hidden)$('screenPlay').hidden=false
 });
 else movie.pause();
}
function go(t){
 if(mode==='still'){
  let j=0;while(j<7&&chapters[j+1][0]<=t+.0001)j++;see(j)
 }else openMovie(t,true)
}
function makeChapters(){
$('chapters').replaceChildren();
for(const [i,c]of chapters.entries()){
 const b=document.createElement('button');
 b.innerHTML=`<img src="images/walk${i+1}-s.webp" alt="" width="640" height="360" loading="lazy"><span class="time">${tc(c[0])}</span>${c[2]}`;
 b.setAttribute('aria-label',tc(c[0])+' '+c[1]+' · '+c[2]);b.onclick=()=>go(c[0]);$('chapters').append(b);
}
}
makeChapters();
plan.addEventListener('click',e=>{
 const matrix=plan.getScreenCTM();if(!matrix)return;
 const a=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
 let d=Infinity,pos=0;
 paths.forEach(([x,y],i)=>{const diff=(x-a.x)**2+(y-a.y)**2;if(diff<d){d=diff;pos=i/6}});
 go(pos);
});
let lastLevel=mode;
for(const b of all('[data-level]'))b.onclick=()=>{
 const next=b.dataset.level;if(next===mode)return;
 if(next==='still')return see(station);
 const fromImage=mode==='still',t=point,play=!fromImage&&!movie.paused;
 lastLevel=next;selectMode(next);
 if(fromImage||movie.getAttribute('src'))openMovie(t,play);
};
$('screenPlay').onclick=()=>openMovie(movie.ended?0:point,true);
$('watch').onclick=e=>{
 e.preventDefault();
 selectMode(lastLevel);openMovie(movie.ended?0:point,true);
 if(location.hash!=='#film')history.pushState(null,'','#film');
 const film=$('film'),grid=film.querySelector('.filmGrid'),bar=document.querySelector('header').offsetHeight;
 const gap=grid.getBoundingClientRect().bottom-film.getBoundingClientRect().top;
 const target=gap>window.innerHeight-bar-10?grid:film;
 target.scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});
};
$('retry').onclick=()=>openMovie(point,true,true);$('toImages').onclick=()=>see(station);
for(const e of ['playing','pause','timeupdate','seeked','ended'])movie.addEventListener(e,run);
movie.onclick=()=>{if(!movie.controls)openMovie(point,true)};
movie.onplay=()=>{$('screenPlay').hidden=true;$('slow').hidden=true};
movie.onerror=()=>{if(mode!=='still'&&movie.getAttribute('src')){$('slow').hidden=false;$('screenPlay').hidden=true}};
document.addEventListener('click',e=>{if(e.target.closest('a[target="_blank"], header nav a, header .brand, #sharing, #share')&&!e.target.closest('a[href="#film"]'))movie.pause()});
selectMode(mode);mark(0);


const box=$('lightbox'),keys=data.groups.flatMap(g=>g[1]);
let slide=0,category=0;
function present(k,refresh=false){
 slide=wrap(k,keys.length);
 const key=keys[slide],[name,en,foot,desc]=data.places[key];
 $('full').src='images/'+key+'.webp';$('full').alt=name+' / '+en;
 $('imgTitle').textContent=name;
 $('imgIndex').textContent=pad(slide+1)+' / 28　 '+en.toUpperCase();
 $('imgDesc').textContent=desc;
 $('goView').href=viewer()+'?view='+key;$('goWalk').href=viewer()+'?view='+key+'&walk=1';$('goWalk').hidden=!foot;
 if(refresh)return;
 if(!box.open){movie.pause();box.showModal()}
 animateIn($('full'))
}
function album(i){
 category=i;
 Array.from($('groups').children).forEach((b,k)=>pressed(b,i===k));
 $('gallery').replaceChildren();
 for(const key of data.groups[i][1]){
  const [name,en]=data.places[key],b=document.createElement('button');
  b.innerHTML=`<figure><img src="images/${key}-s.webp" width="640" height="360" loading="lazy" alt="">${svgIcon('out')}</figure><strong>${name}</strong><span lang="en">${en}</span>`;
  b.onclick=()=>present(keys.indexOf(key));b.dataset.scene=key;
  b.setAttribute('aria-label',copy('Enlarge ','放大查看')+name);
  $('gallery').append(b);
 }
}
function makeGroups(){
$('groups').replaceChildren();
for(const [i,[title,list]]of data.groups.entries()){
 const b=document.createElement('button');b.innerHTML=title+'<span>'+pad(list.length)+'</span>';b.onclick=()=>album(i);$('groups').append(b);
}
}
makeGroups();album(0);
box.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();present(slide+(e.key==='ArrowRight'?1:-1))}
});
box.onclose=()=>{
 const next=data.groups.findIndex(q=>q[1].includes(keys[slide]));
 if(category!==next)album(next);
 const b=document.querySelector('[data-scene="'+keys[slide]+'"]');if(b)b.focus({preventScroll:true})
};
$('nextImage').onclick=()=>present(slide+1);$('backImage').onclick=()=>present(slide-1);$('closeView').onclick=()=>box.close();
swipe($('full'),d=>present(slide+d));
const split=$('split'),slider=$('slider');
split.oninput=()=>{
 slider.style.setProperty('--split',split.value+'%');
 split.setAttribute('aria-valuetext',copy('V1.3 on the left, ','左侧 V1.3 占 ')+split.value+'%')
};
let pairIndex=0;
function compare(i){
 pairIndex=i;
 const [name,text]=data.pairs[i];
 const tall=i>=4&&i<=7;
 slider.classList.toggle('tall',tall);slider.parentElement.classList.toggle('tallWell',tall);
 for(const [v,key] of [[13,'prior'],[14,'latest']]){
  $(key).alt='V1.'+(v-10)+' '+name;
  $(key).src='images/v'+v+'-'+i+'.webp'
 }
 $('pairTitle').textContent=name;$('pairNum').textContent=pad(i+1)+' / 10';$('pairNote').textContent=text;
 Array.from($('pairs').children).forEach((b,k)=>pressed(b,i===k));
 split.value=50;split.oninput()
}
function makePairs(){
$('pairs').replaceChildren();
for(const [i,[name]]of data.pairs.entries()){
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>compare(i);$('pairs').append(b)
}
}
makePairs();compare(0);
let canonical=document.querySelector('link[rel=canonical]').href;
const shareEl=$('sharing'),field=$('shareLink');let fade;
function toast(message){
 clearTimeout(fade);$('notice').textContent=message;fade=setTimeout(()=>{$('notice').textContent=''},2800)
}
function shareDialog(){
 if(!shareEl.open)shareEl.showModal();
}
$('share').onclick=shareDialog;field.onclick=()=>field.select();
shareEl.onclick=e=>{
 if(e.target!==shareEl)return;
 const {top,left,right,bottom}=shareEl.getBoundingClientRect();
 if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)shareEl.close()
};
async function copyUrl(){
 let ok=false;
 try{await navigator.clipboard.writeText(canonical);ok=true}catch{
  shareDialog();field.focus();field.select();field.setSelectionRange(0,field.value.length);
  try{ok=document.execCommand('copy')}catch{}
 }
 if(!ok){field.focus();field.select();$('copy').textContent=copy('Hold the link to copy','长按链接复制');return}
 shareEl.close();toast(copy('Link copied','已复制分享链接'))
}
$('copy').onclick=$('sendDesk').onclick=copyUrl;
if(navigator.share){
 const btn=$('native');btn.hidden=false;
 btn.onclick=async()=>{
  try{
   await navigator.share({title:document.querySelector('[property="og:title"]').content,text:document.querySelector('[name="twitter:description"]').content,url:canonical});shareEl.close()
  }catch(e){if(e.name!=='AbortError'){btn.hidden=true;field.select()}}
 }
}


// Retain the media element, map position and selected view during a language change.
const localeLinks=Array.from($('language').querySelectorAll('a'));
const baseURL=document.querySelector('link[hreflang="en"]').href;
const address=()=>baseURL+copy('','zh.html');
const staticLabels=[];
{
 const dictionary=new Map(Object.entries(book.labels).map(([zh,en])=>[copy(en,zh),[en,zh]]));
 const attrNames=['content','aria-label','alt','title','placeholder'];
 const add=(node,attr)=>{
  const original=attr?node.getAttribute(attr):node.nodeValue;
  const key=original.trim();
  const pair=dictionary.get(key);
  if(!pair)return;
  staticLabels.push(()=>{
   const v=original.replace(key,copy(...pair));
   if(attr)node.setAttribute(attr,v);else node.nodeValue=v
  });
 };
 // Map stable DOM text only. The gallery, plan, captions and player have state of their own.
 const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
 const generated='script,style,svg text,textarea,#chapters,#groups,#gallery,#pairs,#pairNote,#pairTitle,#where,#stop,#what,#heroPlace,.enHero,#mediaFile,track,noscript';
 while(walker.nextNode()){
  const t=walker.currentNode;
  if(!t.parentElement.closest(generated))add(t,null)
 }
 for(const n of all('meta[content], [title], [alt], [placeholder], [aria-label]')){
  if(n.parentElement?.closest('#gallery,#groups,#pairs,#chapters'))continue;
  for(const a of attrNames)if(n.hasAttribute(a))add(n,a)
 }
}
function setBookLanguage(useEnglish,write=true){
 if(english===useEnglish)return;
 const header=document.querySelector('header'),v=header.offsetHeight+3;
 const place=all('.hero,main>section,#about').find(section=>section.getBoundingClientRect().bottom>v);
 const top=place?.getBoundingClientRect().top;
 const amount=split.value,at=point,heldStation=station;
 english=useEnglish;
 document.documentElement.lang=copy('en','zh-Hans');
 Object.assign(data,book.entries[copy('en','zh')]);chapters=data.chapters;
 for(const update of staticLabels)update();
 localeLinks.forEach((a,k)=>a.setAttribute('aria-current',english===(k===0)?'page':'false'));
 $('heroPlace').textContent=data.places[covers[cover]][0];
 $('secondFilm').setAttribute('href',copy('../film2/','../film2/zh.html'));
 const collection=[["../series/","../series/zh.html"],["../series/downstairs.html","../series/downstairs-zh.html"],["../series/structure.html","../series/structure-zh.html"],["../series/roof-gardens.html","../series/roof-gardens-zh.html"],["../series/shade.html","../series/shade-zh.html"],["../series/sky.html","../series/sky-zh.html"]];
 for(const link of all('a[data-collection]'))link.setAttribute('href',copy(...collection[Number(link.dataset.collection)]));
 $('firstFilm').setAttribute('href',copy('../film/','../film/zh.html'));
 $('scene').alt='The Interlace · '+$('heroPlace').textContent;
 document.querySelectorAll('a[href^="walk"]').forEach(a=>a.href=viewer()+a.search+a.hash);
 draw();makeChapters();station=lastIdx=-1;
 if(mode==='still')see(heldStation);
 else{
  mark(at);
  $('mediaFile').innerHTML=copy('Open video','单独打开影片')+svgIcon('out')
 }
 makeGroups();album(category);makePairs();compare(pairIndex);split.value=amount;split.oninput();
 if($('full').hasAttribute('src'))present(slide,true);
 const subtitles=subtitleTracks();
 if(subtitles.some(t=>t.mode==='showing'))setCaptions(true);else syncCaptions();
 canonical=address();
 field.value=canonical;field.defaultValue=canonical;
 $('sharing').querySelector('img').src=copy('qr.svg','qr-zh.svg');
 document.querySelector('link[rel=canonical]').href=canonical;
 document.querySelector('[property="og:url"]').content=canonical;
 document.querySelector('[property="og:locale"]').content=copy('en_SG','zh_CN');
 document.querySelector('[property="og:locale:alternate"]').content=copy('zh_CN','en_SG');
 $('notice').textContent='';
 if(write)history.replaceState(null,'',copy('./','zh.html')+location.search+location.hash);
 if(place&&Math.abs(place.getBoundingClientRect().top-top)>2)window.scrollBy({top:place.getBoundingClientRect().top-top,behavior:'instant'})
}
localeLinks.forEach((link,i)=>link.addEventListener('click',e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();setBookLanguage(i===0);
}));
// A film chapter can open an existing gallery view, without requesting the desktop mesh.
{
 const linkKey=new URLSearchParams(location.search).get('still');
 const at=keys.indexOf(linkKey);
 if(at>=0){
  album(data.groups.findIndex(g=>g[1].includes(linkKey)));
  present(at);
  box.addEventListener('close',()=>{
   const url=new URL(location.href);url.searchParams.delete('still');url.hash='views';
   history.replaceState(null,'',url);
   $('views').scrollIntoView({behavior:'instant'});
  },{once:true});
 }
}
window.addEventListener('popstate',()=>setBookLanguage(!location.pathname.endsWith('/zh.html'),false));

