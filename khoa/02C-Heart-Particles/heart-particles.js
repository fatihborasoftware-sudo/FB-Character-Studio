/* Khoa Heart V3 — stylised anatomical 3D cardiac hologram.
Source command-map's two-beat envelope adapted to a neutral 72 BPM demo;
no connection to a real server or physiological data. Original mesh/rig unchanged. */
const heartRoot=new THREE.Group();heartRoot.name='Khoa-Cardiac-Core';heartRoot.position.set(.105,-.57,.105);body.add(heartRoot);
const pulseUniform={value:0},heartTime={value:0};
const heartMat=new THREE.ShaderMaterial({uniforms:{uPulse:pulseUniform,uTime:heartTime},transparent:true,depthWrite:true,
 vertexShader:`varying vec3 vN,vP,vView; void main(){vP=position; vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform float uPulse,uTime;varying vec3 vN,vP,vView; void main(){
  vec3 n=normalize(vN);float fresnel=pow(1.0-abs(dot(n,normalize(vView))),2.1);
  float light=.28+.56*max(0.0,dot(n,normalize(vec3(-.45,.7,.8))))+.14*max(0.0,dot(n,normalize(vec3(.6,.2,-.7))));
  float scan=.5+.5*sin(vP.y*118.0+uTime*.5); float edge=.12+.27*fresnel;
  vec3 c=vec3(.49,.009,.018)*light + vec3(.92,.015,.025)*(edge + .045*scan + .07*uPulse);
  gl_FragColor=vec4(c,.97);}`});
const vesselMat=new THREE.MeshBasicMaterial({color:0xa01825,transparent:true,opacity:.91});
const arteryMat=new THREE.MeshBasicMaterial({color:0xd63845,transparent:true,opacity:.88});
function organShape(){
 const geo=new THREE.SphereGeometry(1,64,40),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const taper=.58+.42*Math.pow((y+1)*.5,.50);
  // rounded upper ventricle, asymmetric lower apex toward anatomical left
  const xx=x*.205*taper+.070*Math.pow((1-y)*.5,2);
  const yy=y*.246-.015*x;
  const zz=z*.146*(.85+.15*(y+1)*.5);
  p.setXYZ(i,xx,yy,zz);
 }
 p.needsUpdate=true;geo.computeVertexNormals();return geo;
}
const ventricularGeo=organShape();
heartRoot.add(new THREE.Mesh(ventricularGeo,heartMat));
function atrium(x,y,z,rx,ry,rz){
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,30,20),heartMat);
 m.position.set(x,y,z);m.scale.set(rx,ry,rz);heartRoot.add(m);
}
atrium(-.102,.135,-.024,.102,.091,.100);atrium(.092,.151,-.020,.094,.086,.096);
function tube(points,r,mat=arteryMat){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,28,r,10,false),mat);heartRoot.add(mesh);return mesh;
}
// Aorta arch, pulmonary outflow and branching vessels: deliberately stylised, not clinical anatomy.
tube([[.034,.145,-.025],[.035,.232,-.045],[.018,.314,-.044],[-.044,.345,-.046],[-.104,.306,-.065],[-.111,.237,-.087]],.039,vesselMat);
tube([[-.035,.147,.018],[-.063,.227,.040],[-.123,.251,.013],[-.182,.231,-.015]],.033,vesselMat);
tube([[.03,.247,-.042],[.077,.291,-.045],[.087,.346,-.058]],.015,arteryMat);
tube([[-.033,.332,-.046],[-.022,.381,-.059]],.014,arteryMat);
tube([[-.078,.328,-.057],[-.108,.372,-.068]],.012,arteryMat);
tube([[-.106,.128,-.027],[-.144,.188,-.039],[-.148,.244,-.045]],.026,vesselMat);
// Coronary paths wrap over the front and flanks, making depth clear on rotation.
tube([[-.104,.091,.12],[-.040,.108,.14],[.028,.060,.152],[.049,-.009,.145],[.062,-.10,.129],[.068,-.174,.079]],.007,arteryMat);
tube([[.028,.060,.152],[.105,.028,.129],[.161,-.016,.074],[.151,-.075,.052]],.005,arteryMat);
tube([[-.042,.108,.14],[-.105,.020,.127],[-.129,-.047,.08]],.005,arteryMat);
tube([[.10,.099,-.113],[.11,.014,-.131],[.091,-.085,-.113],[.078,-.15,-.065]],.005,arteryMat);
// A fine particle shell echoes Khoa's existing point-cloud identity without a generic heart icon.
const dots=[],dp=ventricularGeo.attributes.position;
for(let i=0;i<dp.count;i+=7){dots.push(dp.getX(i)*1.028,dp.getY(i)*1.028,dp.getZ(i)*1.028);}
const dotGeo=new THREE.BufferGeometry();dotGeo.setAttribute('position',new THREE.Float32BufferAttribute(dots,3));
const dotMat=new THREE.PointsMaterial({color:0xff3044,size:.011,transparent:true,opacity:.42,depthWrite:false,blending:THREE.AdditiveBlending});
heartRoot.add(new THREE.Points(dotGeo,dotMat));
/* V4: sample the anatomical V3 geometry to a real sparse red particle cloud.
No solid heart surface is rendered. Normals are preserved for edge light. */
let rngState=0x6b686f61;
function rand(){rngState=(Math.imul(1664525,rngState)+1013904223)>>>0;return rngState/4294967296;}
const particlePos=[],particleNormal=[],particleSeed=[];
const anatomyMeshes=heartRoot.children.filter(o=>o.isMesh);
const av=new THREE.Vector3(),bv=new THREE.Vector3(),cvv=new THREE.Vector3();
const an=new THREE.Vector3(),bn=new THREE.Vector3(),cn=new THREE.Vector3();
const e1=new THREE.Vector3(),e2=new THREE.Vector3(),sample=new THREE.Vector3(),nor=new THREE.Vector3();
for(const mesh of anatomyMeshes){
 mesh.updateMatrix();const geom=mesh.geometry,p=geom.attributes.position,n=geom.attributes.normal,ix=geom.index;
 const normalMatrix=new THREE.Matrix3().getNormalMatrix(mesh.matrix);
 const triCount=(ix?ix.count:p.count)/3,cumulative=[],triples=[];
 let area=0;
 for(let i=0;i<triCount;i++){
  const a=ix?ix.getX(i*3):i*3,b=ix?ix.getX(i*3+1):i*3+1,c=ix?ix.getX(i*3+2):i*3+2;
  av.fromBufferAttribute(p,a).applyMatrix4(mesh.matrix);bv.fromBufferAttribute(p,b).applyMatrix4(mesh.matrix);cvv.fromBufferAttribute(p,c).applyMatrix4(mesh.matrix);
  e1.subVectors(bv,av);e2.subVectors(cvv,av);const size=e1.cross(e2).length()*.5;
  if(size>1e-10){area+=size;cumulative.push(area);triples.push([a,b,c]);}
 }
 const count=Math.max(14,Math.round(area*(LITE?2200:3900)));
 for(let j=0;j<count;j++){
  let t=rand()*area,lo=0,hi=cumulative.length-1;
  while(lo<hi){const mid=(lo+hi)>>>1;if(t>cumulative[mid])lo=mid+1;else hi=mid;}
  const [a,b,c]=triples[lo],r1=Math.sqrt(rand()),r2=rand(),w1=1-r1,w2=r1*(1-r2),w3=r1*r2;
  av.fromBufferAttribute(p,a);bv.fromBufferAttribute(p,b);cvv.fromBufferAttribute(p,c);
  sample.copy(av).multiplyScalar(w1).addScaledVector(bv,w2).addScaledVector(cvv,w3).applyMatrix4(mesh.matrix);
  an.fromBufferAttribute(n,a);bn.fromBufferAttribute(n,b);cn.fromBufferAttribute(n,c);
  nor.copy(an).multiplyScalar(w1).addScaledVector(bn,w2).addScaledVector(cn,w3).applyMatrix3(normalMatrix).normalize();
  particlePos.push(sample.x,sample.y,sample.z);particleNormal.push(nor.x,nor.y,nor.z);particleSeed.push(rand());
 }
}
// Remove every old solid or point object before attaching our only visible heart representation.
for(const object of [...heartRoot.children]) heartRoot.remove(object);
const cardiacParticleGeo=new THREE.BufferGeometry();
cardiacParticleGeo.setAttribute('position',new THREE.Float32BufferAttribute(particlePos,3));
cardiacParticleGeo.setAttribute('normal',new THREE.Float32BufferAttribute(particleNormal,3));
cardiacParticleGeo.setAttribute('aSeed',new THREE.Float32BufferAttribute(particleSeed,1));
const cardiacParticleMat=new THREE.ShaderMaterial({
 uniforms:{uPulse:pulseUniform,uTime:heartTime,uPix:U.uPix},
 transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`uniform float uPulse,uTime,uPix;attribute float aSeed;varying vec3 vC;varying float vA;
  void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vec3 n=normalize(normalMatrix*normal);vec3 V=normalize(-mv.xyz);
   float edge=pow(1.0-abs(dot(n,V)),1.8);
   float tw=.70+.30*sin(uTime*1.6+aSeed*60.0);
   vA=(.32+.84*edge+.13*uPulse)*tw;
   vC=mix(vec3(1.43,.035,.065),vec3(1.55,.22,.24),edge*.40+.12*uPulse);
   gl_PointSize=(1.85+2.05*edge+.55*aSeed)*uPix*(5.0/-mv.z);
   gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float s=smoothstep(.5,.13,d);gl_FragColor=vec4(vC*s*vA*1.55,s*vA);}`
});
const cardiacPoints=new THREE.Points(cardiacParticleGeo,cardiacParticleMat);heartRoot.add(cardiacPoints);if(window.parent!==window){compMat.fragmentShader=compMat.fragmentShader.replace("bloom*1.4","bloom*0.65");compMat.needsUpdate=true;}

document.getElementById("stage").dataset.heartParticleCount=String(particleSeed.length);document.getElementById("stage").dataset.heartSolidMeshes=String(heartRoot.children.filter(o=>o.isMesh).length);const heartControls=document.createElement('div');heartControls.className='heart-controls';
heartControls.innerHTML='<button id="heartToggle" type="button" aria-pressed="true">HEART ON</button><span id="heartRate">72 BPM · SIMULATED</span><svg class="ecg" viewBox="0 0 180 28" aria-label="Simulated heart waveform"><path d="M0 15 H27 L31 11 L35 15 H49 L54 20 L61 2 L68 24 L74 15 H90 L100 10 L110 15 H180" fill="none" stroke="#f24b55" stroke-width="1.5"/></svg>';
document.querySelector('footer').prepend(heartControls);
const heartToggle=document.getElementById('heartToggle'),heartRate=document.getElementById('heartRate');
let heartOn=true,phase=0,pulse=0;
function setHeart(v){heartOn=v;heartRoot.visible=v;heartToggle.textContent=v?'HEART ON':'HEART OFF';heartToggle.setAttribute('aria-pressed',String(v));heartToggle.classList.toggle('active',v);heartRate.textContent=v?'72 BPM · SIMULATED':'CARDIAC CORE DISABLED';document.querySelector('.ecg').style.opacity=v?'1':'.25';}
heartToggle.addEventListener('click',()=>setHeart(!heartOn));setHeart(true);
// Start in hologram view, while allowing the prior neutral skeleton overlay to be inspected independently.
showRig('hologram');pauseAt(0);
const origin=performance.now();
function heartbeat(now){
 const t=(now-origin)/1000;
 phase=(t*72/60)%1;
 // Adapted from original Command Map's paired Gaussian lub-dub beat pattern.
 pulse=Math.exp(-Math.pow((phase-.06)/.05,2))+.55*Math.exp(-Math.pow((phase-.30)/.06,2));
 const v=1+.060*pulse;heartRoot.scale.set(v,1+.035*pulse,v);heartToggle.dataset.pulseScale=v.toFixed(4);document.querySelector('.ecg').style.opacity=heartOn?String(.68+.32*pulse):'.25';
 pulseUniform.value=pulse;heartTime.value=t;dotMat.opacity=.37+.07*pulse;
 requestAnimationFrame(heartbeat);
}
requestAnimationFrame(heartbeat);
window.khoaHeartPreview=Object.freeze({state:()=>({visible:heartRoot.visible,bpm:72,simulation:true,phase,pulse,scale:heartRoot.scale.toArray(),position:heartRoot.position.toArray(),rotation:body.rotation.y,geometry:'3D anatomical red particles',particleCount:particleSeed.length,solidMeshes:heartRoot.children.filter(o=>o.isMesh).length})});
