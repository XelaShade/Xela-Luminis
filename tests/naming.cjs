const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/../builder/convert.js','utf8')
const api={}
vm.runInNewContext(source.slice(source.indexOf('function convertedName'),source.indexOf('function download')),api)
for(const title of ['Windea Dual Tone','Xela Luminis - Windea Dual Tone','[XL] Windea Dual Tone','Windea Dual Tone [XL]']){
 assert.equal(api.convertedName(title),'[XL] Windea Dual Tone')
}
assert.equal(api.convertedName('[Ny] Moon — 夜'),'[XL] [Ny] Moon — 夜')
assert.equal(api.eyeFilename('[XL] Moon / 夜'),'[XL] Moon _ 夜.pmp')
const html=fs.readFileSync(__dirname+'/../builder/index.html','utf8')
const controlsArea=html.split('id="character"')[1].split('id="variants98"')[0]
for(const id of ['race','gender','clan','faceNumber'])assert(controlsArea.includes('id="'+id+'"'))
for(const [marker,controls] of [['<details id="lookup">',['guidePaths','applyPaths']],['<details id="manualGlow"><summary>Advanced · glow area',['rad','soft']]]){
 assert(html.includes(marker))
 const content=html.split(marker)[1].split('</details>')[0]
 assert(!content.includes('<details'))
 for(const id of controls)assert(content.includes('id="'+id+'"'))
}
assert.equal(html.match(/<details\b/g).length,html.match(/<\/details>/g).length)
console.log('Naming and single-level panels passed')
