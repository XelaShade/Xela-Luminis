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
 if(pack){
  await load('input',pack)
  const opts=get('face').options;assert(opts?.length>1,get('report').textContent)
  const pick=opts.find(o=>o.label.includes('Teal Mint'))||opts[1]
  get('face').value=String(pick.value);await get('face').onchange()
  console.log(pick.label,get('report').textContent)
  assert(get('report').textContent.startsWith('Ready'))
  if(pick.label.includes('Teal Mint')){
   get('confirm').checked=true;nodes.preset.selectedIndex=1;nodes.preset.onchange()
   assert(!nodes.boost.checked)
   await save('export','mint.pmp')
   for(const [i,name] of [[1,'donut'],[2,'full']]){
    nodes.emissionShape.selectedIndex=i;nodes.emissionShape.onchange()
    assert(!get('confirm').checked)
    get('confirm').checked=true;get('confirm').onchange()
    await save('export',name+'.pmp')
   }
   nodes.boost.checked=true;nodes.boost.onchange()
   assert(!get('confirm').checked&&get('export').disabled)
   for(const [i,name] of ['mint','donut','full'].entries()){
    nodes.emissionShape.selectedIndex=i;nodes.emissionShape.onchange()
    get('confirm').checked=true;get('confirm').onchange()
    await save('export','boost-'+name+'.pmp')
   }
   for(const [i,name] of ['mint','donut','full'].entries()){
    await load('input',path.join(dir,'boost-'+name+'.pmp'))
    assert.equal(nodes.emissionShape.selectedIndex,i)
    assert(nodes.boost.checked)
   }
   for(const [i,name] of [[1,'donut'],[2,'full']]){
    await load('input',path.join(dir,name+'.pmp'))
    assert.equal(nodes.emissionShape.selectedIndex,i)
    assert(!nodes.boost.checked)
   }
  }
 }
 if(fs.existsSync(path.join(dir,'mint.pmp'))){
  await load('input',path.join(dir,'mint.pmp'))
  assert.equal(get('variants').hidden,true)
  assert.equal(get('face').options.length,2)
  assert(get('report').textContent.startsWith('Ready'))
  get('confirm').checked=true;get('confirm').onchange()
  await save('export','roundtrip.pmp')
  const files=await require('../builder/texture.js').inspect(new Uint8Array(fs.readFileSync(path.join(dir,'mint.pmp'))),true)
  const mat=await files.faces[0].load()
  nodes.origin.selectedIndex=1;nodes.origin.onchange()
  nodes.material.files=[new File([mat.bytes],path.basename(mat.path))]
  await nodes.material.onchange()
  assert(get('export').disabled)
  assert.equal(inputs.filter(x=>x.type==='file').length,3)
  for(const field of inputs.filter(x=>x.type==='file')){
   field.files=[new File([require('../builder/texture.js').encode(8,8,new Uint8Array(256))],'eye.tex')]
   await field.onchange()
  }
  nodes.title.value='Iris';nodes.author.value='Artist';get('confirm').checked=true;get('confirm').onchange()
  await save('export','loose.pmp')
  const setup=new File([fs.readFileSync(path.join(dir,'mint.pmp'))],'Working XL.pmp')
  nodes.template.files=[setup]
  await nodes.template.onchange()
  assert.match(nodes.setupMsg.textContent,/Face setup ready/)
  get('confirm').checked=true;get('confirm').onchange()
  await save('export','setup-loose.pmp')
  nodes.kind.selectedIndex=1;nodes.kind.oninput();get('confirm').checked=true;get('confirm').onchange()
  await save('export','plain.pmp')
  nodes.origin.selectedIndex=0;nodes.origin.onchange()
  await load('input',path.join(dir,'plain.pmp'))
  nodes.kind.selectedIndex=0;nodes.kind.oninput()
  assert(get('export').disabled)
  nodes.template.files=[setup];await nodes.template.onchange()
  assert.match(nodes.setupMsg.textContent,/Face setup ready/)
  get('confirm').checked=true;get('confirm').onchange()
  await save('export','setup-pack.pmp')
  nodes.material.files=[new File([mat.bytes],path.basename(mat.path))]
  await nodes.material.onchange()
  get('confirm').checked=true;get('confirm').onchange()
  await save('export','reconverted.pmp')
 }
 await load('shader',shader)
 await save('build','core.pmp')
 if(incomplete){
  await load('input',incomplete)
  get('face').value='0';await get('face').onchange()
  console.log(get('report').textContent)
  assert(get('export').disabled&&get('report').textContent.includes('Incomplete texture set'))
 }
 get('input').files=[new File(['broken'],'bad.mtrl')];await get('input').onchange()
 assert(get('export').disabled)
 console.log('PASS')
})()
