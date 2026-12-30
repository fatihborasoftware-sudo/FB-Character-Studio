const fs=require('fs'),cp=require('child_process'),crypto=require('crypto'),path=require('path');
const parse=(f)=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^const \w+ = /,'').replace(/;\s*$/,''));
const files=['review-mesh.js','particles.js','landmarks.js','geometry-meta.json','female-clothed-body.stl','rig-data.json','rig-qa.json','walk-rig-data.json','blink-rig-data.json','hand-rig-data.json','hair-motion-rig.json'], saved=Object.fromEntries(files.map(f=>[f,fs.readFileSync(f)]));
const orig=parse('review-mesh.js'),meta=JSON.parse(saved['geometry-meta.json'].toString());
const baseVerts=meta.parts.filter(p=>p.kind!==3).reduce((s,p)=>s+p.vertices,0),baseTris=meta.parts.filter(p=>p.kind!==3).reduce((s,p)=>s+p.triangles,0);
const counts={positions:baseVerts*6,normals:baseVerts*3,materials:baseVerts,indices:baseTris*12,uvs:baseVerts*4};
const read=b=>Buffer.from(b,'base64'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const shared=Object.fromEntries(Object.keys(counts).map(k=>[k,sha(read(orig[k]).subarray(0,counts[k]))]));
const hmBase=JSON.parse(saved["hair-motion-rig.json"]),hmVariants={};
const variants={},rigVariants={},walkVariants={},handVariants={},handBase=JSON.parse(saved["hand-rig-data.json"].toString()),blinkVariants={},blinkBase=JSON.parse(saved["blink-rig-data.json"].toString()),walkBase=JSON.parse(saved["walk-rig-data.json"].toString()),baseRig=JSON.parse(saved["rig-data.json"].toString()),rigQA=JSON.parse(saved["rig-qa.json"].toString());
try{for(const [id,label,file] of [['bob','Blunt bob','toigo_blunt_bob.mhclo'],['long','Long hair','o4saken_long01.mhclo'],['bangs','Inverted bob with bangs','toigo_inverted_bob_with_bangs.mhclo'],['pony','High ponytail','original_ponytail']]){
 cp.execFileSync(process.execPath,['build-geometry.cjs',file],{stdio:'ignore'});
 hmVariants[id]=JSON.parse(fs.readFileSync('hair-motion-rig.json'));
 const m=parse('review-mesh.js'),p=parse('particles.js'),mmeta=JSON.parse(fs.readFileSync('geometry-meta.json','utf8'));
 for(const k of Object.keys(counts))if(sha(read(m[k]).subarray(0,counts[k]))!==shared[k])throw Error('Body buffers changed '+id+' '+k);
 variants[id]={label,mesh:Object.fromEntries(Object.keys(counts).map(k=>[k,read(m[k]).subarray(counts[k]).toString('base64')])),particles:p,vertices:m.vertices,triangles:m.triangles,hairSource:file,fullHeight:mmeta.fullHeight};
 const rr=JSON.parse(fs.readFileSync('rig-data.json')),qq=JSON.parse(fs.readFileSync('rig-qa.json'));if(sha(read(rr.vertexWeights).subarray(0,baseVerts*4))!==sha(read(baseRig.vertexWeights).subarray(0,baseVerts*4)))throw Error('Body rig mismatch '+id);rigVariants[id]={vertexWeights:rr.vertexWeights,particleWeights:rr.particleWeights,vertices:rr.vertices,particles:rr.particles,qa:qq};const ww=JSON.parse(fs.readFileSync('walk-rig-data.json'));if(sha(read(ww.vertexWeights).subarray(0,baseVerts*16))!==sha(read(walkBase.vertexWeights).subarray(0,baseVerts*16)))throw Error('Body walk rig mismatch '+id);walkVariants[id]={vertexTail:read(ww.vertexWeights).subarray(baseVerts*16).toString('base64'),particleWeights:ww.particleWeights,vertices:ww.vertices,particles:ww.particles};const bb=JSON.parse(fs.readFileSync('blink-rig-data.json'));if(JSON.stringify(bb.vertexRows)!==JSON.stringify(blinkBase.vertexRows))throw Error('Lid data altered by hairstyle');blinkVariants[id]={vertices:bb.vertices,particles:bb.particles,particleRows:bb.particleRows};const hh=JSON.parse(fs.readFileSync('hand-rig-data.json'));if(JSON.stringify(hh.vertexRows)!==JSON.stringify(handBase.vertexRows))throw Error('Hand pose data altered by hairstyle');handVariants[id]={vertices:hh.vertices,particles:hh.particles,particleRows:hh.particleRows};console.log('PASS unchanged nonhair body and both bindings',id,m.vertices,m.triangles);
}}finally{for(const f of files)fs.writeFileSync(f,saved[f]);}
fs.writeFileSync('styles.js','const HAIR_STYLES = '+JSON.stringify({baseVerts,baseTris,counts,variants})+';\n');
fs.writeFileSync('hair-qa.json',JSON.stringify({baseVerts,baseTris,shared,variants:Object.fromEntries(Object.entries(variants).map(([k,v])=>[k,{label:v.label,vertices:v.vertices,triangles:v.triangles,fullHeight:v.fullHeight,hairSource:v.hairSource}]))},null,2));

fs.writeFileSync('motion-data.js','const MOTION_DATA = '+JSON.stringify({base:baseRig,baseQA:rigQA,variants:rigVariants})+';\n');

fs.writeFileSync('walk-data.js','const WALK_DATA = '+JSON.stringify({base:walkBase,baseVerts,variants:walkVariants})+';\n');

fs.writeFileSync('blink-data.js','const BLINK_DATA = '+JSON.stringify({base:blinkBase,variants:blinkVariants})+';\n');

fs.writeFileSync('hair-motion-data.js','const HAIR_MOTION_DATA = '+JSON.stringify({base:hmBase,variants:hmVariants})+';\n');
fs.writeFileSync('hand-data.js','const HAND_DATA = '+JSON.stringify({base:handBase,variants:handVariants})+';\n');
