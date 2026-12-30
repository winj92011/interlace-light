(()=>{
"use strict"
const many=(q,p=document)=>[...p.querySelectorAll(q)]
const set=(root,attr,val)=>many('[data-'+attr+']',root).forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-'+attr)===String(val))))
for(let root of many('.try')){
 const $=q=>root.querySelector(q),$$=q=>many(q,root),pick=(a,b)=>root.lang==='zh'?a:b,base=root.dataset.images
 if(root.classList.contains('t3')){
  let mode='area',grid=$('.greenDemo')
  for(let g of $$('.squares'))for(let i=0;i<100;i++)g.append(document.createElement('i'))
  function draw(){
   const a=Number($('.gIn').value),b=Number($('.rIn').value),over=a*b
   $('.g').value=10*a;$('.r').value=10*b
   set(root,'mode',mode)
   grid.classList.toggle('joined',mode==='plan')
   $$('.ground i').forEach((t,j)=>t.classList.toggle('leaf',j%10<a))
   $$('.roof i').forEach((t,j)=>{t.classList.toggle('leaf',j<b*10);t.classList.toggle('joint',j<b*10&&j%10<a)})
   $('.calc').textContent=mode==='plan'?a*10+' + '+b*10+' − '+over+' = '+(a*10+b*10-over):a*10+' + '+b*10+' = '+(a*10+b*10)
  }
  $$('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;draw()})
  $$('.slide').forEach(r=>r.oninput=draw)
  $('.reset').onclick=()=>{$('.gIn').value=6;$('.rIn').value=5;mode='area';draw()}
  draw()
 }
 if(root.classList.contains('t4')){
  const clock=$('.hour'),rec=JSON.parse($('.benchDemo').dataset.beam)
  let day='05'
  const read=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
  function dial(){
   const may=day==='05',t=Number(clock.value)
   const lit=may&&rec[t]
   const dt=may?pick('5 月 18 日','18 MAY'):pick('3 月 20 日','20 MAR')
   set(root,'day',day);set(root,'at',t)
   clock.disabled=!may;clock.setAttribute('aria-valuetext',read(t))
   $$('[data-at]').forEach(b=>b.disabled=!may)
   $('.daytag').textContent=dt+'  ·  '+read(t)
   $('.time output').textContent=read(t)
   const f=may?t:'2026-03-20'
   $('.scene img').src=base+'bench/'+f+'.jpg'
   $('.verdict').textContent=lit?pick('阳光能照到座面中央。','Direct sun reaches the centre of the bench.'):pick('一栋住宅挡住了直射光。','A residential block cuts off direct sunlight.')
  }
  $$('[data-day]').forEach(b=>b.onclick=()=>{if(b.dataset.day!==day)clock.value=1005;day=b.dataset.day;dial()})
  $$('[data-at]').forEach(b=>b.onclick=()=>{clock.value=b.dataset.at;dial()})
  clock.oninput=dial;dial()
 }
 if(root.classList.contains('t5')){
  const range=$('.spacing'),pitches=[66,70,74,78,82,84],points={pool:[9.91,51.40],seat:[-40.34,-17.27],falls:[-101.4,12.71]}
  const vals=JSON.parse($('.skyDemo').dataset.stations)
  let zone='pool'
  function choose(){
   let pitch=pitches[Number(range.value)]
   set(root,'zone',zone);set(root,'gap',range.value)
   const pos=points[zone],dot=$('.tabletop circle')
   dot.setAttribute('cx',pos[0]);dot.setAttribute('cy',pos[1])
   const g=$('.tabletop svg g');g.replaceChildren()
   for(let j=0;j<12;j++){
    const q=document.createElementNS('http://www.w3.org/2000/svg','rect')
    q.setAttribute('x',-117+j%4*pitch-13.6145);q.setAttribute('y',(Math.floor(j/4)-1)*78-13.6145)
    q.setAttribute('width',27.229);q.setAttribute('height',27.229);q.setAttribute('rx','2')
    q.setAttribute('fill',j%4===0?'#77b89d':'#c7d9d7');g.append(q)
   }
   $('.gap').textContent=pitch+' m';range.setAttribute('aria-valuetext',pitch+' m')
   let v=vals[zone]
   for(let j=0;j<2;j++){
    const k=j===0?pitch:'stack',f=$('.fig'+j)
    f.querySelector('img').src=base+'sky/'+zone+'-'+k+'.png'
    f.querySelector('b').textContent=v[k].toFixed(1)+'%'
   }
   const delta=+(v[pitch]-v.stack).toFixed(1)
   const side=delta>0?pick('假设的塔楼排法','The tower layout'):pick('交错排法','The stacked layout')
   $('.verdict').textContent=delta===0?pick('两个结果几乎相同。','The results are almost identical.'):side+pick('在这个站位多看见约 '+Math.abs(delta).toFixed(1)+' 个百分点的天空。',' shows about '+Math.abs(delta).toFixed(1)+' percentage points more sky from here.')
  }
  $$('[data-zone]').forEach(b=>b.onclick=()=>{zone=b.dataset.zone;choose()})
  $$('[data-gap]').forEach(b=>b.onclick=()=>{range.value=b.dataset.gap;choose()})
  range.oninput=choose;choose()
 }
}
})()
