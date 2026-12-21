const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const root=__dirname+'/../builder/',html=fs.readFileSync(process.argv[2]||root+'index.html','utf8')
const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]||noop})
const nodes={}
function element(){return {classList:{toggle:noop},value:'',options:[{},{}],selectedIndex:0,append:noop,after:noop,getAttribute:noop,addEventListener:noop,add:noop,replaceChildren:noop,getContext:()=>ctx,setAttribute:noop}}
for(const [,id] of html.matchAll(/id="([^"]+)"/g)){assert(!nodes[id]);nodes[id]=element()}
for(const id of ['gain','rad','soft'])nodes[id].value=id==='soft'?'10':'100'
const env=vm.createContext({document:{getElementById:k=>nodes[k],createElement:element},Option:function(){},TextDecoder,TextEncoder})
for(const [,src,body] of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g))vm.runInContext(src?fs.readFileSync(root+src,'utf8'):body,env)
assert(nodes.export98.disabled)
nodes.light.onclick();assert.equal(nodes.light.textContent,'View at night')
nodes.origin.selectedIndex=1;nodes.origin.onchange()
assert(!nodes.loose.hidden&&nodes.archive.hidden)
console.log('Startup, preview switch and individual input passed')
ctx.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
const pixels=new Uint8Array(384*384*4)
for(let i=0;i<384*384;i++)if(Math.hypot(i%384-218,Math.floor(i/384)-176)<80)pixels.fill(180,i*4,i*4+4)
env.pixels=pixels
const refresh=nodes.rad.oninput
nodes.rad.oninput=()=>vm.runInContext("drawPreview([['eye_base.tex',lastBase]],[.2,.3,.4],0)",env)
vm.runInContext("drawPreview([['eye_base.tex',Texture.encode(512,512,new Uint8Array(512*512*4))]],null,0)",env)
assert(!nodes.align.disabled)
nodes.align.onclick();assert(nodes.fitStatus.textContent.includes('No clear'))
assert.equal(nodes.rad.value,'100')
vm.runInContext('previewPixels=pixels',env)
nodes.align.onclick()
assert(Math.abs(+nodes.xFit.value-24)<3&&Math.abs(+nodes.yFit.value+15)<3)
assert(Math.abs(+nodes.rad.value-60)<3)
vm.runInContext("daylight=!daylight",env)
nodes.rad.oninput()
assert(Math.abs(+nodes.rad.value-60)<3)
nodes.resetFit.onclick();assert.equal(nodes.rad.value,'100');assert.equal(nodes.xFit.value,'0')
console.log('Align, low contrast fallback, light toggle and reset passed')
const stops=[]
ctx.createRadialGradient=()=>({addColorStop:(p,c)=>stops.push([p,c])})
for(const mode of [0,1,2]){
 stops.length=0
 vm.runInContext('drawPreview(null,[.1,.4,.3],0,'+mode+')',env)
 const center=stops.findLast(([p])=>p===0)
 assert.equal(center[1]==='transparent',mode!==2)
 assert.equal(stops.some(([p,c])=>p===.22&&c==='transparent'),mode===1)
}
console.log('Original, Donut and Full gradient checks passed')
function intensity(day,preset,boost){
 stops.length=0
 vm.runInContext('daylight='+day+'; drawPreview(null,[.1,.2,.3],'+preset+',2,'+boost+')',env)
 return parseFloat(stops.findLast(([p])=>p===0)[1].slice(5))
}
for(const preset of [0,1,2,3]){
 assert.equal(intensity(true,preset,true),intensity(true,preset,false))
 const on=intensity(false,preset,true),off=intensity(false,preset,false)
 assert(preset===3?on===off:on>off)
}
console.log('Daylight, Fixed and boosted night preview passed')
let rendered
ctx.putImageData=img=>{rendered=img.data}
vm.runInContext(`
const sampleMaps=[['eye_base.tex',Texture.encode(384*4/3,512,Uint8Array.from({length:512*512*4},(_,i)=>{
 const x=(i>>2)%512-256,y=(i>>11)-256
 return Math.abs(x)+Math.abs(y)<35?0:Math.hypot(x,y)<124?120:240
}))],['eye_mask.tex',Texture.encode(512,512,new Uint8Array(512*512*4).fill(255))]]
const samplePlan=Texture.adaptive(sampleMaps)
drawPreview(sampleMaps,[.1,.4,.3],0,3,false,samplePlan,true)
`,env)
const val=x=>rendered[4*(192*384+x)]
assert(val(192)===0&&val(245)>0&&val(333)===0)
assert(nodes.align.hidden&&nodes.manualGlow.hidden&&nodes.light.disabled)
vm.runInContext('drawPreview(sampleMaps,[.1,.4,.3],0,3,false,Texture.adaptive(sampleMaps,50,35),true)',env)
assert.equal(val(245),0)
vm.runInContext('drawPreview(sampleMaps,[.1,.4,.3],0,3,true,samplePlan,false)',env)
assert(!nodes.light.disabled)
vm.runInContext('drawPreview(sampleMaps,[.1,.4,.3],0,1)',env)
assert(!nodes.manualGlow.hidden&&!nodes.align.hidden)
console.log('Adaptive mask, dark protection and preview controls passed')
