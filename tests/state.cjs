// Exercise the real converter event handlers with small private fixtures.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
const [archive,material]=process.argv.slice(2)
const nodes={},noop=()=>{},created=[]
function element(){return {append:noop,after:noop,getAttribute:noop,addEventListener:noop,setAttribute:noop,click:noop,options:[{},{}],classList:{toggle:noop},checked:false,value:'',selectedIndex:0,replaceChildren(...options){this.options=options}}}
for(const [,id] of fs.readFileSync(__dirname+'/../builder/index.html','utf8').matchAll(/id="([^"]+)"/g))nodes[id]=element()
nodes.gain.value='100'
const doc={getElementById:id=>nodes[id],createElement:()=>{const item=element();created.push(item);return item}}
let preview,download
const env=vm.createContext({URL:{createObjectURL:blob=>{download=blob;return "blob:test"}},setTimeout:noop,drawPreview:maps=>preview=maps,document:doc,Option:function(label,value){this.label=label;this.value=value},Studio:require('../builder/engine.js'),Texture:require('../builder/texture.js'),TextEncoder,TextDecoder})
vm.runInContext(fs.readFileSync(__dirname+'/../builder/guide.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../builder/convert.js','utf8').replace(/fresh\(\)\s*\}\)\(\)\s*$/,'fresh();globalThis.sl=()=>slots;globalThis.nameOf=convertedName;})()'),env)
const load=async(node,f)=>{node.files=[f];await node.onchange()}
const file=p=>new File([fs.readFileSync(p)],path.basename(p))
const loose=()=>{nodes.origin.selectedIndex=1;nodes.origin.onchange()}
const pack=()=>{nodes.origin.selectedIndex=0;nodes.origin.onchange()}
const tex=new File([env.Texture.encode(8,8,new Uint8Array(256))],'eye.tex')
const fields=()=>created.filter(i=>i.type==='file').slice(-3)
async function run(){
 let errors=0
 function check(label,test){try{assert(test);console.log('PASS',label)}catch{errors++;console.log('FAIL',label)}}
 loose()
 nodes.title.value='My eyes';nodes.author.value='Artist'
 for(const field of fields())await load(field,tex)
 check('base preview available before path selection',preview.some(([k])=>/_base\.tex$/.test(k)))
 await load(nodes.template,file(archive))
 check('face setup resolves',nodes.setupMsg.textContent.includes('ready'))
 await load(nodes.material,file(material))
 nodes.confirm98.checked=true;nodes.confirm98.onchange()
 check('switch material without duplicate texture slots',env.sl().length===3&&!nodes.export98.disabled)
 check('legacy XL name cleaned',env.nameOf('Xela Luminis - Xela Luminis - Windea Dual Tone · Teal Mint · mt_c0801f0002_iri_a v0.9.9')==='[XL] Windea Dual Tone')
 const clear=created.find(i=>i.textContent==='Clear')
 clear.onclick()
 check('clearing one map blocks incomplete conversion',nodes.export98.disabled&&preview.length===2)
 await load(fields()[0],tex)
 nodes.confirm98.checked=true;nodes.confirm98.onchange()
 check('replacement map restores export',!nodes.export98.disabled)
 const [base,normal]=env.sl()
 const first=base.path.value
 base.path.value=normal.path.value;normal.path.value=first
 nodes.confirm98.onchange()
 check('swapped base and normal paths rejected',nodes.export98.disabled)
 normal.path.value=base.path.value;base.path.value=first
 nodes.kind.selectedIndex=1;nodes.kind.oninput()
 check('texture-only mode hides inactive material target',nodes.target.hidden&&nodes.audit98.hidden)
 await load(fields()[1],new File(['bad'],'broken.dds'))
 nodes.confirm98.checked=true;nodes.confirm98.onchange()
 check('failed texture cannot silently disappear from export',nodes.export98.disabled)
 await load(fields()[1],tex)
 nodes.confirm98.checked=true;nodes.confirm98.onchange()
 check('valid replacement unblocks textures only',!nodes.export98.disabled)
 nodes.kind.selectedIndex=0;nodes.kind.oninput()
 check('switch back restores face settings',!nodes.target.hidden&&!nodes.audit98.hidden)
 pack()
 await load(nodes.input98,file(archive))
 nodes.preset.selectedIndex=2;nodes.hex98.value='#00ff';nodes.confirm98.checked=true;nodes.confirm98.onchange()
 check('invalid tint blocked',nodes.export98.disabled)
 nodes.hex98.value='#00FF99';nodes.hex98.oninput()
 check('valid tint accepted',!nodes.export98.disabled)
 nodes.gain.value='50';nodes.gain.oninput();nodes.export98.onclick()
 const output=await env.Texture.inspect(new Uint8Array(await download.arrayBuffer()),true)
 check('four preset materials in custom tint export',output.faces.length===4)
 for(const f of output.faces){
  const m=await f.load()
  const offset=env.Studio.emissionOffset(m.bytes,true)
  const dv=new DataView(m.bytes.buffer,m.bytes.byteOffset)
  check(f.variant+' tint scaled correctly',[0,.5,.3].every((v,i)=>Math.abs(dv.getFloat32(offset+i*4,true)-v)<1e-6))
 }
 let done
 const pending=load(nodes.input98,{name:'old.pmp',size:8,arrayBuffer:()=>new Promise(r=>done=r)})
 loose();done(new ArrayBuffer(8));await pending
 check('stale archive ignored',!nodes.loose.hidden&&nodes.export98.disabled&&!nodes.report98.textContent.includes('ZIP'))
 await load(nodes.template,file(archive))
 await load(nodes.template,new File(['broken'],'bad.pmp'))
 check('failed replacement clears previous setup paths',env.sl().every(s=>!s.path.value))
 // A file that finishes decoding after a newer selection must not replace it.
 const current=fields()[0]
 let resume
 const old=load(current,{name:'old.tex',size:420,arrayBuffer:()=>new Promise(r=>resume=r)})
 await load(current,tex)
 resume(env.Texture.encode(8,8,new Uint8Array(256).fill(177)).buffer)
 await old
 check('newer texture wins async race',env.sl()[0].bytes[80]===0)
 const pendingClear=load(current,{name:'old.tex',size:420,arrayBuffer:()=>new Promise(r=>resume=r)})
 created.filter(i=>i.textContent==='Clear').slice(-3)[0].onclick()
 resume(await tex.arrayBuffer());await pendingClear
 check('cleared texture stays cleared after decoding',!env.sl()[0].bytes)
 pack()
 await load(nodes.input98,file(path.join(path.dirname(archive),'plain.pmp')))
 nodes.kind.selectedIndex=1;nodes.kind.oninput()
 check('texture-only title stays clean',!nodes.name.textContent.includes('Textures · Textures'))
 assert.equal(errors,0)
}
run().catch(e=>{console.error(e);process.exitCode=1})
