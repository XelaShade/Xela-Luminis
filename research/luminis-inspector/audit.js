// Xela Luminis 0.9.4a — metadata inspection only. All offsets are bytes.
'use strict';
const hex=n=>'0x'+(n>>>0).toString(16).toUpperCase().padStart(8,'0');
function crc(name){
  let c=0;
  for(const b of new TextEncoder().encode(name)){
    c^=b;
    for(let j=0;j<8;j++) c=(c>>>1)^((c&1)?0xedb88320:0);
  }
  return hex(c);
}
const vocab={
  GetDiffuseTex:['Off','On'],GetDecalColor:['Off','Alpha'],
  SelectVertexColorUsage:['Color','Mask'],
  GetMaterialValue:['Face','Body','BodyJJM','Face2','FaceEmissive']
};
const core='g_EmissiveColor g_DiffuseColor g_SpecularColor g_SphereMapIndex g_ShaderID g_SamplerNormal g_SamplerMask g_SamplerDiffuse g_SamplerSphereMap g_EmissiveColorScale g_Shininess g_AlphaThreshold g_Fresnel g_AlphaOffset g_WhiteEyeColor g_ReflectionAmount'.split(' ');
function dictionary(extra=''){
  const labels=new Map();
  function add(s,source){
    const id=crc(s);
    if(!labels.has(id))labels.set(id,new Map());
    const m=labels.get(id);
    if(!m.has(s))m.set(s,source);
  }
  core.forEach(s=>add(s,'reference'));
  for(const [k,vs] of Object.entries(vocab)){
    add(k,'reference');
    vs.forEach(v=>add(k+v,'reference'));
  }
  // Optional local plain text or quoted identifiers in Names.cs. Never execute input.
  for(const line of extra.split(/\r?\n/)){
    const s=line.trim();
    if(/^[A-Za-z_]\w{0,127}$/.test(s))add(s,'candidate');
    for(const m of s.matchAll(/"([A-Za-z_]\w{0,127})"/g))add(m[1],'candidate');
  }
  return id=>{
    const m=labels.get(id);
    return !m?{id,label:id,evidence:'unknown'}:
      {id,label:[...m.keys()].join(' | '),evidence:m.size>1?'ambiguous':[...m.values()][0]};
  };
}
function check(b,msg='Invalid table bounds'){if(!b)throw Error(msg)}
function inspect(bytes,extra=''){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),len=v.byteLength;
  const u=i=>v.getUint32(i,true),h=i=>v.getUint16(i,true),b=i=>v.getUint8(i);
  const id=i=>hex(u(i)),resolve=dictionary(extra),name=i=>resolve(id(i));
  function str(p,end){
    check(p>=0&&p<end&&end<=len);
    const q=bytes.indexOf(0,p);
    check(q>=p&&q<end&&q-p<4096,'Invalid string');
    return new TextDecoder().decode(bytes.subarray(p,q));
  }
  check(len>=16,'Truncated file');
  if(u(0)===0x01030000){
    check(h(4)===len,'Material length mismatch');
    const s=16+4*(b(12)+b(13)+b(14)),end=s+h(8);
    const shader=str(s+h(10),end);
    const textures=Array.from({length:b(12)},(_,i)=>str(s+h(16+i*4),end));
    let p=end+b(15)+h(6);
    const size=h(p),nk=h(p+2),nc=h(p+4),nt=h(p+6);
    p+=12;
    check(p+8*(nk+nc)+12*nt+size===len,'Material table size mismatch');
    const keys=[],constants=[],samplers=[];
    for(let j=0;j<nk;j++,p+=8)keys.push({...name(p),value:name(p+4)});
    for(let j=0;j<nc;j++,p+=8){
      const offset=h(p+4),sizeBytes=h(p+6);
      check(offset+sizeBytes<=size&&sizeBytes%4===0,'Invalid constant range');
      const values=Array.from({length:sizeBytes/4},(_,k)=>{
        const f=v.getFloat32(len-size+offset+4*k,true);
        return Number.isFinite(f)?f:String(f);
      });
      constants.push({...name(p),offset,sizeBytes,values});
    }
    for(let j=0;j<nt;j++,p+=12){
      const index=b(p+8);
      samplers.push({...name(p),index,texture:textures[index]??'Unbound or invalid index'});
    }
    return {format:'MTRL',shader,textures,keys,constants,samplers};
  }
  check(u(0)===0x6b506853&&u(4)===0xe01&&u(8)===0x31315844,'Expected DX11 ShPk 0x0E01 or MTRL 0x01030000');
  const blob=u(16),strings=u(20),vs=u(24),ps=u(28),nk=u(60),nodes=u(64),other=u(52)+u(56);
  check(u(12)===len&&88<=blob&&blob<=strings&&strings<=len,'Invalid package size');
  check(vs+ps<100000&&nodes<=100000&&nk+other<=1024&&h(38)<=1,'Unsupported table layout');
  let p=88;
  const programs=[],constants=[],resources=[],keys=[];
  for(let i=0;i<vs+ps;i++){
    const count=h(p+8)+h(p+10)+h(p+12)+h(p+14);
    check(p+20+16*count<=blob&&blob+u(p)+u(p+4)<=strings,'Invalid program');
    p+=20;
    const refs=[];
    for(let j=0;j<count;j++,p+=16)refs.push(id(p));
    if(i>=vs)programs.push(new Set(refs));
  }
  for(let j=0;j<h(36);j++,p+=8){
    const offset=h(p+4),sizeBytes=h(p+6);
    check(offset+sizeBytes<=u(32),'Invalid constant');
    constants.push({...name(p),offset,sizeBytes});
  }
  p+=h(38)*u(32);
  for(let j=0;j<u(40)+h(44)+h(46)+u(48);j++,p+=16){
    const label=str(strings+u(p+4),len);
    resources.push({id:id(p),label,evidence:crc(label)===id(p)?'embedded':'embedded • ID differs'});
  }
  p+=8*other;
  for(let j=0;j<nk;j++,p+=8)keys.push({...name(p),default:name(p+4),observed:{}});
  p+=8;
  const groups=new Map();
  for(let i=0;i<nodes;i++){
    const passes=u(p+4),start=p+24+4*(other+2),pass=start+4*(nk+2);
    check(pass+24*passes<=blob,'Invalid node extent');
    const values=keys.map((k,j)=>{
      const x=name(start+4*j);
      k.observed[x.id]??={...x,nodes:0};
      k.observed[x.id].nodes++;
      return x.id;
    });
    const token=values.join('/');
    if(!groups.has(token))groups.set(token,{values,nodes:0,programs:new Set()});
    const g=groups.get(token);g.nodes++;
    for(let j=0;j<passes;j++){
      const a=pass+24*j,index=u(a+8);
      check(u(a+4)<vs&&index<ps,'Unsupported pass program reference');
      g.programs.add(index);
    }
    p=pass+24*passes;
  }
  check(p+8*u(68)<=blob,'Invalid alias extent');
  const variants=[...groups.values()].map(g=>{
    const pixels=[...g.programs].sort((a,b)=>a-b);
    const bindings={};
    for(const s of ['Diffuse','Mask','Normal','SphereMap']){
      const rid=crc('g_Sampler'+s);
      bindings[s]=pixels.filter(i=>programs[i].has(rid)).length;
    }
    return {values:g.values,nodes:g.nodes,pixels,bindings};
  });
  return {format:'SHPK',vs,ps,nodes,keys,variants,constants,resources};
}
function lookup(r,id){
  return [...r.keys,...r.constants,...(r.samplers||r.resources),...r.keys.flatMap(k=>k.value?[k.value]:[k.default,...Object.values(k.observed)])].filter(x=>x.id===id);
}
if(typeof module!=='undefined')module.exports={inspect,crc,dictionary,lookup};

// Compare numeric keys independently of labels. Runtime selection may differ.
function pair(shader,material){
  const keys=shader.keys.map(k=>{
    const found=material.keys.filter(v=>v.id===k.id);
    const value=found.length>1?null:(found[0]?.value||k.default);
    return {key:k.id,label:k.label,source:found.length>1?'duplicate':found.length?'material':'default',value};
  });
  const unmatched=material.keys.filter(v=>!keys.some(k=>k.key===v.id)).map(v=>v.id);
  const matches=shader.variants.filter(g=>keys.every((k,i)=>k.value?.id===g.values[i]));
  return {keys,unmatched,matchingNodes:matches.reduce((n,g)=>n+g.nodes,0)};
}
if(typeof module!=='undefined')module.exports.pair=pair;

// Advisory review. Never feed a selection back into inspect() or pair().
const roles={
 SelectVertexColorUsage:'Controls how the mesh vertex colors are interpreted. Iris emission and diffuse tint have separate constants.',
 GetDiffuseTex:'Selects the diffuse texture path. Check the pass bindings before drawing conclusions about a pixel.',
 GetDecalColor:'Selects decal color handling.',
 GetMaterialValue:'Selects a material interpretation. FaceEmissive is a skin research lead.',
 g_EmissiveColor:'Material emission color. Brightness also depends on the mask and shader.',
 g_DiffuseColor:'Diffuse tint multiplier.',
 g_SphereMapIndex:'Sphere-map selection. An index alone cannot prove which highlight is visible.'
};
function review(id,resolve,reports){
 const base=resolve(id),sources=new Map(),context=[],types=new Set();
 if(base.evidence!=='unknown')for(const s of base.label.split(' | '))sources.set(s,'import');
 const curated=dictionary()(id);
 if(curated.evidence==='reference')sources.set(curated.label,'reference');
 for(const r of reports.filter(r=>!r.error)){
   for(const [type,rows] of [['key',r.keys],['constant',r.constants],['sampler',r.samplers||[]],['resource',r.resources||[]]]){
     for(const row of rows)if(row.id===id){
       types.add(type);
       let detail='';
       if(type==='key'){
         detail=row.value?'override '+row.value.id:'default '+row.default.id+' · '+Object.values(row.observed).map(v=>v.id+' × '+v.nodes).join(', ');
       }else if(type==='constant')detail=row.sizeBytes+' bytes at '+row.offset;
       else if(type==='sampler')detail=row.texture;
       else {detail=row.label;if(row.evidence==='embedded')sources.set(row.label,'embedded')}
       context.push({file:r.file,type,detail});
     }
   }
   for(const k of r.keys)if([k.value,k.default,...Object.values(k.observed||{})].some(v=>v?.id===id)){
     types.add('value');context.push({file:r.file,type:'value',detail:'parent key '+k.id});
   }
 }
 const candidates=[...sources].map(([name,source])=>{
   const reasons=[],kind=name.startsWith('g_')?'parameter':Object.hasOwn(vocab,name)||/^(Select|Get)[A-Z]/.test(name)?'key':'other';
   const compatible=(kind==='key'&&types.has('key'))||(kind==='parameter'&&['constant','resource','sampler'].some(t=>types.has(t)));
   const direct=source==='embedded',ref=source==='reference';
   if(direct)reasons.push('Name and ID stored together in the package');
   if(ref)reasons.push('Built-in naming reference');
   if(compatible)reasons.push('Naming pattern fits a loaded table');
   if(!reasons.length)reasons.push('ID match only');
   if(Object.hasOwn(roles,name))reasons.push(roles[name]);
   const rank=direct?3:ref&&compatible?2:ref||compatible?1:0;
   return {name,source,fit:['Weak','Possible','Supported','Embedded'][rank],rank,reasons};
 }).sort((a,b)=>b.rank-a.rank||a.name.localeCompare(b.name));
 return {id,context,candidates,ambiguous:candidates.length>1};
}
if(typeof module!=='undefined')module.exports.review=review;
