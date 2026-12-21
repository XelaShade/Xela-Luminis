// Evaluate the scalar instructions emitted by corePatch on controlled light samples.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=fs.readFileSync(__dirname+'/../builder/engine.js','utf8')
const emit=vm.runInNewContext(src.replace('return {core,zip','return {corePatch,zip')+';Studio.corePatch')
const decl=[0x2000068,10],rad=[0,0,0,0x10000a,1],k=[0,0x100072,2,0x208006,0,14],dot=[0],j=[0,0x100072,4]
const ops=[decl,rad,k,dot,j]
emit(ops,3,4,10,1)
const norm=ops.slice(ops.indexOf(k)+2,ops.indexOf(k)+5)
const light=ops.slice(ops.findIndex(r=>(r[0]&2047)===16)+1,ops.indexOf(dot))
function run(tag,L){
 const reg={'10.3':L}
 for(const r of [...norm,...light]){
  if(r===light[0])reg["10.3"]=L // dot product result
  let p=3
  function read(){
   const type=r[p++],n=r[p++]
   if(type===0x4001)return new Float32Array(new Uint32Array([n]).buffer)[0]
   if(type===0x20800a){assert.equal(r[p++],14);return tag/4096}
   const v=reg[n+'.'+((type>>4)&3)]
   assert(Number.isFinite(v));return v
  }
  const a=read(),b=read()
  let v
  switch(r[0]&2047){
   case 0:v=a+b;break
   case 24:v=+(a===b);break
   case 29:v=+(a>=b);break
   case 50:v=a*b+read();break
   case 55:{const c=read();v=a?b:c;break}
   case 56:v=a*b;break
   default:throw Error('Unexpected opcode')
  }
  assert.equal(p,r.length)
  reg[r[2]+'.'+Math.log2((r[1]>>4)&15)]=Math.fround(r[0]&8192?Math.max(0,Math.min(1,v)):v)
 }
 return reg['10.3']
}
for(const shape of [0,8,16])for(const [base,gain] of [[3076,3],[3075,1.5],[3077,5],[3072,0]]){
 for(const L of Array.from({length:1001},(_,i)=>i/1000)){
  const t=Math.min(1,Math.max(0,2.5-8*L))
  assert(Math.abs(run(base+shape,L)-gain*t*t*(3-2*t))<1e-5)
  assert(Math.abs(run(base+shape+24,L)-gain*4.5*Math.max(0,Math.min(1,1.43-2.7*L)))<1e-5)
 }
}
console.log('Scalar Core response checks passed')
