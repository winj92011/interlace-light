(() => {
  'use strict';
  const $ = (q,p=document)=>p.querySelector(q)
  const all = (q,p=document)=>Array.from(p.querySelectorAll(q))
  const zh = document.documentElement.lang.startsWith('zh')
  const t = (a,b)=>zh ? a : b
  const film = $('.screen video')
  const launch = $('.launch')
  const play = () => {
    const pending=film.play()
    if(pending) pending.catch(()=>{if(film.paused&&!film.error) cover(true)})
  }
  if(film) {
    const rows=JSON.parse($('.captions').textContent)
    if(window.VTTCue && film.addTextTrack) {
      const tr = film.addTextTrack('captions', t('中文（画面内已有字幕）','English'), zh?'zh-Hans':'en')
      tr.mode='hidden'
      for(const r of rows) tr.addCue(new VTTCue(r.a,r.b,r.text))
      tr.mode=zh?'disabled':'showing'
    }
    const cover=on=>{
      launch.hidden=!on
      film.controls=!on
      film.classList.toggle('before-play',on)
    }
    cover(true)
    launch.onclick=play
    film.addEventListener('click',()=>{if(!film.controls)play()})
    film.addEventListener('playing',()=>cover(false))
    film.addEventListener('play',()=>cover(false))
    film.addEventListener('ended',()=>cover(true))
    film.addEventListener('error',()=>cover(false))
    function seek(time,action,scroll) {
      if(scroll) $('.screen').scrollIntoView({block:'center'})
      const set=()=>{film.currentTime=Math.max(0,Math.min(film.duration-.05,time))}
      if(film.readyState>0)set()
      else film.addEventListener('loadedmetadata',set,{once:true})
      if(film.paused) cover(true)
      if(action)play()
    }
    for(const b of all('[data-seek]')) b.onclick=()=>seek(+b.dataset.seek,true,true)
    const params=new URLSearchParams(location.search)
    if(document.body.classList.contains('episode')){
      if(params.has('t') && Number.isFinite(Number(params.get('t'))))seek(+params.get('t'),params.get('paused')!=='1',false)
      else if(params.get('play')==='1') play()
      const chapter=all('.para')
      film.addEventListener('timeupdate',()=>{
        for(let n=0;n<chapter.length;n++){
          const a=+$('.jump',chapter[n]).dataset.seek
          const b=n+1===chapter.length?Infinity:+$('.jump',chapter[n+1]).dataset.seek
          chapter[n].classList.toggle('now',a<=film.currentTime&&film.currentTime<b)
        }
      })
    }
  }
  const dialog=$('#trailer')
  if(dialog&&dialog.showModal) {
    $('.opentrailer').onclick=e=>{
      e.preventDefault()
      dialog.showModal()
      document.documentElement.classList.add('lock')
      if(film.ended)film.currentTime=0
      play()
    }
    $('.dtitle button').onclick=()=>dialog.close()
    dialog.addEventListener('close',()=>{film.pause();document.documentElement.classList.remove('lock')})
    dialog.addEventListener('click',e=>{
      if(e.target===dialog){
        const r=dialog.getBoundingClientRect()
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
      }
    })
  }
  const picker=$('.select-photo')
  if(picker){
    const dot=$('i',picker),reply=$('.pick-result p')
    const choose=(x,y)=>{
      dot.hidden=false
      dot.style.left=x+'%'
      dot.style.top=y+'%'
      let near=(a,b,d)=>Math.hypot(a-x,(b-y)*.6)<d
      const r=near(42,64,6)?t('你点了泳池边。我在有躺椅的那层。你眼前看见的是水面，还是玻璃？','You chose the pool. I’m on the deck with the sun loungers. Do you see water or glass?'):
        near(25,58,7)?t('这片院子在楼下。换个方向过来，你会用哪扇窗、哪棵树指路？','A courtyard under a block. Which tree or opening would help me spot it from the other side?'):
        near(69,46,6)?t('从我这边看，它在楼的半腰。你会用哪栋楼、哪层露台来形容它？','That roof looks halfway up from here. How would you describe the terrace from my side?'):
        y<13?t('你点到了天上！如果换到地面，这些楼顶还能看见吗？','Up in the sky! Which part of that skyline could you actually see from the ground?'):
        t('收到你的位置了。假如我就在这个点的正下方，还要告诉我什么？','Got your pin. Imagine I’m directly below it. What else would I need to know?')
      reply.textContent=r
      all('[data-pin]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pin===[x,y].join(','))))
    }
    picker.onclick=e=>{const r=picker.getBoundingClientRect();choose((e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height)}
    all('[data-pin]').forEach(b=>b.onclick=()=>choose(...b.dataset.pin.split(',').map(Number)))
  }
  for(const root of all('.trace')){
    const v=$('video',root),range=$('input',root),s=all('[data-pct]',root),out=$('.explain',root)
    let pending=0
    function change(){
      const f=Number(range.value)
      const closest=s.reduce((a,b)=>Math.abs(+b.dataset.pct-f)<Math.abs(+a.dataset.pct-f)?b:a)
      if(out.textContent!==closest.dataset.explain)out.textContent=closest.dataset.explain
      s.forEach(b=>b.setAttribute('aria-pressed',String(b===closest)))
      range.setAttribute('aria-valuetext',closest.textContent+' · '+f+'%')
      cancelAnimationFrame(pending)
      pending=requestAnimationFrame(()=>{if(v.readyState>0&&isFinite(v.duration))v.currentTime=(v.duration-.08)*f/100})
    }
    v.addEventListener('loadedmetadata',()=>{if(range.value!=='0')change()})
    s.forEach(b=>b.onclick=()=>{range.value=b.dataset.pct;change()})
    range.oninput=change
  }
})()

// Keep the running time across editions. Never start a paused film just to change language.
;(() => {
  const one=q=>document.querySelector(q)
  const tile=one('a.locale')
  const film=one('.screen video')
  const episode=document.body.classList.contains('episode')
  const zh=document.documentElement.lang.startsWith('zh')
  const targetLang=tile.getAttribute('href')
  function edition(e) {
    if(e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.button!==0) return
    const next=new URL(targetLang,document.baseURI)
    const ref=location.hash
    if(ref && document.getElementById(ref.substring(1)))next.hash=ref
    if(episode) {
      const t=Number.isFinite(film.currentTime) && film.currentTime>0 ? film.currentTime : Number(new URLSearchParams(location.search).get('t'))
      if(t>0 && !film.ended){
        next.searchParams.set('t',String(Math.floor(t*10)/10))
        if(film.paused)next.searchParams.set('paused','1')
      }else if(!film.paused)next.searchParams.set('play','1')
      film.pause()
    }
    e.preventDefault()
    location.assign(next.href)
  }
  tile.addEventListener('click',edition)
  if(!episode)return
  one('a.other-edition').addEventListener('click',edition)
  const copy=one('.copy-scene'),live=one('.copy-help')
  const prompt=zh?'复制片段链接':'Copy link at time'
  let tidy
  copy.hidden=false
  copy.addEventListener('click',async()=>{
    clearTimeout(tidy)
    live.replaceChildren()
    const t=Math.floor(film.currentTime||0)
    const position=[Math.floor(t/60),t%60].map(k=>String(k).padStart(2,'0')).join(':')
    const url=new URL(location.href)
    url.search='?t='+t
    url.hash=''
    try{
      await navigator.clipboard.writeText(url.href)
      copy.textContent=zh?'已复制 '+position:'Copied · '+position
      tidy=setTimeout(()=>{copy.textContent=prompt},3200)
    }catch{
      const field=document.createElement('input')
      field.value=url.href
      field.type='url'
      field.readOnly=true
      const note=zh?'请复制此链接':'Copy this link'
      field.setAttribute('aria-label',note)
      field.addEventListener('focus',()=>field.select())
      field.addEventListener('click',()=>field.select())
      live.append(note+' · '+position,field)
      field.focus()
      field.select()
    }
  })
})()
