'use strict';
// Xela Luminis 0.7. No external dependencies. See research/build_lab.py.
const Studio = (() => {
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
 check(Array.from(h,x=>x.toString(16).padStart(2,'0')).join('')===hash,'Unknown shader revision. This build requires the exact supported iris.shpk.')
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
function patch(part,[a,ip,b,sp,adaptive]){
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
   if(x[0]===0x9000032&&x[1]===0x100072&&x[3]===XYZ&&x[4]===row[4]&&[XYZ,0x100796].includes(x[5])&&x[7]===XYZ){hits.push(j);break}
   if(![50,56].includes(x[0]&2047)||x[1]!==0x100072||x[2]===row[4])break
  }
 })
 if(!hits.length)return part
 const j=hits[0],orig=ops[j],decl=ops.findIndex(x=>x[0]===0x2000068),t=ops[decl][1]
 const at=ops.findIndex((x,k)=>k>=3&&x[0]===0x7000031&&x[5]===0x4001&&x[6]===f(1)&&[75,52,14].every((v,l)=>(ops[k-3+l][0]&2047)===v))
 check(hits.length===1&&decl<at&&at<j&&t===read(part,stats+12)&&t<=30)
 ops[decl][1]+=2
 const i=ip/100,s=sp/100,outer=linear(b).map(v=>v*s),delta=linear(a).map((v,k)=>v*i-outer[k])
 const light=orig.slice(3,5),scratch=[0x100072,t],w=[0x100082,t],scalar=[0x10003a,t]
 // Fixed mode holds the native maximum blend weight at 0.45.
 ops.splice(j,1,
  op(16,...w,...light,...weights),
  op(50|8192,...w,...scalar,...lit(adaptive?-.30:0),...lit(.45)),
  op(50,0x100022,t,0x10000a,t,...lit(s-i),...lit(-s)),
  op(50,0x100072,t+1,0x100006,t,...vec(delta),...vec(outer)),
  op(50,...scratch,...light,0x100556,t,XYZ,t+1),
  op(50,...scratch,XYZ,t,0x100ff6,t,...light),
  op(50,...orig.slice(1,3),XYZ,t,...orig.slice(5)))
 ops.splice(at,0,op(50|8192,0x100012,t,...ops[at].slice(3,5),...lit(-10),...lit(10)))
 const words=ops.flat(),shift=8+words.length*4-read(part,code+4)
 const out=new Uint8Array(part.length+shift)
 out.set(part.subarray(0,code+16));out.set(part.subarray(stats),stats+shift)
 words.forEach((v,k)=>put(out,code+16+4*k,v))
 put(out,24,out.length);put(out,48,stats+shift);put(out,code+4,8+4*words.length);put(out,code+12,words.length+2)
 for(const [index,n] of [[0,7],[1,2],[4,7]])put(out,stats+shift+8+4*index,read(part,stats+8+4*index)+n)
 out.set(checksum(out),4);return out
}
async function build(data,settings){
 const src=new Uint8Array(data),cfg=settings.slice()
 await validate(src)
 check([cfg[1],cfg[3]].every(x=>Number.isInteger(x)&&x>=0&&x<=100)&&typeof cfg[4]==='boolean')
 const code=read(src,16),end=read(src,20),starts=[]
 for(let p=0;p<end;p++)if(src[p]===68&&read(src,p)===0x43425844)starts.push(p)
 check(starts.length===168)
 const out=new Uint8Array(src.length+65536)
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
async function pack(data,settings){
 const cfg=settings.slice(),shader=await build(data,cfg)
 const [a,i,b,s,adaptive]=cfg,mode=adaptive?'Adaptive':'Fixed'
 const label=a+' '+i+'% / '+b+' '+s+'%'
 const base={Name:'',Description:'',Priority:0,Files:{},FileSwaps:{},Manipulations:[]}
 const meta={FileVersion:3,Name:'Xela Luminis - '+mode+' '+label.replace(' / ',' + '),Version:'0.7.0-alpha.1',Author:'Xela Shade',Website:'',ModTags:[],Description:'Shared iris shader. Disable other iris shader packs.'}
 const group={Version:0,Name:'Iris / Sclera',Description:mode,Priority:0,Type:'Single',DefaultSettings:0,Options:[{...base,Name:'Original - pass through'},{...base,Name:label,Files:{'shader/sm5/shpk/iris.shpk':'shaders/'+cfg.slice(0,4).join('_')+'.shpk'}}]}
 return zip([['meta.json',meta],['default_mod.json',base],['group_001_lab.json',group]].map(([n,x])=>[n,enc(JSON.stringify(x,null,2))]).concat([[Object.values(group.Options[1].Files)[0],shader]]))
}
return {build,pack,validate,linear,checksum,hash}
})()
if(typeof module!=='undefined')module.exports=Studio
