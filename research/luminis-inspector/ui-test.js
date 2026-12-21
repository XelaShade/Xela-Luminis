// Minimal browser API harness for the generated single-file inspector.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/Xela-Luminis-Inspector-v0.9.4a.html','utf8');
const ids={};
let data;
class Element{
 constructor(){this.files=[];this.value='';this.children=[]}
 append(x){this.children.push(x)}
 replaceChildren(){this.children=[]}
 click(){}
}
const env={
 confirm:()=>true,document:{getElementById:id=>ids[id]??=new Element(),createElement:()=>new Element()},
 Blob,TextDecoder,TextEncoder,URL:{createObjectURL:b=>{data=b;return 'mock'},revokeObjectURL:()=>{}},setTimeout:()=>{}
};
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],env);
(async()=>{
 ids.q.value='0xF52CCF05';ids.q.oninput();assert.match(ids.result.textContent,/SelectVertexColorUsage/);
 ids.dict.files=[new Blob(['"ExampleEntry",'])];await ids.dict.onchange();
 ids.q.value='ExampleEntry';ids.q.oninput();assert.match(ids.result.textContent,/candidate/);
 if(process.argv[2]){
  ids.files.files=process.argv.slice(2).map(path=>Object.assign(new Blob([fs.readFileSync(path)]),{name:path}));
  await ids.files.onchange();assert.equal(ids.save.hidden,false);ids.save.onclick();
  const audit=JSON.parse(await data.text());assert.equal(audit.reports[1].comparison.matchingNodes,128);
  assert.ok(audit.reports.every(r=>!r.error));
 }
 await ids.example.onclick();
 assert.equal(vm.runInNewContext('current.candidates.length',env),6);
 assert.equal(vm.runInNewContext('choice',env),null);
 const picks=ids.review.children.filter(e=>e.className==='pick');
 picks[1].children[0].onchange();
 ids.note.value='vertex data';ids.record.onclick();ids.exportReview.onclick();
 const saved=JSON.parse(await data.text());
 assert.equal(saved.reviews[0].selected,'SelectVertexColorUsage');
 assert.equal(saved.reviews[0].note,'vertex data');
 assert.equal(saved.reviews[0].candidates.length,6);
 assert.equal(saved.reports,undefined);
 if(process.argv[2]){
  ids.save.onclick();const full=JSON.parse(await data.text());
  assert.equal(full.reports[1].comparison.matchingNodes,128);
  assert.equal(full.reports[0].keys[2].evidence,'ambiguous');
 }
 env.confirm=()=>false;await ids.example.onclick();assert.equal(ids.exportReview.disabled,false);
 ids.undo.onclick();assert.equal(ids.exportReview.disabled,true);
 await ids.example.onclick();
 ids.files.files=[new Blob(['broken'])];await ids.files.onchange();assert.equal(ids.save.hidden,true);
 console.log('Page harness passed');
})().catch(e=>{console.error(e);process.exitCode=1});
