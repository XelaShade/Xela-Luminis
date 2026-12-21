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
 return {bytes,fields,rgb,refs,keys,values}
}
const payload=(Name='',Files={})=>({Name,Files,Priority:0,Description:'',FileSwaps:{},Manipulations:[]})
const json=(k,obj)=>[k+'.json',new TextEncoder().encode(JSON.stringify(obj,null,2))]
const meta=(name,Description)=>json('meta',{FileVersion:3,Name:'Xela Luminis - '+name+' v1.1.0',Description,Version:'1.1.0',Author:'Xela Shade',Website:'',ModTags:[]})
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
const boosted=()=>!plain()&&!!source?.rgb&&E('boost').checked
const required=()=>boosted()||shape()?'1.1.0':'0.9.8 or 1.1.0'
const preset=()=>E('preset').selectedIndex
function color(){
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
 row.append(button,name)
 if(host)host.append(row)
 else input.after(row)
}
for(const id of ['shader98','input98','material','template'])picker(E(id),null,E(id).getAttribute('aria-label'))
let matching=[],templateCredit='',setupMode=false
function clearTemplate(){
 matching=[];templateCredit='';E('template').value='';E('template').showName()
 E('setupList').hidden=true;E('setupMsg').textContent=''
}
function clearSetup(){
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
  E('setupMsg').textContent='Face setup ready · '+templateCredit
  say('report',loose()?'Add your Base, Normal and Mask textures.':'Your three textures are linked to this face.')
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
 const failed=slots.find(s=>s.error)
 if(failed)return failed.title+' failed to load. Replace it or click Clear to remove it.'
 if(!bundle?.maps.length)return 'Import eye textures to continue.'
 if(!bundle.meta.Name.trim()||!bundle.meta.Author.trim())return loose()?'Enter the mod name and creator.':'The source pack needs a mod name and author in its metadata.'
 const paths=bundle.maps.map(([k])=>k)
 if(!plain()&&!source)return 'Choose a face setup in Step 01 or select Textures only.'
 if(paths.some(k=>!Texture.safe(k)))return 'Enter a full chara/… .tex path for each file.'
 if(new Set(paths).size!==paths.length)return 'Each texture needs its own path.'
 for(const slot of slots){
  if(!slot.bytes||slot.role===undefined)continue
  const role=roles.findIndex(re=>re.test(slot.path.value.trim()))
  if(role!==-1&&role!==slot.role)return 'Check the '+slot.title+' path. It points to a '+['Base','Normal','Mask'][role]+' texture.'
 }
 if(plain())return ''

 if(shape()===3){
  try{adaptivePlan=Texture.adaptive(bundle.maps,+E('protect').value,+E('fade').value)}
  catch(e){return e.message}
 }
 if(!valid())return 'Check the face codes in the material path.'
 const missing=source.refs.filter(k=>!paths.includes(k.toLowerCase()))
 if(missing.length)return 'Missing texture for '+missing.join(', ')
 if(paths.some(k=>!source.refs.some(r=>r.toLowerCase()===k)))return 'Remove textures outside the selected material.'
 if(preset()===2&&!/^#[0-9a-f]{6}$/i.test(el('hex').value))return 'Enter # and six hex digits.'
 if(color()?.some(n=>!Number.isFinite(Math.fround(n))))return 'Reduce the emission intensity.'
 return ''
}
function update(){
 if(loose()&&bundle){
  bundle.meta.Name=E('title').value.trim();bundle.meta.Author=E('author').value.trim()
  bundle.maps=slots.filter(s=>s.bytes).map(s=>[s.path.value.trim().toLowerCase(),s.bytes])
 }
 const raw=plain(),error=problem()
 E('manual').hidden=raw||!setupMode
 el('audit').hidden=raw||!source
 E('target').hidden=raw||!source||el('path').readOnly
 if(!source){E('emissionShape').selectedIndex=0;E('boost').checked=false}
 E('boost').disabled=raw||!source?.rgb
 E('boostHelp').textContent=raw?'Textures only skips Night boost.':boosted()?'Use Core 1.1 for the stronger curve. Start with Soft. Fixed skips boost.':'Stronger glow in dim light for Reference, Soft and Strong. Fixed stays unchanged.'
 E('emissionShape').disabled=raw||!source?.rgb
 E('shapeNote').textContent=raw?'Shape is skipped for textures only.':[
 'Keeps the original material’s glow pattern.',
 'Leaves the center unlit by emission. Supports Core 1.1.',
 'Extends emission through the pupil. Supports Core 1.1.',
 'Uses Base colors to limit glow in the exported Multi red channel. Raise protection to keep dark lines clear. Increase softness for a gentler transition.'
 ][shape()]
 E('adaptiveControls').hidden=raw||shape()!==3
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
 E('gain').disabled=E('preset').disabled=!source?.rgb
 E('preset').options[1].disabled=source?.fields.get(0x2c2a34dd)?.len!==12
 E('amount').textContent=E('gain').value+'%'
 el('colors').hidden=preset()!==2
 say('tint',raw?'Textures only skips all material edits.':!source?'Load a compatible material to edit emission.':!source.rgb?'Material has no editable RGB field.':preset()===1?'Mint emission with neutral diffuse.':preset()===2?'Replaces emission RGB. The artwork affects the final hue.':'Uses the original RGB. At 100% the source tint is unchanged.')
 const name=bundle?.meta.Name
 E('name').textContent=name?(raw?textureName(name):convertedName(name))+'  ·  '+bundle.maps.length+' maps':raw?'Texture pack':'[XL] Original mod name'
 E('hint').textContent=raw?'Exports the selected textures without a shader or material.':'Enable with Core '+required()+'. Disable the original eye mod. Keep your conversion private.'
 el('export').textContent=raw?'Download textures ↓':'Download converted eyes ↓'
 el('export').disabled=!!error||!el('confirm').checked
 say('out',error)
 // Preview can use the Base slot immediately. Exports always require real paths.
 const preview=loose()?slots.filter(s=>s.bytes).map(s=>[s.role===0?'preview_base.tex':s.path.value,s.bytes]):raw&&bundle?.originalMaps?bundle.originalMaps:bundle?.maps
 drawPreview(preview,raw?null:color(),raw?3:defaultNight,raw?0:shape(),boosted(),displayPlan,shape()===3&&E("showMask").checked)
}
function reset(){
 E('patternRow').hidden=true;defaultNight=0;clearTemplate();setupMode=false;E('material').showName()
 source=null;bundle=null;busy=false;slots=[];E('slots').replaceChildren()
 el('audit').hidden=E('target').hidden=true;el('path').value='';el('confirm').checked=false
 E('preset').selectedIndex=0;E('gain').value=100;E('material').value=''
 say('report','');update()
}
function attach(parsed,target,lock){
 E('protect').value='12';E('fade').value='35';E('showMask').checked=false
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
 const clear=document.createElement('button')
 clear.type='button';clear.textContent='Clear';clear.hidden=true
 clear.setAttribute('aria-label','Clear '+title)
 clear.onclick=()=>{item.error='';file.value='';file.showName();item.job=(item.job||0)+1;item.busy=false;item.bytes=null
  clear.hidden=true;busy=slots.some(s=>s.busy);el('confirm').checked=false;say('report','');update()}
 box.append(label,field,clear);E('slots').append(box)
 field.oninput=()=>{el('confirm').checked=false;update()}
 file.onchange=async()=>{
  const job=item.job=(item.job||0)+1
  item.error='';clear.hidden=!file.files[0];item.bytes=null;item.busy=true;el('confirm').checked=false;busy=true;update()
  try{
   const f=file.files[0],decoded=f?await Texture.decode(f):null
   if(!slots.includes(item)||job!==item.job)return
   check(slots.reduce((n,s)=>n+(s.bytes?.length||0),0)+(decoded?.bytes.length||0)<=192*1024**2,'Texture set exceeds 192 MiB.')
   item.bytes=decoded?.bytes;say('report',decoded?title+' loaded · '+decoded.w+' px':'')
  }catch(e){if(slots.includes(item)&&item.job===job){item.error=e.message||'Unsupported texture';say('report',title+' · '+item.error,true)}}
  finally{if(slots.includes(item)&&item.job===job){item.busy=false;busy=slots.some(s=>s.busy);update()}}
 }
}
function fresh(){
 ++serial;choices=[];reset();resetFaces();el('input').value='';el('input').showName();el('variants').hidden=true
 E('archive').hidden=loose();E('loose').hidden=E('manual').hidden=E('applyPaths').hidden=!loose()
 if(loose()){
  bundle={meta:{},variant:'Individual textures',maps:[]}
  setupMode=true
  for(const [i,title] of ['Base','Normal','Mask'].entries())slot(title,'',i)
  say('report','Choose your face setup or add textures first.')
 }else say('report','Choose a mod to detect its face and variants.')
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
async function readPack(file){
 activePattern=null
 const token=++serial;reset();resetFaces();choices=[];el('variants').hidden=E('manual').hidden=true
 busy=true;update()
 try{
  check(file&&/\.(pmp|ttmp2?)$/i.test(file.name)&&file.size<=256*1024**2,'Choose a PMP, TTMP or TTMP2 up to 256 MiB.')
  const rows=await Texture.inspect(new Uint8Array(await file.arrayBuffer()),"auto",file.name)
  if(token!==serial)return
  const list=await eyeChoices(rows)
  if(token!==serial)return
  await filterFaces(list,false)
 }catch(e){if(token===serial)say('report',e.message,true)}
 finally{if(token===serial){busy=false;update()}}
}
el('input').onchange=()=>readPack(el('input').files[0])
E('drop').ondragover=e=>{e.preventDefault();E('drop').classList.add('over')}
E('drop').ondragleave=()=>E('drop').classList.remove('over')
E('drop').ondrop=e=>{e.preventDefault();E('drop').ondragleave();el('input').value='';el('input').showName(e.dataTransfer.files[0]);readPack(e.dataTransfer.files[0])}
for(const k of ['path98','title','author','kind'])E(k).oninput=()=>{el('confirm').checked=false;update()}
for(const k of ['preset','confirm98'])E(k).onchange=update
E('boost').onchange=E('emissionShape').onchange=()=>{el('confirm').checked=false;update()}
E('protect').oninput=E('fade').oninput=E('showMask').onchange=update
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
 const label=original.Name+' · '+variant
 const mapping={},entries=[]
 maps.forEach(([target,bytes],i)=>{
  const dest='textures/eye'+i+'.tex'
  mapping[target]=dest;entries.push([dest,bytes])
 })
 const info={FileVersion:3,Name:convertedName(original.Name),Author:original.Author,
  Website:typeof original.Website==='string'?original.Website:'',Version:'1.1.0',ModTags:[],
  Description:'Private Eye Studio conversion of '+label+' ('+(original.Version||'unknown version')+'). Material '+tag+'. Emission shape '+modes[shape()]+'. Night boost '+(boosted()?'on':'off')+'. Requires Luminis Core '+required()+'. Disable the original and other overlays. Follow the original permissions.\n\nOriginal description\n'+(original.Description||'')}
 if(adaptivePlan)info.Description+='\nAdaptive Mask baked into Multi. Dark protection '+E('protect').value+'%, softness '+E('fade').value+'%.'
 if(templateCredit)info.Description+='\n\nFace setup from '+templateCredit
 if(plain()){
  info.Name=textureName(original.Name)
  info.Description='Textures only · '+label+'\n'+(original.Description||'')
  entries.push(json('meta',info),json('default_mod',payload('',mapping)))
  download(entries,eyeFilename(info.Name));say('out','Textures exported.');return
 }
 entries.push(json('meta',info),json('default_mod',payload('',mapping)))
 const Options=nightNames.map((label,i)=>{
  const bytes=source.bytes.slice(),d=new DataView(bytes.buffer)
  ids.forEach((id,j)=>d.setFloat32(source.fields.get(id).pos,[0,(rates[i]+(shape()===3?0:shape()*8)+(boosted()&&i!==3?24:0))/4096,.025][j],true))
  if(preset()===1)for(let j=0;j<3;j++)d.setFloat32(source.fields.get(0x2c2a34dd).pos+4*j,1,true)
  if(preset()||Number(E('gain').value)!==100)color()?.forEach((v,j)=>d.setFloat32(source.fields.get(tint).pos+4*j,v,true))
  const name='materials/'+label[0]+'.mtrl';entries.push([name,bytes])
  return payload(label,{[path()]:name})
 })
 entries.push(json('group_001_night',{Name:'Night strength',Type:'Single',Version:0,Priority:0,DefaultSettings:defaultNight,Description:boosted()?'Night boost on for A, B and C. D stays fixed.':'D disables extra boost.',Options}))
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
  const file=el('shader').files[0];check(file?.size===5780003,'Select a supported clean DX11 iris.shpk.')
  say('status','Verifying source and building Core…')
  const result=await Studio.core(new Uint8Array(await file.arrayBuffer()))
  if(t!==ticket)return
  core=result;el('build').disabled=false;say('status','Verified · Core v1.1.0 is ready to download.')
 }catch(e){if(t===ticket)say('status',e.message,true)}
}
el('build').onclick=()=>{
 if(core)download([meta('Core','Shared iris shader. Use a converted eye mod. Disable other iris shaders.'),json('default_mod',payload('',{'shader/sm5/shpk/iris.shpk':'shaders/Adaptive.shpk'})),['shaders/Adaptive.shpk',core]],'Xela-Luminis-Core-v1.1.0.pmp')
}
fresh()
})()
