const fs=require('fs'),cp=require('child_process'),crypto=require('crypto'),path=require('path');
const parse=(f)=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^const \w+ = /,'').replace(/;\s*$/,''));
const files=['review-mesh.js','particles.js','landmarks.js','geometry-meta.json','female-clothed-body.stl'], saved=Object.fromEntries(files.map(f=>[f,fs.readFileSync(f)]));
const orig=parse('review-mesh.js'),meta=JSON.parse(saved['geometry-meta.json'].toString());
const baseVerts=meta.parts.filter(p=>p.kind!==3).reduce((s,p)=>s+p.vertices,0),baseTris=meta.parts.filter(p=>p.kind!==3).reduce((s,p)=>s+p.triangles,0);
const counts={positions:baseVerts*6,normals:baseVerts*3,materials:baseVerts,indices:baseTris*12,uvs:baseVerts*4};
const read=b=>Buffer.from(b,'base64'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const shared=Object.fromEntries(Object.keys(counts).map(k=>[k,sha(read(orig[k]).subarray(0,counts[k]))]));
const variants={};
try{for(const [id,label,file] of [['bob','Blunt bob','toigo_blunt_bob.mhclo'],['long','Long hair','o4saken_long01.mhclo'],['bangs','Inverted bob with bangs','toigo_inverted_bob_with_bangs.mhclo']]){
 cp.execFileSync(process.execPath,['build-geometry.cjs',file],{stdio:'ignore'});
 const m=parse('review-mesh.js'),p=parse('particles.js'),mmeta=JSON.parse(fs.readFileSync('geometry-meta.json','utf8'));
 for(const k of Object.keys(counts))if(sha(read(m[k]).subarray(0,counts[k]))!==shared[k])throw Error('Body buffers changed '+id+' '+k);
 variants[id]={label,mesh:Object.fromEntries(Object.keys(counts).map(k=>[k,read(m[k]).subarray(counts[k]).toString('base64')])),particles:p,vertices:m.vertices,triangles:m.triangles,hairSource:file,fullHeight:mmeta.fullHeight};
 console.log('PASS unchanged nonhair body',id,m.vertices,m.triangles);
}}finally{for(const f of files)fs.writeFileSync(f,saved[f]);}
fs.writeFileSync('styles.js','const HAIR_STYLES = '+JSON.stringify({baseVerts,baseTris,counts,variants})+';\n');
fs.writeFileSync('hair-qa.json',JSON.stringify({baseVerts,baseTris,shared,variants:Object.fromEntries(Object.entries(variants).map(([k,v])=>[k,{label:v.label,vertices:v.vertices,triangles:v.triangles,fullHeight:v.fullHeight,hairSource:v.hairSource}]))},null,2));
