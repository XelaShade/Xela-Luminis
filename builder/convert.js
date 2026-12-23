'use strict';
(()=>{
const el=id=>document.getElementById(id+'98'), E=id=>document.getElementById(id)
const check=(ok,msg='Malformed material layout.')=>{if(!ok)throw Error(msg)}
const ids=[0x7DABA471,0x8EA14846,0x7918D232], tint=0x38A64362
const hex=x=>'0x'+x.toString(16).padStart(8,'0').toUpperCase()
function parse(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
 const u=p=>d.getUint16(p,true),v=p=>d.getUint32(p,true)
 check(bytes.length>=32&&bytes.length===u(4)&&v(0)===0x1030000,'Expected a raw 0x01030000 material.')
 const start=16+4*(bytes[12]+bytes[13]+bytes[14]),end=start+u(8),h=end+bytes[15]+u(6)
 check(h+12<=bytes.length)
 function name(off){
  const p=start+off,q=bytes.indexOf(0,p)
  check(p<end&&q>p&&q<end,'Broken material string reference.')
  return new TextDecoder().decode(bytes.subarray(p,q))
 }
 check(name(u(10))==='iris.shpk','Only iris.shpk materials are supported.')
 const refs=Array.from({length:bytes[12]},(_,i)=>name(u(16+4*i)))
 check(refs.length>=2&&refs.every(Texture.safe),'Expected at least two standard game texture paths.')
 const table=h+12+8*u(h+2),stop=table+8*u(h+4),base=bytes.length-u(h)
 check(stop+12*u(h+6)===base)
 const keys=[],fields=new Map(),seen=new Uint8Array(u(h))
 for(let p=h+12;p<table;p+=8)keys.push(hex(v(p))+' → '+hex(v(p+4)))
 for(let p=table;p<stop;p+=8){
  const id=v(p),off=u(p+4),len=u(p+6)
  check(!fields.has(id)&&off+len<=seen.length&&off%4===0&&len%4===0,'Invalid or duplicate material constant.')
  for(let j=off;j<off+len;j++){check(!seen[j],'Overlapping constants.');seen[j]=1}
  fields.set(id,{pos:base+off,len})
 }
 const missing=ids.filter(id=>fields.get(id)?.len!==4)
 check(!missing.length,'Missing or incompatible emission controls · '+missing.map(hex).join(', ')+'. No files changed.')
 const values=ids.map(id=>d.getFloat32(fields.get(id).pos,true))
 check(values.every(Number.isFinite),'Invalid emission values.')
 const rgb=fields.get(tint)?.len===12?[0,4,8].map(n=>d.getFloat32(fields.get(tint).pos+n,true)):null
 check(!rgb||rgb.every(Number.isFinite),'Invalid tint.')
 return {bytes,fields,rgb,refs,keys,values,outer:unpackEyes(values)}
}
const payload=(Name='',Files={})=>({Name,Files,Priority:0,Description:'',FileSwaps:{},Manipulations:[]})
const json=(k,obj)=>[k+'.json',new TextEncoder().encode(JSON.stringify(obj,null,2))]
const meta=(name,Description)=>json('meta',{FileVersion:3,Name:'Xela Luminis - '+name+' v1.2.0',Description,Version:'1.2.0',Author:'Xela Shade',Website:'',ModTags:[]})
function convertedName(source){
 // Only remove the generated suffix used by the old Eye Studio exporter.
 const legacy=/^(?:Xela Luminis\s+[-–—]|\[XL\])/i.test(source.trim())
 const clean=legacy?source.trim().replace(/ · [^·]+ · mt_c\d{4}f\d{4}_iri_[a-z] v0\.9\.9[a-z]?$/i,''):source
 const title=clean.trim().replace(/^(?:(?:\[XL\]\s*|Xela Luminis\s+[-–—]\s+))+/i,'').replace(/(?:\s+\[XL\])+$/i,'').trim()
 return '[XL] '+(title||'Converted eyes')
}
function textureName(title){
 return title.trim().replace(/( · Textures)+$/i,'')+' · Textures'
}
function eyeFilename(title){
 const safe=title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'')
 return Array.from(safe).slice(0,100).join('')+'.pmp'
}
function download(entries,file){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(Studio.zip(entries));a.download=file;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const say=(id,text,bad=false)=>{el(id).textContent=text;el(id).classList.toggle('error',bad)}
const path=()=>el('path').value.trim().replaceAll('\\','/').toLowerCase()
const valid=()=>/^chara\/human\/(c\d{4})\/obj\/face\/(f\d{4})\/material\/(?:v\d{4}\/)?mt_\1\2_iri_[a-z]\.mtrl$/.test(path())
let source=null,bundle=null,serial=0,choices=[],slots=[],busy=false
const loose=()=>E('origin').selectedIndex===1, plain=()=>E('kind').selectedIndex===1
const shape=()=>E('emissionShape').selectedIndex||0
const modes=['Original','Donut','Full','Adaptive Mask'],rates=[3076,3075,3077,3072]
const boosted=()=>!plain()&&(!source||!!source.rgb)&&E('boost').checked
const required=()=>scl()?'1.2.0':boosted()||shape()?'1.1.0 or 1.2.0':'0.9.8, 1.1.0 or 1.2.0'
function unpackEyes(values){
 const [ring,rate,power]=values,n=rate*4096-64
 if(ring!==0||power<1/32||power>=1/16||![0,8,16,24,32,40].some(o=>(o<24?rates:rates.slice(0,3)).includes(n-o)))return null
 const bits=(power*32-1)*8388608
 values[1]=n/4096;values[2]=Math.fround(.025)
 return {hex:'#'+[18,13,8].map(k=>Math.round(((bits>>k)&31)*255/31).toString(16).padStart(2,'0')).join(''),gain:((bits>>3)&31)*5,edge:(bits>>1)&3,night:!!(bits&1)}
}
function packEyes(){
 const [r,g,b]=E('sColor').value.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*31/255))
 const bits=r<<18|g<<13|b<<8|Math.round(+E('sGain').value/5)<<3|(+E('sSoft').value<<1)|Number(E('sNight').checked)
 return (1+bits/8388608)/32
}
const scl=()=>!plain()&&E('sOn').checked
function setOuter(data){
 E('sOn').checked=!!data
 E('sColor').value=data?.hex||'#82afff';E('sHex').value=E('sColor').value.toUpperCase()
 E('sGain').value=data?.gain??40;E('sNight').checked=data?.night??true;E('sSoft').value=data?.edge??2
}
const preset=()=>E('preset').selectedIndex
function color(){
 if(E("mute").checked)return [0,0,0]
 const base=preset()===1?[.055,.36,.285]:preset()===2?el('hex').value.slice(1).match(/../g)?.map(v=>parseInt(v,16)/255):source?.rgb
 return base?.map(v=>v*Number(E('gain').value)/100)
}
function picker(input,host,title){
 input.hidden=true
 const row=document.createElement('div'),button=document.createElement('button'),name=document.createElement('span')
 row.className='pickFile';button.type='button';button.textContent='Choose File'
 button.setAttribute('aria-label','Choose file for '+title)
 button.onclick=()=>input.click()
 input.showName=f=>name.textContent=f?.name||'No file chosen'
 input.showName()
 input.addEventListener('change',()=>input.showName(input.files[0]))
 row.append(button)
 if(input===el('input')){
  const resetButton=document.createElement('button')
  resetButton.type='button';resetButton.id='resetSource';resetButton.textContent='Reset'
  resetButton.setAttribute('aria-label','Reset source');resetButton.onclick=resetSource
  row.append(resetButton)
 }
 row.append(name)
 if(host)host.append(row)
 else input.after(row)
}
for(const id of ['shader98','input98','material','template'])picker(E(id),null,E(id).getAttribute('aria-label'))
let matching=[],templateCredit='',setupMode=false
function clearTemplate(){
 matching=[];templateCredit='';E('template').value='';E('template').showName()
 E('setupList').hidden=true;E('setupMsg').textContent=''
}
let donor=null,quickFile=null,quickSlot=null
function forgetDonor(){
 donor=null;E('fill').hidden=true;E('fillNote').textContent=''
 for(const s of slots)if(s.borrowed)s.removeMap()
}
function clearSetup(){
 forgetDonor()
 if(bundle?.originalMaps)bundle.maps=bundle.originalMaps
 for(const s of slots)if(s.assigned!==undefined){
  if(s.path.value===s.assigned)s.path.value=s.previousPath
  delete s.assigned
 }
 E('applyPaths').hidden=!loose()||slots.length!==3||slots.some(s=>s.role===undefined)
 say('report','')
 source=null;templateCredit='';el('confirm').checked=false
 E('target').hidden=el('audit').hidden=true;el('path').value=''
 E('gain').value=100;E('preset').selectedIndex=0;defaultNight=0
}
const roles=[/_(base|d)\.tex$/i,/_(norm|normal|n)\.tex$/i,/_(mask|m|s)\.tex$/i]
function assignPath(slot,value){
 slot.previousPath=slot.path.value
 slot.assigned=value
 slot.path.value=value
}
function pathsByRole(paths){
 const sorted=roles.map(re=>paths.filter(p=>re.test(p)))
 check(paths.length===3&&sorted.every(matches=>matches.length===1),'Choose a setup with one base, normal and mask texture, or use Advanced for custom paths.')
 return sorted.map(matches=>matches[0])
}
async function applySetup(){
 const token=++serial;clearSetup();update()
 const select=E('setupChoice')
 if(select.value===''){E('setupMsg').textContent='Choose the face or style to use.';return}
 try{
  const choice=matching[Number(select.value)],data=await choice.load()
  if(token!==serial)return
  const parsed=parse(data.bytes),refs=pathsByRole(parsed.refs.map(x=>x.toLowerCase()))
  if(loose()){
   check(slots.length===3,'Switch sources and reselect Individual textures to reset custom slots.')
   const ordered=slots.every(s=>s.role!==undefined)?[...slots].sort((a,b)=>a.role-b.role):pathsByRole(slots.map(s=>s.path.value)).map(name=>slots.find(s=>s.path.value===name))
   ordered.forEach((s,i)=>{assignPath(s,refs[i]);s.role=i})
   E('applyPaths').hidden=true
  }else{
   const old=pathsByRole(bundle.maps.map(([name])=>name))
   bundle.maps=refs.map((name,i)=>[name,bundle.maps.find(([k])=>k===old[i])[1]])
  }
  el('confirm').checked=false
  attach(parsed,data.path,true)
  defaultNight=choice.night??0
  if(defaultNight===3&&choice.referenceBoost)E("boost").checked=true
  templateCredit=choice.credit
  if(loose()&&choice.bundle){donor=choice;E('fill').hidden=false}
  E('setupMsg').textContent='Face setup ready · '+templateCredit
  say('report',loose()?'Add distinct maps or fill missing slots from the setup pack.':'Your three textures are linked to this face.')
 }catch(e){E('setupMsg').textContent=e.message}
 update()
}
E('setupChoice').onchange=applySetup
function resetFaces(){
 setFaces([],()=>{el('confirm').checked=false;update()},loose()||setupMode)
}
async function filterFaces(list,setup){
 const select=setup?E('setupChoice'):el('face')
 const holder=setup?E('setupList'):el('variants')
 const hasFaces=list.some(row=>row.path)
 let previous=[]
 async function change(code){
  const prior=select.value!==''?previous[Number(select.value)]?.variant:null
  const rows=hasFaces?list.filter(row=>Texture.faceId(row.path)===code):list
  previous=rows
  if(setup)matching=rows
  else choices=rows
  holder.hidden=rows.length<=1
  const names=rows.map(row=>row.night!==undefined?'All night presets':row.variant||row.label)
  const options=names.map((name,i)=>{
   const label=names.indexOf(name)===names.lastIndexOf(name)?name:name+' · '+(i+1)
   return new Option(label,String(i))
  })
  select.replaceChildren(new Option('Choose a style…',''),...options)
  let index=prior?rows.findIndex(r=>r.variant===prior):-1
  if(index<0&&rows.length===1)index=0
  if(index<0)index=rows.findIndex(r=>r.preferred)
  select.value=index<0?'':String(index)
  if(setup)return applySetup()
  return el('face').onchange()
 }
 const code=setFaces(hasFaces?list.map(row=>Texture.faceId(row.path)):[],hasFaces?change:null,true)
 return change(code)
}
E('template').onchange=async()=>{
 const token=++serial,file=E('template').files[0]
 clearSetup();resetFaces();matching=[];E('setupList').hidden=true
 E('material').value='';E('material').showName();update()
 try{
  check(file&&file.size<=256*1024**2,'Choose an eye mod up to 256 MiB.')
  E('setupMsg').textContent='Looking for a face setup…'
  const rows=await Texture.inspect(new Uint8Array(await file.arrayBuffer()),'auto',file.name)
  check(rows.faces.length,'This pack only contains textures. Try a working [XL] eye pack for your face or open Advanced.')
  const list=await eyeChoices(rows)
  if(token!==serial)return
  const templates=list.map(x=>({...x,credit:rows.credit||file.name}))
  await filterFaces(templates,true)
 }catch(e){if(token===serial)E('setupMsg').textContent=e.message}
}
let adaptivePlan=null
function problem(){
 adaptivePlan=null
 if(busy)return 'Reading files…'
 if(compiling()&&artError)return artError
 const repeated=slots.find((s,i)=>s.name&&s.bytes&&!s.borrowed&&slots.slice(0,i).some(a=>a.name===s.name&&a.bytes&&a.bytes.length===s.bytes.length))
 E('repeatNote').textContent=repeated?'Repeated filename in '+repeated.title+'. Check your maps. Clear duplicates before filling from setup.':''

 const failed=slots.find(s=>s.error)
 if(failed)return failed.title+' failed to load. Replace it or click Clear to remove it.'
 if(!bundle?.maps.length)return 'Import eye textures to continue.'
 const missingCredit=!E('title').value.trim()||!E('author').value.trim()?'Enter the mod name and creator in Step 03.':''
 const paths=bundle.maps.map(([k])=>k)
 if(!plain()&&!source)return 'Choose a face setup in Step 01 or select Textures only.'
 if(paths.some(k=>!Texture.safe(k)))return 'Enter a full chara/… .tex path for each file.'
 if(new Set(paths).size!==paths.length)return 'Each texture needs its own path.'
 for(const slot of slots){
  if(!slot.bytes||slot.role===undefined)continue
  const role=roles.findIndex(re=>re.test(slot.path.value.trim()))
  if(role!==-1&&role!==slot.role)return 'Check the '+slot.title+' path. It points to a '+['Base','Normal','Mask'][role]+' texture.'
 }
 if(plain())return missingCredit
 if(scl()&&!/^#[0-9a-f]{6}$/i.test(E('sHex').value))return 'Check the sclera color.'
 if(!source.rgb&&E('mute').checked)return 'This material cannot mute the iris.'

 if(shape()===3){
  try{adaptivePlan=Texture.adaptive(bundle.maps,+E('protect').value,+E('fade').value,+E('irisEdge').value||0,E('darkness').checked)}
  catch(e){return e.message}
 }
 if(missingCredit)return missingCredit
 if(!valid())return 'Check the face codes in the material path.'
 const missing=source.refs.filter(k=>!paths.includes(k.toLowerCase()))
 if(missing.length)return 'Missing texture for '+missing.join(', ')
 if(paths.some(k=>!source.refs.some(r=>r.toLowerCase()===k)))return 'Remove textures outside the selected material.'
 if(preset()===2&&!/^#[0-9a-f]{6}$/i.test(el('hex').value))return 'Enter # and six hex digits.'
 if(color()?.some(n=>!Number.isFinite(Math.fround(n))))return 'Reduce the emission intensity.'
 return ''
}
function update(){
 if(loose()&&bundle)syncManualNormal()
 if((loose()||compiling())&&bundle){
  bundle.meta.Name=E('title').value.trim();bundle.meta.Author=E('author').value.trim()
  if(loose())bundle.maps=slots.filter(s=>s.bytes).map(s=>[s.path.value.trim().toLowerCase(),s.bytes])
 }
 E('singleMode').hidden=!loose()||busy||slots.filter(s=>s.bytes&&s.localFile).length!==1||!!source
 const raw=plain(),error=problem()
 E('secondMap').disabled=E('removeSecond').disabled=busy
 if(compiling()){E('lookup').hidden=true;E('saveMaps').disabled=busy||!generated||(!raw&&shape()===3&&!adaptivePlan)}
 E('manual').hidden=raw||!setupMode
 el('audit').hidden=raw||!source
 E('target').hidden=raw||!source||el('path').readOnly
 
 E('boost').disabled=raw||!!source&&!source.rgb
 E('boostHelp').textContent=raw?'Textures only skips Night boost.':boosted()?'Use Core 1.2 for the stronger curve. Start with Soft. Fixed skips boost.':'Stronger glow in dim light for Reference, Soft and Strong. Fixed stays unchanged.'
 E('emissionShape').disabled=raw||!!source&&!source.rgb
 E('shapeNote').textContent=raw?'Shape is skipped for textures only.':[
 'Keeps the original material’s glow pattern.',
 'Leaves the center unlit by emission. Supports Core 1.1 and 1.2.',
 'Extends emission through the pupil. Supports Core 1.1 and 1.2.',
 'Uses Base colors to limit glow in the exported Multi red channel. Raise the shadow threshold to block more glow. Mask softness smooths the transition.'
 ][shape()]
 E('adaptiveControls').hidden=raw||shape()!==3
 E('darkRow').hidden=E('adaptiveControls').hidden
 if(E('adaptiveControls').hidden)E('showMask').checked=false
 E('sampleNote').hidden=!!source
 E('irisEdgeVal').textContent=E('irisEdge').value+'%'
 E('recipe').textContent=raw?'Texture maps only':('Iris · '+(E('mute').checked?'Off':modes[shape()]+(shape()===3&&E('darkness').checked?' + Adaptive darkness':'')+' '+E('gain').value+'%')+'   /   Sclera · '+(scl()?E('sGain').value+'%':'Off'))
 E('protectVal').textContent=E('protect').value+'%'
 E('fadeVal').textContent=E('fade').value+'%'
 let displayPlan=adaptivePlan
 if(!raw&&String(bundle?.meta?.Description).includes('Emission shape Adaptive Mask.')){
  E('shapeNote').textContent+=' This pack already has a mask. Original keeps it. Reload the unconverted pack to retune. Intensity scales the imported RGB.'
  if(shape()===0)try{
   const {bytes,w,offset}=Texture.tex(bundle.maps.find(([name])=>roles[2].test(name))[1])
   displayPlan={w,red:(x,y)=>bytes[offset+4*(y*w+x)+2]}
  }catch{}
 }
 E('tune').disabled=raw;E('included').hidden=raw
 E('gain').disabled=E('preset').disabled=!!source&&!source.rgb
 E('preset').options[1].disabled=source?.fields.get(0x2c2a34dd)?.len!==12
 E('amount').textContent=E('gain').value+'%'
 el('colors').hidden=preset()!==2
 say('tint',raw?'Textures only skips all material edits.':!source?'Sample only. Import your mod before fine-tuning.':!source.rgb?'Material has no editable RGB field.':preset()===1?'Mint emission with neutral diffuse.':preset()===2?'Replaces emission RGB. The artwork affects the final hue.':'Uses the original RGB. At 100% the source tint is unchanged.')
 const name=bundle&&E('title').value.trim()
 E('title').disabled=E('author').disabled=busy||!bundle
 E('name').textContent=name?(raw?textureName(name):convertedName(name))+'  ·  '+bundle.maps.length+' maps':raw?'Texture pack':'[XL] Original mod name'
 E('hint').textContent=raw?'Exports the selected textures without a shader or material.':'Enable with Core '+required()+'. Disable the original eye mod. Keep your conversion private.'
 el('export').textContent=raw?'Download textures ↓':'Download converted eyes ↓'
 el('export').disabled=!!error||!el('confirm').checked
 say('out',error||(!el('confirm').checked?'Check the permission box to enable download.':''))
 // Preview can use the Base slot immediately. Exports always require real paths.
 const preview=loose()?slots.filter(s=>s.bytes).map(s=>[s.role===0?'preview_base.tex':s.path.value,s.bytes]):raw&&bundle?.originalMaps?bundle.originalMaps:bundle?.maps
 // Only use the emblem crop for artwork or a matching Eye Studio material.
 const ownBase=!compiling()&&!loose()&&source?.refs.find(k=>/^chara\/xelaluminis\/texture\/c\d{4}f\d{4}_base\.tex$/i.test(k))
 let mask=null
 if(compiling()&&generated)mask=Texture.tex(generated.maps[2])
 else if(ownBase&&preview){
  const base=ownBase.toLowerCase(),multi=base.replace('_base.tex','_mask.tex')
  const find=k=>preview.find(([p])=>p.toLowerCase()===k)?.[1]
  try{
   const m=Texture.tex(find(multi))
   if(m.w===Texture.tex(find(base)).w)mask=m
  }catch{} // Unreadable packs retain the standard preview.
 }
 if(mask&&!raw&&shape()!==3){
  const w=mask.w
  displayPlan={w,red:(x,y)=>{
   const d=Math.hypot((x+.5)/w-.5,(y+.5)/w-.5)/.21875
   const v=mask.bytes[mask.offset+4*(y*w+x)+2],c=limit((.32-d)*10)
   return shape()===1?v*(1-c):shape()===2?v*(1-c)+255*c:v
  }}
 }
 drawPreview(preview,raw?null:color(),raw?3:defaultNight,raw?0:shape(),boosted(),displayPlan,shape()===3&&E("showMask").checked,!!mask)
 if(typeof window!=="undefined"){
  const normal=mask&&preview?.find(([name])=>roles[1].test(name))?.[1]
  renderEye(raw,displayPlan,normal)
 }
}
// A fixed upper-left light reveals relief without modifying the texture or glow mask.
let reliefCanvas
function drawRelief(ctx,bytes,drag,fit){
 let tex
 try{tex=Texture.tex(bytes)}catch{return}
 const {w,offset}=tex,size=256
 if(!reliefCanvas){
  reliefCanvas=document.createElement('canvas')
  reliefCanvas.width=reliefCanvas.height=size
 }
 const g=reliefCanvas.getContext('2d'),img=g.createImageData(size,size)
 const depth=+E('depth').value/100
 const h=k=>(bytes[k+2]*.3+bytes[k+1]*.6+bytes[k]*.1)/255
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=Math.floor((.5+(fit.x+((x+.5)/size-.5)*2*fit.r)/360)*w)
  const j=Math.floor((.5+(fit.y+((y+.5)/size-.5)*2*fit.r)/360)*w)
  if(i<0||j<0||i>=w||j>=w)continue
  const k=offset+4*(j*w+i),a=4*(y*size+x)
  if(drag)normalAt(h,k,w,i,j,depth,img.data,a)
  const nx=(drag?img.data[a]:bytes[k+2])-128
  const ny=(drag?img.data[a+1]:bytes[k+1])-128
  const nz=(drag?img.data[a+2]:bytes[k])-255
  const light=(-.64*nx-.52*ny+.56*nz)/127
  img.data[a]=img.data[a+1]=img.data[a+2]=light>0?255:0
  img.data[a+3]=Math.min(142,Math.abs(light)*235)
 }
 g.putImageData(img,0,0)
 ctx.drawImage(reliefCanvas,...irisBox)
}
function reset(){
 textureView=false;originalView=false;E('pair').selectedIndex=0
 E('region').classList.toggle('outer',false);E('sPanel').hidden=true;E('tune').hidden=false
 press('irisTab',true);press('sTab',false)
 E("skipNote").textContent=""
 ++auxTicket;E('secondLabel').textContent='Add another map (optional)';art=second=generated=null;artError='';E('secondMap').value='';E('artPanel').hidden=true;E('compiler').hidden=true;E('manualNote').hidden=compiling()
 E('showMask').checked=false;E('darkness').checked=true;E('irisEdge').value='0';E('protect').value='12';E('fade').value='35';E('notice').textContent=''
 quickFile=quickSlot=donor=null;E('quick').hidden=E('fill').hidden=true;E('fillNote').textContent=''
 setOuter(null);E("mute").checked=false;E('emissionShape').selectedIndex=0;E('boost').checked=false
 E('patternRow').hidden=true;defaultNight=0;clearTemplate();setupMode=false;E('material').showName()
 source=null;bundle=null;busy=false;slots=[];E('slots').replaceChildren()
 el('audit').hidden=E('target').hidden=true;el('path').value='';el('confirm').checked=false
 E('preset').selectedIndex=0;E('gain').value=100;E('material').value=''
 say('report','');update()
}
function attach(parsed,target,lock){
 setOuter(parsed.outer);E("mute").checked=false
 E('darkness').checked=true;E('irisEdge').value='0';E('protect').value='12';E('fade').value='35';E('showMask').checked=false
 const [ring,rate,power]=parsed.values
 const bank=rate*4096>=3096?24:0
 const mode=ring===0&&power===Math.fround(.025)?modes.slice(0,3).findIndex((_,i)=>rates.includes(rate*4096-bank-i*8)):-1
 E('emissionShape').selectedIndex=Math.max(0,mode)
 E('boost').checked=mode>=0&&bank===24&&!!parsed.rgb
 source=parsed;el('path').value=target;el('path').readOnly=lock
 E('target').hidden=el('audit').hidden=false
 el('facts').textContent=[...(lock?[target]:[]),'iris.shpk',...source.refs,'','Material keys',...source.keys,'Source RGB',source.rgb?.join(' / ')||'Unavailable'].join('\n')
}
function slot(title,target='',role){
 const label=document.createElement('div'),file=document.createElement('input'),field=document.createElement('input')
 const item={path:field,bytes:null,role,box:null,title,error:''};slots.push(item)
 label.textContent=title;file.type='file';file.accept='.tex,.dds,.png';field.className='path';field.placeholder='chara/… .tex';field.value=target
 field.setAttribute('aria-label',title+' game path')
 const box=document.createElement('div');item.box=box
 label.append(file);picker(file,label,title)
 if(role===1){file.disabled=true;label.textContent='Normal · generated automatically'}
 const clear=document.createElement('button')
 clear.type='button';clear.textContent='Clear';clear.hidden=true
 clear.setAttribute('aria-label','Clear '+title)
 item.put=(bytes,name,borrowed=false)=>{
  item.bytes=bytes;item.name=name;item.borrowed=borrowed;item.error='';clear.hidden=role===1||!bytes;file.showName(bytes?{name}:null)
 }
 item.removeMap=clear.onclick=()=>{if(quickSlot===item){quickSlot=quickFile=null;E('quick').hidden=true}
 item.localFile=null;item.borrowed=false;item.name='';item.error='';file.value='';file.showName();item.job=(item.job||0)+1;item.busy=false;item.bytes=null
  clear.hidden=true;busy=slots.some(s=>s.busy);el('confirm').checked=false;say('report','');update()}
 box.append(label,field,clear);E('slots').append(box)
 field.oninput=()=>{el('confirm').checked=false;update()}
 file.onchange=()=>item.load(file.files[0])
 item.load=async f=>{
  if(role===1||f&&namedNormal(f.name)){file.value='';file.showName();skipped();return}
  if(item===quickSlot&&f!==quickFile){quickSlot=quickFile=null;E('quick').hidden=true}
  item.localFile=f;item.borrowed=false;item.name=f?.name||'';file.showName(f)
  const job=item.job=(item.job||0)+1
  item.error='';clear.hidden=!f;item.bytes=null;item.busy=true;el('confirm').checked=false;busy=true;update()
  try{
   const decoded=f?await Texture.decode(f):null
   if(!slots.includes(item)||job!==item.job)return
   check(slots.reduce((n,s)=>n+(s.bytes?.length||0),0)+(decoded?.bytes.length||0)<=192*1024**2,'Texture set exceeds 192 MiB.')
   if(decoded&&detectMap(decoded,f.name).kind===3){file.value='';file.showName();item.localFile=null;clear.hidden=true;skipped();return}
   item.bytes=decoded?.bytes;say('report',decoded?title+' loaded · '+decoded.w+' px':'')
  }catch(e){if(slots.includes(item)&&item.job===job){item.error=e.message||'Unsupported texture';say('report',title+' · '+item.error,true)}}
  finally{if(slots.includes(item)&&item.job===job){item.busy=false;busy=slots.some(s=>s.busy);update()}}
 }
}
E('resetManual').onclick=resetSource
if(typeof ResizeObserver!=='undefined'){
 const columns=document.querySelectorAll('article > .imports, article > .tuning, article > .resultColumn')
 const frame=E('frame')
 const measure=()=>{
  const heights=Array.from(columns,col=>col.offsetHeight)
  const clearance=frame.offsetHeight+32
  const bottom=window.innerHeight-12
  columns.forEach((col,i)=>col.style.setProperty('--pin',Math.min(12,bottom-heights[i])+'px'))
  E('viewStep').style.setProperty('--eye-clearance',clearance+'px')
 }
 const observer=new ResizeObserver(measure)
 columns.forEach(col=>observer.observe(col))
 observer.observe(frame)
 window.addEventListener('resize',measure)
 measure()
}
function resetSource(){
 el('audit').open=false;el('facts').textContent=''
 chosenCode='';activePattern=null;E('origin').selectedIndex=0;E('kind').selectedIndex=0
 E('emissionShape').selectedIndex=0;E('boost').checked=false
 E('darkness').checked=true;E('irisEdge').value='0';E('protect').value='12';E('fade').value='35';E('title').value=E('author').value=''
 el('hex').value='#3DDCC1';el('color').value='#3ddcc1'
 E('adjust').open=E('manualGlow').open=E('lookup').open=false
 E('fitMessage').textContent='';E('saveMaps').disabled=true
 E('drop').classList.toggle('over',false);centerArt()
 if(typeof resetFit==='function'){daylight=false;resetFit()}
 fresh()
}
let primaryFile=null
function clearCredits(){E('title').value=E('author').value=''}
function fresh(){
 clearCredits()
 primaryFile=null;E('resetManual').hidden=!loose()
 ++serial;choices=[];reset();resetFaces();el('input').value='';el('input').showName();el('variants').hidden=true
 E('archive').hidden=loose();E('loose').hidden=E('manual').hidden=E('applyPaths').hidden=!loose()
 if(loose()){
  bundle={meta:{},variant:'Individual textures',maps:[]}
  setupMode=true
  for(const [i,title] of ['Base','Normal','Mask'].entries())slot(title,'',i)
  say('report','Choose your face setup or add textures first.')
 }else if(compiling()){E('loose').hidden=false;E('applyPaths').hidden=true;say('report','Choose a Base or Multi above.')}
 else say('report','Choose a mod or one eye texture.')
 update()
}
E('origin').onchange=fresh
E('applyPaths').onclick=()=>{
 const selected=showPaths()
 slots.forEach(s=>{const i=s.role;s.path.value='chara/common/texture/eye/eye'+selected[4+i]+'_'+['base','norm','mask'][i]+'.tex'})
 el('confirm').checked=false;update()
}
E('material').onchange=async()=>{
 clearTemplate();clearSetup();resetFaces()
 const token=++serial,file=E('material').files[0]
 source=null;el('confirm').checked=false;E('target').hidden=el('audit').hidden=true
 E('preset').selectedIndex=0;E('gain').value=100
 update()
 if(!file){say('report','Material removed.');return}
 try{
  check(file.size<=65535,'Choose a raw iris .mtrl file.')
  const data=new Uint8Array(await file.arrayBuffer())
  if(token!==serial)return
  el('confirm').checked=false
  const parsed=parse(data),refs=[...new Set(parsed.refs.map(s=>s.toLowerCase()))]
  check(refs.length<=12,'Too many texture paths.')
  if(loose()){
   check(!slots.some(s=>s.busy),'Wait for the textures to finish loading and select the material again.')
   const index=ref=>roles.findIndex(re=>re.test(ref))
   const standard=refs.length===3&&roles.every(re=>refs.filter(ref=>re.test(ref)).length===1)
   if(standard&&slots.length===3&&slots.every(s=>s.role!==undefined)){
    for(const s of slots)assignPath(s,refs.find(ref=>index(ref)===s.role))
   }else{
    // Keep existing files only when each can be mapped unambiguously.
    const retained=new Map()
    for(const s of slots.filter(s=>s.bytes)){
     const matches=refs.filter(ref=>s.path.value===ref||s.role!==undefined&&index(ref)===s.role)
     check(matches.length===1&&!retained.has(matches[0]),'Clear unmatched texture files before switching to this material.')
     retained.set(matches[0],s)
    }
    slots=[];E('slots').replaceChildren()
    for(const ref of refs){
     const s=retained.get(ref)
     if(s){assignPath(s,ref);slots.push(s);E('slots').append(s.box)}
     else {slot(ref.split('/').pop(),'',standard?index(ref):undefined);assignPath(slots.at(-1),ref)}
    }
   }
   E('applyPaths').hidden=true
  }
  const m=/^mt_(c\d{4})(f\d{4})_iri_[a-z]\.mtrl$/.exec(file.name.toLowerCase())
  if(m)setFaces([m[1]+m[2]],null,true)
  attach(parsed,m?'chara/human/'+m[1]+'/obj/face/'+m[2]+'/material/'+m[0]:'',false)
  say('report','Check the material path and the texture assignments.')
 }catch(e){say('report',e.message,true)}
 update()
}
let activePattern=null
E('pattern').onchange=()=>loadFace(true)
el('face').onchange=()=>loadFace(false)
async function loadFace(keepPattern){
 const prior=activePattern
 const token=++serial;reset();E('manual').hidden=true
 const choice=choices[Number(el('face').value)]
 if(!choice||el('face').value===''){say('report','Choose an eye style for this face.');return}
 busy=true;update()
 try{
  const data=await choice.load()
  if(token!==serial)return
  if(choice.bundle){
   const parsed=parse(data.bytes),group=choice.patterns(parsed.refs)
   let pick
   if(group){
    const menu=E('pattern')
    const index=prior?.id===group.id?(menu.value===''?-1:Number(menu.value)):group.preferred
    menu.replaceChildren(new Option('Choose a pattern…',''),...group.options.map((o,i)=>new Option(o.Name||'Option '+(i+1),String(i))))
    E('patternRow').hidden=false;E('patternLabel').textContent=group.name
    activePattern=group
    menu.value=Number.isInteger(index)&&group.options[index]?String(index):''
    if(!menu.value){say('report','Select a texture pattern.');return}
    pick={id:group.id,index:Number(menu.value)}
   }
   const pack=await choice.bundle(parsed.refs,pick)
   if(pick)pack.variant+=' · '+group.options[pick.index].Name
   if(token!==serial)return
   if(choice.night!==undefined){
    defaultNight=choice.night
    pack.variant='All night presets'
   }
   bundle=pack;attach(parsed,data.path,true)
   if(choice.night===3&&choice.referenceBoost)E("boost").checked=true
  }else{bundle=data;bundle.originalMaps=data.maps;setupMode=true;resetFaces();E('manual').hidden=false}
  say('report','Ready · '+bundle.meta.Name+' · '+bundle.maps.length+' textures · '+bundle.meta.Author)
 }catch(e){if(token===serial)say('report',e.message,true)}
 finally{if(token===serial){busy=false;update()}}
}
const nightNames=['A - Reference','B - Soft','C - Strong','D - Fixed']
let defaultNight=0
// A four-preset XL group is one artwork choice. Never merge different texture
// mappings or materials with differences beyond the night control constants.
async function eyeChoices(rows){
 if(!rows.faces.length)return rows.sets
 const groups=new Map()
 for(const face of rows.faces){
  const key=JSON.stringify([face.group,face.path])
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(face)
 }
 const result=[]
 for(const group of groups.values()){
  const ordered=nightNames.map(name=>group.find(f=>f.variant===name))
  if(group.length===4&&ordered.every(f=>f?.single&&f.materialOnly)){
   try{
    let baseline,referenceBoost=false
    for(const f of ordered){
     const bytes=(await f.load()).bytes.slice(),parsed=parse(bytes)
     if(f===ordered[0])referenceBoost=parsed.values[0]===0&&parsed.values[2]===Math.fround(.025)&&[3100,3108,3116].includes(parsed.values[1]*4096)
     for(const id of ids){
      const start=parsed.fields.get(id).pos
      bytes.fill(0,start,start+4)
     }
     if(baseline)check(bytes.length===baseline.length&&bytes.every((v,i)=>v===baseline[i]))
     baseline=bytes
    }
    const index=Math.max(0,ordered.findIndex(f=>f.preferred))
    result.push({...ordered[index],night:index,referenceBoost,label:Texture.faceId(ordered[index].path)})
    continue
   }catch{ /* Keep distinct choices when artwork equivalence is uncertain. */ }
  }
  result.push(...group)
 }
 return result
}
E('fill').onclick=async()=>{
 const current=donor,token=serial
 if(!current||busy||!source)return
 const targets=slots.filter(s=>s.role!==1&&!s.bytes&&!s.error)
 if(!targets.length){E('fillNote').textContent='No empty slots. Clear a map before replacing it.';return}
 E('fillNote').textContent='Reading missing maps…';el('confirm').checked=false
 try{
  const pack=await current.bundle(source.refs)
  if(token!==serial||current!==donor)return
  const add=targets.filter(s=>!s.busy&&!s.bytes&&!s.error).map(s=>{
   const map=pack.maps.find(([path])=>path.toLowerCase()===s.path.value.trim().toLowerCase())
   check(map,'Check the target path for '+s.title+'.');return [s,map[1]]
  })
  check(slots.reduce((n,s)=>n+(s.bytes?.length||0),0)+add.reduce((n,a)=>n+a[1].length,0)<=192*1024**2,'Texture set exceeds 192 MiB.')
  for(const [s,bytes] of add)s.put(bytes,'From setup · '+s.title,true)
  say('report','Check the three map assignments before export.');E('fillNote').textContent='From setup · '+add.map(([s])=>s.title).join(', ')+'. Check the paths before exporting.'
  el('confirm').checked=false;update()
 }catch(e){if(token===serial&&current===donor)E('fillNote').textContent=e.message}
}
E('quickRole').onchange=async()=>{
 const next=slots[E('quickRole').selectedIndex]
 if(!quickSlot||!quickFile||quickSlot===next)return
 if(!next||next.bytes||next.busy||next.error){
  E('quickRole').selectedIndex=slots.indexOf(quickSlot);say('report','Clear the destination slot first.',true);return
 }
 const file=quickFile;quickSlot.removeMap();quickFile=file;quickSlot=next;E('quick').hidden=false
 return next.load(file)
}
// Independent map synthesis. No original game files are bundled.
let art=null,second=null,generated=null,artError='',auxTicket=0
const compiling=()=>E('origin').selectedIndex===2
const namedNormal=name=>/(?:^|[ ._-])(?:normals?|norm|n|nrm|normal[ _-]?map)(?:[ _.-]*(?:map|dx|gl|[0-9]+|[1248]k|\([0-9]+\)))*\.[^.]+$/i.test(name)
function skipped(){E('skipNote').textContent='Normal skipped. Eye Studio generates it from your Base or Mask.'}
const mapNames=['Base','Legacy Multi','Dawntrail Mask','Normal']
const limit=x=>Math.max(0,Math.min(1,x))
function detectMap(tex,name){
 const {bytes:b,w,offset:o}=tex
 let vector=0,blue=0,flat=0,n=0,lo=255,hi=0,white=0
 for(let y=0;y<w;y+=Math.max(1,w>>6))for(let x=0;x<w;x+=Math.max(1,w>>6)){
  const k=o+4*(y*w+x),r=b[k+2],g=b[k+1],v=b[k]
  const len=(r-128)**2+(g-128)**2+(v-128)**2
  vector+=+(v>=150&&len>13900&&len<18600)
  blue+=+(v>239);flat+=+(Math.abs(r-128)<24&&Math.abs(g-128)<24)
  lo=Math.min(lo,r);hi=Math.max(hi,r);n++
  if((x<w*.12||x>w*.88)&&(y<w*.12||y>w*.88)&&Math.min(r,g,v)>95&&Math.max(r,g,v)-Math.min(r,g,v)<65)white++
 }
 const s=name.replace(/\.[^.]+$/,'')
 const kind=namedNormal(name)?3:/(?:^|[_ .-])(base|diffuse|diff|d)$/i.test(s)?0:/_iri_s$/i.test(s)?1:/(?:^|[_ .-])(mask|m)$/i.test(s)?2:/(?:^|[_ .-])multi$/i.test(s)?1:vector/n>.92&&flat/n>.23||vector/n>.72&&flat/n>.55||blue/n>.9&&flat/n>.85?3:blue/n>.90&&hi-lo>40||/(multi|_s$)/i.test(s)?1:0
 return {kind,full:kind===2||kind===0&&white>n*.023}
}
// Write a standard three-sampler iris material from field descriptions.
function irisMaterial(refs){
 const strings=[...refs,'map1','colorSet1','iris.shpk'],text=new TextEncoder().encode(strings.join('\0')+'\0')
 const len=(text.length+3)&~3,head=36+len+4
 const params=[
 [0x59bda0b1,0.2],
 [0x2c2a34dd,1,1,1],
 [0xcb0338dc,1,1,1],
 [0x11c90091,1,1,1],
 [0x38a64362,0.055,0.36,0.285],
 [0xb5545fbb,0],
 [0x7daba471,0],
 [0x1a60f60e,0,0],
 [0x074953e9,2],
 [0xd925ff32,8.6],
 [0xb7fa33e2,-180.5],
 [0x12c6ac9f,1],
 [0x800ee35f,7.4],
 [0x1f264897,12.4],
 [0xf490f76e,-2.7],
 [0x39551220,0.5],
 [0x623cc4fe,0,0,0],
 [0x8870c938,0],
 [0x5351646e,-3.6],
 [0x29ac0223,0],
 [0x50e36d56,1,1,1],
 [0x66c93d3e,1.9],
 [0x29253809,0],
 [0xd07a6a65,0],
 [0xd96faf7a,0],
 [0xe18398ae,9.558,-4.026],
 [0x58de06e2,0.486,0.09,0],
 [0x7801e004,1],
 [0x3cce9e4c,0],
 [0x07c3efe6,0,0],
 [0x8ea14846,0.7509766],
 [0x7918d232,0.025],
 [0xc4647f37,0.01],
 [0x3632401a,0.9],
 [0x37dea328,-0.7],
 [0x6421dd30,2.4],
 [0x2e60b071,16,13.4],
 [0xd26ff0ae,0],
 [0x00a680bc,0],
 [0x759036ee,0],
 [0xd62bf368,0]]
 const size=params.reduce((a,r)=>a+4*(r.length-1),0),base=head+20+8*params.length+36
 const bytes=new Uint8Array(base+size),d=new DataView(bytes.buffer)
 const u=(p,v)=>d.setUint16(p,v,true),v=(p,x)=>d.setUint32(p,x,true)
 v(0,0x1030000);u(4,bytes.length);u(8,len);bytes.set([3,1,1,4],12)
 let pos=0
 strings.forEach((s,i)=>{u(i===5?10:16+4*i,pos);pos+=s.length+1})
 bytes.set(text,36);u(head,size);u(head+2,1);u(head+4,params.length);u(head+6,3);v(head+8,13)
 v(head+12,0x63030c80);v(head+16,0xefdea8f6)
 let off=0
 params.forEach(([id,...a],i)=>{const q=head+20+i*8;v(q,id);u(q+4,off);u(q+6,4*a.length)
  for(const f of a){d.setFloat32(base+off,f,true);off+=4}})
 ;[0x115306be,0x0c5ec1f1,0x8a4e82b6].forEach((id,i)=>{const p=base-36+i*12;v(p,id);v(p+4,0xf8340);v(p+8,i)})
 return parse(bytes)
}
function normalAt(h,k,w,i,j,depth,N,out){
 const radius=.21875,x=((i+.5)/w-.5)/radius,y=((j+.5)/w-.5)/radius
  const a=limit((.99-Math.sqrt(x*x+y*y))*24)*depth
  const p=a*((h(i?k-4:k)-h(i+1<w?k+4:k))*1.5-x*.72)
  const q=a*((h(j?k-w*4:k)-h(j+1<w?k+w*4:k))*1.5-y*.72)
  const m=127/Math.sqrt(1+p*p+q*q)
 N[out]=128+p*m;N[out+1]=128+q*m;N[out+2]=128+m
}
function buildNormal(B,N,w,depth){
 const h=k=>(B[k]*.3+B[k+1]*.6+B[k+2]*.1)/255
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  const k=4*(j*w+i)
  normalAt(h,k,w,i,j,depth,N,k)
 }
}
function syncManualNormal(){
 const normal=slots.find(s=>s.role===1)
 if(!normal)return
 const base=slots.find(s=>s.role===0)?.bytes
 if(normal.from===base)return
 normal.error=''
 normal.from=base;normal.bytes=null
 if(!base){normal.put(null,'');return}
 try{
  const {w,offset}=Texture.tex(base),N=new Uint8ClampedArray(w*w*4)
  const B=base.slice(offset,offset+w*w*4)
  for(let i=0;i<B.length;i+=4){const r=B[i];B[i]=B[i+2];B[i+2]=r;N[i+3]=255}
  buildNormal(B,N,w,.35)
  normal.put(Texture.encode(w,w,N),'Generated from Base')
 }catch{normal.error='Use an uncompressed BGRA8 Base to generate the Normal.'}
}
function synthesize(inputs){
 const base=inputs[0],old=inputs[1],mask=inputs[2],full=E('layout').selectedIndex===1
 check(base||old||mask,'Choose a Base or Multi.')
 const w=Math.min(2048,Math.max(512,...inputs.map(t=>t?.w||0)))
 const rgba=()=>new Uint8ClampedArray(w*w*4),B=rgba(),M=rgba(),N=rgba()
 const zoom=+E('zoom').value/100,dx=+E('dx').value/100,dy=+E('dy').value/100,depth=+E('depth').value/100
 const channel=[2,1,0,3][E('detail').selectedIndex]
 function sample(t,u,v,c){
  const n=t.w,x=limit(u)* (n-1),y=limit(v)*(n-1),a=x|0,b=y|0,fx=x-a,fy=y-b
  const p=t.offset+(b*n+a)*4+c,r=a===n-1?0:4,s=b===n-1?0:n*4,z=t.bytes
  return (z[p]*(1-fx)+z[p+r]*fx)*(1-fy)+(z[p+s]*(1-fx)+z[p+s+r]*fx)*fy
 }
 const radius=.21875
 let maxSignal=0
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  const x=(i+.5)/w-.5,y=(j+.5)/w-.5,d=Math.sqrt(x*x+y*y)/radius,a=limit((1-d)*36)
  const u=(x/radius*.5-dx)/zoom,v=(y/radius*.5-dy)/zoom
  const U=.5+u,V=.5+v,F=.5+u*radius*2,G=.5+v*radius*2
  const k=4*(j*w+i),outside=195-35*Math.min(1,4*(x*x+y*y))
  const signal=old?sample(old,U,V,channel):mask?sample(mask,F,G,channel):0
  if(a)maxSignal=Math.max(maxSignal,signal)
  for(let c=0;c<3;c++){
   const scl=base&&full?sample(base,x+.5,y+.5,2-c):outside+[9,1,-5][c]
   const value=base?sample(base,full?F:U,full?G:V,2-c):signal
   B[k+c]=scl*(1-a)+value*a
  }
  const bright=Math.max(B[k],B[k+1],B[k+2])
  M[k]=(old?signal:mask?sample(mask,F,G,2):bright)*a
  M[k+1]=mask?sample(mask,F,G,1):66+(old?a*(sample(old,U,V,1)-128)*.2:0)
  M[k+2]=mask?sample(mask,F,G,0)*a:base?0:255*a
  B[k+3]=N[k+3]=M[k+3]=255
 }
 buildNormal(B,N,w,depth)
 const maps=[Texture.encode(w,w,B),Texture.encode(w,w,N),Texture.encode(w,w,M)]
 return {maps,w,signal:maxSignal,depth}
}
function targetArt(){
 if(!generated||!compiling())return
 const code=faceCode(currentRow),path='chara/human/'+code.slice(0,5)+'/obj/face/'+code.slice(5)+'/material/mt_'+code+'_iri_a.mtrl'
 const refs=['base','norm','mask'].map((s,i)=>plain()?'chara/common/texture/eye/eye'+currentRow[i+4]+'_'+s+'.tex':'chara/xelaluminis/texture/'+code+'_'+s+'.tex')
 source=irisMaterial(refs);el('path').value=path;el('path').readOnly=true
 bundle.maps=refs.map((s,i)=>[s,generated.maps[i]])
 el('facts').textContent=[path,'iris.shpk',...refs].join('\n')
 E('destination').textContent=plain()?'Shared texture paths can affect other faces.':currentRow.slice(0,3).join(' · ')+' · Face '+currentRow[3]+' · '+code
 E('faceNote').textContent='Choose the target character. Changing the face updates the exported material.'
}
function rebuild(){
 if(!compiling()||!art)return
 E('fitMessage').textContent=E('destination').textContent=''
 el('confirm').checked=false;generated=null;source=null;bundle.maps=[];artError=''
 const type=E('typeIn').selectedIndex,other=E('secondType').selectedIndex
 const inputs=[null,null,null,null];inputs[type]=art
 E('secondOptions').hidden=E('removeSecond').hidden=!second
 if(second)inputs[other]=second
 E('detailRow').hidden=!(inputs[1]||inputs[2]&&!inputs[0]);E('layoutRow').hidden=!inputs[0]
 E('saveMaps').disabled=true;E('generated').textContent=''
 for(const key of ['zoom','dx','dy','depth'])E(key+'V').textContent=E(key).value+'%'
 try{
  check(!second||type!==other&&!(inputs[1]&&inputs[2]),'Choose one Base and one Multi, or remove the duplicate map.')
  generated=synthesize(inputs);targetArt()
  E('generated').textContent='Base · '+(inputs[0]?'mapped':'generated')+' / Normal · generated / Mask · '+(inputs[2]?'mapped':'generated')+' · '+generated.w+' px'
  E('mapNote').textContent=inputs[1]||inputs[2]?generated.signal<5?'Selected channel is empty. Try a different artwork channel.':'Packed data detected. Missing colors and relief are estimated. Check the artwork channel.':'A Normal and glow mask are estimated from brightness. Check the iris layout.'
  E('saveMaps').disabled=false;say('report','Three maps ready. Check the preview and target face.')
 }catch(e){artError=e.message;E('mapNote').textContent=artError;say('report',artError,true)}
 update()
}
function centerArt(){for(const [k,v] of Object.entries({zoom:100,dx:0,dy:0,depth:35}))E(k).value=String(v)}
E('singleMode').onclick=()=>{const s=slots.find(s=>s.localFile&&s.bytes);if(s)compileFile(s.localFile)}
E('centerArt').onclick=()=>{centerArt();rebuild();E('fitMessage').textContent=''}
E('autoArt').onclick=()=>{
 if(!art)return
 const kind=E('typeIn').selectedIndex,other=E('secondType').selectedIndex
 const base=kind===0?art:second&&other===0?second:null
 const file=base||art,full=base?E('layout').selectedIndex===1:kind===2
 const pixels=new Uint8Array(384*384*4)
 for(let y=0;y<384;y++)for(let x=0;x<384;x++){
  const k=file.offset+4*(Math.floor(y*file.w/384)*file.w+Math.floor(x*file.w/384))
  for(let c=0;c<3;c++)pixels[(y*384+x)*4+c]=file.bytes[k+(base?c:[2,1,0,3][E('detail').selectedIndex])]
 }
 const fit=fitIris(pixels),radius=full?78.75:180
 if(!fit||fit.r<radius*.62||fit.r>radius*1.6){
  E('fitMessage').textContent='No clear outer edge. Use the scale and offset sliders.';return
 }
 E('zoom').value=String(Math.round(100*radius/fit.r))
 E('dx').value=String(Math.round(-50*fit.x/fit.r));E('dy').value=String(Math.round(-50*fit.y/fit.r))
 rebuild();E('fitMessage').textContent='Aligned to the estimated edge. Check the result before export.'
}
for(const k of ['zoom','dx','dy','depth']){E(k).oninput=()=>E(k+'V').textContent=E(k).value+'%';E(k).onchange=rebuild}
E('depth').oninput=()=>{
 E('depthV').textContent=E('depth').value+'%'
 if(!compiling()||!generated)return
 if(+E("depth").value/100===generated.depth){update();return}
 el('confirm').checked=false;el('export').disabled=E('saveMaps').disabled=true
 if(typeof window!=='undefined'&&!E('composite').hidden){originalView=false;renderEye(plain(),adaptivePlan,generated.maps[0],true)}
}
for(const k of ['typeIn','detail','layout','secondType'])E(k).onchange=rebuild
E('secondMap').onchange=()=>addSecond(E('secondMap').files[0])
async function addSecond(f,ready){
 if(!f)return
 const t=++auxTicket
 el('confirm').checked=false;E('skipNote').textContent=''
 if(namedNormal(f.name)){busy=false;E('secondMap').value='';skipped();update();return}
 busy=true;update()
 try{
  const data=ready||await Texture.decode(f)
  if(t!==auxTicket)return
  const guess=detectMap(data,f.name)
  if(guess.kind===3){E('secondMap').value='';skipped();return}
  second=data;E('secondLabel').textContent='Second map · '+f.name;E('secondType').selectedIndex=guess.kind
  if(!guess.kind)E('layout').selectedIndex=+guess.full
  rebuild()
 }catch(e){if(t===auxTicket){E('secondMap').value='';say('report',e.message+(second?' Kept the previous second map.':''),true)}}
 finally{if(t===auxTicket){busy=false;update()}}
}
E('removeSecond').onclick=()=>{++auxTicket;busy=false;second=null;E('secondLabel').textContent='Add another map (optional)';E('secondMap').value='';rebuild()}
E('saveMaps').onclick=()=>{if(generated&&!E('saveMaps').disabled)download((adaptivePlan?adaptivePlan.apply():bundle.maps).map(([k,b])=>[k.split('/').pop(),b]),'Xela-Eye-Maps.zip')}
async function compileFile(file,ready){
 E('origin').selectedIndex=2;fresh();primaryFile=file;el('input').showName(file);E('fitMessage').textContent=''
 const t=++serial;busy=true;update()
 try{
  const data=ready||await Texture.decode(file)
  if(t!==serial)return
  const guess=detectMap(data,file.name)
  if(guess.kind===3){skipped();return}
  art=data;E('artPanel').hidden=false;E('adjust').open=true;E('compiler').hidden=false;E('detected').textContent=file.name+' · '+data.w+' px'
  E('typeIn').selectedIndex=guess.kind;E('layout').selectedIndex=+guess.full;E('detail').selectedIndex=0
  E('title').value=file.name.replace(/\.[^.]+$/,'').slice(0,90);E('author').value=''
  const code=file.name.match(/c\d{4}f\d{4}/i)?.[0].toLowerCase()
  if(code&&byCode.has(code))chosenCode=code
  setFaces([],()=>{targetArt();el('confirm').checked=false;update()},true)
  bundle={meta:{},maps:[],variant:'Eye Studio · generated maps'}
  centerArt();rebuild()
 }catch(e){if(t===serial)say('report',e.message,true)}
 finally{if(t===serial){busy=false;update()}}
}

async function readPack(file){
 if(file&&/\.(png|tex|dds)$/i.test(file.name))return compileFile(file)
 if(compiling()){E('origin').selectedIndex=0;fresh()}
 clearCredits()
 primaryFile=file;el('input').showName(file)
 activePattern=null
 const token=++serial;reset();resetFaces();choices=[];el('variants').hidden=E('manual').hidden=true
 busy=true;update()
 try{
  check(file&&/\.(pmp|ttmp2?)$/i.test(file.name)&&file.size<=256*1024**2,'Choose a PMP, TTMP or TTMP2 up to 256 MiB.')
  const rows=await Texture.inspect(new Uint8Array(await file.arrayBuffer()),"auto",file.name)
  if(token!==serial)return
  const list=await eyeChoices(rows)
  if(token!==serial)return
  E('title').value=rows.exportName||file.name.replace(/\.pmp$|\.ttmp2?$/i,'')
  E('author').value=/^unknown creator$/i.test(rows.exportAuthor)?'':rows.exportAuthor
  await filterFaces(list,false)
 }catch(e){if(token===serial)say('report',e.message,true)}
 finally{if(token===serial){busy=false;update()}}
}
async function chooseFiles(list){
 const files=Array.from(list||[])
 if(!files.length)return
 el('confirm').checked=false
 E('skipNote').textContent=''
 const reject=message=>{
  el('input').value='';el('input').showName(primaryFile)
  say('report',message+(primaryFile&&bundle?.maps.length?' Kept the previous source.':''),true)
  update()
 }
 if(files.length===1&&!/\.(dds|tex|png)$/i.test(files[0].name)&&!namedNormal(files[0].name))return readPack(files[0])
 const accepted=files.filter(f=>!namedNormal(f.name))
 if(accepted.length>3||accepted.some(f=>! /\.(dds|tex|png)$/i.test(f.name))){
  reject('Choose one archive or a Base and Mask.');return
 }
 const ticket=++serial
 ++auxTicket;busy=true;update()
 const keep=[]
 try{
  for(const file of accepted){
   const data=await Texture.decode(file)
   if(ticket!==serial)return
   if(detectMap(data,file.name).kind!==3)keep.push([file,data])
  }
  if(!keep.length){el('input').value='';el('input').showName(primaryFile);skipped();return}
  if(keep.length>2){reject('Choose at most one Base and one Mask.');return}
  const pending=compileFile(...keep[0]),request=serial
  await pending
  if(request!==serial||!art)return
  if(keep.length===2)await addSecond(...keep[1])
  if(request===serial&&files.length>keep.length)skipped()
 }catch(e){if(ticket===serial)reject(e.message)}
 finally{if(ticket===serial){busy=false;update()}}
}
el('input').onchange=()=>chooseFiles(el('input').files)
E('drop').ondragover=e=>{e.preventDefault();E('drop').classList.add('over')}
E('drop').ondragleave=()=>E('drop').classList.remove('over')
E('drop').ondrop=e=>{e.preventDefault();E('drop').ondragleave();el('input').value='';el('input').showName(e.dataTransfer.files[0]);return chooseFiles(e.dataTransfer.files)}
for(const k of ['path98','title','author','kind'])E(k).oninput=()=>{el('confirm').checked=false;if(compiling()&&k==='kind')targetArt();update()}
for(const k of ['preset','confirm98'])E(k).onchange=update
E('darkness').onchange=E('boost').onchange=E('emissionShape').onchange=()=>{el('confirm').checked=false;update()}
E('irisEdge').oninput=E('protect').oninput=E('fade').oninput=E('showMask').onchange=update
E('gain').oninput=update
for(const k of ['rad','soft'])E(k).oninput=()=>{fitStatus('');update()}
E('light').onclick=()=>{daylight=!daylight;update()}
el('color').oninput=()=>{el('hex').value=el('color').value.toUpperCase();update()}
el('hex').oninput=()=>{if(/^#[a-f0-9]{6}$/i.test(el('hex').value))el('color').value=el('hex').value;update()}
el('export').onclick=()=>{
 update();if(el('export').disabled)return
 const tag=path().split('/').pop().slice(0,-5)
 const {meta:original,variant}=bundle
 const maps=adaptivePlan?adaptivePlan.apply():plain()&&bundle.originalMaps?bundle.originalMaps:bundle.maps
 const title=E('title').value.trim(),author=E('author').value.trim()
 const label=(original.Name||title)+(original.Author&&original.Author!==author?' by '+original.Author:'')+' · '+variant
 const mapping={},entries=[]
 maps.forEach(([target,bytes],i)=>{
  const dest='textures/eye'+i+'.tex'
  mapping[target]=dest;entries.push([dest,bytes])
 })
 const info={FileVersion:3,Name:convertedName(title),Author:author,
  Website:typeof original.Website==='string'?original.Website:'',Version:'1.3.0',ModTags:[],
  Description:'Private Eye Studio conversion of '+label+' ('+(original.Version||'unknown version')+'). Material '+tag+'. Emission shape '+modes[shape()]+'. Night boost '+(boosted()?'on':'off')+'. Requires Luminis Core '+required()+'. Disable the original and other overlays. Follow the original permissions.\n\nOriginal description\n'+(original.Description||'')}
 if(adaptivePlan&&E('darkness').checked)info.Description+='\nAdaptive darkness enabled.'
 if(adaptivePlan)info.Description+='\nAdaptive Mask baked into Multi. Dark protection '+E('protect').value+'%, softness '+E('fade').value+'%.'
 if(scl())info.Description+='\nSclera '+E('sColor').value+' · '+E('sGain').value+'% · edge '+E('sSoft').value+' · night '+(E('sNight').checked?'on':'off')+'.'
 if(templateCredit)info.Description+='\n\nFace setup from '+templateCredit
 if(plain()){
  info.Name=textureName(title)
  info.Description='Textures only · '+label+'\n'+(original.Description||'')
  entries.push(json('meta',info),json('default_mod',payload('',mapping)))
  download(entries,eyeFilename(info.Name));say('out','Textures exported.');return
 }
 entries.push(json('meta',info),json('default_mod',payload('',mapping)))
 const Options=nightNames.map((label,i)=>{
  const bytes=source.bytes.slice(),d=new DataView(bytes.buffer)
  ids.forEach((id,j)=>d.setFloat32(source.fields.get(id).pos,[0,(rates[i]+(shape()===3?0:shape()*8)+(boosted()&&i!==3?24:0)+(scl()?64:0))/4096,scl()?packEyes():.025][j],true))
  if(preset()===1)for(let j=0;j<3;j++)d.setFloat32(source.fields.get(0x2c2a34dd).pos+4*j,1,true)
  if(E('mute').checked||preset()||Number(E('gain').value)!==100)color()?.forEach((v,j)=>d.setFloat32(source.fields.get(tint).pos+4*j,v,true))
  const name='materials/'+label[0]+'.mtrl';entries.push([name,bytes])
  return payload(label,{[path()]:name})
 })
 entries.push(json('group_001_night',{Name:'Night strength',Type:'Single',Version:0,Priority:0,DefaultSettings:defaultNight,Description:scl()?'A–C control enabled night effects for both regions. D stays fixed.':boosted()?'Night boost on for A, B and C. D stays fixed.':'D disables extra boost.',Options}))
 download(entries,eyeFilename(info.Name));say('out','Converted eyes exported. Enable with Core and disable the original and old overlays.')
}
E('copyCore').onclick=async()=>{
 const field=E('corePath'),note=E('copyNote')
 try{
  await navigator.clipboard.writeText(field.value)
  note.textContent='Copied!'
 }catch{
  field.focus();field.select()
  note.textContent='Path selected. Press Ctrl+C to copy.'
 }
}
let ticket=0,core
el('shader').onchange=async()=>{
 const t=++ticket;core=null;el('build').disabled=true
 try{
  const file=el('shader').files[0]
  check(file,'Select a clean DX11 iris.shpk.')
  check(file.size===5780003,`Unsupported shader size (${file.size} bytes). Export the original DX11 iris.shpk from the current game. If it still fails, leave Core disabled and check for an update.`)
  say('status','Verifying source and building Core…')
  const result=await Studio.core(new Uint8Array(await file.arrayBuffer()))
  if(t!==ticket)return
  core=result;el('build').disabled=false;say('status','Shader file verified · Core v1.2.0 is ready. This checks only the selected file. Evercold support is unconfirmed.')
 }catch(e){if(t===ticket)say('status',e.message,true)}
}
el('build').onclick=()=>{
 if(core)download([meta('Core','Dawntrail iris and sclera shader. Use with converted eyes. Disable competing iris shaders. Before Evercold, disable this Core and converted eyes until compatibility is confirmed.'),json('default_mod',payload('',{'shader/sm5/shpk/iris.shpk':'shaders/Adaptive.shpk'})),['shaders/Adaptive.shpk',core]],'Xela-Luminis-Core-v1.2.0.pmp')
}
let originalView=false,textureView=false,logoPixels,outerMap,innerMap,radiusMap
const press=(id,on)=>E(id).setAttribute('aria-pressed',String(!!on))
const clip=x=>Math.min(1,Math.max(0,x))
// Light the surface in neutral space so a blue logo cannot tint white light.
function lightSclera(z,k,coverage,strength,sc){
 if(coverage<=0||strength<=0)return
 const gray=.2126*z[k]+.7152*z[k+1]+.0722*z[k+2]
 const mix=Math.min(1,strength*5),brightness=Math.min(1,Math.sqrt(strength)*1.14)
 for(let n=0;n<3;n++){
  const lit=gray*(1-brightness)+sc[n]*brightness
  z[k+n]+=(lit-z[k+n])*mix*coverage
 }
}
function textureSclera(fit,edge,strength,sc){
 if(!strength)return
 const ctx=E('eye').getContext('2d')
 const side=bitmap?360:280,x0=360-side/2,y0=180-side/2
 const frame=ctx.getImageData(x0,y0,side,side)
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const d=Math.hypot(x+.5-side/2-fit.x,y+.5-side/2-fit.y)/fit.r
  lightSclera(frame.data,4*(y*side+x),clip((d-1)*(20-5*edge)),strength,sc)
 }
 ctx.putImageData(frame,x0,y0)
}
// The logo and pupil use a uniform scale. Fit just the outer iris artwork
// to a circle, leaving the eyelids and the rest of the emblem in place.
const irisX=600,irisY=269,irisR=171,sampleR=irisR*.95
const irisBox=[irisX-irisR,irisY-irisR,irisR*2,irisR*2]
function prepareEmblem(pixels,w){
 const src=pixels.slice(),edges=new Float32Array(720)
 for(let n=0;n<720;n++){
  const angle=n*Math.PI/360
  let r=166
  for(;r<194;r++){
   const x=Math.floor(irisX+r*Math.cos(angle)),y=Math.floor(irisY+r*Math.sin(angle))
   if(src[4*(y*w+x)+1]<31)break
  }
  edges[n]=r
 }
 for(let y=irisY-196;y<irisY+196;y++)for(let x=irisX-196;x<irisX+196;x++){
  const dx=x+.5-irisX,dy=y+.5-irisY,r=Math.hypot(dx,dy)
  const a=(Math.atan2(dy,dx)*360/Math.PI+720)%720,i=Math.floor(a)
  const edge=edges[i]+(edges[(i+1)%720]-edges[i])*(a-i)
  if(r>edge+1)continue
  const k=4*(y*w+x)
  if(r>sampleR+.5)continue
  const t=clip((r-134)/(sampleR-134))
  const factor=1/.95+(edge/sampleR-1/.95)*t*t*(3-2*t)
  const u=irisX+dx*factor-.5,v=irisY+dy*factor-.5
  const p=4*(Math.floor(v)*w+Math.floor(u)),fx=u%1,fy=v%1
  for(let c=0;c<3;c++){
   const q=p+c,b=q+4*w
   pixels[k+c]=(src[q]*(1-fx)+src[q+4]*fx)*(1-fy)+(src[b]*(1-fx)+src[b+4]*fx)*fy
  }
 }
}
// Cubic Bézier eyelids, mirrored about the iris. Cache their subpixel
// coverage once. Sclera shading never depends on the source logo's colors.
function curveY(x,x0,y0,x1,y1,x2,y2,x3,y3){
 const cubic=(a,b,c,d,t)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3
 let lo=0,hi=1
 for(let i=0;i<17;i++){
  const t=(lo+hi)/2
  if(cubic(x0,x1,x2,x3,t)<x)lo=t
  else hi=t
 }
 return cubic(y0,y1,y2,y3,(lo+hi)/2)
}
const smooth01=t=>{t=clip(t);return t*t*(3-2*t)}
function vectorFrame(w,h){
 const z=logoPixels
 for(let x=0;x<w;x++){
  const u=Math.abs(x+.5-irisX)
  if(u>=466){for(let j=x;j<w*h;j+=w)z[j*4+3]=0;continue}
  const top=curveY(u,0,39,219,39,332,275,466,275)
  const bottom=curveY(u,0,468,238,468,332,275,466,275)
  const upper=curveY(u,0,94,175,94,376,275,444,275)
  const lower=curveY(u,0,445,186,445,363,275,444,275)
  const upperLine=curveY(u,30,74,170,79,242,154,318,200)
  const lowerLine=curveY(u,93,435,175,425,238,385,318,337)
  const wing=curveY(u,315,197,365,235,405,273,466,275)
  const stroke=(distance,width)=>clip(width/2+.6-Math.abs(distance))
  for(let y=0;y<h;y++){
   const j=y*w+x,k=j*4,v=y+.5,r=Math.hypot(u,v-irisY)
   const d=radiusMap[j]=r*320/sampleR
   const iris=clip(sampleR+.5-r)
   if(iris===1){
    innerMap[j]=clip((z[k+1]-z[k])/65)*clip((z[k+1]-16)/60)*clip((320-d)/8)
    continue
   }
   const alpha=clip(Math.min(v-top,bottom-v)+.5)
   if(!alpha){z[k+3]=0;continue}
   const edge=Math.min(v-upper,lower-v)
   const area=u<444?clip(edge/1.3+.5):0
   const hi=Math.max(
    u>=30&&u<318?stroke(v-upperLine,12*Math.sin(Math.PI*(u-30)/288)**1.3):0,
    u>=93&&u<318?stroke(v-lowerLine,9*Math.sin(Math.PI*(u-93)/225)**1.3):0,
    u>=315?stroke(v-wing,9*Math.sin(Math.PI*(u-315)/151)**1.3):0)
   const rim=.28+.72*smooth01((-edge-3)/26)
   const shade=smooth01(edge/30)*(.93+.07*Math.cos((v-270)/95))
   const ink=[0,45*rim,49*rim],mint=[140,255,217],navy=[2,10,33+24*shade]
   for(let c=0;c<3;c++){
    const line=ink[c]+(mint[c]-ink[c])*hi
    z[k+c]=iris*z[k+c]+(1-iris)*(line+(navy[c]-line)*area)
   }
   z[k+3]=255*alpha
   outerMap[j]=(1-iris)*area*(.78+.22*shade)
  }
 }
}
function renderEye(raw,plan,normal,drag=false){
 const c=E('composite'),ctx=c.getContext('2d'),img=E('emblem'),show=shape()===3&&E('showMask').checked&&!raw
 E('strength').selectedIndex=defaultNight
 E('sPanel').disabled=E('strength').disabled=raw
 E('sValue').textContent=E('sGain').value+'%'
 E('sEdge').textContent=['Sharp','Fine','Soft','Feathered'][+E('sSoft').value]
 const outer=unpackEyes([0,3140/4096,packEyes()])
 for(const [id,col] of [['iPalette',preset()===2?el('color').value:''],['sPalette',scl()?E('sColor').value:'']]){
  for(const btn of E(id).children||[])btn.setAttribute('aria-pressed',String(btn.swatch===col.toLowerCase()))
 }
 E('sHelp').textContent=raw?'Textures only skips both regions.':scl()?'Export color '+outer.hex.toUpperCase()+' · 32 levels per channel. Fixed skips the night boost.':'Enable sclera glow to preview and export these settings.'
 const tex=textureView||show||raw&&!compiling()&&!normal
 if(tex)originalView=false
 press('compare',originalView);E('compare').disabled=tex;E('compare').textContent=originalView?'Edited':'Original'
 E('pair').disabled=raw
 E('combined').disabled=raw&&!compiling()&&!normal
 c.hidden=tex;E('eye').hidden=!tex;press('combined',!tex);press('textureView',tex)
 E('align').hidden=E('resetFit').hidden=false
 E('manualGlow').hidden=!bitmap
 E('soft').parentElement&&(E('soft').parentElement.hidden=!!plan||shape()===3)
 const fit=bitmap?{x:+E('xFit').value,y:+E('yFit').value,r:124*E('rad').value/100}:{x:0,y:0,r:128}
 E('frame').style.background=daylight&&!show?'radial-gradient(ellipse,#dfe5df,#7c969e)':''
 const sc=outer.hex.slice(1).match(/../g).map(x=>parseInt(x,16))
 const strength=scl()&&!originalView?outer.gain/100*(daylight?.45:outer.night?[1,.875,1.125,.5][defaultNight]:.5):0
 if(tex){
  if(!show&&strength){
   textureSclera(fit,outer.edge,strength,sc)
   E('caption').textContent='Simulated iris and sclera lighting. The source texture stays unchanged.'
  }
  phonePreview();return
 }
 if(!img.naturalWidth)return
 const w=c.width,h=c.height,scale=.59,dx=irisX-834*scale,dy=irisY-500*scale
 if(!logoPixels){
  ctx.drawImage(img,dx,dy,1672*scale,941*scale)
  logoPixels=ctx.getImageData(0,0,w,h).data
  prepareEmblem(logoPixels,w)
  innerMap=new Float32Array(w*h);outerMap=new Float32Array(w*h);radiusMap=new Float32Array(w*h)
  vectorFrame(w,h)
 }
 const frame=ctx.createImageData(w,h),z=frame.data;z.set(logoPixels)
 const ic=color()||[.08,.98,.68].map(x=>x*E('gain').value/100)
 const bright=daylight?.58:1+[.75,.35,1.25,0][defaultNight]*(boosted()?1:.18)
 for(let j=0;j<w*h;j++){
  const k=j*4,d=radiusMap[j];if(!z[k+3])continue
  if(outerMap[j]){
   const coverage=outerMap[j]*(.76+.24*smooth01((d/(bitmap?320/.95:320)-1)*(20-5*outer.edge)))
   lightSclera(z,k,coverage,strength,sc)
  }else if(!originalView&&!bitmap&&d<320){
   const v=z[k+1]/255,a=innerMap[j]
   let mask=shape()===1?clip((d-70)/32):1
   if(shape()===3)mask=clip((v-E('protect').value/100)/(E('fade').value/100))*clip((320-d)/(8+1.6*E('irisEdge').value))
   if(shape()===3&&E('darkness').checked)mask*=Texture.shadowGate(v,+E('protect').value,+E('fade').value)
   for(let n=0;n<3;n++)z[k+n]=z[k+n]*(1-a*.73)+a*(z[k]*.25+215*ic[n]*v*bright*mask)+(shape()===2?clip((95-d)/28)*ic[n]*148*bright:0)
  }
 }
 ctx.putImageData(frame,0,0)
 if(bitmap){
  ctx.save();ctx.beginPath();ctx.arc(irisX,irisY,irisR,0,Math.PI*2);ctx.clip()
  if(originalView)ctx.drawImage(bitmap,(180+fit.x-fit.r)*384/360,(180+fit.y-fit.r)*384/360,2*fit.r*384/360,2*fit.r*384/360,...irisBox)
  else{
   ctx.drawImage(E('eye'),360+fit.x-fit.r,180+fit.y-fit.r,2*fit.r,2*fit.r,...irisBox)
   if(normal)drawRelief(ctx,normal,drag,fit)
  }
  ctx.restore()
 }
 phonePreview()
 E('art').textContent=(daylight?'DAY':'NIGHT')+' / '+(bitmap?'COMPOSITE':'SAMPLE')
 if(originalView){E('caption').textContent='Base artwork without simulated glow or relief. Export settings are unchanged.';return}
 E('caption').textContent=(bitmap?'Your iris on the Xela logo. ':'Sample logo. ')+(shape()===3&&!plan?'Load compatible textures to inspect the real mask. ':'')+'Lighting and sclera coverage are simulated.'
}
function phonePreview(){
 const mini=E('phoneEye')
 if(mini.hidden)return
 const src=E('composite').hidden?E('eye'):E('composite'),ctx=mini.getContext('2d')
 ctx.clearRect(0,0,600,264);ctx.drawImage(src,src===E('eye')?36:0,0,src===E('eye')?528:600,264)
}
if(typeof window!=='undefined'){
 if(window.matchMedia){
  const phone=window.matchMedia('(max-width:720px)')
  const sync=()=>{
   const mini=E('phoneEye'),visible=phone.matches&&E('frame').getBoundingClientRect().bottom<0&&E('editStep').getBoundingClientRect().bottom>0
   if(visible===!mini.hidden)return
   mini.hidden=!visible;phonePreview()
  }
  window.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',sync)
 }
 const refresh=()=>{originalView=false;el('confirm').checked=false;update()}
 E('compare').onclick=()=>{originalView=!originalView;update()}
 E('pair').onchange=()=>{
  const pair=[null,['#57F5B5','#B9A2FF'],['#FF5777','#FFAD78'],['#9DD6FF','#E7F5FF'],['#EBAEFF','#6338B0']][E('pair').selectedIndex]
  if(!pair)return
  textureView=false;E('showMask').checked=false
  E('mute').checked=false;E('preset').selectedIndex=2;el('color').value=el('hex').value=pair[0]
  E('sOn').checked=true;E('sColor').value=E('sHex').value=pair[1];refresh()
 }
 const resetPair=()=>{E('pair').selectedIndex=0}
 let touch
 E('region').addEventListener('touchstart',e=>{touch=e.touches[0].clientX},{passive:true})
 E('region').addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-touch;if(Math.abs(d)>28)tab(d>0)},{passive:true})
 E('editStep').addEventListener('input',e=>{originalView=false;if(['color98','hex98','sHex','sColor','preset'].includes(e.target.id))resetPair()},true)
 E('editStep').addEventListener('click',e=>{if(e.target.closest('.swatches'))resetPair()},true)

 const tab=outer=>{originalView=false;E('region').classList.toggle('outer',outer);press('irisTab',!outer);press('sTab',outer);E('sPanel').hidden=!outer;E('tune').hidden=outer;if(outer){E('showMask').checked=false}update()}
 E('irisTab').onclick=()=>tab(false);E('sTab').onclick=()=>tab(true)
 E('combined').onclick=()=>{textureView=false;E('showMask').checked=false;update()}
 E('textureView').onclick=()=>{textureView=true;update()}
 E('strength').onchange=()=>{defaultNight=E('strength').selectedIndex;refresh()}
 E('emblem').onload=update
 E('artPanel').addEventListener('input',()=>{originalView=false},true)
 for(const id of ['sOn','sNight','mute'])E(id).onchange=refresh
 E('sGain').oninput=E('sSoft').oninput=()=>{E('sOn').checked=true;refresh()}
 E('sColor').oninput=()=>{E('sOn').checked=true;E('sHex').value=E('sColor').value.toUpperCase();refresh()}
 E('sHex').oninput=()=>{E('sOn').checked=true;if(/^#[a-f\d]{6}$/i.test(E('sHex').value))E('sColor').value=E('sHex').value;refresh()}
 for(const outer of [true,false])for(const [name,color] of Object.entries({Windea:'#46efbb',Aurora:'#7dcaff',Lilac:'#bb93ff',Rose:'#ff8cb7',Ruby:'#ff415f',Sunrise:'#ffc579',White:'#ffffff'})){
  const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);b.style.background=color;b.swatch=color
  b.onclick=()=>{if(outer){E('sOn').checked=true;E('sColor').value=color;E('sColor').oninput()}else{E('mute').checked=false;E('preset').selectedIndex=2;el('color').value=color;el('color').oninput();refresh()}}
  E(outer?'sPalette':'iPalette').append(b)
 }
 const save=(href,name)=>{const a=document.createElement('a');a.href=href;a.download=name;a.click()}
 E('capture').onclick=()=>save(E(E('composite').hidden?'eye':'composite').toDataURL(),'Xela-'+(daylight?'Day':'Night')+'.png')
 const keys=['preset','emissionShape','strength','gain','protect','fade','sGain','sSoft','color98','sColor','mute','boost','sOn','sNight','irisEdge','darkness']
 const prop=i=>i<3?'selectedIndex':i<10||i===14?'value':'checked'
 const read=()=>keys.map((key,i)=>prop(i)==='value'?String(E(key).value):E(key)[prop(i)])
 function apply(v){
  if(Array.isArray(v)&&v.length===14)v=[...v,'0']
  if(Array.isArray(v)&&v.length===15)v=[...v,false]
  if(!Array.isArray(v)||v.length!==keys.length||!v.every((x,i)=>i<3?Number.isInteger(x)&&x>=0&&x<E(keys[i]).options.length:i<8||i===14?typeof x==='string'&&/^\d+$/.test(x)&&+x>=+E(keys[i]).min&&+x<=+E(keys[i]).max&&!(i===6&&x%5):i<10?typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x):typeof x==='boolean'))throw Error('Invalid Eye Studio preset.')
  if(v[0]===1&&source&&E('preset').options[1].disabled)throw Error('This material does not support the mint preset.')
  resetPair();keys.forEach((key,i)=>E(key)[prop(i)]=v[i]);defaultNight=v[2]
  E('sHex').value=v[9].toUpperCase();el('hex').value=v[8].toUpperCase();E('showMask').checked=false;refresh()
 }
 E('darkness').checked=true
 const defaults=read()
 E('defaults').onclick=()=>{apply(defaults);resetFit();update();E('notice').textContent='Both regions reset.'}
 E('keep').onclick=()=>save('data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({eyeStudio12:read()})),'Xela-preset.json')
 E('restore').onclick=()=>E('presetFile').click()
 E('presetFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  try{if(f.size>4096)throw Error('File too large.');apply(JSON.parse(await f.text()).eyeStudio12);E('notice').textContent='Preset applied to both regions.'}
  catch{E('notice').textContent='Choose a compatible Eye Studio 1.2 or 1.3 preset.'}finally{e.target.value=''}
 }
}

fresh()
})()
