const fs=require('fs'),path=require('path'),crypto=require('crypto');
const old=process.argv[2];if(!old)throw Error('Pass F009 female folder');
const file=f=>fs.readFileSync(f),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=s=>Buffer.from(s,'base64'),j=f=>JSON.parse(file(f).toString().replace(/^const \w+ = /,'').replace(/;\s*$/,''));
for(const f of ['review-mesh.js','particles.js','styles.js','motion-data.js','walk-data.js','walk-engine.js','geometry-meta.json','landmarks.js','female-clothed-body.stl','walk-rig-data.json'])if(sha(file(f))!==sha(file(path.join(old,f))))throw Error('Original asset differs '+f);
const m=j('review-mesh.js'),styles=j('styles.js');
const clamp=x=>Math.max(0,Math.min(1,x)),sm=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t);},ga=(x,w)=>Math.exp(-Math.pow(x/w,2));
function shape(p,fit){const [x,y,z]=p,ax=Math.abs(x),region=ga(ax-.088,.052)*ga(y-1.223,.066)*sm(.05,.105,z)*(1-sm(.147,.19,ax))*sm(1.12,1.155,y)*(1-sm(1.29,1.33,y));return [x+fit*region*Math.sign(x)*.0015,y,z+fit*region*.008];}
const results={originalAssetsIdentical:true,shaderMorph:'bounded local forward 8mm, side 1.5mm',styles:{}};
for(const id of ['bun','bob','long','bangs']){
const v=id==='bun'?null:styles.variants[id],p=id==='bun'?read(m.positions):Buffer.concat([read(m.positions).subarray(0,styles.counts.positions),read(v.mesh.positions)]),k=id==='bun'?read(m.materials):Buffer.concat([read(m.materials).subarray(0,styles.counts.materials),read(v.mesh.materials)]),pts=read(id==='bun'?j('particles.js'):v.particles);
const r={vertices:k.length,particles:84000,originalError:0,maxDisplacement:0,garmentAdvance:0,bodyAdvance:0,otherRegions:0,particleAdvance:0,particleOtherRegions:0};
for(let i=0;i<k.length;i++){
const a=[0,1,2].map(j=>m.qlo[j]+p.readUInt16LE(i*6+j*2)/65535*(m.qhi[j]-m.qlo[j])),q=shape(a,1),o=shape(a,0),d=Math.hypot(...q.map((x,j)=>x-a[j]));
if(!Number.isFinite(d))throw Error('nan');
r.originalError=Math.max(r.originalError,Math.hypot(...o.map((x,j)=>x-a[j])));
r.maxDisplacement=Math.max(r.maxDisplacement,d);if(k[i]===1)r.garmentAdvance=Math.max(r.garmentAdvance,q[2]-a[2]);if(k[i]===0)r.bodyAdvance=Math.max(r.bodyAdvance,q[2]-a[2]);
if(a[1]<=1.12||a[1]>=1.33||Math.abs(a[0])>=.19||a[2]<=.05)r.otherRegions=Math.max(r.otherRegions,d);
}
for(let i=0;i<84000;i++){const a=[0,1,2].map(j=>pts.readFloatLE(i*32+j*4)),q=shape(a,1),d=Math.hypot(...q.map((x,j)=>x-a[j]));if(!Number.isFinite(d))throw Error('particle NaN');r.particleAdvance=Math.max(r.particleAdvance,d);if(a[1]<=1.12||a[1]>=1.33||Math.abs(a[0])>=.19||a[2]<=.05)r.particleOtherRegions=Math.max(r.particleOtherRegions,d);}
if(r.originalError!==0||r.otherRegions!==0||r.particleOtherRegions!==0||r.maxDisplacement>.0082||r.garmentAdvance<.006||r.particleAdvance<.006)throw Error(JSON.stringify(r));
results.styles[id]=r;console.log('PASS',id,r);
}
fs.writeFileSync('body-fit-numeric-qa.json',JSON.stringify(results,null,2));