'use strict';
// Xela Luminis 0.7. No external dependencies. See research/build_lab.py.
const Studio = (() => {
const maps=()=>typeof Texture!=='undefined'?Texture:require('./texture.js')
const hash='ea385c20a5868019c1389a14b1588f2fafa0d8848575b2a3df7bc2d51116ef13'
const enc=s=>new TextEncoder().encode(s)
const check=(ok,msg='Unexpected shader layout. Export is blocked.')=>{if(!ok)throw Error(msg)}
const read=(a,i)=>(a[i]|a[i+1]<<8|a[i+2]<<16|a[i+3]<<24)>>>0
const put=(a,i,x)=>{for(let k=0;k<4;k++)a[i+k]=x>>>(8*k)}
const floats=new DataView(new ArrayBuffer(4))
function f(x){floats.setFloat32(0,x,true);return floats.getUint32(0,true)}
const lit=x=>[0x4001,f(x)], vec=a=>[0x4002,...a.map(f),0]
function op(code,...args){return [((args.length+1)<<24)|code,...args]}
function linear(hex){
 check(/^[a-f0-9]{6}$/i.test(hex),'Enter six hexadecimal digits.')
 return hex.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
}
async function validate(a){
 check(a.length===5780003,'Unsupported file size. Use a clean, unpacked DX11 iris.shpk.')
 check(globalThis.crypto?.subtle,'Open via HTTPS, localhost or a browser that supports local Web Crypto.')
 const h=new Uint8Array(await crypto.subtle.digest('SHA-256',a))
 check(Array.from(h,x=>x.toString(16).padStart(2,'0')).join('')===hash,'Unknown shader revision. Leave Core disabled. Re-export the original iris.shpk from your current game and check for an update.')
}
// DXBC file-format checksum with its custom final block.
const K=Array.from({length:64},(_,i)=>Math.floor(Math.abs(Math.sin(i+1))*2**32))
const shifts=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21]
function checksum(bytes){
 const data=bytes.subarray(20), n=data.length, p=n-n%64, bits=n*8
 const pad=new Uint8Array(p+(n-p>55?128:64)), end=pad.length-64
 pad.set(data.subarray(0,p))
 pad.set(data.subarray(p),p+(end===p?4:0));pad[n+(end===p?4:0)]=128
 put(pad,end,bits);put(pad,end+60,(bits>>>2)|1)
 const st=new Int32Array([0x67452301,0xefcdab89,0x98badcfe,0x10325476])
 for(let pos=0;pos<pad.length;pos+=64){
  let [a,b,c,d]=st
  for(let i=0;i<64;i++){
   let t,j
   if(i<16){t=(b&c)|(~b&d);j=i}
   else if(i<32){t=(d&b)|(~d&c);j=(5*i+1)%16}
   else if(i<48){t=b^c^d;j=(3*i+5)%16}
   else{t=c^(b|~d);j=7*i%16}
   const v=(a+t+K[i]+read(pad,pos+j*4))|0,r=shifts[(i>>4)*4+(i&3)]
   a=d;d=c;c=b;b=(b+((v<<r)|(v>>>(32-r))))|0
  }
  st[0]+=a;st[1]+=b;st[2]+=c;st[3]+=d
 }
 const out=new Uint8Array(16);st.forEach((v,i)=>put(out,i*4,v));return out
}
const XYZ=0x100246,weights=[0x4002,0x3e990abb,0x3f162c13,0x3dea747e,0]
function corePatch(ops,i,j,t,at){
 const k=ops.findIndex(r=>r[3]===0x208006&&r[4]===0&&r[5]===14)
 const pick=({[0x100072]:XYZ,[0x1000d2]:0x100386})[ops[k]?.[1]]
 check(k>0&&k<i&&i<j&&pick)
 const rgb=[0x100072,t],src=[XYZ,t],w=[0x100082,t],sw=[0x10003a,t],v=[0x100ff6,t]
 const x=[0x100012,t+1],sx=[0x10000a,t+1],dest=ops[j].slice(1,3)
 // The boosted bank offsets the A/B/C tags by 24. Normalize before
 // exact matching. t+2.w survives the center blend, which uses xyz only.
 const norm=[0x10003a,t+2],extra=[0x100042,t+1],sxtra=[0x10002a,t+1]
 const rows=[op(16,...w,...ops[i].slice(3)),
  // Plateau below L=0.16. Fade to zero near L=0.53. Only boosted A-C use this.
  op(50|8192,...extra,...sw,...lit(-2.7),...lit(1.43)),
  op(56,...extra,...sxtra,...lit(4.5)),
  op(50|8192,...w,...sw,...lit(-8),...lit(2.5)),
  op(50,...x,...sw,...lit(-2),...lit(3)),op(56,...w,...sw,...sw),op(56,...w,...sw,...sx),
  op(29,...x,0x20800a,0,14,...lit(3096/4096)),
  op(55,...w,...sx,...sxtra,...sw)]
 for(const offset of [0,8,16])for(const [tag,gain] of [[3076,3],[3075,1.5],[3077,5]]){
  rows.push(op(24,0x100022,t+1,...norm,...lit((tag+offset)/4096)),
   op(55,...x,0x10001a,t+1,...lit(gain),...(!offset&&tag===3076?lit(0):sx)))
 }
 rows.push(op(56,...w,...sw,...sx))
 ops.splice(j+1,0,op(50,...rgb,...src,...v,XYZ,dest[1]),op(24,...w,0x20801a,0,14,...lit(.025)),
   op(55,...rgb,0x100006,t+1,...src,XYZ,dest[1]),op(55,...dest,...v,...src,XYZ,dest[1]))
 ops.splice(i,0,...rows)
 // Use the shader's normalized iris distance before its register is reused.
 // Blend only the inner disk. Preserve outer shading and legacy material output.
 check(at<k&&[0x10000a,0x10001a,0x10002a,0x10003a].includes(ops[at][3]))
 const y=[0x100022,t+1],sy=[0x10001a,t+1],z=[0x100042,t+1],sz=[0x10002a,t+1]
 const rate=[0x20800a,0,14],target=ops[k].slice(1,3),original=[pick,target[1]]
 const center=[op(56,...rgb,...original,0x4002,...Array(4).fill(f(1))),
  op(29,...x,...rate,...lit(3096/4096)),
  op(0,...w,...rate,...lit(-24/4096)),
  op(55,0x100082,t+2,...sx,...sw,...rate)]
 // Exact rate tags, including Fixed. t+1.x=Donut, t+1.y=Full.
 for(const [off,dst,readback] of [[8,x,sx],[16,y,sy]]){
  for(const n of [3072,3075,3076,3077]){
   center.push(op(24,...w,...norm,...lit((n+off)/4096)),
    op(55,...dst,...sw,...lit(1),...(n===3072?lit(0):readback)))
  }
 }
 center.push(op(0,...x,...sx,...sy),
  op(24,...w,0x20801a,0,14,...lit(.025)),
  op(55,...x,...sw,...sx,...lit(0)),
  op(56,...z,...sz,...sx),
  // Full uses the unmasked linear emission tint, Donut uses zero.
  op(56,0x100072,t+2,0x208246,0,3,0x208246,0,3),
  op(56,0x100072,t+2,XYZ,t+2,0x100556,t+1),
  op(50,0x100072,t+2,...src,...vec([-1,-1,-1]),XYZ,t+2),
  op(50,...rgb,XYZ,t+2,0x100aa6,t+1,...src),
  op(54,...target,target[0]===0x100072?XYZ:0x100906,t))
 ops[ops.findIndex(r=>r[0]===0x2000068)][1]++
 ops.splice(k+1,0,...center)
 ops.splice(at,0,op(50|8192,...z,...ops[at].slice(3,5),...lit(-10),...lit(3.2)))
}
// Core 1.2. Only tagged dual materials use the fractional payload.
// Restore the two native constants before both native and 1.1 calculations.
function dual(ops,i,j,t,at){
 const first=ops[at],dot=ops[i],last=ops[j],dst=last.slice(1,3)
 corePatch(ops,i,j,t,at)
 const a=t+3,r=[0x20800a,0,14],p=[0x20801a,0,14]
 const D=(n,k)=>[0x100002|(16<<k),n],R=(n,k)=>[0x10000a|(k<<4),n]
 const X=D(a,0),Y=D(a,1),Z=D(a,2),W=D(a,3),x=R(a,0),y=R(a,1),z=R(a,2),w=R(a,3)
 let native=0
 for(const row of ops){
  for(let u=3;u+2<row.length;u++)if(row[u+1]===0&&row[u+2]===14&&[0x208006,0x208556,0x20800a,0x20801a].includes(row[u])){
   if(row[u]===0x208006||row[u]===0x208556){check(ops.indexOf(row)>ops.indexOf(first));native++}
   row.splice(u,3,0x100000|(row[u]&4095),a);row[0]-=1<<24
  }
 }
 check(native===2&&t+4<=32)
 ops.find(row=>row[0]===0x2000068)[1]++
 const init=[op(56,...Z,...first.slice(3,5),...lit(1)),op(29,...W,...p,...lit(1/32)),op(49,...Y,...p,...lit(1/16)),op(55,...W,...y,...w,...lit(0))]
 // Exact allowlist for the six banks. Only A/B/C can carry night boost.
 for(const off of [0,8,16,24,32,40])for(const tag of off<24?[3072,3075,3076,3077]:[3075,3076,3077]){
  init.push(op(24,...X,...r,...lit((tag+off+64)/4096)),op(55,...Y,...x,...w,...(!off&&tag===3072?lit(0):y)))
 }
 init.push(op(55,...W,...y,...w,...lit(0)),op(0,...X,...r,...lit(-64/4096)),op(55,...X,...w,...x,...r),op(55,...Y,...w,...lit(.025),...p))
 ops.splice(ops.indexOf(first)-1,0,...init)
 const L=D(t+1,3),l=R(t+1,3)
 ops.splice(ops.indexOf(dot),0,op(16,...L,...dot.slice(3)),op(50|8192,...L,...l,...lit(-2.7),...lit(1.43)))
 const Q=D(t,3),q=R(t,3),G=D(t+1,0),g=R(t+1,0),S=D(t+1,1),s=R(t+1,1)
 const rgb=[0x100072,t],src=[XYZ,t],base=[XYZ,dst[1]]
 const post=[op(56,...Q,...p,...lit(32)),op(26,...Q,...q)]
 for(const d of [D(t,0),D(t,1),D(t,2),G,S]){
  post.push(op(56,...Q,...q,...lit(d===S?4:32)),op(65,...d,...q),op(26,...Q,...q))
 }
 // q = half the night switch. Fixed has zero fractional strength.
 post.push(op(56,...X,...x,...lit(512)),op(26,...X,...x),op(56,...X,...x,...q),op(56,...X,...x,...lit(4)),
 op(50,...X,...x,...l,...lit(1)),op(50,...S,...s,...lit(-5),...lit(20)),op(0,...Z,...z,...lit(-1)),
 op(56|8192,...Z,...z,...s),op(56,...G,...g,...lit(.2/620)),op(56,...G,...g,...z),op(56,...G,...g,...x),
 op(50,...rgb,...src,0x100006,t+1,...base),op(55,...dst,0x100ff6,a,...src,...base))
 ops.splice(ops.indexOf(last)+5,0,...post)
}
async function core(bytes){
 const out=await build(bytes,['',0,'',0,true,100,10,false,true])
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',out))
 check(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')==='e703af31df34c8b5031ffc26e9c3c84c97c7e93ae9ff22fa9c26c686d398ddb2','Core parity check failed. Export blocked.')
 return out
}
function patch(part,[a,ip,b,sp,adaptive,radius=100,soft=10,night=false,isCore=false]){
 const code=read(part,44),stats=read(part,48)
 check(read(part,28)===5 && read(part,code)===0x58454853 && code+8+read(part,code+4)===stats)
 const ops=[]
 for(let pos=code+16;pos<stats;){
  const head=read(part,pos),len=(head&2047)===53?read(part,pos+4):(head>>>24)&127
  check(len&&pos+4*len<=stats)
  ops.push(Array.from({length:len},(_,k)=>read(part,pos+4*k)));pos+=4*len
 }
 const hits=[]
 ops.forEach((row,k)=>{
  if(row[0]!==0xa000010||row[3]!==XYZ||!weights.every((v,j)=>row[5+j]===v)||ops[k+1]?.[0]!==0x7000034)return
  for(let j=k+2;j<=k+4;j++){
   const x=ops[j]
   if(x[0]===0x9000032&&x[1]===0x100072&&x[3]===XYZ&&x[4]===row[4]&&[XYZ,0x100796].includes(x[5])&&x[7]===XYZ){hits.push([k,j]);break}
   if(![50,56].includes(x[0]&2047)||x[1]!==0x100072||x[2]===row[4])break
  }
 })
 if(!hits.length)return part
 const [dot,j]=hits[0],orig=ops[j],decl=ops.findIndex(x=>x[0]===0x2000068),t=ops[decl][1]
 const at=ops.findIndex((x,k)=>k>=3&&x[0]===0x7000031&&x[5]===0x4001&&x[6]===f(1)&&[75,52,14].every((v,l)=>(ops[k-3+l][0]&2047)===v))
 check(hits.length===1&&decl<at&&at<j&&t===read(part,stats+12)&&t<=30)
 ops[decl][1]+=2
 const before=ops.length,oldMovc=ops.filter(r=>(r[0]&2047)===55).length
 if(isCore)dual(ops,dot,j,t,at)
 else {
 const i=ip/100,s=sp/100,outer=linear(b).map(v=>v*s),delta=linear(a).map((v,k)=>v*i-outer[k])
 const light=orig.slice(3,5),scratch=[0x100072,t],w=[0x100082,t],scalar=[0x10003a,t]
 // Fixed mode holds the native maximum blend weight at 0.45.
 ops.splice(j,1,
  op(16,...w,...light,...weights),
  op(50|8192,...w,...scalar,...lit(adaptive?(night?-1.6:-.30):0),...lit(adaptive&&night?.85:.45)),
  op(50,0x100022,t,0x10000a,t,...lit(s-i),...lit(-s)),
  op(50,0x100072,t+1,0x100006,t,...vec(delta),...vec(outer)),
  op(50,...scratch,...light,0x100556,t,XYZ,t+1),
  op(50,...scratch,XYZ,t,0x100ff6,t,...light),
  op(50,...orig.slice(1,3),XYZ,t,...orig.slice(5)))
 ops.splice(at,0,op(50|8192,0x100012,t,...ops[at].slice(3,5),...lit(-100/soft),...lit(radius/soft)))
 }
 const words=ops.flat(),shift=8+words.length*4-read(part,code+4)
 const out=new Uint8Array(part.length+shift)
 out.set(part.subarray(0,code+16));out.set(part.subarray(stats),stats+shift)
 words.forEach((v,k)=>put(out,code+16+4*k,v))
 put(out,24,out.length);put(out,48,stats+shift);put(out,code+4,8+4*words.length);put(out,code+12,words.length+2)
 const added=ops.length-before,mc=ops.filter(r=>(r[0]&2047)===55).length-oldMovc
 for(const [index,n] of (isCore?[[0,added],[1,4],[4,added-mc-1],[19,1],[20,mc]]:[[0,7],[1,2],[4,7]]))put(out,stats+shift+8+4*index,read(part,stats+8+4*index)+n)
 out.set(checksum(out),4);return out
}
async function build(data,settings,scale=100){
 const src=new Uint8Array(data),cfg=settings.slice()
 await validate(src)
 check([cfg[1],cfg[3]].every(x=>Number.isInteger(x)&&x>=0&&x<=100)&&typeof cfg[4]==='boolean')
 check(Number.isInteger(scale)&&scale>0&&scale<=100)
 cfg[1]=cfg[1]*scale/100;cfg[3]=cfg[3]*scale/100
 const code=read(src,16),end=read(src,20),starts=[]
 for(let p=0;p<end;p++)if(src[p]===68&&read(src,p)===0x43425844)starts.push(p)
 check(starts.length===168)
 const out=new Uint8Array(src.length+524288)
 let pos=starts[72],changed=0
 out.set(src.subarray(0,pos))
 for(let k=72;k<168;k++){
  const at=starts[k],size=read(src,at+24)
  check(at+size===(starts[k+1]??end))
  let ref=-1
  for(let p=0;p<=code-8;p++)if(read(src,p)===at-code&&read(src,p+4)===size){check(ref<0);ref=p}
  check(ref>=0)
  const part=src.subarray(at,at+size),updated=patch(part,cfg)
  if(updated!==part)changed++
  put(out,ref,pos-code);put(out,ref+4,updated.length);out.set(updated,pos);pos+=updated.length
 }
 check(changed===64)
 put(out,20,pos);out.set(src.subarray(end),pos);pos+=src.length-end;put(out,12,pos)
 return out.slice(0,pos)
}
function zip(entries){
 const pieces=[],central=[];let pos=0
 const u=n=>[n&255,n>>>8&255],l=n=>[...u(n),...u(n>>>16)]
 for(const [name,bytes] of entries){
 let crc=-1;for(let x of bytes){crc^=x;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const fn=enc(name),base=[...u(20),...u(0),...u(0),...u(0),...u(33),...l(~crc),...l(bytes.length),...l(bytes.length),...u(fn.length),0,0]
 const head=new Uint8Array([80,75,3,4,...base,...fn]);pieces.push(head,bytes)
 central.push(80,75,1,2,20,0,...base,...Array(10).fill(0),...l(pos),...fn);pos+=head.length+bytes.length
 }
 return new Blob([...pieces,new Uint8Array(central),new Uint8Array([80,75,5,6,0,0,0,0,...u(entries.length),...u(entries.length),...l(central.length),...l(pos),0,0])],{type:'application/octet-stream'})
}
// Only vary an existing zero-valued emission vector. Leave other materials alone.
function emissionOffset(bytes,allowExisting=false){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.length),u=i=>d.getUint16(i,true)
 if(bytes.length<32)return -1
 const h=16+4*(bytes[12]+bytes[13]+bytes[14])+bytes[15]+u(6)+u(8)
 if(h+12>bytes.length)return -1
 const table=h+12+8*u(h+2),end=table+8*u(h+4),data=end+12*u(h+6)
 if(data+u(h)!==bytes.length)return -1
 let pos=-1
 for(let k=table;k<end;k+=8){
  if(d.getUint32(k,true)!==0x38a64362)continue
  if(pos>=0||u(k+6)!==12||u(k+4)%4||u(k+4)+12>u(h))return -1
  pos=data+u(k+4)
 }
 return pos>=0&&allowExisting?pos:pos>=0&&bytes.subarray(pos,pos+12).every(v=>v===0)?pos:-1
}
const brightnessSteps=[['Trace',3],['Low',8],['Gentle',16],['Soft',35],['Medium',70],['Bright',100]]
// Preserve each imported material independently. Never stack a shader on this mode.
async function savedPack(rows,assets){
 check(assets.length===3&&rows.length>=2&&rows.length<=64,'Expected three shared maps and a single face.')
 const base={Name:'',Description:'',Priority:0,Files:{},FileSwaps:{},Manipulations:[]}
 const group={Version:0,Name:'Glow brightness',Description:'Original materials plus lower emission levels where supported.',Priority:0,Type:'Single',DefaultSettings:0,Options:[]}
 const meta={FileVersion:3,Name:'Xela Luminis - Saved glow '+maps().faceId(rows[0].path),Version:'1.2.0',Author:'Xela Shade',Website:'',ModTags:[],Description:'Private eye material presets. No shader override.'}
 const files=[]
 for(const [i,m] of assets.entries()){
  check(maps().safe(m.path)&&!base.Files[m.path])
  maps().tex(m.bytes)
  base.Files[m.path]='eyes/'+i+'.tex';files.push([base.Files[m.path],m.bytes])
 }
 function add(name,bytes){
  const file='eyes/level'+group.Options.length+'.mtrl'
  files.push([file,bytes])
  group.Options.push({...base,Name:name,Files:{[rows[0].path]:file}})
 }
 let bright
 for(const row of rows){
  const m=await row.load()
  check(m.path===rows[0].path&&maps().faceId(m.path)&&maps().materialPaths(m.bytes).every(p=>base.Files[p]),'The saved material requires different maps.')
  if(row.preferred)group.DefaultSettings=group.Options.length
  add(row.variant,m.bytes)
  if(row.variant==='Bright - Xela')bright=m.bytes
 }
 if(bright&&rows.some(r=>r.variant==='Medium - Xela')){
  const pos=emissionOffset(bright,true)
  if(pos>=0)for(const [name,pct] of [['No emission',0],...brightnessSteps.slice(0,4)]){
   const bytes=new Uint8Array(bright),d=new DataView(bytes.buffer)
   for(let k=pos;k<pos+12;k+=4)d.setFloat32(k,d.getFloat32(k,true)*pct/100,true)
   add(name+' · '+pct+'%',bytes)
  }
 }
 return zip([['meta.json',meta],['default_mod.json',base],['group_001_saved.json',group]].map(([k,v])=>[k,enc(JSON.stringify(v))]).concat(files))
}
async function pack(data,settings,assets=[],face=null,progress=()=>{}){
 const cfg=settings.slice(),shader=data?await build(data,cfg):null
 const [a,i,b,s,adaptive]=cfg,mode=adaptive?(cfg[7]?'Night boost':'Adaptive'):'Fixed'
 const label=a+' '+i+'% / '+b+' '+s+'%'
 const base={Name:'',Description:'',Priority:0,Files:{},FileSwaps:{},Manipulations:[]}
 const meta={FileVersion:3,Name:'Xela Luminis - '+mode+' '+label.replace(' / ',' + '),Version:'1.2.0',Author:'Xela Shade',Website:'',ModTags:[],Description:'Shared iris shader. Disable other iris shader packs.'}
 const group={Version:0,Name:'Iris / Sclera',Description:mode,Priority:0,Type:'Single',DefaultSettings:0,Options:[{...base,Name:'Original - pass through'},{...base,Name:label,Files:{'shader/sm5/shpk/iris.shpk':'shaders/'+cfg.slice(0,4).join('_')+'.shpk'}}]}
 const custom=group.Options[1],entries=[]
 if(shader)entries.push([Object.values(custom.Files)[0],shader])
 else {custom.Files={};custom.Name='Textures';meta.Name='Xela Luminis - Textures';group.Name='Eye textures';group.Description='Original or custom'}
 if(assets.length){
  check(assets.length<=3)
  for(const [k,{path,bytes}] of assets.entries()){
   check(maps().safe(path)&&!custom.Files[path],'Check texture paths for duplicates.')
   maps().tex(bytes)
   const entry='textures/eye'+k+'.tex'
   custom.Files[path]=entry;entries.push([entry,bytes])
  }
  if(shader)meta.Name+=' + textures'
  else meta.Description='Texture replacements only. Requires a compatible material.'
 }
 if(face){
  const id=maps().faceId(face.path)
  check(shader&&id&&assets.length===3,'Choose a face, shader and all three textures.')
  check(maps().materialPaths(face.bytes).every(p=>assets.some(a=>a.path===p)),'This material uses different texture paths. Choose its matching base, normal and mask.')
  if(cfg[7]&&adaptive){
   const at=emissionOffset(face.bytes,true)
   check(at>=0,'Cannot isolate constant emission in this material. Turn off Night boost.')
   const copy=new Uint8Array(face.bytes)
   copy.fill(0,at,at+12)
   face={...face,bytes:copy}
  }
  custom.Files[face.path]='materials/'+id+'.mtrl'
  entries.push([custom.Files[face.path],face.bytes])
  custom.Name=id+' · '+label
  const offset=emissionOffset(face.bytes)
  if(!(cfg[7]&&adaptive)&&offset>=0&&i>0&&a!=='000000'){
   group.Name='Glow brightness'
   group.Description='Extra material emission in the iris color. Start low to preserve texture detail.'
   custom.Name='Base glow · 0% extra'
   for(const [level,pct] of brightnessSteps){
    const bytes=new Uint8Array(face.bytes),d=new DataView(bytes.buffer)
    linear(a).forEach((channel,k)=>d.setFloat32(offset+4*k,channel*(i/100)*(pct/100),true))
    const file='materials/'+id+'_'+pct+'.mtrl'
    entries.push([file,bytes])
    group.Options.push({...custom,Name:level+' · '+pct+'%',Files:{...custom.Files,[face.path]:file}})
   }
  }
  meta.Name='Xela Luminis - '+id+' '+mode+' '+label.replace(' / ',' + ')
 }
 if(shader){
  const key='shader/sm5/shpk/iris.shpk'
  const off={...custom,Name:'No Studio glow · keep eyes',Files:{...custom.Files}}
  delete off.Files[key]
  if(group.Options.length===2&&(i||s)){
   group.Name='Glow brightness'
   group.Description=cfg[7]&&adaptive?'Night boost responds to scene light. Included face emission is disabled.':'Scales both shader strengths together. Bright keeps your exact settings. Existing material emission stays unchanged.'
   group.Options.pop()
   for(const [level,pct] of brightnessSteps){
    progress(level)
    const file=pct===100?custom.Files[key]:'shaders/glow_'+pct+'.shpk'
    if(pct!==100)entries.push([file,await build(data,cfg,pct)])
    group.Options.push({...custom,Name:level+' · '+pct+'%',Files:{...custom.Files,[key]:file}})
   }
  }
  if(assets.length&&(i||s))group.Options.splice(1,0,off)
 }
 check(entries.length,'Choose a shader or texture.')
 return zip([['meta.json',meta],['default_mod.json',base],['group_001_lab.json',group]].map(([n,x])=>[n,enc(JSON.stringify(x,null,2))]).concat(entries))
}
return {core,zip,savedPack,emissionOffset,build,pack,validate,linear,checksum,hash}
})()
if(typeof module!=='undefined')module.exports=Studio
