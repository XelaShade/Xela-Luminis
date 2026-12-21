'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {inspect,crc,dictionary,pair}=require('./audit');
assert.equal(crc('SelectVertexColorUsage'),'0xF52CCF05');
assert.equal(crc('g_EmissiveColor'),'0x38A64362');
assert.equal(dictionary()('0xDEADBEEF').evidence,'unknown');
assert.equal(dictionary('"ExampleKey",')(crc('ExampleKey')).evidence,'candidate');
const m=Buffer.alloc(16+10+12+8+8+12);
m.writeUInt32LE(0x01030000);m.writeUInt16LE(m.length,4);m.writeUInt16LE(10,8);m.write('iris.shpk',16);
m.writeUInt16LE(12,26);m.writeUInt16LE(1,28);m.writeUInt16LE(1,30);
m.writeUInt32LE(0x63030c80,38);m.writeUInt32LE(0xefdea8f6,42);
m.writeUInt32LE(0xdeadbeef,46);m.writeUInt16LE(12,52);
const original=Buffer.from(m),r=inspect(m);
assert.equal(r.constants[0].label,'0xDEADBEEF');assert.deepEqual(m,original);
assert.throws(()=>inspect(m.subarray(0,-1)));
const bad=Buffer.from(m);bad.writeUInt16LE(80,52);assert.throws(()=>inspect(bad));
const s=Buffer.alloc(88+8+8+40+4);
s.write('ShPk');s.writeUInt32LE(0xe01,4);s.write('DX11',8);
for(const p of [12,16,20])s.writeUInt32LE(s.length,p);
s.writeUInt32LE(1,60);s.writeUInt32LE(1,64);s.writeUInt32LE(0x63030c80,88);
s.writeUInt32LE(0x3839c7e4,92);s.writeUInt32LE(0xefdea8f6,136);
assert.equal(pair(inspect(s),r).matchingNodes,1);
assert.equal(pair(inspect(s),{keys:[]}).matchingNodes,0);
assert.throws(()=>inspect(s.subarray(0,-1)));
if(process.argv[2]){
 const a=inspect(fs.readFileSync(process.argv[2]));
 assert.deepEqual([a.vs,a.ps,a.nodes],[72,96,288]);
 assert.deepEqual(a.variants.map(g=>[g.nodes,g.pixels.length,g.bindings.Diffuse]),[[160,48,0],[128,68,48]]);
 if(process.argv[3]){
 const b=inspect(fs.readFileSync(process.argv[3]));
 assert.equal(pair(a,b).matchingNodes,128);
 assert.equal(b.constants.find(x=>x.id==='0x38A64362').offset,40);
 }
}
const collision=dictionary('Probe7uo6uj\nProbekixxzh')('0xD6592158');
assert.equal(collision.evidence,'ambiguous');
assert.equal(collision.label,'Probe7uo6uj | Probekixxzh');
console.log('All checks passed');
const {review}=require('./audit');
const samples=fs.readFileSync(__dirname+'/examples.txt','utf8');
const resolve=dictionary(samples);
const id='0xF52CCF05';
const demo=review(id,resolve,[]);
assert.equal(demo.candidates.length,6);
assert.equal(demo.candidates[0].name,'SelectVertexColorUsage');
assert.equal(demo.candidates[0].fit,'Possible');
assert.equal(demo.ambiguous,true);
assert.equal(review('0xDEADBEEF',resolve,[]).candidates.length,0);
assert.equal(review('0xD6592158',dictionary('Probe7uo6uj\nProbekixxzh'),[]).candidates[0].fit,'Weak');
if(process.argv[2]){
 const input=fs.readFileSync(process.argv[2]),copy=Buffer.from(input);
 const shader=inspect(input,samples),original=JSON.stringify(shader);
 const result=review(id,resolve,[shader]);
 assert.equal(result.candidates[0].fit,'Supported');
 assert.equal(result.context[0].type,'key');
 assert.equal(review(crc('g_SamplerMask'),resolve,[shader]).candidates[0].fit,'Embedded');
 assert.equal(JSON.stringify(shader),original);
 assert.deepEqual(input,copy);
}
console.log('Review checks passed');
