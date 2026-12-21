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
 const picker=nodes.face98
 const select=async(id,val)=>{
  const n=nodes[id]
  const opt=n.options.find(o=>o.label===val)
  assert(opt,'missing '+id+' '+val)
  n.value=String(opt.value)
  await n.onchange()
 }
 const ids=vm.runInContext('eyeGuide.map(faceCode)',env)
 assert.equal(ids.length,new Set(ids).size)
 console.log(ids.length+' distinct guide entries')
 await load(nodes.input98,file(archive))
 assert(!nodes.character.hidden,nodes.report98.textContent)
 console.log(nodes.race.options.map(o=>o.label),nodes.report98.textContent)
 for(const [race,clan,id] of [["Miqo'te",'Seeker of the Sun','c0801f0002'],['Au Ra','Xaela','c1401f0102']]){
  await select('race',race)
  assert.equal(nodes.gender.value,'Female')
  assert.equal(nodes.clan.value,clan)
  assert.equal(nodes.faceNumber.value,'2')
  assert.equal(picker.options.length,23)
  assert(!picker.options.some(o=>/c\d{4}f/.test(o.label)))
  if(race==="Miqo'te")await select('face98','Windea Bright')
  assert.equal(picker.options.find(o=>o.value===picker.value).label,'Windea Bright')
  assert(!nodes.patternRow.hidden,nodes.report98.textContent)
  await select('pattern','Limbal ring')
  assert(nodes.path98.value.includes(id),nodes.report98.textContent)
  assert.equal(nodes.confirm98.checked,false)
  nodes.confirm98.checked=true;nodes.confirm98.onchange()
  assert(!nodes.export98.disabled,nodes.out98.textContent)
  nodes.export98.onclick()
  const bytes=new Uint8Array(await download.arrayBuffer())
  const rows=await env.Texture.inspect(bytes,true)
  assert.equal(rows.faces.length,4)
  assert(rows.faces.every(r=>r.path.includes(id)))
  if(material)fs.writeFileSync(path.join(material,id+'.pmp'),bytes)
  console.log(race,clan,id,'4 presets')
 }
 loose()
 await load(nodes.template,file(archive))
 assert.equal(nodes.race.value,'Au Ra')
 await select('setupChoice','Windea Bright')
 assert(nodes.path98.value.includes('c1401f0102'),nodes.setupMsg.textContent)
 await select('race',"Miqo'te")
 assert(nodes.path98.value.includes('c0801f0002'))
 console.log('Setup face switching passed')
}
run().catch(e=>{console.error(e);process.exitCode=1})
