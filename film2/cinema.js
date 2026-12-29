(() => {
'use strict';
const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s));
const {copy,shots,base,lines}=JSON.parse($('spec').textContent);
const video=$('film'), cuts=all('.cut'), locales=all('.lang a'), rail=document.querySelector('.rail');
const compact=matchMedia('(max-width:990px)');
const audio=$('audio'),cc=$('subs'),quality=$('quality'),intro=$('cover');
const pad=n=>String(n).padStart(2,'0'),clock=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
const clamp=t=>Math.min(299.85,Math.max(0,Number(t)||0));
const param=new URLSearchParams(location.search);
let lang=document.documentElement.lang==='en'?'en':'zh', dict=copy[lang];
let t=clamp(param.get('t')),index=-1,epoch=0,busy=false,booted=false,ended=false,repair=0;
let engine=null,mode='',loadingJS=null,loadingTimer=0,lastCC=lang,queued=t,keepPlaying=false,waitingAt=0;
const nativeHls=!!video.canPlayType('application/vnd.apple.mpegurl');
const isApple=/Apple/i.test(navigator.vendor)&&!/CriOS|FxiOS/.test(navigator.userAgent);
const preferNative=nativeHls&&(isApple||!(window.MediaSource||window.ManagedMediaSource));
const here=()=>base+(lang==='en'?'':'zh.html');
const home=()=>lang==='en'?'../home/':'../home/zh.html';
const at=()=>ended?0:busy?queued:booted?clamp(video.currentTime):t;
const home3d=()=>lang==='en'?'../home/walk.html':'../home/walk-zh.html';
const onAir=()=>keepPlaying&&busy||!video.paused&&!video.ended;
const selected=el=>el.options[el.selectedIndex]?.textContent;
function hlsLib(){
 if(window.Hls)return Promise.resolve(window.Hls);
 if(loadingJS)return loadingJS;
 loadingJS=new Promise((yes,no)=>{
  const s=document.createElement('script');s.src='assets/hls-1.7.5.min.js';
  s.onload=()=>window.Hls?yes(window.Hls):no(new Error('No media engine'));
  s.onerror=()=>{loadingJS=null;s.remove();no(new Error('Media engine failed'))};
  document.head.append(s)
 });
 return loadingJS
}
if(!preferNative)hlsLib().catch(()=>{});
function labels(){
 $('voiceText').textContent=audio.value==='scene'&&lang==='en'?'No narration':selected(audio);$('ccText').textContent=selected(cc);$('qualityText').textContent=selected(quality);
 $('startText').textContent=ended?dict.replay:t>.3?dict.resume:dict.play;
 $('startAt').textContent=t>.3&&!ended?clock(t):'05:00'
}
function loader(yes){
 clearTimeout(loadingTimer);
 if(!yes){$('loading').hidden=true;return}
 loadingTimer=setTimeout(()=>{if(!$('failure').hidden||!intro.hidden)return;$('loading').hidden=false},480)
}
const read=$('read'),speech=$('speech'),paragraphs=[];
let lineNumber=-1,manualUntil=0;
for(const [i,[pos]] of lines.entries()){
 const a=document.createElement('a'),tc=document.createElement('time'),body=document.createElement('span');
 tc.textContent=clock(pos);tc.dateTime='PT'+pos+'S';
 a.href='?t='+pos+'&read=1';a.append(tc,body);
 a.addEventListener('click',e=>{
  if(e.altKey||e.shiftKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();manualUntil=0;
  if(audio.value==='scene'){audio.value='voice';audio.onchange()}
  jump(pos);showPicture()
 });
 speech.append(a);paragraphs.push(a)
}
for(const evt of ['wheel','touchstart','pointerdown','keydown'])speech.addEventListener(evt,()=>{manualUntil=performance.now()+4400},{passive:true});
function markLine(pos,force){
 if(read.hidden)return;
 let i=0;
 while(i<lines.length-1&&pos+.004>=lines[i+1][0])i++;
 if(i===lineNumber&&!force)return;
 if(lineNumber!==-1)paragraphs[lineNumber].removeAttribute('aria-current');
 const a=paragraphs[i];lineNumber=i;
 a.setAttribute('aria-current','time');
 $('phraseCount').textContent=pad(i+1)+' / '+pad(lines.length);
 if(!force&&performance.now()<manualUntil)return;
 const area=speech.getBoundingClientRect(),box=a.getBoundingClientRect();
 if(box.top<area.top||box.bottom>area.bottom){
  speech.scrollTop+=box.top-area.top-Math.max(0,(area.height-box.height)*.32)
 }
}
function showRail(transcript){
 $('showCuts').setAttribute('aria-pressed',String(!transcript));
 $('showRead').setAttribute('aria-pressed',String(transcript));
 $('count').hidden=rail.hidden=transcript;
 $('phraseCount').hidden=read.hidden=!transcript;
 manualUntil=0;selectScene(at(),true)
}
$('showCuts').onclick=()=>showRail(false);
$('showRead').onclick=()=>showRail(true);

function selectScene(pos,force=false){
 markLine(pos,force);
 let n=0;
 for(let i=1;i<shots.length;i++)if(pos+.004>=shots[i][0])n=i;
 if(force||n!==index){
  index=n;cuts.forEach((b,i)=>{b.setAttribute('aria-current',String(i===index));b.querySelector('i').style.width='0'});
  $('count').textContent=pad(index+1)+' / '+pad(shots.length);$('marker').textContent=pad(index+1);
  $('toStudy').dataset.kind=String(index===4||index===5?1:index===6?2:0);
  $('where').textContent=dict.chapters[index][0];$('note').textContent=dict.chapters[index][1];
  $('still').href=home()+'?still='+shots[index][1]+'#views';
  $('model').href=home3d()+'?view='+shots[index][1];
  if(compact.matches&&!rail.hidden){
   const box=cuts[index].getBoundingClientRect(),first=cuts[0].getBoundingClientRect();
   if(box.left<10||box.right>innerWidth-12)rail.scrollLeft=box.left-first.left;
  }else rail.scrollLeft=0
 }
 const start=shots[n][0],finish=shots[n+1]?.[0]||300;
 cuts[n].querySelector('i').style.width=(Math.max(0,Math.min(1,(pos-start)/(finish-start)))*100)+'%'
}
function captions(){
 for(const tr of Array.from(video.textTracks)){
  if(!['subtitles','captions'].includes(tr.kind))continue;
  const choice=tr.language.startsWith('zh')?'zh':tr.language==='en'?'en':'';
  const m=cc.value===choice?'showing':'disabled';
  if(tr.mode!==m)tr.mode=m
 }
}
function ensureTracks(){
 if(!video.querySelector('track'))for(const k of ['zh','en']){
  const el=document.createElement('track');
  el.kind='subtitles';el.label=k==='zh'?'简体中文':'English';el.srclang=k==='zh'?'zh-Hans':'en';
  el.src='assets/'+k+'.vtt';video.append(el)
 }
 captions()
}
function language(next,write){
 const previous=lang;lang=next;dict=copy[lang];const english=lang==='en';
 document.documentElement.lang=english?'en':'zh-Hans';document.title=dict.title;
 for(const item of all('[data-i]'))item.textContent=dict[item.dataset.i];
 for(const item of all('[data-aria]'))item.setAttribute('aria-label',dict[item.dataset.aria]);
 paragraphs.forEach((a,i)=>a.lastElementChild.textContent=lines[i][english?2:1]);
 for(const item of all('[data-ch]'))item.textContent=dict.chapters[Number(item.dataset.ch)][0];
 for(const item of all('.back'))item.href=home();
 $('poster').alt=dict.alt;$('walk').href=english?'../film/':'../film/zh.html';$('qrimg').src='assets/qr-'+lang+'.png';
 locales.forEach((a,i)=>a.setAttribute('aria-current',String(english===(i===0)?'page':'false')));
 document.querySelector('link[rel=canonical]').href=here();
 const meta={'og:title':dict.title,'twitter:title':dict.title,'og:url':here(),'og:locale':english?'en_SG':'zh_CN','og:locale:alternate':english?'zh_CN':'en_SG','description':dict.desc,'og:description':dict.desc,'twitter:description':dict.desc,'og:image:alt':dict.alt};
 for(const k of ['og:image','og:image:secure_url','twitter:image'])meta[k]=base+'assets/card-'+lang+'.jpg';
 for(const [k,v]of Object.entries(meta))document.querySelector('meta[name="'+k+'"],meta[property="'+k+'"]').content=v;
 if(write)history.replaceState(null,'',(english?'./':'zh.html')+location.search+location.hash);
 if(cc.value!=='off')cc.value=lang;
 if(lastCC===previous)lastCC=lang;
 if(audio.value==='scene'&&!booted)cc.value='off';
 captions();labels();selectScene(at(),true);
 document.dispatchEvent(new Event('film-language'))
}
function problem(why){
 console.warn('Film playback unavailable',String(why).slice(0,125));busy=false;keepPlaying=false;
 loader(false);intro.hidden=true;$('failure').hidden=false;video.pause();
}
function goPlay(){
 const id=epoch;
 video.play().catch(e=>{
  if(epoch!==id||e.name==='AbortError')return;
  if(e.name==='NotAllowedError'){loader(false);video.controls=true;return}
  if(video.error)problem(e.message)
 })
}
function ready(){
 if(!busy)return;
 if(queued>0&&Math.abs(video.currentTime-queued)>.09){try{video.currentTime=queued}catch{}}
 busy=false;captions();loader(false);
 if(keepPlaying&&video.paused)goPlay()
}
function load(pos,run){
 const id=++epoch;
 clearTimeout(waitingAt);booted=true;busy=true;queued=clamp(pos);keepPlaying=run;
 ended=false;intro.hidden=true;$('failure').hidden=true;loader(true);selectScene(queued);
 if(engine){engine.destroy();engine=null}
 video.pause();
 function native(){
  mode='native';
  video.preload='auto';
  video.src='stream/'+audio.value+'-'+quality.value+'.m3u8';
  ensureTracks();video.load();if(run)goPlay()
 }
 if(preferNative){native();return}
 hlsLib().then(Hls=>{
  if(id!==epoch)return;
  if(!Hls.isSupported()){
   if(nativeHls)native();else problem('Unsupported playback');
   return
  }
  mode='mse';
  // Start at the requested scene. Keep the mobile buffer small for people who only sample a shot.
  const p=engine=new Hls({startPosition:queued,startLevel:quality.value==='auto'?-1:quality.value==='720'?0:1,
   capLevelToPlayerSize:compact.matches&&quality.value==='auto',maxBufferLength:16,maxMaxBufferLength:24,backBufferLength:10,
   maxBufferSize:14*1000*1000,abrEwmaDefaultEstimate:compact.matches?2400000:6200000,enableWebVTT:false,enableCEA708Captions:false});
  p.on(Hls.Events.ERROR,(_,data)=>{
   if(!data.fatal||id!==epoch)return;
   if(data.type===Hls.ErrorTypes.MEDIA_ERROR&&repair++===0){p.recoverMediaError();return}
   problem(data.details)
  });
  p.on(Hls.Events.MANIFEST_PARSED,()=>{
   if(id!==epoch)return;
   if(quality.value!=='auto') p.loadLevel=quality.value==='1080'?1:0;
   if(audio.value==='scene'&&p.audioTracks.length>1)p.audioTrack=1;
   ensureTracks();if(run)goPlay()
  });
  p.loadSource('stream/master.m3u8');p.attachMedia(video);
  if(run)goPlay()
 }).catch(e=>{if(id===epoch){if(nativeHls)native();else problem(e.message)}})
}
function jump(pos){
 const next=clamp(pos);t=next;ended=false;
 if(!booted||!$('failure').hidden){repair=0;load(next,true);return}
 intro.hidden=true;
 if(busy||!video.readyState){load(next,true);return}
 video.currentTime=next;goPlay();selectScene(next)
}
function goChapter(e,i){
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();const pos=shots[i][0];
 jump(pos);showPicture()
}
function showPicture(){
 const r=video.getBoundingClientRect();
 if(r.top<0||r.bottom>innerHeight)video.scrollIntoView({behavior:'instant',block:'center'})
}
video.addEventListener('loadedmetadata',ready);
video.addEventListener('canplay',()=>{ready();captions();loader(false)});
video.addEventListener('play',()=>{keepPlaying=true;intro.hidden=true});
video.addEventListener('playing',()=>{loader(false);captions();$('failure').hidden=true});
video.addEventListener('pause',()=>{if(!busy){keepPlaying=false;loader(false)}});
video.addEventListener('timeupdate',()=>{if(!busy&&booted&&intro.hidden){t=video.currentTime;selectScene(t)}});
video.addEventListener('waiting',()=>{if(!video.paused)loader(true)});
video.addEventListener('seeked',()=>{captions();selectScene(at());if(video.readyState>=2)loader(false)});
video.addEventListener('ended',()=>{
 ended=true;keepPlaying=false;busy=false;t=0;intro.hidden=false;loader(false);labels();selectScene(0)
});
video.addEventListener('error',()=>{if(mode==='native'&&video.error)problem(video.error.message||video.error.code)});
video.textTracks.addEventListener('change',()=>{
 if(!booted||busy)return;
 clearTimeout(waitingAt);
 waitingAt=setTimeout(()=>{
  const chosen=Array.from(video.textTracks).find(r=>r.mode==='showing'&&r.kind==='subtitles');
  if(chosen){cc.value=chosen.language.startsWith('zh')?'zh':'en';labels()}
 },100)
});
audio.onchange=()=>{
 if(audio.value==='scene'){lastCC=cc.value;cc.value='off'}else cc.value=lastCC;
 labels();captions();
 if(!booted||ended)return;
 const target=audio.value==='scene'?1:0;
 if(engine&&engine.audioTracks.length>target){
  engine.audioTrack=target;
 }else load(at(),onAir())
};
cc.onchange=()=>{if(audio.value==='voice')lastCC=cc.value;labels();ensureTracks()};
quality.onchange=()=>{
 labels();if(!booted||ended)return;
 if(engine){
  engine.capLevelToPlayerSize=compact.matches&&quality.value==='auto';
  engine.currentLevel=quality.value==='auto'?-1:quality.value==='1080'?1:0
 }else load(at(),onAir())
};
cuts.forEach((el,i)=>el.addEventListener('click',e=>goChapter(e,i)));
locales.forEach((a,i)=>a.addEventListener('click',e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();language(i===0?'en':'zh',true)
}));
window.addEventListener('popstate',()=>language(location.pathname.endsWith('/zh.html')?'zh':'en',false));
compact.addEventListener('change',()=>{
 if(engine)engine.capLevelToPlayerSize=compact.matches&&quality.value==='auto';
 selectScene(at(),true)
});
document.addEventListener('study-watch',e=>{jump(e.detail);showPicture()});
$('retry').onclick=()=>{repair=0;load(t,true)};
intro.addEventListener('click',()=>{if(ended){repair=0;load(0,true)}else jump(t)});
for(const a of all('.paths a'))a.addEventListener('click',()=>video.pause());
window.addEventListener('pagehide',()=>video.pause());
document.addEventListener('keydown',e=>{
 if(e.target!==document.body||e.altKey||e.ctrlKey||e.metaKey||$('sharebox').open)return;
 if(e.code==='Space'){e.preventDefault();if(!intro.hidden)$('start').click();else if(video.paused)goPlay();else video.pause()}
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
  e.preventDefault();const q=clamp(at()+(e.code==='ArrowRight'?5:-5));
  if(booted&&!busy){video.currentTime=q;selectScene(q)}else if(!booted){t=q;labels();selectScene(q)}
 }
});
const dialog=$('sharebox'), field=$('url'), when=$('withtime');
let shareAt=0;
function shareAddress(){
 field.value=here()+(when.checked&&shareAt>0?'?t='+shareAt+(read.hidden?'':'&read=1'):'');$('status').textContent=''
}
when.onchange=shareAddress;
$('share').onclick=()=>{
 if(booted)video.pause();
 shareAt=ended?0:Math.round(at()*1000)/1000;
 $('timeLabel').hidden=shareAt<1;when.checked=false;$('time').textContent=clock(shareAt);
 $('native').hidden=typeof navigator.share!=='function';
 shareAddress();dialog.showModal()
};
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
});
$('copy').onclick=async()=>{
 let yes=false;
 try{await navigator.clipboard.writeText(field.value);yes=true}catch{
  field.select();field.setSelectionRange(0,field.value.length);
  try{yes=document.execCommand('copy')}catch{}
 }
 $('status').textContent=yes?dict.copied:dict.manual
};
$('native').onclick=async()=>{
 try{await navigator.share({title:dict.title,text:dict.desc,url:field.value});dialog.close()}
 catch(err){if(err.name!=='AbortError')field.select()}
};
cc.value=lang;quality.value='auto';audio.value='voice';language(lang,false);
if(param.get('read')==='1')showRail(true)
})();
