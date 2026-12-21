// Node 24. Supply clean shader, output directory, Windea PMP and incomplete overlay.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
const [shader,dir,pack,incomplete]=process.argv.slice(2)
const nodes={},noop=()=>{}
for(const [,id] of fs.readFileSync(__dirname+'/../builder/index.html','utf8').matchAll(/id="([^"]+)"/g)){
 assert(!nodes[id],id)
 nodes[id]={append:noop,after:noop,getAttribute:noop,addEventListener:noop,options:[{},{}],classList:{toggle:noop},checked:false,value:'',selectedIndex:0,replaceChildren(...options){this.options=options}}
}
nodes.gain.value='100'
const get=k=>nodes[k+'98']
let result
let inputs=[]
const doc={getElementById:id=>nodes[id],createElement:()=>{const item={click:noop,append:noop,after:noop,getAttribute:noop,addEventListener:noop,setAttribute:noop};inputs.push(item);return item}}
vm.runInNewContext(fs.readFileSync(__dirname+'/../builder/guide.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../builder/convert.js','utf8'),{
 drawPreview:noop,document:doc,Option:function(label,value){this.label=label;this.value=value},URL:{createObjectURL:b=>{result=b;return 'blob:test'}},setTimeout:noop,
 Studio:require('../builder/engine.js'),Texture:require('../builder/texture.js'),TextEncoder,TextDecoder})
async function load(k,p){
 const data=fs.readFileSync(p)
 get(k).files=[new File([data],path.basename(p))]
 await get(k).onchange()
}
async function save(id,name){
 const button=get(id);assert(!button.disabled,get('report').textContent)
 result=null;button.onclick();assert(result);fs.writeFileSync(path.join(dir,name),new Uint8Array(await result.arrayBuffer()),{flag:'wx'})
}
;(async()=>{
 await load('input',pack)
 console.log(get('report').textContent,nodes.race.value,nodes.gender.value,nodes.clan.value,nodes.faceNumber.value,get('path').value)
 assert(get('report').textContent.startsWith('Ready'))
 assert(get('path').value.endsWith('mt_c0801f0002_iri_a.mtrl'))
 for(const [i,name] of [[3,'adaptive']]){
  if(i===3)nodes.gain.value='150';if(i===3){nodes.protect.value='0';nodes.fade.value='80'}
  nodes.emissionShape.selectedIndex=i; nodes.emissionShape.onchange()
  for(const b of [false,true]){
   nodes.boost.checked=b;nodes.boost.onchange();get('confirm').checked=true;get('confirm').onchange()
   await save('export',(b?'boost-':'')+name+'.pmp')
   console.log(name,b)
  }
 }
 await load('shader',shader);await save('build','core.pmp')
})()
