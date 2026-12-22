const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const root=__dirname+'/../builder/',html=fs.readFileSync(process.argv[2]||root+'index.html','utf8')
const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]||noop})
const nodes={}
function element(){return {style:{},classList:{toggle:noop},value:'',options:[{},{}],selectedIndex:0,click:noop,append:noop,after:noop,getAttribute:noop,addEventListener:noop,add:noop,replaceChildren:noop,getContext:()=>ctx,setAttribute:noop}}
for(const [,id] of html.matchAll(/id="([^"]+)"/g)){assert(!nodes[id]);nodes[id]=element()}
for(const id of ['gain','rad','soft'])nodes[id].value=id==='soft'?'10':'100'
const env=vm.createContext({Math,Number,Uint8Array,Uint8ClampedArray,window:{},document:{getElementById:k=>nodes[k],createElement:element},Option:function(){},TextDecoder,TextEncoder})
const hooks={}
env.window={matchMedia:()=>({matches:true}),addEventListener:(k,f)=>hooks[k]=f}
const raw=new Uint8ClampedArray(fs.readFileSync("qa/logo.raw"))
ctx.getImageData=()=>({data:raw})
ctx.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
nodes.phoneEye.hidden=true
nodes.composite.width=1200;nodes.composite.height=528
nodes.frame.getBoundingClientRect=()=>({bottom:-1})
nodes.editStep.getBoundingClientRect=()=>({bottom:700})
for(const [,attrs] of html.matchAll(/<input ([^>]+)>/g)){
 const el=nodes[attrs.match(/id="([^"]+)"/)?.[1]];if(!el)continue
 for(const k of ['value','min','max'])el[k]=attrs.match(new RegExp(k+'="([^"]+)"'))?.[1]||''
 el.checked=attrs.includes('checked')
}
for(const [,id,body] of html.matchAll(/<select id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g))nodes[id].options=Array.from(body.matchAll(/<option/g),()=>({}))
for(const [,src,body] of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g))vm.runInContext(src?fs.readFileSync(root+src,'utf8'):body,env)
ctx.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
nodes.emblem.naturalWidth=1672
const n=nodes
const load=async p=>{n.input98.files=[new File([fs.readFileSync(p)],require('path').basename(p))];await n.input98.onchange();console.log(n.report98.textContent,n.art.textContent,n.caption.textContent)}
let download,pixels=[]
env.Blob=Blob;env.URL={createObjectURL:b=>{download=b;return 'blob:'}};env.setTimeout=noop
const hash=b=>require('crypto').createHash('sha256').update(b).digest('hex').slice(0,12)
ctx.putImageData=img=>pixels.push(hash(img.data))
let uri
env.document.createElement=()=>({...element(),click(){uri=this.href}})
;(async()=>{
 n.emblem.onload()
 n.sTab.onclick();n.pair.selectedIndex=4;n.pair.onchange();n.sGain.value="95";n.sGain.oninput()
 n.emissionShape.selectedIndex=3;n.irisEdge.value='45';n.darkness.checked=true;n.keep.onclick()
 const data=decodeURIComponent(uri.split(',')[1]);n.defaults.onclick()
 await n.presetFile.onchange({target:{files:[new File([data],"pair.json")]}})
 assert(n.sOn.checked,n.notice.textContent);assert.equal(n.sGain.value,'95');assert.equal(n.irisEdge.value,'45')
 assert(n.darkness.checked)
 for(const count of [14,15]){
 const legacy=JSON.stringify({eyeStudio12:JSON.parse(data).eyeStudio12.slice(0,count)})
 await n.presetFile.onchange({target:{files:[new File([legacy],"old.json")]}})
 assert.equal(n.darkness.checked,false)
 }
 console.log('Preset save/load passed')
})()
