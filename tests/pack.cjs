const T=require('../builder/texture'),S=require('../builder/engine'),assert=require('node:assert/strict')
const tex=T.encode(8,8,new Uint8Array(256))
const base='chara/common/texture/eye/eye02_base.tex'
async function pack(bytes,files={[base]:'eye.tex'}){
 const json=x=>new TextEncoder().encode(JSON.stringify(x))
 const z=S.zip([['meta.json',json({Name:'Artist pack',Author:'Artist'})],['default_mod.json',json({Files:files})],['eye.tex',bytes]])
 return T.inspect(new Uint8Array(await z.arrayBuffer()),'auto')
}
;(async()=>{
 const good=await pack(tex)
 assert.deepEqual((await good.sets[0].load()).maps[0][1],tex)
 const bad=await pack(tex.slice(0,90))
 await assert.rejects(bad.sets[0].load(),/mip|truncated/i)
 const partial=await pack(tex,{[base]:'eye.tex',[base.replace('base','mask')]:'missing.tex'})
 await assert.rejects(partial.sets[0].load(),/missing/i)
 const path='chara/human/c0801/obj/face/f0002/material/v0001/mt_c0801f0002_iri_a.mtrl'
 assert.equal(T.faceId(path),'c0801f0002')
 assert.equal(T.faceId(path.replace('f0002_','f0003_')),'')
 console.log('Texture integrity, missing files and versioned paths passed')
})()
