(() => {
'use strict';
const $=id=>document.getElementById(id);
const names=['cut','load','build'],seconds=[105,130,185],views=[[19,17],[6,6],[12,18]];
const page=new URLSearchParams(location.search),initial=names.indexOf(page.get('study'));
const {copy}=JSON.parse($('spec').textContent),range=$('stageRange'),stage=$('turntable'),capture=$('fallback'),enable=$('enable3d');
const tabs=Array.from(document.querySelectorAll('.studyTabs button'));
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
let kind=Math.max(0,initial),pct=page.has('step')?clamp(Math.round(Number(page.get('step'))||0),0,100):50;
let [yaw,tilt]=views[kind],zoom=1,cast=null,phase=-1,scheduled=0,status='still',drag=null;
const lang=()=>document.documentElement.lang==='en'?'en':'zh';
function labels(){
 const d=copy[lang()],s=Math.round(pct/25),a=d.stageList[kind][s];
 $('stageHint').textContent=status==='live'?d.drag:status==='error'?d.offline:status==='busy'?d.pending:d.labIntro;
 capture.alt=d.labAlt+' · '+a[0];
 if(cast)cast.canvas.setAttribute('aria-label',d.labView);
 range.value=String(pct);range.setAttribute('aria-valuetext',pct+'% · '+a[0]);
 range.style.setProperty('--pos',pct+'%');
 $('stepNext').disabled=pct>=100;$('stepBack').disabled=pct<=0;
 $('closer').disabled=zoom>=1.6;$('further').disabled=zoom<=.72;
 const key=lang()+'-'+kind+'-'+s;
 if(key===phase)return;
 phase=key;
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(kind===i)));
 $('studyCount').textContent='0'+(s+1)+' / 05';
 $('phaseName').textContent=a[0];$('phaseDetail').textContent=a[1];
 $('rejoin').querySelector('time').textContent=['01:45','02:10','03:05'][kind]
}
function still(){
 const path='assets/study/'+kind+'-'+Math.round(pct*.08)+'.webp';
 if(capture.getAttribute('src')!==path)capture.src=path;
 capture.hidden=false
}
function fallback(err){
 if(status==='error')return;
 status='error';drag=null;stage.classList.remove('live','moving');
 if(cast){cast.canvas.remove();cast=null}
 enable.hidden=true;$('modelControls').hidden=true;still();labels();
 console.info('Using still model views.',String(err?.message||err).slice(0,100))
}
function paint(){
 scheduled=0;
 if(!cast){still();return}
 try{cast.render(kind,pct/100,yaw,tilt,zoom)}catch(err){fallback(err)}
}
function refresh(){
 labels();if(!scheduled)scheduled=requestAnimationFrame(paint)
}
function reset(){[yaw,tilt]=views[kind];zoom=1;refresh()}
function select(k,p=50){
 kind=k;pct=p;reset()
}
function interact(canvas){
 canvas.tabIndex=0;canvas.setAttribute('role','img');
 canvas.addEventListener('webglcontextlost',()=>fallback('WebGL context lost'));
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  drag=[e.pointerId,e.clientX,e.clientY,yaw,tilt];
  canvas.setPointerCapture(e.pointerId);stage.classList.add('moving')
 });
 canvas.addEventListener('pointermove',e=>{
  if(!drag||drag[0]!==e.pointerId)return;
  yaw=drag[3]+(e.clientX-drag[1])*178/stage.clientWidth;
  tilt=clamp(drag[4]+(e.clientY-drag[2])*100/stage.clientWidth,2,72);
  refresh()
 });
 const end=()=>{drag=null;stage.classList.remove('moving')};
 for(const ev of ['lostpointercapture','pointerup','pointercancel'])canvas.addEventListener(ev,end);
 canvas.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='Home')return reset();
  yaw+=e.key==='ArrowRight'?6:e.key==='ArrowLeft'?-6:0;
  tilt=clamp(tilt+(e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0),2,72);refresh()
 });
 canvas.addEventListener('dblclick',reset)
}
async function enter(){
 if(status!=='still')return;
 status='busy';enable.disabled=true;labels();$('film').pause();
 try{
  if(!window.WebGL2RenderingContext)throw Error('WebGL 2 unavailable');
  const {study}=await import('./assets/structure.js');
  const maxW=matchMedia('(pointer:coarse)').matches?832:1280;
  const width=clamp(Math.ceil(stage.clientWidth*devicePixelRatio/16)*16,608,maxW);
  cast=study({width,samples:2});
  cast.render(kind,pct/100,yaw,tilt,zoom);
  interact(cast.canvas);stage.append(cast.canvas);
  capture.hidden=true;stage.classList.add('live');status='live';enable.hidden=true;
  $('modelControls').hidden=false;labels();
  if(matchMedia('(pointer:fine)').matches)cast.canvas.focus({preventScroll:true})
 }catch(e){fallback(e)}
}
function move(n){pct=clamp(n,0,100);refresh()}
enable.onclick=enter;
range.oninput=()=>move(Number(range.value));
$('stepBack').onclick=()=>move((Math.ceil(pct/25)-1)*25);
$('stepNext').onclick=()=>move((Math.floor(pct/25)+1)*25);
$('closer').onclick=()=>{zoom=clamp(zoom+.14,.72,1.6);refresh()};
$('further').onclick=()=>{zoom=clamp(zoom-.14,.72,1.6);refresh()};
$('recenter').onclick=reset;
$('toStudy').addEventListener('click',e=>{if(!e.shiftKey&&!e.ctrlKey&&!e.metaKey)select(Number($('toStudy').dataset.kind)||0)});
tabs.forEach((btn,i)=>{btn.onclick=()=>{if(kind!==i)select(i)}});
$('rejoin').onclick=()=>{document.dispatchEvent(new CustomEvent('study-watch',{detail:seconds[kind]}))};
document.addEventListener('film-language',labels);
// Independent textbook experiment, with the entire static point load normalised to 1.
// Taking moments about support A gives RB/P = x/L. The estate geometry does not enter.
const beam=$('beamFig'),place=$('place'),panel=$('balance');
function beamLabel(){
 const p=Number(place.value),q=100-p,d=copy[lang()];
 const path=(x,share)=>{
  if(share===0)return '';
  const len=share*.98,tip=Math.min(14,.59*len),w=tip*.63,stem=Math.min(3.5,w*.53);
  return 'M'+x+' 191l'+(-w)+' '+tip+'h'+(w-stem)+'v'+(len-tip)+'h'+(2*stem)+'v'+(tip-len)+'h'+(w-stem)+'Z'
 };
 $('reactionA').setAttribute('d',path(90,q));$('reactionB').setAttribute('d',path(630,p));
 $('couch').setAttribute('transform','translate('+(90+5.4*p)+' 0)');
 $('leftResult').textContent=q+'%';$('rightResult').textContent=p+'%';
 $('result').value='A '+q+'%　/　B '+p+'%';
 $('explain').textContent=d[p===0?'onA':p===100?'onB':p===50?'atMid':p<50?'atA':'atB'].replaceAll('{p}',p).replaceAll('{q}',q);
 place.setAttribute('aria-valuetext',p+'% · '+$('result').value);
 document.querySelectorAll('[data-place]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.place)===p)))
}
let held=null,offset=0;
const beamPos=e=>((e.clientX-beam.getBoundingClientRect().left)/beam.getBoundingClientRect().width*720-90)/5.4;
function updateBeam(x){place.value=String(clamp(Math.round(x),0,100));beamLabel()}
beam.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 held=e.pointerId;beam.setPointerCapture(held);
 offset=e.target.closest('#couch')?beamPos(e)-Number(place.value):0;
 updateBeam(beamPos(e)-offset)
});
beam.onpointermove=e=>{if(e.pointerId===held)updateBeam(beamPos(e)-offset)};
beam.onlostpointercapture=()=>{held=null};
document.querySelectorAll('[data-place]').forEach(btn=>btn.onclick=()=>updateBeam(Number(btn.dataset.place)));
place.oninput=beamLabel;
const showBeam=()=>{
 if(location.hash==='#balance'){
  panel.open=true;
  requestAnimationFrame(()=>panel.scrollIntoView({block:'center',behavior:'instant'}))
 }
};
window.addEventListener('hashchange',showBeam);
document.addEventListener('film-language',beamLabel);
beamLabel();showBeam();labels();still()
})();
