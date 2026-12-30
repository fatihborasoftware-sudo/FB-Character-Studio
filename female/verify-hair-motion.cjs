const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert');
const p=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^const \w+ = /,'').replace(/;\s*$/,''));
const root=process.argv[2];if(!root)throw Error('Pass F019 female baseline');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const approved=['review-mesh.js','particles.js','styles.js','motion-data.js','walk-data.js','hand-data.js','blink-data.js','hair-texture.js','walk-engine.js','stair-engine.js','landmarks.js','female-clothed-body.stl'];
for(const f of approved)assert.equal(sha(f),sha(path.join(root,f)),f);
const m=p('review-mesh.js'),styles=p('styles.js'),mask=p('hair-motion-data.js'),base=p('particles.js');
const smooth=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
const weight=(id,[x,y,z])=>{const face=smooth(.055,.11,z)*(1-smooth(.035,.075,Math.abs(x)));return id===0?.22*smooth(1.687,1.732,y)*(1-face):(1-smooth(id===2?1.28:1.43,1.56,y))*(1-face)};
function delta(id,p,phase,enabled=true){const t=phase*2*Math.PI,w=enabled?weight(id,p):0,amp=[.003,.006,.017,.005][id],sho=1-smooth(1.27,1.43,p[1]),side=p[0]<0?-1:1, x=.75*Math.sin(t-.82)+.18*Math.sin(2*t-.64),y=.58*Math.sin(2*t-1.1),z=.68*Math.cos(t-.55)+.2*Math.sin(2*t-1.3);return amp*w*Math.hypot(x*(1-.45*sho)+side*.55*Math.abs(x)*sho,y*.35,-(.3*Math.abs(z)+.7*z)*(1-.55*sho)-.38*Math.abs(z)*sho)}
const report={approvedHashes:approved.length,stages:5,phaseSamples:120,styles:{}};
for(const [id,k] of ['bun','bob','long','bangs'].entries()){
 const all=Buffer.from(k==='bun'?m.positions:styles.variants[k].mesh.positions,'base64'),verts=k==='bun'?all.subarray(styles.counts.positions):all;const pts=[];
 for(let i=0;i<verts.length;i+=6)pts.push([0,1,2].map(j=>m.qlo[j]+verts.readUInt16LE(i+j*2)/65535*(m.qhi[j]-m.qlo[j])));
 const masks=Buffer.from((k==='bun'?mask.base:mask.variants[k]).mask,'base64'),particles=Buffer.from(k==='bun'?base:styles.variants[k].particles,'base64');assert.equal(masks.length,84000);assert.equal(particles.length,84000*32);let hairPoints=0,root=0,max=0,maxPoint=0,protectedFront=0;
 for(const v of pts){if(weight(id,v)===0)root++;assert.equal(delta(id,v,.27,false),0);for(let j=0;j<120;j++)max=Math.max(max,delta(id,v,j/120));if(v[2]>=.11&&Math.abs(v[0])<=.035){assert.equal(weight(id,v),0);protectedFront++}}
 for(let i=0;i<masks.length;i++){assert(masks[i]===0||masks[i]===255);if(masks[i]===255){hairPoints++;const v=[0,1,2].map(j=>particles.readFloatLE(i*32+j*4));for(let j=0;j<120;j++)maxPoint=Math.max(maxPoint,delta(id,v,j/120));}}
 assert(hairPoints>100);assert(max<.022);assert(maxPoint<.022);report.styles[k]={hairVertices:pts.length,rootFixedVertices:root,centralFrontProtected:protectedFront,hairPoints,nonHairPoints:84000-hairPoints,maxMeshTipMM:max*1000,maxParticleTipMM:maxPoint*1000,neutralDelta:0};
}
assert(report.styles.long.maxMeshTipMM>report.styles.bob.maxMeshTipMM);assert(report.styles.bob.maxMeshTipMM>report.styles.bun.maxMeshTipMM);
console.log(JSON.stringify(report,null,2));fs.writeFileSync('hair-motion-numeric-qa.json',JSON.stringify(report,null,2)+'\n');
