'use strict'
const $=id=>document.getElementById(id)
const presets=[
 ['Windea / Ruby 35%','12FF82',100,'FF2040',35],
 ['Windea / Ruby 100%','12FF82',100,'FF2040',100],
 ['Windea / Original','12FF82',100,'000000',0],
 ['Windea / Black','12FF82',100,'000000',100],
 ['Ruby / Black','FF2040',100,'000000',100],
 ['Ruby / Windea','FF2040',100,'12FF82',100],
 ['Violet / Blue','B040FF',100,'245AFF',80],
 ['Silver / Black','FFFFFF',100,'000000',100],
 ['Original / Ruby','12FF82',0,'FF2040',100]]
presets.forEach(([name],k)=>$('preset').add(new Option(name,k)))
$('preset').add(new Option('Custom','custom'))
$('digest').textContent=Studio.hash
let source=null,seq=0,busy=false,day=false
for(const id of ['iris','sclera']){
 const name=id==='iris'?'Iris':'Sclera'
 const box=document.createElement('fieldset')
 box.id=id+'Box'
 box.innerHTML='<div class="row"><h2>'+name+'</h2><input aria-label="'+name+' color" type="color" id="'+id+'"><input required aria-label="'+name+' hex" class="hex" maxlength="7" pattern="#?[0-9A-Fa-f]{6}" id="'+id+'Hex"></div><input aria-label="'+name+' strength" type="range" min="0" max="100" id="'+id+'Power"><div class="row thin">Strength<output id="'+id+'Out"></output></div>'
 $('controls').append(box)
 const picker=$(id),hex=$(id+'Hex')
 picker.oninput=()=>{hex.value=picker.value.toUpperCase();change()}
 hex.oninput=()=>{if(hex.validity.valid)picker.value='#'+hex.value.replace('#','');change()}
 $(id+'Power').oninput=change
}
function settings(){
 const m=$('mode').selectedIndex
 const a=$('iris').value.slice(1).toUpperCase(),i=+$('irisPower').value
 return [a,m===3?0:i,m===2?a:$('sclera').value.slice(1).toUpperCase(),m===1?0:m===2?i:+$('scleraPower').value,$('adaptive').checked]
}
function change(){$('preset').value='custom';update()}
function update(){
 $('result').textContent=''
 const m=$('mode').selectedIndex
 $('irisBox').disabled=m===3
 $('scleraBox').disabled=m===1||m===2
 $('scleraBox').hidden=m===2
 const cfg=settings()
 $('irisOut').textContent=cfg[1]+'%'
 $('scleraOut').textContent=cfg[3]+'%'
 $('hint').textContent=cfg[4]?'Glow increases in dim light.':'Fixed blend in every scene. Experimental.'
 $('save').disabled=busy||!source||!$('irisHex').checkValidity()||!$('scleraHex').checkValidity()
 draw(cfg)
}
function apply(k){
 if(k==='custom')return
 const [,a,i,b,s]=presets[k]
 $('mode').selectedIndex=0
 $('iris').value=$('irisHex').value='#'+a
 $('sclera').value=$('scleraHex').value='#'+b
 $('irisPower').value=i;$('scleraPower').value=s
 $('adaptive').checked=true;update()
}
$('reset').onclick=()=>{$('preset').selectedIndex=0;apply(0)}
$('preset').onchange=()=>apply($('preset').value)
$('mode').onchange=$('adaptive').onchange=change
function draw([a,i,b,s,adaptive]){
 const ctx=$('eye').getContext('2d'),L=day?.72:.026,t=adaptive?.45-.30*L:.45
 const tint=(hex,p)=>'rgb('+Studio.linear(hex).map(v=>Math.round(255*Math.sqrt(L+(v-L)*p*t/100))).join(',')+')'
 ctx.save();ctx.translate(475,235)
 const bg=ctx.createRadialGradient(0,0,90,0,0,490)
 bg.addColorStop(0,day?'#654452':'#23303b');bg.addColorStop(1,'#03060c')
 ctx.fillStyle=bg;ctx.fillRect(-475,-235,950,470)
 ctx.beginPath();ctx.moveTo(-406,-22);ctx.bezierCurveTo(-143,-198,129,-212,406,-25);ctx.bezierCurveTo(201,198,-162,192,-406,-22)
 ctx.closePath();ctx.strokeStyle='#07060c';ctx.lineWidth=32;ctx.stroke();ctx.clip()
 ctx.fillStyle=tint(b,s);ctx.fillRect(-475,-235,950,470)
 function disk(r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill()}
 disk(209,'#0b1118');disk(201,tint(a,i))
 let seed=1642
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let j=0;j<1250;j++){
  ctx.save();ctx.rotate(rand()*Math.PI*2)
  ctx.beginPath();ctx.moveTo(47+rand()*70,0);ctx.lineTo(110+rand()*88,rand()*13-6)
  ctx.lineWidth=rand()*4;ctx.strokeStyle=rand()>.32?'#00051830':'#ffffff20';ctx.stroke();ctx.restore()
 }
 const rim=ctx.createRadialGradient(0,0,0,0,0,202)
 ;['#000816fa','#00081660','#00081600','#00081623','#000816c0'].forEach((c,n)=>rim.addColorStop(n/4,c));disk(202,rim)
 ctx.beginPath();ctx.moveTo(0,-179);ctx.quadraticCurveTo(96,-23,0,133);ctx.quadraticCurveTo(-96,-23,0,-179);ctx.fillStyle='#03060a';ctx.fill()
 const shade=ctx.createLinearGradient(0,-151,0,147)
 shade.addColorStop(0,'#01030bfa');shade.addColorStop(.64,'#01030b11');shade.addColorStop(1,'#01030b55')
 ctx.fillStyle=shade;ctx.fillRect(-475,-235,950,470)
 ctx.translate(-87,-45);disk(18,'#ffffffcc');ctx.translate(34,16);disk(6,'white');ctx.restore()
}
for(const id of ['day','night'])$(id).onclick=()=>{
 day=id==='day';$('day').setAttribute('aria-pressed',String(day));$('night').setAttribute('aria-pressed',String(!day));draw(settings())
}
async function load(file){
 const ticket=++seq;source=null;update();$('clear').hidden=!file
 $('status').textContent=file?'Checking revision…':'Choose a clean iris.shpk.'
 if(!file)return
 try{
  if(file.size!==5780003)throw Error('Unexpected file size. Select the clean DX11 iris.shpk.')
  const bytes=new Uint8Array(await file.arrayBuffer())
  await Studio.validate(bytes)
  if(ticket!==seq)return
  source=bytes;$('status').textContent='✓ Supported revision · '+file.name
 }catch(e){if(ticket===seq)$('status').textContent=e.message}
 update()
}
$('drop').onclick=()=>$('file').click()
$('file').onchange=()=>{load($('file').files[0]);$('file').value=''}
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')}
$('drop').ondragleave=()=>$('drop').classList.remove('over')
$('drop').ondrop=e=>{e.preventDefault();$('drop').ondragleave();load(e.dataTransfer.files[0])}
$('clear').onclick=()=>load(null)
$('save').onclick=async()=>{
 const cfg=settings(),data=source,ticket=seq
 busy=true;update();$('result').textContent='Building local pack…'
 try{
  const pack=await Studio.pack(data,cfg)
  if(seq!==ticket||String(cfg)!==String(settings()))return
  const link=document.createElement('a');link.href=URL.createObjectURL(pack)
  link.download='Xela-'+cfg.slice(0,4).join('-')+(cfg[4]?'-adaptive':'-fixed')+'.pmp'
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  $('result').textContent='Select your pair in Penumbra under Iris / Sclera.'
 }catch(e){$('result').textContent=e.message}
 finally{busy=false;$('save').disabled=!source||!$('irisHex').checkValidity()||!$('scleraHex').checkValidity()}
}
apply(0)
