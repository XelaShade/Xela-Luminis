const fs=require('node:fs'),run=require('node:child_process').execFileSync
const T=require('../builder/texture.js'),assert=require('node:assert/strict')
fs.mkdirSync('qa',{recursive:true})
// Synthetic fixture for the canvas stub. No game files are needed.
fs.writeFileSync('qa/logo.raw',Buffer.alloc(1200*528*4,150))
const pixels=Buffer.alloc(256*256*4,255)
for(let i=0;i<65536;i++){
 const d=Math.hypot(i%256-128,(i>>8)-128)
 const a=d<20?0:d<78?Math.round(45+d):230
 pixels.set([a,a,a,255],4*i)
}
fs.writeFileSync('qa/sample_base.tex',T.encode(256,256,pixels))
for(const name of ['adaptive','texture','ttmp','start','layout','keepdark','dark','phone']){
 const args=['tests/'+name+'.cjs']
 if(!['adaptive','texture','ttmp'].includes(name))args.push('index.html','qa/sample_base.tex')
 run(process.execPath,args,{stdio:'inherit'})
}
assert(!fs.readFileSync('qa/darktrue.pmp').equals(fs.readFileSync('qa/darkfalse.pmp')))

// Reject both changed file lengths and same-size revisions before patching.
const Studio=require('../builder/engine.js')
async function checkRevisions(){
 await assert.rejects(Studio.core(new Uint8Array(16)),/Unsupported file size/)
 await assert.rejects(Studio.core(new Uint8Array(5780003)),/Unknown shader revision/)
 console.log('Unsupported shader revisions blocked')
}
checkRevisions().catch(error=>{console.error(error);process.exitCode=1})
