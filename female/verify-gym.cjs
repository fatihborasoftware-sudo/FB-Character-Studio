const fs=require('fs'),assert=require('assert'),path=require('path'),crypto=require('crypto');
const p=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^const \w+ = /,'').replace(/;\s*$/,'')),old=process.argv[2];
if(!old)throw Error('Pass F021 female baseline');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const unchanged=['review-mesh.js','particles.js','landmarks.js','hair-texture.js','strand-root-data.js','walk-engine.js','stair-engine.js','female-clothed-body.stl','rig-data.json','rig-qa.json'];
for(const f of unchanged)assert.equal(sha(f),sha(path.join(old,f)),f);
const add=['styles.js','motion-data.js','walk-data.js','hand-data.js','blink-data.js','hair-motion-data.js'];
for(const f of add){const a=p(f),b=p(path.join(old,f));assert(a.variants.pony);delete a.variants.pony;assert.deepStrictEqual(a,b,f);}
const styles=p('styles.js'),v=styles.variants.pony,walk=p('walk-data.js'),rg=walk.variants.pony,hm=p('hair-motion-data.js').variants.pony,mesh=p('review-mesh.js'),base=Buffer.from(walk.base.vertexWeights,'base64').subarray(0,walk.baseVerts*16),tail=Buffer.from(rg.vertexTail,'base64'),w=Buffer.concat([base,tail]),pw=Buffer.from(rg.particleWeights,'base64'),mask=Buffer.from(hm.mask,'base64');
assert.equal(w.length,v.vertices*16);assert.equal(pw.length,84000*16);assert.equal(mask.length,84000);
for(const buf of [w,pw])for(let i=0;i<buf.length;i+=16){let sum=0;for(let j=0;j<16;j++)sum+=buf[i+j];assert.equal(sum,255)}
for(let i=0;i<tail.length;i+=16){assert.equal(tail[i+3],255)}
let hc=0;for(let i=0;i<mask.length;i++)if(mask[i]){hc++;assert.equal(pw[i*16+3],255)}
const positions=Buffer.from(v.mesh.positions,'base64'),lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<positions.length;i+=2){let j=(i/2)%3,p=mesh.qlo[j]+positions.readUInt16LE(i)/65535*(mesh.qhi[j]-mesh.qlo[j]);lo[j]=Math.min(lo[j],p);hi[j]=Math.max(hi[j],p);assert(p>mesh.qlo[j]&&p<mesh.qhi[j]);}
const E=require('./walk-engine.js'),S=require('./stair-engine.js');let maxReach=0;for(let t=0;t<120;t++){const pose=E.sample(t/120*E.CYCLE,walk.base);for(const mat of pose.mat)assert(mat.elements.every(Number.isFinite));for(const side of ['L','R'])maxReach=Math.max(maxReach,pose.feet[side].reachError)}
for(let t=0;t<=180;t++){const pose=S.sample(t/180*S.DURATION,walk.base);for(const mat of pose.mat)assert(mat.elements.every(Number.isFinite));}
const report={approvedUnchangedHashes:unchanged.length,oldStyleDataUnchanged:add.length,pony:{vertices:v.vertices,triangleCount:v.triangles,hairVertices:tail.length/16,hairPoints:hc,points:84000,weightsNormalized:true,exactRigidHeadBinding:true,bounds:[lo,hi]},walkSamples:120,stairsSamples:181,maxReachError:maxReach,allFinite:true};
fs.writeFileSync('gym-numeric-qa.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
