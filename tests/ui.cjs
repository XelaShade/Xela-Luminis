// Exercise the UI handlers using a DOM stub. Optional local shader for export.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const elements={},noop=()=>{},gradient={addColorStop:noop}
const canvas=new Proxy({}, {get:(_,k)=>String(k).startsWith('create')?()=>gradient:noop})
function element(){
 return {value:'',selectedIndex:0,style:{},add:noop,append:noop,setAttribute:noop,
 getContext:()=>canvas,checkValidity(){return this.validity.valid},validity:{valid:true},
 click(){return this.onclick?.()},remove:noop}
}
const document={body:element(),createElement:element,getElementById:id=>elements[id]??=element()}
let result
const context=vm.createContext({document,Studio:require('../builder/engine.js'),Option:function(){},URL:{createObjectURL:b=>{result=b;return 'blob:test'}},setTimeout:noop})
const run=code=>vm.runInContext(code,context)
run(fs.readFileSync('builder/studio.js','utf8'))
const config=()=>Array.from(run('settings()'))
async function main(){
 assert.deepEqual(config(),['12FF82',100,'FF2040',35,true])
 for(const [k,a,b] of [[1,100,0],[2,100,100],[3,0,35]]){
  elements.mode.selectedIndex=k;elements.mode.onchange()
  assert.deepEqual([config()[1],config()[3]],[a,b])
  if(k===2)assert.equal(config()[0],config()[2])
 }
 elements.reset.click();elements.day.click()
 await run('load({size:5})');assert(elements.save.disabled)
 if(process.argv[2]){
  const data=fs.readFileSync(process.argv[2])
  context.file={size:data.length,arrayBuffer:async()=>data}
  await run('load(file)')
  assert(!elements.save.disabled)
  for(const adaptive of [true,false]){
   elements.adaptive.checked=adaptive;elements.adaptive.onchange()
   result=null;await elements.save.click();assert(result)
   fs.writeFileSync(adaptive?'adaptive.pmp':'fixed.pmp',new Uint8Array(await result.arrayBuffer()))
  }
  await elements.clear.click();assert(elements.save.disabled)
 }
 console.log('UI handler checks passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
