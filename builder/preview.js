let daylight=false,lastBase,bitmap,previewPixels
function fitStatus(text){
 $('fitStatus').textContent=text
 $('fitStatus').hidden=!text
}
function resetFit(){
 $('rad').value='100';$('soft').value='10'
 $('xFit').value=$('yFit').value='0'
 fitStatus('')
}
$('align').onclick=()=>{
 if(!previewPixels)return
 const fit=fitIris(previewPixels)
 if(!fit){fitStatus('No clear iris edge. Open Advanced to adjust the glow manually.');return}
 $('rad').value=String(Math.round(fit.r*100/124))
 $('xFit').value=String(fit.x);$('yFit').value=String(fit.y)
 $('rad').oninput()
 fitStatus('Aligned to the iris edge · preview only.')
}
$('resetFit').onclick=()=>{resetFit();$('rad').oninput()}
for(const id of ['xFit','yFit'])$(id).oninput=()=>$('rad').oninput()
function drawPreview(maps,rgb,night,mode=0,nightBoost=false,plan=null,show=false,compiled=false){
 const canvas=$('eye'),ctx=canvas.getContext('2d')

 $('manualGlow').hidden=$('align').hidden=$('resetFit').hidden=show
 $('light').disabled=mode===3&&show

 $('light').textContent=daylight?'View at night':'View in daylight'
 const base=maps?.find(([name])=>/_(base|d)\.tex$/i.test(name))?.[1]
 if(base!==lastBase){
  lastBase=base;bitmap=null;previewPixels=null;resetFit()
  if(base)try{
   const {bytes,w,offset}=Texture.tex(base),b=document.createElement('canvas')
   b.width=b.height=384
   const g=b.getContext('2d'),img=g.createImageData(384,384)
   for(let y=0;y<384;y++)for(let x=0;x<384;x++){
    const p=offset+4*(Math.floor(y*w/384)*w+Math.floor(x*w/384)),i=4*(384*y+x)
    img.data.set([bytes[p+2],bytes[p+1],bytes[p],255],i)
   }
   g.putImageData(img,0,0);bitmap=b;previewPixels=img.data
   const initial=compiled?{x:0,y:0,r:78}:fitIris(previewPixels)
   if(initial){
    $('rad').value=String(Math.round(initial.r*100/124))
    $('xFit').value=String(initial.x);$('yFit').value=String(initial.y)
   }
  }catch{}
 }
 $('align').disabled=!previewPixels
 const radius=124*Number($('rad').value)/100,soft=Number($('soft').value)/100
 const x=Number($('xFit').value),y=Number($('yFit').value)
 $('resetFit').disabled=!previewPixels
 $('rval').textContent=$('rad').value+'%';$('sval').textContent=$('soft').value+'%'
 $('xval').textContent=x+' px';$('yval').textContent=y+' px'
 $('art').textContent=(daylight?'DAY':'NIGHT')+(bitmap?'  /  BASE MAP':'  /  SAMPLE')
 $('caption').textContent=bitmap?'Base texture with simulated lighting. Geometry and shading vary in game.':'Sample iris. A readable BGRA8 base map replaces this illustration.'
 ctx.clearRect(0,0,720,360);ctx.save();ctx.translate(360,180)
 if(bitmap){
  ctx.drawImage(bitmap,-180,-180,360,360)
  ctx.fillStyle=daylight?'#0001':'#02071299';ctx.fillRect(-180,-180,360,360)
 }else{
  const grad=ctx.createRadialGradient(0,0,36,0,0,126)
  grad.addColorStop(0,'#96beba');grad.addColorStop(.65,'#426e72');grad.addColorStop(1,'#0b141f')
  ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,128,0,7);ctx.fill()
  for(let i=0;i<400;i++){
   ctx.rotate(Math.PI/200);ctx.strokeStyle=i%3?'#c8f5ed40':'#040c2080'
   ctx.beginPath();ctx.moveTo(40+i*31%46,0);ctx.lineTo(88+i*17%38,3);ctx.stroke()
  }
  ctx.fillStyle=daylight?'#05102018':'#02101b88';ctx.beginPath();ctx.arc(0,0,128,0,7);ctx.fill()
 }
 if(mode===3||plan){
  if(!plan){
   $('caption').textContent='Mask unavailable. Check the message under Export.'
  }else{
   const b=document.createElement('canvas');b.width=b.height=384
   const g=b.getContext('2d'),img=g.createImageData(384,384)
   const power=daylight?1:1+[.75,.35,1.25,0][night]*(nightBoost?4.5:1)
   for(let j=0;j<384;j++)for(let i=0;i<384;i++){
    const a=plan.red(Math.floor((i+.5)*plan.w/384),Math.floor((j+.5)*plan.w/384)),p=4*(384*j+i)
    for(let k=0;k<3;k++)img.data[p+k]=show?a:a*power*(rgb?.[k]||0)
    img.data[p+3]=255
   }
   g.putImageData(img,0,0)
   ctx.globalCompositeOperation=show?'source-over':'screen'
   ctx.drawImage(b,-180,-180,360,360)
   if(show)$('art').textContent='MULTI  /  RED'
   $('caption').textContent=show?'Export mask · black blocks emission. Intensity and Night boost affect lighting only.':mode===3?'Adaptive Mask · automatic iris fit. Lighting is simulated.':'Baked mask · simulated lighting. Intensity is relative to the imported pack.'
  }
  ctx.restore();return
 }
 if(!bitmap&&mode){
  ctx.fillStyle='#040910';ctx.beginPath();ctx.arc(0,0,40,0,7);ctx.fill()
 }
 const c=rgb||(!maps?.length?[.055,.36,.285]:null)
 if(c&&c.length===3&&c.every(Number.isFinite)){
  const mult=nightBoost?4.5:1
  const boost=daylight?1:1+[.75,.35,1.25,0][night]*mult
  const glow=ctx.createRadialGradient(x,y,0,x,y,radius)
  const center='rgba('+c.map(v=>Math.min(255,Math.max(0,v*255*boost))).join(',')+',0.85)'
  glow.addColorStop(0,mode===2?center:'transparent')
  if(mode===1)glow.addColorStop(.22,'transparent')
  glow.addColorStop(.32,center)
  glow.addColorStop(1-soft*.95, 'rgba('+c.map(v=>Math.min(255,Math.max(0,v*255*boost))).join(',')+',0.55)')
  glow.addColorStop(1,'transparent');ctx.globalCompositeOperation='screen';ctx.fillStyle=glow;ctx.fillRect(-180,-180,360,360)
 }
 if(!bitmap){
  ctx.globalCompositeOperation='source-over'
  for(const [x,y,r,fill] of [[0,0,40,'#040910'],[-44,-58,15,'#ebffffcd'],[-17,-70,6,'#fff9']]){
   if(mode&&r===40)continue
   ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=fill;ctx.fill()
  }
 }
 ctx.restore()
}
