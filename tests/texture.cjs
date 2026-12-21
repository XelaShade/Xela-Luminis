const assert=require('node:assert/strict'),T=require('../builder/texture.js'),S=require('../builder/engine.js')
async function main(){
 const a=T.encode(8,8,new Uint8Array(256).fill(129))
 assert.equal(a.length,420)
 assert.equal(T.tex(a).w,8)
 assert(a.subarray(80).every(x=>x===129))
 assert.throws(()=>T.tex(a.slice(0,-1)))
 assert(!T.safe('chara/../../bad.tex'))
 const path='chara/common/texture/eye/eye02_base.tex'
 const pack=await S.pack(null,['00ff00',100,'000000',0,true], [{path,bytes:a}])
 const rows=await T.inspect(new Uint8Array(await pack.arrayBuffer()))
 assert.equal(rows.length,1);assert.equal(rows[0].path,path)
 assert.deepEqual((await rows[0].load()).bytes,a)
 const target='chara/human/c0801/obj/face/f0002/material/mt_c0801f0002_iri_a.mtrl'
 assert.equal(T.faceId(target),'c0801f0002')
 assert(!T.faceId(target.replace('mt_c0801','mt_c1401')))
 assert.throws(()=>T.materialPaths(new Uint8Array(64)))
 const sample=new Uint8Array(256),header=new DataView(sample.buffer)
 header.setUint32(0,0x1030000,true);header.setUint16(4,256,true)
 header.setUint16(8,180,true);sample[12]=3
 const paths=['base','norm','mask'].map(x=>'chara/test/eye_'+x+'.tex')
 let cursor=0
 for(const [index,name] of [...paths,'iris.shpk'].entries()){
  header.setUint16(index===3?10:16+index*4,cursor,true)
  sample.set(new TextEncoder().encode(name),28+cursor);cursor+=name.length+1
 }
 assert.deepEqual(T.materialPaths(sample),paths)
 sample[28+cursor-2]=88
 assert.throws(()=>T.materialPaths(sample))
 const dds=new Uint8Array(128+256),d=new DataView(dds.buffer)
 for(const [p,n] of [[0,0x20534444],[4,124],[12,8],[16,8],[88,32],[92,255],[96,65280],[100,16711680]])d.setUint32(p,n,true)
 dds.set([13,63,99,0],128)
 const tex=await T.decode({name:'demo.dds',arrayBuffer:()=>dds.buffer,size:dds.length})
 assert.deepEqual([...tex.bytes.slice(80,84)],[99,63,13,255])
 console.log('Mipmaps, DDS, ZIP and texture redirects passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
