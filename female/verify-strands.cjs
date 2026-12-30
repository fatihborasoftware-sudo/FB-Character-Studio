const fs=require('fs'),assert=require('assert'),crypto=require('crypto'),path=require('path'),THREE=require('./three.min.js');
const p=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^const \w+ = /,'').replace(/;\s*$/,''));
const baseline=process.argv[2];if(!baseline)throw Error('Pass F020 female folder');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const approved=['review-mesh.js','particles.js','styles.js','motion-data.js','walk-data.js','hand-data.js','blink-data.js','hair-texture.js','walk-engine.js','stair-engine.js','landmarks.js','female-clothed-body.stl','hair-motion-data.js'];
for(const f of approved)assert.equal(sha(f),sha(path.join(baseline,f)),f);
const src=fs.readFileSync('viewer.js','utf8'),start=src.indexOf('function makeStrandGeo('),end=src.indexOf('function strandMaterial(',start);assert(start>0&&end>start);
const makeStrandGeo=new Function('THREE','LONG_STRAND_ROOT_MASK',src.slice(start,end)+';return makeStrandGeo;')(THREE,p('strand-root-data.js'));
const m=p('review-mesh.js'),styles=p('styles.js'),results={approvedHashes:approved.length,phaseSamples:120,styles:{}};
for(const [id,k] of ['bun','bob','long','bangs'].entries()){
 let v=k==='bun'?m:styles.variants[k].mesh,raw=Buffer.from(v.positions,'base64'),rn=Buffer.from(v.normals,'base64');
 if(k==='bun'){raw=raw.subarray(styles.counts.positions);rn=rn.subarray(styles.counts.normals)}
 const n=raw.length/6,a=new Float32Array(n*3),b=new Float32Array(n*3),kind=new Float32Array(n).fill(3);
 for(let i=0;i<n*3;i++){let j=i%3;a[i]=m.qlo[j]+raw.readUInt16LE(i*2)/65535*(m.qhi[j]-m.qlo[j]);b[i]=rn.readInt8(i)/127;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));g.setAttribute('normal',new THREE.BufferAttribute(b,3));g.setAttribute('aKind',new THREE.BufferAttribute(kind,1));
 const l=makeStrandGeo(g,k,false),q=makeStrandGeo(g,k,true),count=q.userData.strands;assert.equal(l.userData.strands,count);
 const at=(geo,key,i)=>{const attr=geo.getAttribute(key);return attr.itemSize===3?new THREE.Vector3().fromBufferAttribute(attr,i):attr.getX(i)};
 const phaseGroup=new Set(),rootSet=new Set(Array.from({length:n},(_,i)=>[...a.subarray(i*3,i*3+3)].join(',')));let maxMove=0,maxPairDelta=0,maxRoot=0;const amp=[.006,.014,.034,.012][id];
 function movement(root,t,lag,theta,env=1,flex=1){const out=new THREE.Vector3(root.x+.00001,.00001,root.z-.015+.00001).normalize(),tan=new THREE.Vector3(-out.z,0,out.x),wave=Math.sin(theta-lag-t*1.7),z=Math.cos(theta-lag-t*2.2);return tan.multiplyScalar(wave*.64).addScaledVector(out,.30+.22*z).add(new THREE.Vector3(0,.13*z,0)).multiplyScalar(amp*env*flex*t*t)}
 for(let j=0;j<count;j++){let root=at(q,'aRoot',j*10),lag=at(q,'aPhase',j*10),flex=at(q,'aFlex',j*10);assert(rootSet.has(root.toArray().join(',')));phaseGroup.add(lag);
  for(let h=0;h<10;h++){const qi=j*10+h,li=j*18+(h===9?17:h*2);assert(at(q,'aRoot',qi).distanceTo(at(l,'aRoot',li))<1e-9);assert(at(q,'aRest',qi).distanceTo(at(l,'aRest',li))<1e-9);assert.equal(at(q,'aPhase',qi),at(l,'aPhase',li));assert.equal(at(q,'aFlex',qi),at(l,'aFlex',li));}
  for(let h=0;h<120;h++){const theta=h/120*2*Math.PI,move=movement(root,1,lag,theta,1,flex),fixed=movement(root,0,lag,theta,1,flex);maxMove=Math.max(maxMove,move.length());maxRoot=Math.max(maxRoot,fixed.length());assert.equal(movement(root,1,lag,theta,0).length(),0);
   const j2=(j+1)%count,other=movement(at(q,'aRoot',j2*10),1,at(q,'aPhase',j2*10),theta,1,at(q,'aFlex',j2*10));maxPairDelta=Math.max(maxPairDelta,move.distanceTo(other));
  }
 }
 assert(maxRoot===0&&phaseGroup.size===count&&maxPairDelta>0);results.styles[k]={curves:count,crownCurves:q.userData.crown,lowerCurves:q.userData.lower,distinctLagGroups:phaseGroup.size,meshSegments:count*9,hologramPoints:count*10,maxTipLocalMM:maxMove*1000,maxAdjacentIndependentDifferenceMM:maxPairDelta*1000,maxAdditionalRootMM:maxRoot,disabledMotionMM:0};
}
fs.writeFileSync('strand-numeric-qa.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));
