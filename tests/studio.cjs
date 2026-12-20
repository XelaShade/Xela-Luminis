const S=require('../builder/engine.js'),assert=require('node:assert/strict'),fs=require('node:fs')
async function main(){
 assert.deepEqual(S.linear('00FF00'),[0,1,0])
 assert.throws(()=>S.linear('invalid'))
 await assert.rejects(S.validate(new Uint8Array(5780003)))
 await assert.rejects(S.validate(new Uint8Array(4)))
 if(process.argv[2]){
  const src=new Uint8Array(fs.readFileSync(process.argv[2]))
  for(const line of process.argv.slice(3)){
   const [a,i,b,s]=line.split('_')
   const out=await S.build(src,[a,+i,b,+s,true])
   fs.writeFileSync(line+'.shpk',out)
  }
 }
 console.log('Studio checks passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
