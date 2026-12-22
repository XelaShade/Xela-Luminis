const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const root=__dirname+'/../builder/',html=fs.readFileSync(process.argv[2]||root+'index.html','utf8')
const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]||noop})
const nodes={}
function element(){return {style:{},classList:{toggle:noop},value:'',options:[{},{}],selectedIndex:0,append:noop,after:noop,getAttribute:noop,addEventListener:noop,add:noop,replaceChildren:noop,getContext:()=>ctx,setAttribute:noop}}
for(const [,id] of html.matchAll(/id="([^"]+)"/g)){assert(!nodes[id]);nodes[id]=element()}
for(const id of ['gain','rad','soft'])nodes[id].value=id==='soft'?'10':'100'
const env=vm.createContext({document:{getElementById:k=>nodes[k],createElement:element},Option:function(){},TextDecoder,TextEncoder})
let resize,observe
const style=()=>({setProperty(k,v){this[k]=v}})
const panels=[500,790,940].map(offsetHeight=>({offsetHeight,style:style()}))
nodes.frame.offsetHeight=200
nodes.viewStep.style=style()
const pins=()=>panels.map(p=>p.style['--pin'])
env.window={innerHeight:800,addEventListener:(e,f)=>{if(e==='resize')resize=f}}
env.document.querySelectorAll=()=>panels
env.ResizeObserver=class{constructor(fn){observe=fn}observe(){}}
for(const [,src,body] of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g))vm.runInContext(src?fs.readFileSync(root+src,'utf8'):body,env)
assert.deepEqual(pins(),['12px','-2px','-152px'])
assert.equal(nodes.viewStep.style['--eye-clearance'],'232px')
panels[0].offsetHeight=1480;observe();assert.equal(pins()[0],'-692px')
panels[0].offsetHeight=500;observe();assert.equal(pins()[0],'12px')
env.window.innerHeight=1100;resize();assert.deepEqual(pins(),['12px','12px','12px'])
nodes.frame.offsetHeight=160;observe();assert.equal(nodes.viewStep.style['--eye-clearance'],'192px')
for(let h of [480,600,720,768,800,900,1080,1440]){
 env.window.innerHeight=h;resize()
 panels.forEach((p,i)=>assert(parseInt(pins()[i])+p.offsetHeight<=h-12))
}
console.log('PASS expanded, collapsed, changed preview size and eight viewport heights')
