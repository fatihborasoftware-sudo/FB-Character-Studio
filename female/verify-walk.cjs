const fs=require('fs'),path=require('path'),crypto=require('crypto'),E=require('./walk-engine.js');
const old=process.argv[2];if(!old)throw Error('pass F007 female directory');
const read=s=>Buffer.from(s,'base64'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),j=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^const \w+ = /,'').replace(/;\s*$/,''));
for(const f of ['review-mesh.js','particles.js','styles.js','motion-data.js','geometry-meta.json','landmarks.js','female-clothed-body.stl','rig-data.json','rig-qa.json'])if(sha(fs.readFileSync(f))!==sha(fs.readFileSync(path.join(old,f))))throw Error('F008 neutral asset differs '+f);
const mesh=j('review-mesh.js'),styles=j('styles.js'),data=j('walk-data.js'),base=data.base,baseW=read(base.vertexWeights);
const result={neutralAssetsByteIdentical:true,cycleSeconds:E.CYCLE,beltMetersPerSecond:E.BELT,stanceFraction:E.STANCE,styles:{}};
function skin(p,w,mat){let o=[0,0,0];for(let i=0;i<16;i++){if(!w[i])continue;const a=mat[i].elements,k=w[i]/255;o[0]+=(a[0]*p[0]+a[4]*p[1]+a[8]*p[2]+a[12])*k;o[1]+=(a[1]*p[0]+a[5]*p[1]+a[9]*p[2]+a[13])*k;o[2]+=(a[2]*p[0]+a[6]*p[1]+a[10]*p[2]+a[14])*k;}return o;}
for(const id of ['bun','bob','long','bangs']){
 const v=id==='bun'?null:styles.variants[id],rg=id==='bun'?base:data.variants[id],w=id==='bun'?baseW:Buffer.concat([baseW.subarray(0,data.baseVerts*16),read(rg.vertexTail)]),pw=read(rg.particleWeights),p=id==='bun'?read(mesh.positions):Buffer.concat([read(mesh.positions).subarray(0,styles.counts.positions),read(v.mesh.positions)]),kind=id==='bun'?read(mesh.materials):Buffer.concat([read(mesh.materials).subarray(0,styles.counts.materials),read(v.mesh.materials)]);
 if(w.length!==kind.length*16||p.length!==kind.length*6||pw.length!==84000*16)throw Error('size '+id);
 for(const buffer of [w,pw])for(let i=0;i<buffer.length;i+=16){let sum=0;for(let j=0;j<16;j++)sum+=buffer[i+j];if(sum!==255)throw Error('invalid weights '+id);}
 const xyz=i=>[0,1,2].map(k=>mesh.qlo[k]+p.readUInt16LE(i*6+k*2)/65535*(mesh.qhi[k]-mesh.qlo[k]));
 const all=Array.from({length:kind.length},(_,i)=>xyz(i)),foot={L:[],R:[]};
 for(let i=0;i<kind.length;i++)if(kind[i]===0&&all[i][1]<.12){if(w[i*16+6]+w[i*16+14]>127)foot.L.push(i);if(w[i*16+9]+w[i*16+15]>127)foot.R.push(i);}
 const s={vertices:kind.length,particles:84000,allWeightsNormalized:true,maxReachError:0,minKneeForward:99,stanceMinSole:-0,stanceMaxSole:0,maxFlatBeltSlip:0,maxSwingClearance:0,minSwingClearance:1,finite:true,maxAnklePitch:0,minAnklePitch:0,maxToeFlex:0,maxHeelLift:0,toeDeformMotion:0,rollingAnchorCorrection:0};
 for(let t=0;t<E.CYCLE;t+=E.CYCLE/120){
  const g=E.sample(t,base),g2=E.sample(t+.001,base);
  for(const side of ['L','R']){const f=g.feet[side],f2=g2.feet[side];s.maxReachError=Math.max(s.maxReachError,f.reachError);s.minKneeForward=Math.min(s.minKneeForward,f.bendForward);
   s.maxAnklePitch=Math.max(s.maxAnklePitch,f.pitch);s.minAnklePitch=Math.min(s.minAnklePitch,f.pitch);s.maxToeFlex=Math.max(s.maxToeFlex,Math.abs(f.toe));s.rollingAnchorCorrection=Math.max(s.rollingAnchorCorrection,Math.abs(f.rollCorrection));let min=Infinity;
   for(const i of foot[side]){const p1=skin(all[i],w.subarray(i*16,i*16+16),g.mat);if(!p1.every(Number.isFinite))throw Error('nonfinite');min=Math.min(min,p1[1]);if(f.contact&&f.pitch>15&&all[i][2]<base.joints[side+"an"][2]-.018&&all[i][1]<.04)s.maxHeelLift=Math.max(s.maxHeelLift,p1[1]);if(f.contact&&Math.abs(f.toe)>15&&w[i*16+(side==="L"?14:15)]>180){let alt=g.mat.slice();alt[side==="L"?14:15]=alt[side==="L"?6:9];const q=skin(all[i],w.subarray(i*16,i*16+16),alt);s.toeDeformMotion=Math.max(s.toeDeformMotion,Math.hypot(...p1.map((x,k)=>x-q[k])));}if(f.flat&&f2.flat&&all[i][1]<.012&&w[i*16+(side==='L'?6:9)]+w[i*16+(side==='L'?14:15)]>249){const p2=skin(all[i],w.subarray(i*16,i*16+16),g2.mat);s.maxFlatBeltSlip=Math.max(s.maxFlatBeltSlip,Math.abs(p2[2]-p1[2]+E.BELT*.001));}}
   if(f.contact){s.stanceMinSole=Math.min(s.stanceMinSole,min);s.stanceMaxSole=Math.max(s.stanceMaxSole,min);}else{s.minSwingClearance=Math.min(s.minSwingClearance,min);s.maxSwingClearance=Math.max(s.maxSwingClearance,min);}
  }
 }
 for(let t of [0,.19*E.CYCLE,.5*E.CYCLE,.69*E.CYCLE]){const g=E.sample(t,base);for(let i=0;i<kind.length;i++){const q=skin(all[i],w.subarray(i*16,i*16+16),g.mat);if(!q.every(Number.isFinite))throw Error('nonfinite body');}}
 if(s.maxReachError>.0001||s.minKneeForward<.01||s.stanceMinSole<-.007||s.stanceMaxSole>.007||s.maxFlatBeltSlip>.001||s.maxSwingClearance<.035||s.maxToeFlex<20||s.maxAnklePitch<20||s.minAnklePitch>-10||s.maxHeelLift<.02||s.toeDeformMotion<.005)throw Error('gait validation '+id+JSON.stringify(s));result.styles[id]=s;console.log('PASS',id,s);
}
fs.writeFileSync('walk-numeric-qa.json',JSON.stringify(result,null,2));
