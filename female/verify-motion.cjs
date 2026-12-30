const fs=require('fs'),path=require('path'),crypto=require('crypto'),THREE=require('./three.min.js');
const old=process.argv[2];if(!old)throw Error('pass previous female directory');
const read=(s)=>Buffer.from(s,'base64'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const j=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^const \w+ = /,'').replace(/;\s*$/,''));
for(const f of ['review-mesh.js','particles.js','styles.js','hair-qa.json','geometry-meta.json','landmarks.js','female-clothed-body.stl'])if(sha(fs.readFileSync(f))!==sha(fs.readFileSync(path.join(old,f))))throw Error('Neutral F005 data differs: '+f);
const m=j('review-mesh.js'),styles=j('styles.js'),motion=j('motion-data.js'),base=m;
const bone=Array.from({length:4},()=>new THREE.Matrix4()),rad=Math.PI/180,pv=motion.base.joints;
const pivot=(point,angles,translate=[0,0,0])=>new THREE.Matrix4().makeTranslation(...point).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...angles,'YXZ'))).multiply(new THREE.Matrix4().makeTranslation(-point[0],-point[1],-point[2])).premultiply(new THREE.Matrix4().makeTranslation(...translate));
function setPose(yaw,pitch,roll,breath){bone[0].identity();bone[1].copy(pivot(pv.chest,[breath*.45*rad,0,roll*.12*rad],[0,breath*.0012,breath*.0015]));bone[2].copy(bone[1]).multiply(pivot(pv.neck,[pitch*.30*rad,yaw*.18*rad,roll*.30*rad]));bone[3].copy(bone[2]).multiply(pivot(pv.head,[pitch*.70*rad,yaw*.82*rad,roll*.70*rad]));}
function skin(p,w){let out=[0,0,0];for(let i=0;i<4;i++)if(w[i]){const x=bone[i].elements,scale=w[i]/255;out[0]+=(x[0]*p[0]+x[4]*p[1]+x[8]*p[2]+x[12])*scale;out[1]+=(x[1]*p[0]+x[5]*p[1]+x[9]*p[2]+x[13])*scale;out[2]+=(x[2]*p[0]+x[6]*p[1]+x[10]*p[2]+x[14])*scale;}return out;}
let result={neutralSourceFilesByteIdentical:true,joints:pv,styles:{}};
for(const id of ['bun','bob','long','bangs']){
 const rg=id==='bun'?motion.base:motion.variants[id],variant=id==='bun'?null:styles.variants[id];
 const pos=id==='bun'?read(m.positions):Buffer.concat([read(m.positions).subarray(0,styles.counts.positions),read(variant.mesh.positions)]),w=read(rg.vertexWeights),pw=read(rg.particleWeights),points=read(id==='bun'?j('particles.js'):variant.particles);
 if(pos.length/6!==rg.vertices||w.length!==rg.vertices*4||pw.length!==84000*4||points.length!==84000*32)throw Error('length '+id);
 for(const ww of [w,pw])for(let i=0;i<ww.length;i+=4)if(ww[i]+ww[i+1]+ww[i+2]+ww[i+3]!==255)throw Error('weight sum '+id);
 const xyz=i=>[0,1,2].map(k=>base.qlo[k]+pos.readUInt16LE(i*6+k*2)/65535*(base.qhi[k]-base.qlo[k]));
 const stats={vertexCount:rg.vertices,particleCount:84000,neutralMaxError:0,footMaxMotion:0,lowerMaxMotion:0,headMaxMotion:0,upperMaxMotion:0,particleFootMaxMotion:0,allWeightSums255:true};
 for(const pose of [[0,0,0,0],[10,-.7,.45,1],[-10,-.7,-.45,-1],[8,.75,.65,.5]]){
  setPose(...pose);
  for(let i=0;i<rg.vertices;i++){const p=xyz(i),q=skin(p,w.subarray(i*4,i*4+4)),d=Math.hypot(...p.map((v,k)=>q[k]-v));if(!Number.isFinite(d))throw Error('nonfinite');if(pose[0]===0)stats.neutralMaxError=Math.max(stats.neutralMaxError,d);if(p[1]<.12)stats.footMaxMotion=Math.max(stats.footMaxMotion,d);if(p[1]<.65||(p[1]<.90&&Math.abs(p[0])<.14))stats.lowerMaxMotion=Math.max(stats.lowerMaxMotion,d);if(p[1]>1.44)stats.headMaxMotion=Math.max(stats.headMaxMotion,d);if(p[1]>1.10&&p[1]<1.42)stats.upperMaxMotion=Math.max(stats.upperMaxMotion,d);}
  for(let i=0;i<84000;i++){let p=[points.readFloatLE(i*32),points.readFloatLE(i*32+4),points.readFloatLE(i*32+8)];if(p[1]<.12){const q=skin(p,pw.subarray(i*4,i*4+4));stats.particleFootMaxMotion=Math.max(stats.particleFootMaxMotion,Math.hypot(...p.map((v,k)=>q[k]-v)));}}
 }
 if(stats.neutralMaxError>1e-12||stats.footMaxMotion>1e-12||stats.lowerMaxMotion>1e-12||stats.particleFootMaxMotion>1e-9||stats.headMaxMotion<.005)throw Error('motion validation '+id+JSON.stringify(stats));
 result.styles[id]=stats;console.log('PASS',id,stats);
}
fs.writeFileSync('motion-numeric-qa.json',JSON.stringify(result,null,2));
