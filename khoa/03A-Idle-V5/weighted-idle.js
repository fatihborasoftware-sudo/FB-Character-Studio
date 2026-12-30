/* V5 weighted idle preview: actual hierarchical THREE.Bone transforms,
GPU linear-blend skinning for the particle cloud and vein meshes.
All source geometry coordinates and earlier stages remain untouched. */
const bindRootInv=new THREE.Matrix4(),tmpMatrix=new THREE.Matrix4(),skinMats=ordered.map(()=>new THREE.Matrix4());
const boneIndex=new Map(ordered.map((b,i)=>[b.name,i]));
const restPos=ordered.map(b=>b.position.clone()),restQ=ordered.map(b=>b.quaternion.clone());
body.updateMatrixWorld(true);bindRootInv.copy(body.matrixWorld).invert();
const inverseBind=ordered.map(b=>new THREE.Matrix4().multiplyMatrices(bindRootInv,b.matrixWorld).invert());
function smooth(a,b,v){let t=THREE.MathUtils.clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}
function pairByHeight(y,chain){
 if(y<=chain[0][0])return [[boneIndex.get(chain[0][1]),1]];
 if(y>=chain[chain.length-1][0])return [[boneIndex.get(chain[chain.length-1][1]),1]];
 for(let j=0;j<chain.length-1;j++)if(y>=chain[j][0]&&y<=chain[j+1][0]){
  const t=smooth(chain[j][0],chain[j+1][0],y);
  return [[boneIndex.get(chain[j][1]),1-t],[boneIndex.get(chain[j+1][1]),t]];
 }
}
const torsoChain=[[-1.68,'root'],[-1.28,'spine_low'],[-.90,'spine_mid'],[-.43,'chest'],[-.13,'neck_base'],[.13,'neck'],[.43,'head']];
function weightsFor(x,y,z){
 const base=pairByHeight(y,torsoChain);
 const side=x<0?'L':'R';
 const arm=pairByHeight(y,[[-1.72,'arm_tip_'+side],[-1.11,'elbow_'+side],[-.37,'shoulder_'+side],[-.24,'clavicle_'+side]]);
 const limb=smooth(.43,.69,Math.abs(x))*(1-smooth(-.07,.18,y));
 const w=new Map();const add=(i,v)=>w.set(i,(w.get(i)||0)+v);
 for(let [i,v] of base)add(i,v*(1-limb));
 for(let [i,v] of arm)add(i,v*limb);
 let top=[...w.entries()].filter(x=>x[1]>1e-7).sort((a,b)=>b[1]-a[1]).slice(0,4);
 const sum=top.reduce((s,x)=>s+x[1],0);
 while(top.length<4)top.push([0,0]);
 return top.map(([i,v])=>[i,v/sum]);
}
let weightError=0,weightVertexCount=0;
function bindGeometry(geo){
 const p=geo.attributes.position,indices=new Float32Array(p.count*4),weights=new Float32Array(p.count*4);
 for(let j=0;j<p.count;j++){
  const w=weightsFor(p.getX(j),p.getY(j),p.getZ(j));
  let sum=0;
  for(let k=0;k<4;k++){indices[j*4+k]=w[k][0];weights[j*4+k]=w[k][1];sum+=weights[j*4+k];}
  weightError=Math.max(weightError,Math.abs(sum-1));weightVertexCount++;
 }
 geo.setAttribute('aKhoaBones',new THREE.BufferAttribute(indices,4));geo.setAttribute('aKhoaWeights',new THREE.BufferAttribute(weights,4));
}
bindGeometry(bodyGeo);bindGeometry(partGeo);for(const g of veinGeos)bindGeometry(g);
U.uKhoaBones={value:skinMats};
const weightedHeader=`attribute vec4 aKhoaBones; attribute vec4 aKhoaWeights;
uniform mat4 uKhoaBones[16];
mat4 rigSkin(){return uKhoaBones[int(aKhoaBones.x)]*aKhoaWeights.x + uKhoaBones[int(aKhoaBones.y)]*aKhoaWeights.y + uKhoaBones[int(aKhoaBones.z)]*aKhoaWeights.z + uKhoaBones[int(aKhoaBones.w)]*aKhoaWeights.w;}
`;
let weightedGLSL=weightedHeader+bendGLSL;
weightedGLSL=weightedGLSL.replace(/vec3 bendL\(vec3 p,float lag\)\{[^\n]*\}/,'vec3 bendL(vec3 p,float lag){return (rigSkin()*vec4(p,1.0)).xyz;}');
weightedGLSL=weightedGLSL.replace(/vec3 bendN\(vec3 n,float y\)\{[^\n]*\}/,'vec3 bendN(vec3 n,float y){return normalize(mat3(rigSkin())*n);}');
if(!weightedGLSL.includes('return (rigSkin()*vec4(p,1.0)).xyz;'))throw Error('Bone shader patch not found');
for(const mat of [bodyMat,partMat,veinMat]){
 if(!mat.vertexShader.includes(bendGLSL))throw Error('Source shader mismatch');
 mat.vertexShader=mat.vertexShader.replace(bendGLSL,weightedGLSL);mat.needsUpdate=true;
}
const invBody=new THREE.Matrix4();
function updateSkin(){
 body.updateMatrixWorld(true);invBody.copy(body.matrixWorld).invert();
 for(let i=0;i<ordered.length;i++)skinMats[i].multiplyMatrices(invBody,ordered[i].matrixWorld).multiply(inverseBind[i]);
}
updateSkin();
const scratchVec=new THREE.Vector3(),skinTemp=new THREE.Vector3();
function deformPoint(p,indices,weights){
 const q=new THREE.Vector3();
 for(let i=0;i<4;i++)if(weights[i]>0){skinTemp.copy(p).applyMatrix4(skinMats[indices[i]]);q.addScaledVector(skinTemp,weights[i]);}
 return q;
}
let bindMaxError=0;
const bp=bodyGeo.attributes.position,bi=bodyGeo.attributes.aKhoaBones,bw=bodyGeo.attributes.aKhoaWeights;
for(let i=0;i<bp.count;i++){
 scratchVec.fromBufferAttribute(bp,i);
 const q=deformPoint(scratchVec,[bi.getX(i),bi.getY(i),bi.getZ(i),bi.getW(i)],[bw.getX(i),bw.getY(i),bw.getZ(i),bw.getW(i)]);
 bindMaxError=Math.max(bindMaxError,q.distanceTo(scratchVec));
}
const restCore=core.position.clone(),restCoreHot=coreHot.position.clone(),restHeart=heartRoot.position.clone(),restHeartQ=heartRoot.quaternion.clone();
const headIdx=boneIndex.get('head'),chestIdx=boneIndex.get('chest'),heartQ=new THREE.Quaternion(),headRest=new THREE.Vector3(0,.70,.12);
const jointObjects=[],segmentObjects=[];
let cursor=0;
for(const [name,parent] of definitions){jointObjects.push(overlay.children[cursor++]);if(parent)segmentObjects.push(overlay.children[cursor++]);}
const bonePosition=new THREE.Vector3(),parentPosition=new THREE.Vector3(),direction=new THREE.Vector3(),axisY=new THREE.Vector3(0,1,0);
function trackVisuals(){
 const h=skinMats[headIdx],c=skinMats[chestIdx];
 core.position.copy(restCore).applyMatrix4(h);coreHot.position.copy(restCoreHot).applyMatrix4(h);
 heartRoot.position.copy(restHeart).applyMatrix4(c);heartQ.setFromRotationMatrix(c);heartRoot.quaternion.copy(heartQ).multiply(restHeartQ);
 let seg=0;
 for(let i=0;i<definitions.length;i++){
  const [name,parent]=definitions[i],b=boneByName.get(name);
  bonePosition.setFromMatrixPosition(b.matrixWorld).applyMatrix4(invBody);jointObjects[i].position.copy(bonePosition);
  if(parent){parentPosition.setFromMatrixPosition(boneByName.get(parent).matrixWorld).applyMatrix4(invBody);
   direction.subVectors(bonePosition,parentPosition);const mesh=segmentObjects[seg++];mesh.position.copy(bonePosition).add(parentPosition).multiplyScalar(.5);
   mesh.quaternion.setFromUnitVectors(axisY,direction.normalize());
  }
 }
}
const idleControls=document.createElement('div');idleControls.className='idle-controls';
idleControls.innerHTML='<button id="idleToggle" type="button" aria-pressed="true">IDLE ON</button><button id="poseNeutral" type="button">NEUTRAL</button><button id="lookLeft" type="button">LOOK LEFT</button><button id="lookRight" type="button">LOOK RIGHT</button><span id="idleStatus">WEIGHTED IDLE · CAMERA LOCKED</span>';
document.querySelector('footer').prepend(idleControls);
const idleBtn=document.getElementById('idleToggle'),statusLabel=document.getElementById('idleStatus');
let idleOn=true,manualYaw=0,idleStart=performance.now(),prev=idleStart,blend=0,liveYaw=0;
function setIdle(v){idleOn=v;idleBtn.textContent=v?'IDLE ON':'IDLE OFF';idleBtn.setAttribute('aria-pressed',String(v));idleBtn.classList.toggle('active',v);if(v){idleStart=performance.now();manualYaw=0;pauseAt(0);}statusLabel.textContent=v?'WEIGHTED IDLE · FIXED VIEW':'MANUAL / NEUTRAL REVIEW';}
idleBtn.addEventListener('click',()=>setIdle(!idleOn));
document.getElementById('poseNeutral').addEventListener('click',()=>{setIdle(false);manualYaw=0;blend=0;liveYaw=0;pauseAt(0);});
document.getElementById('lookLeft').addEventListener('click',()=>{setIdle(false);manualYaw=-.42;pauseAt(0);});
document.getElementById('lookRight').addEventListener('click',()=>{setIdle(false);manualYaw=.42;pauseAt(0);});
function smoothstep01(t){t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t);}
function glance(t){
 const q=t%15;let y=0;
 if(q>=2&&q<3.7)y=-.34*smoothstep01((q-2)/1.7);
 else if(q>=3.7&&q<5.2)y=-.34;
 else if(q>=5.2&&q<7)y=-.34*(1-smoothstep01((q-5.2)/1.8));
 else if(q>=9&&q<10.7)y=.32*smoothstep01((q-9)/1.7);
 else if(q>=10.7&&q<12)y=.32;
 else if(q>=12&&q<14)y=.32*(1-smoothstep01((q-12)/2));
 return y;
}
function boneEuler(name,x,y,z){boneByName.get(name).rotation.set(x,y,z,'XYZ');}
const stageEl=document.getElementById('stage');
stageEl.dataset.boundParticles=String(partGeo.attributes.position.count);
stageEl.dataset.boundSourceVertices=String(bodyGeo.attributes.position.count);
stageEl.dataset.boundTotal=String(weightVertexCount);stageEl.dataset.boundVeins=String(veinGeos.reduce((a,g)=>a+g.attributes.position.count,0));stageEl.dataset.weightError=weightError.toExponential(4);stageEl.dataset.neutralError=bindMaxError.toExponential(4);
function idleFrame(now){
 const dt=Math.min(.1,Math.max(0,(now-prev)/1000));prev=now;
 const t=(now-idleStart)/1000;
 const ease=1-Math.exp(-dt*4);
 blend+=(Number(idleOn)-blend)*ease;
 liveYaw+=((idleOn?glance(t):manualYaw)-liveYaw)*ease;
 for(let i=0;i<ordered.length;i++){ordered[i].position.copy(restPos[i]);ordered[i].quaternion.copy(restQ[i]);}
 const breath=Math.sin(t*Math.PI*2/4.8)*blend;
 const sway=Math.sin(t*Math.PI*2/8.6)*blend;
 boneEuler('spine_low',.003*breath,.003*sway,.005*sway);
 boneEuler('spine_mid',.009*breath,.005*sway,.007*sway);
 boneEuler('chest',.012*breath, .005*sway,-.004*sway);
 boneByName.get('chest').position.y+=.014*breath;
 boneEuler('clavicle_L',.008*breath, .004*sway,-.023*breath);
 boneEuler('clavicle_R',.008*breath,-.004*sway,.023*breath);
 boneEuler('shoulder_L',.012*breath,0,-.007*breath);
 boneEuler('shoulder_R',.012*breath,0,.007*breath);
 boneEuler('neck_base',-.008*breath,liveYaw*.12,-.004*sway);
 boneEuler('neck',-.009*breath,liveYaw*.27,-.005*sway);
 boneEuler('head',.011*breath,liveYaw*.61,.007*sway);
 updateSkin();trackVisuals();
 const h=headRest.clone().applyMatrix4(skinMats[headIdx]);
 stageEl.dataset.headYaw=(liveYaw*180/Math.PI).toFixed(2);stageEl.dataset.headDisplacement=h.distanceTo(headRest).toFixed(5);
 stageEl.dataset.poseBreath=breath.toFixed(3);stageEl.dataset.heartAnchorError=heartRoot.position.distanceTo(restHeart.clone().applyMatrix4(skinMats[chestIdx])).toExponential(3);
 requestAnimationFrame(idleFrame);
}
pauseAt(0);setIdle(true);requestAnimationFrame(idleFrame);
window.khoaWeightedIdle=Object.freeze({state:()=>({weighted:true,bones:ordered.length,sourceVertices:bodyGeo.attributes.position.count,particles:partGeo.attributes.position.count,totalBoundPoints:weightVertexCount,weightError,neutralBindError:bindMaxError,idleOn,headYaw:liveYaw})});
