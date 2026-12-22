'use strict'
const Texture=(()=>{
const ok=(x,msg)=>{if(!x)throw Error(msg||'Unsupported or damaged file.')}
const view=a=>new DataView(a.buffer,a.byteOffset,a.length)
const safe=p=>/^chara\/[a-z0-9_/-]+\.tex$/i.test(p)&&!p.includes('//')&&p.length<256
const shape=(w,h)=>ok(w===h&&w>=4&&w<=4096&&!(w&(w-1)),'Use square power-of-two textures from 4 to 4096 pixels.')
function encode(w,h,rgba){
 shape(w,h)
 const n=Math.min(13,Math.log2(w)+1)
 const out=new Uint8Array(80+(4*w*w-1)*4/3),d=view(out)
 d.setUint32(0,0x800000,true);d.setUint32(4,0x1450,true)
 d.setUint16(8,w,true);d.setUint16(10,h,true);out[12]=1;out[14]=n
 d.setUint32(20,1,true);d.setUint32(24,2,true)
 let at=80
 for(let level=0;level<n;level++){
  d.setUint32(28+4*level,at,true)
  for(let p=0;p<rgba.length;p+=4){out[at++]=rgba[p+2];out[at++]=rgba[p+1];out[at++]=rgba[p];out[at++]=rgba[p+3]}
  if(w===1)break
  const next=new Uint8Array(w*w)
  for(let y=0;y<w;y+=2)for(let x=0;x<w;x+=2)for(let c=0;c<4;c++){
   const p=4*(y*w+x)+c
   next[y*w+x*2+c]=(rgba[p]+rgba[p+4]+rgba[p+w*4]+rgba[p+w*4+4]+2)>>2
  }
  rgba=next;w/=2
 }
 return out
}
function tex(bytes){
 const d=view(bytes),w=d.getUint16(8,true),h=d.getUint16(10,true)
 shape(w,h)
 ok(d.getUint32(4,true)===0x1450&&d.getUint16(12,true)===1&&bytes[15]===0&&bytes[14]>0&&bytes[14]<=Math.log2(w)+1,'Use a 2D BGRA8 TEX (0x1450). Compressed TEX is unsupported.')
 let end=80
 for(let k=0;k<bytes[14];k++){
  const offset=d.getUint32(28+4*k,true)
  ok(offset>=end&&offset+4*(w>>k)**2<=bytes.length,'Invalid mip chain.')
  end=offset+4*(w>>k)**2
 }
 return {w,bytes,offset:d.getUint32(28,true)}
}
async function decode(file){
 ok(file.size<=96*1024*1024,'Texture too large.')
 const bytes=new Uint8Array(await file.arrayBuffer()),d=view(bytes)
 ok(bytes.length>=(/\.dds$/i.test(file.name)?128:/\.tex$/i.test(file.name)?80:24),'This texture file is incomplete.')
 if(/\.tex$/i.test(file.name))return tex(bytes)
 if(/\.dds$/i.test(file.name)){
  const w=d.getUint32(16,true),h=d.getUint32(12,true)
  shape(w,h)
  const r=d.getUint32(92,true)
  ok(d.getUint32(0,true)===0x20534444&&d.getUint32(4,true)===124&&d.getUint32(84,true)===0&&d.getUint32(88,true)===32&&[255,16711680].includes(r)&&d.getUint32(96,true)===65280&&d.getUint32(100,true)===16711935-r&&d.getUint32(112,true)===0&&bytes.length>=128+w*h*4,'Use uncompressed 32-bit RGBA or BGRA DDS.')
  const pixels=bytes.slice(128,128+w*h*4)
  for(let p=0;p<pixels.length;p+=4){
   if(r!==255){const v=pixels[p];pixels[p]=pixels[p+2];pixels[p+2]=v}
   if(!d.getUint32(104,true))pixels[p+3]=255
  }
  return tex(encode(w,h,pixels))
 }
 ok(d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a,'Select a PNG, TEX or DDS file.')
 shape(d.getUint32(16),d.getUint32(20))
 const im=await createImageBitmap(file,{colorSpaceConversion:'none',premultiplyAlpha:'none'})
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height
 const g=c.getContext('2d');g.drawImage(im,0,0);im.close()
 return tex(encode(c.width,c.height,g.getImageData(0,0,c.width,c.height).data))
}
function faceId(path){
 const m=/^chara\/human\/(c\d{4})\/obj\/face\/(f\d{4})\/material\/(?:v\d{4}\/)?mt_\1\2_iri_[a-z]\.mtrl$/.exec(path)
 return m?m[1]+m[2]:''
}
function materialPaths(bytes){
 const d=view(bytes),u=p=>d.getUint16(p,true)
 ok(bytes.length>=32&&bytes.length===u(4)&&bytes[12]===3&&d.getUint32(0,true)===0x1030000,'Expected a three-map iris material.')
 const start=16+4*(3+bytes[13]+bytes[14]),end=start+u(8)
 ok(end<=bytes.length)
 function name(offset){
  const p=start+offset,q=bytes.indexOf(0,p)
  ok(p<end&&q>p&&q<end)
  return new TextDecoder().decode(bytes.subarray(p,q)).toLowerCase()
 }
 ok(name(u(10))==='iris.shpk','Only iris.shpk materials are supported.')
 const refs=[16,20,24].map(i=>name(u(i)))
 ok(refs.every(safe)&&new Set(refs).size===3)
 return refs
}
// Read type 2 binary files and type 4 texture mip chains from TexTools data.
async function unpackSq(src,limit){
 const d=view(src),u=i=>d.getUint16(i,true),v=i=>d.getUint32(i,true)
 const head=v(0),type=v(4),size=v(8),count=v(20)
 ok(head>=24&&head<=src.length&&size>0&&size<=limit&&count>0&&count<=8192&&[2,4].includes(type),'Unsupported or oversized TexTools entry.')
 const out=new Uint8Array(type===4?Math.min(limit,size+128):size)
 let cursor=0
 async function block(pos,span){
  ok(span>=16&&pos+span<=src.length&&v(pos)===16,'Invalid SqPack block.')
  const c=v(pos+8),n=v(pos+12),len=c===32000?n:c
  ok(n>0&&n<=65536&&cursor+n<=out.length&&len+16<=span,'Invalid SqPack size.')
  const data=src.subarray(pos+16,pos+16+len)
  if(c===32000){out.set(data,cursor);cursor+=n;return}
  const stop=cursor+n
  const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if(cursor+value.length>stop){await reader.cancel();throw Error('Invalid compressed block.')}
   out.set(value,cursor);cursor+=value.length
  }
  ok(cursor===stop,'Truncated compressed block.')
 }
 if(type===2){
  ok(24+count*8<=head)
  for(let i=0;i<count;i++)await block(head+v(24+i*8),u(28+i*8))
 }else{
  const table=24+count*20
  ok(count<=16&&table<=head&&v(24)===80&&size>=80&&head+80<=src.length,'Unsupported TexTools texture layout.')
  out.set(src.subarray(head,head+80));cursor=80
  let index=0
  for(let i=0;i<count;i++){
   const p=24+i*20,total=v(p+16)
   let pos=head+v(p)
   ok(total>0&&index+total<=8192&&table+2*(index+total)<=head&&pos>=head+80)
   for(let j=0;j<total;j++){
    const span=u(table+2*index++)
    await block(pos,span);pos+=span
   }
  }
 }
 if(type===4&&cursor>80&&Math.abs(cursor-size)<=128)return out.subarray(0,cursor)
 ok(cursor===size,'Incomplete TexTools file.')
 return out
}
async function texTools(files,read,str,filename){
 const find=ext=>[...files.keys()].filter(k=>k.endsWith(ext))
 const mpl=find('.mpl'),mpd=find('.mpd')
 ok(mpl.length===1&&mpd.length===1,'Expected one TexTools manifest and data file.')
 const text=str(await read(mpl[0],8388608)).trim()
 let m
 try{m=JSON.parse(text)}catch{
  m=text.split(/\r?\n/).filter(s=>s.trim()&&!/^version/i.test(s.trim())).map(s=>JSON.parse(s))
 }
 if(m?.FullPath)m=[m]
 if(Array.isArray(m))m={SimpleModsList:m}
 const list=m.SimpleModsList||[],old=list.find(x=>x.ModPackEntry)?.ModPackEntry||{}
 const meta={Name:m.Name||old.Name||filename.replace(/\.ttmp2?$/i,'')||'Eye mod',Author:m.Author||old.Author||'Unknown creator',Website:m.Url||old.Url||'',Description:m.Description||'',Version:m.Version||old.Version||''}
 const data=await read(mpd[0],256*1024**2)
 const virtual=new Map(),enc=new TextEncoder()
 function add(k,obj){const b=enc.encode(JSON.stringify(obj));virtual.set(k,async()=>b)}
 function maps(entries){
  const Files=Object.create(null)
  for(const entry of entries||[]){
   const path=String(entry.FullPath||'').toLowerCase().replaceAll('\\','/')
   if(!faceId(path)&&!safe(path))continue
   const start=entry.ModOffset,size=entry.ModSize
   ok(Number.isSafeInteger(start)&&Number.isSafeInteger(size)&&start>=0&&size>=24&&start+size<=data.length,'Invalid TexTools entry range.')
   ok(!Files[path]&&virtual.size<4096,'Duplicate or excessive TexTools mappings.')
   const k='entry/'+virtual.size
   Files[path]=k
   virtual.set(k,limit=>unpackSq(data.subarray(start,start+size),limit))
  }
  return Files
 }
 add('meta.json',meta)
 add('default_mod.json',{Files:maps(list)})
 let id=0
 for(const page of m.ModPackPages||[])for(const group of page.ModGroups||[]){
  const options=group.OptionList||[]
  const Options=options.map(o=>({Name:o.Name,Files:maps(o.ModsJsons)}))
  if(!Options.some(o=>Object.keys(o.Files).length))continue
  add('group_'+(++id)+'.json',{Type:group.SelectionType,DefaultSettings:Math.max(0,options.findIndex(o=>o.IsChecked)),Options})
 }
 return virtual
}
async function inspect(bytes,materialsOnly=false,filename=""){
 const d=view(bytes),u=p=>d.getUint16(p,true),v=p=>d.getUint32(p,true),str=a=>new TextDecoder().decode(a).replace(/^\uFEFF/,'')
 let end=bytes.length-22
 while(end>=0&&end>bytes.length-65560&&v(end)!==0x06054b50)end--
 ok(end>=0&&v(end)===0x06054b50&&u(end+10)<=4096,'Choose a ZIP-format PMP, TTMP or TTMP2.')
 const key=s=>s.replaceAll('\\','/').toLowerCase(),files=new Map()
 let p=v(end+16)
 for(let j=0;j<u(end+10);j++){
  ok(v(p)===0x02014b50)
  const k=key(str(bytes.subarray(p+46,p+46+u(p+28)))),off=v(p+42)
  ok(!files.has(k)&&v(off)===0x04034b50)
  files.set(k,{pos:off+30+u(off+26)+u(off+28),len:v(p+20),size:v(p+24),method:u(p+10),crc:v(p+16)})
  p+=46+u(p+28)+u(p+30)+u(p+32)
 }
 let virtual
 async function read(path,limit){
  if(virtual){
   const result=await virtual.get(key(path))(limit)
   ok(result.length<=limit)
   return result
  }
  const entry=files.get(key(path));ok(entry,'Missing archive entry.')
  const {pos,len,size,method,crc}=entry
  ok(size<=limit&&pos+len<=bytes.length&&[0,8].includes(method),'Unsupported ZIP entry.')
  let a=bytes.subarray(pos,pos+len)
  if(method===8){
   const stream=new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
   let n=0;a=new Uint8Array(size)
   while(true){const {value,done}=await stream.read();if(done)break
    if(n+value.length>size){await stream.cancel();throw Error('Invalid ZIP size.')}
    a.set(value,n);n+=value.length}
   ok(n===size)
  }
  ok(a.length===size)
  let c=-1;for(const x of a){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}
  ok((~c>>>0)===crc,'Archive checksum failed.')
  return a
 }
 if([...files.keys()].some(k=>k.endsWith('.mpl'))&&!files.has('meta.json')){
  virtual=await texTools(files,read,str,filename)
  files.clear()
  for(const k of virtual.keys())files.set(k,true)
 }
 // Reuse verified texture data only from the previous selection in this archive.
 let lastMaps=new Map()
 const manifests=new Map()
 const rows=[];rows.faces=[];let budget=8388608
 for(const k of files.keys())if(/^(meta|default_mod|group_[^/]+)\.json$/.test(k)){
  const data=await read(k,Math.min(budget,2097152));budget-=data.length
  const m=JSON.parse(str(data));manifests.set(k,m)
  for(const o of [m.DefaultData||m,...(Array.isArray(m.Options)?m.Options:[])]){
   for(const [path,file] of Object.entries(o.Files||{})){
    const target=key(path)
    if(faceId(target)&&typeof file==='string'&&files.has(key(file))&&rows.faces.length<512){
     const variant=String(o.Name||'Default')
     rows.faces.push({materialOnly:Object.keys(o.Files||{}).every(name=>faceId(key(name)))&&!Object.keys(o.FileSwaps||{}).length,patterns:refs=>patterns(k,refs),bundle:(refs,pick)=>bundle(k,o,refs,pick),path:target,variant,group:k,single:m.Type==='Single',preferred:m.Options?.[m.DefaultSettings]===o,label:faceId(target)+' · '+variant+(variant==='Off'?' (material active)':''),
      load:async()=>({path:target,bytes:await read(file,65535)})})
    }
    if(safe(target)&&/eye|iri/.test(target)){
     ok(rows.length<512,'Too many texture choices.')
     rows.push({preferred:m.Type==='Single'&&Number.isInteger(m.DefaultSettings)&&m.Options?.[m.DefaultSettings]===o,owner:o,group:k,label:(o.Name||'Default')+' · '+target,path:target,load:async()=>{ok(typeof file==='string'&&files.has(key(file)),'Missing texture file for '+target);return tex(await read(file,96*1024*1024))}})
    }
   }
  }
 }
 const credit=manifests.get('meta.json')
 rows.exportName=typeof credit?.Name==='string'?credit.Name.trim():''
 rows.exportAuthor=typeof credit?.Author==='string'?credit.Author.trim():''
 rows.credit=[credit?.Name,credit?.Author].filter(Boolean).join(' · ')
 rows.sets=[]
 for(const row of rows){
  if(rows.sets.some(set=>set.owner===row.owner))continue
  const refs=rows.filter(r=>r.owner===row.owner||r.group==='default_mod.json').map(r=>r.path)
  rows.sets.push({owner:row.owner,label:(row.owner.Name||'Default')+' · '+row.group,load:()=>bundle(row.group,row.owner,refs)})
 }
 ok(materialsOnly==='auto'?rows.length||rows.faces.length:materialsOnly?rows.faces.length:rows.length,materialsOnly?'No mapped iris materials. Select a raw .mtrl file.':'No mapped eye textures found. Export your base texture separately.')
 // Resolve only the selected option and the always-active default. Do not
 // guess which color/texture an independent group or swap would provide.
 function patterns(group,refs){
  const paths=new Set(refs.map(key)),matched=[]
  for(const [id,m] of manifests){
   if(id===group||id==='default_mod.json'||id==='meta.json'||m.Type!=='Single'||!Array.isArray(m.Options))continue
   if(!m.Options.some(o=>Object.keys(o.Files||{}).some(p=>paths.has(key(p)))))continue
   if(m.Options.some(o=>Object.keys(o.Files||{}).some(p=>faceId(key(p)))||Object.keys(o.FileSwaps||{}).length))continue
   matched.push({id,name:m.Name||'Texture pattern',options:m.Options,preferred:m.DefaultSettings})
  }
  return matched.length===1?matched[0]:null
 }
 async function bundle(group,option,refs,pick){
  const meta={...manifests.get('meta.json'),Name:rows.exportName,Author:rows.exportAuthor},def=manifests.get('default_mod.json')

  const defaults=def?.DefaultData||def
  ok(group==='default_mod.json'||manifests.get(group)?.Type==='Single','Choose a single-choice eye mod. Multi-select dependencies are unsupported.')
  const paths=new Set(refs.map(key))
  ok(paths.size<=12,'Too many texture references.')
  const sources=new Map()
  for(const [id,m] of manifests){
   if(id==='meta.json')continue
   const selected=id===pick?.id&&m.Type==='Single'?m.Options?.[pick.index]:null
   for(const obj of [m.DefaultData||m,...(Array.isArray(m.Options)?m.Options:[])]){
    if(selected&&obj!==selected&&m.Options.includes(obj))continue
    if(id===group&&obj!==option&&id!=='default_mod.json')continue
    for(const name of Object.keys(obj.FileSwaps||{}))ok(!paths.has(key(name)),'A texture requires a file swap. Export blocked.')
    for(const [name,file] of Object.entries(obj.Files||{})){
     const target=key(name)
     if(!paths.has(target))continue
     ok(obj===defaults||obj===option||obj===selected,'Another option group supplies '+name+'. Resolve it before conversion.')
     ok(typeof file==='string'&&files.has(key(file)),'Missing texture file for '+name)
     const prev=sources.get(target)
     ok(!prev||prev===key(file),'Multiple sources for '+name+'. Export blocked.')
     sources.set(target,key(file))
    }
   }
  }
  const missing=[...paths].filter(p=>!sources.has(p))
  ok(!missing.length,'Incomplete texture set. Missing '+missing.join(', ')+'. Choose a full source PMP.')
  let left=192*1024*1024
  const maps=[],nextMaps=new Map()
  for(const name of paths){
   const file=sources.get(name)
   const bytes=lastMaps.get(file)||await read(file,Math.min(left,96*1024*1024))
   ok(bytes.length<=left,'Texture set exceeds 192 MiB.')
   nextMaps.set(file,bytes)
   left-=bytes.length
   const t=view(bytes)
   ok(bytes.length>80&&t.getUint16(8,true)>0&&t.getUint16(10,true)>0&&t.getUint32(28,true)>=80&&t.getUint32(28,true)<bytes.length,'Invalid texture header for '+name)
   // Validate packed BGRA8 pixel ranges without imposing the loose-image shape restrictions.
   if(t.getUint32(4,true)===0x1450){
    const levels=bytes[14]&127,w=t.getUint16(8,true),h=t.getUint16(10,true)
    ok(levels>=1&&levels<=13,'Invalid mip count for '+name)
    let end=80
    for(let k=0;k<levels;k++){
     const off=t.getUint32(28+4*k,true)
     ok(off>=end,'Overlapping mip data for '+name)
     end=off+4*Math.max(1,w>>k)*Math.max(1,h>>k)
     ok(end<=bytes.length,'Truncated mip data for '+name)
    }
   }
   maps.push([name,bytes])
  }
  lastMaps=nextMaps
  return {maps,meta,variant:option.Name||'Default'}
 }
 rows.faces.sort((a,b)=>Number(b.variant==='Off')-Number(a.variant==='Off'))
 return rows
}
const fits=new WeakMap()
// Additional shadow gate after the original Multi cap. Never raise emission.
function shadowGate(signal,dark,soft){
 const floor=dark+8
 const t=(signal*100-floor)/Math.min(90-floor,Math.max(24,soft))
 return t<=0?0:t>=1?1:t*t*(3-2*t)
}
function adaptive(maps,dark=12,soft=35,edgeSoft=0,darkness=false){
 function read(re,label){
  const rows=maps.filter(([name])=>re.test(name))
  ok(rows.length===1,'Adaptive Mask needs exactly one '+label+' texture.')
  try{return tex(rows[0][1])}catch{throw Error('Adaptive Mask needs an uncompressed BGRA8 '+label+' map. Try Original or import loose PNGs.')}
 }
 const base=read(/_(base|d)\.tex$/i,'Base'),mask=read(/_(mask|m|s)\.tex$/i,'Multi / Mask')
 if(!fits.has(base.bytes)){
  const pixels=new Uint8Array(384*384*4)
  for(let y=0;y<384;y++)for(let x=0;x<384;x++){
   const i=base.offset+4*(Math.floor((y+.5)*base.w/384)*base.w+Math.floor((x+.5)*base.w/384))
   pixels.set(base.bytes.subarray(i,i+4),4*(y*384+x))
  }
  const fit=typeof fitIris==='function'?fitIris:require('./align.js')
  fits.set(base.bytes,fit(pixels))
 }
 const f=fits.get(base.bytes)
 ok(f,'No clear iris edge. Choose Original or try a different Base map.')
 const smooth=v=>v<=0?0:v>=1?1:v*v*(3-2*v)
 function red(x,y){
  const u=(x+.5)/mask.w,v=(y+.5)/mask.w
  const d2=((u-.5)*360-f.x)**2+((v-.5)*360-f.y)**2
  if(d2>=f.r*f.r)return 0
  const edge=smooth((f.r-Math.sqrt(d2))/(2+.04*f.r+.005*edgeSoft*f.r))
  const p=base.offset+4*(Math.floor(v*base.w)*base.w+Math.floor(u*base.w))
  const r=base.bytes[p+2],g=base.bytes[p+1],b=base.bytes[p]
  // A saturated blue or ruby can be bright despite low luminance.
  const signal=(.7*Math.max(r,g,b)+.3*(.213*r+.715*g+.072*b))/255
  const fade=smooth((signal*100-dark)/Math.max(1,soft))
  const cap=Math.round(255*edge*fade*.72*signal)
  const value=Math.min(mask.bytes[mask.offset+4*(y*mask.w+x)+2],cap)
  return darkness?Math.round(value*shadowGate(signal,dark,soft)):value
 }
 function apply(){
  const out=Uint8Array.from(mask.bytes),d=view(out)
  let w=mask.w,off=mask.offset
  for(let y=0;y<w;y++)for(let x=0;x<w;x++)out[off+4*(y*w+x)+2]=red(x,y)
  for(let k=1;k<out[14];k++){
   const next=d.getUint32(28+4*k,true)
   for(let y=0;y<w/2;y++)for(let x=0;x<w/2;x++){
    const p=off+8*(y*w+x)+2
    out[next+4*(y*w/2+x)+2]=Math.round((out[p]+out[p+4]+out[p+4*w]+out[p+4*w+4])/4)
   }
   off=next;w>>=1
  }
  return maps.map(([name,data])=>[name,data===mask.bytes?out:data])
 }
 return {apply,red,w:mask.w}
}
return {shadowGate,adaptive,safe,encode,tex,decode,inspect,faceId,materialPaths}
})()
if(typeof module!=='undefined')module.exports=Texture
