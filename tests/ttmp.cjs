const T=require('../builder/texture.js'),S=require('../builder/engine.js'),fs=require('node:fs'),assert=require('node:assert/strict')
const face='chara/human/c0801/obj/face/f0002/material/mt_c0801f0002_iri_a.mtrl'
const eye='chara/common/texture/eye/eye01_base.tex'
async function run(){
 const tex=T.encode(8,8,new Uint8Array(256).fill(45))
 const raw=Buffer.alloc(128+16+tex.length)
 ;[128,2,tex.length,0,0,1,0].forEach((v,i)=>raw.writeUInt32LE(v,i*4))
 raw.writeUInt16LE(tex.length+16,28)
 raw.writeUInt32LE(16,128);raw.writeUInt32LE(32000,136);raw.writeUInt32LE(tex.length,140)
 raw.set(tex,144)
 async function load(manifest,bytes){
  const zip=S.zip([['TTMPL.mpl',Buffer.from(manifest)],['TTMPD.mpd',bytes]])
  return T.inspect(new Uint8Array(await zip.arrayBuffer()),'auto','Example.ttmp')
 }
 const entry={FullPath:eye,ModOffset:0,ModSize:raw.length}
 const simple=JSON.stringify({SimpleModsList:[entry],Name:'Demo',Author:'Artist'})
 const legacy=JSON.stringify(entry)+'\n'+JSON.stringify({...entry,FullPath:eye.replace('base','norm')})
 const wizard=JSON.stringify({ModPackPages:[{ModGroups:[{SelectionType:'Single',OptionList:[{Name:'Teal',ModsJsons:[entry]}]}]}]})
 for(const m of [simple,legacy,wizard]){
  const rows=await load(m,raw)
  const bundle=await rows.sets[0].load()
  assert.deepEqual(bundle.maps[0][1],tex)
 }
 await assert.rejects(load(simple,raw.subarray(0,100)))
 if(process.argv[2]){
  const [a,b]=process.argv.slice(2).map(p=>fs.readFileSync(p+'.sq'))
  const m=JSON.stringify({SimpleModsList:[{FullPath:face,ModOffset:0,ModSize:a.length},{FullPath:eye,ModOffset:a.length,ModSize:b.length}]})
  const rows=await load(m,Buffer.concat([a,b]))
  const data=await rows.faces[0].load(),bundle=await rows.faces[0].bundle([eye])
  for(const [i,x] of [data.bytes,bundle.maps[0][1]].entries())assert(Buffer.from(x).equals(fs.readFileSync(process.argv[i+2])))
 }
 console.log('TexTools import checks passed')
}
run().catch(e=>{console.error(e);process.exitCode=1})
