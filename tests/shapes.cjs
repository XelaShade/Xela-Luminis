const fs=require('node:fs'),assert=require('node:assert/strict'),Texture=require('../builder/texture.js')
const dir=process.argv[2],rates=[3076,3075,3077,3072]
;(async()=>{
 for(const boost of [false,true])for(const [mode,name] of [[3,'adaptive']]){
  const pack=await Texture.inspect(new Uint8Array(fs.readFileSync(dir+'/'+(boost?'boost-':'')+name+'.pmp')),true)
  assert.equal(pack.faces.length,4)
  for(const [i,f] of pack.faces.entries()){
   const {bytes}=await f.load(),d=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
   const u=i=>d.getUint16(i,true), h=16+4*(bytes[12]+bytes[13]+bytes[14])+u(8)+bytes[15]+u(6)
   const table=h+12+8*u(h+2),base=bytes.length-u(h)
   const fields=new Map()
   for(let p=table;p<table+8*u(h+4);p+=8)fields.set(d.getUint32(p,true),d.getFloat32(base+u(p+4),true))
   assert.equal(fields.get(0x8ea14846)*4096,rates[i]+(mode%3)*8+(boost&&i!==3?24:0))
   assert.equal(fields.get(0x7918d232),Math.fround(.025))
  }
  console.log(name,boost,'all four shape tags passed')
 }
})()
