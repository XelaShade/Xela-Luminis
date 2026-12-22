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
;(async()=>{
 n.emblem.onload();hooks.scroll();assert(!n.phoneEye.hidden)
 n.frame.getBoundingClientRect=()=>({bottom:220});hooks.scroll();assert(n.phoneEye.hidden)
 const sample=pixels.at(-1)
 n.pair.selectedIndex=2;n.pair.onchange();assert(n.sOn.checked);assert.notEqual(pixels.at(-1),sample)
 n.sTab.onclick();assert(!n.sPanel.hidden&&n.tune.hidden)
 n.sGain.value='80';n.sGain.oninput();const bright=pixels.at(-1)
 n.sGain.value='0';n.sGain.oninput();assert.notEqual(pixels.at(-1),bright)
 n.compare.onclick();assert.equal(n.compare.textContent,'Edited')
 n.irisTab.onclick();assert(n.sPanel.hidden&&!n.tune.hidden)
 n.defaults.onclick();assert(!n.sOn.checked)
 console.log('Phone preview, sample, comparison, reset, region and color passed')
 await load(process.argv[3])
 n.author.value='Test';n.emissionShape.selectedIndex=3;n.emissionShape.onchange()

 assert(!n.darkRow.hidden)
 n.gain.value='200';n.gain.oninput()
 n.strength.selectedIndex=2;n.strength.onchange()
 n.showMask.checked=true;n.showMask.onchange()
 for(const on of [true,false]){
 if(on)assert(n.darkness.checked);else{n.darkness.checked=false;n.darkness.onchange()}
 console.log(on,n.recipe.textContent,pixels.at(-1))
 n.confirm98.checked=true;n.confirm98.onchange();assert(!n.export98.disabled,n.out98.textContent)
 n.export98.onclick();assert(download)
 fs.writeFileSync('qa/dark'+on+'.pmp',Buffer.from(await download.arrayBuffer()))
 }
 n.emissionShape.selectedIndex=0;n.emissionShape.onchange();assert(n.darkRow.hidden)
 n.defaults.onclick();assert(n.darkness.checked)
})()
