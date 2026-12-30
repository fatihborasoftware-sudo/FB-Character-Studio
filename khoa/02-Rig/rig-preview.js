/* Khoa Rig V2 preview: actual THREE.Bone hierarchy in neutral pose only.
No skin weights or deformation are applied. The V1 particle geometry is untouched. */
const sourceVisuals=body.children.slice();
const rigRoot=new THREE.Group();rigRoot.name='KhoaRigPreview';body.add(rigRoot);
const definitions=[
 ['root',null,0,-1.68,-.09],['spine_low','root',0,-1.28,-.14],['spine_mid','spine_low',0,-.90,-.19],
 ['chest','spine_mid',0,-.43,-.16],['neck_base','chest',0,-.13,-.09],['neck','neck_base',0,.13,-.04],
 ['head','neck',0,.43,-.06],['head_tip','head',0,.93,-.06],
 ['clavicle_L','chest',-.32,-.24,.055],['shoulder_L','clavicle_L',-.64,-.37,-.055],
 ['elbow_L','shoulder_L',-.86,-1.11,-.08],['arm_tip_L','elbow_L',-.99,-1.72,.03],
 ['clavicle_R','chest',.32,-.24,.055],['shoulder_R','clavicle_R',.64,-.37,-.055],
 ['elbow_R','shoulder_R',.86,-1.11,-.08],['arm_tip_R','elbow_R',.99,-1.72,.03]
];
const points=new Map(definitions.map(([name,parent,x,y,z])=>[name,new THREE.Vector3(x,y,z)]));
const boneByName=new Map();const ordered=[];
for(const [name,parent] of definitions){
 const bone=new THREE.Bone();bone.name=name;bone.position.copy(points.get(name));
 if(parent){bone.position.sub(points.get(parent));boneByName.get(parent).add(bone);}else rigRoot.add(bone);
 boneByName.set(name,bone);ordered.push(bone);
}
body.updateMatrixWorld(true);
const skeleton=new THREE.Skeleton(ordered);
const overlay=new THREE.Group();rigRoot.add(overlay);
const material=new THREE.MeshBasicMaterial({color:0xffc46c,transparent:true,opacity:0.90,depthTest:false,depthWrite:false});
const jointMaterial=new THREE.MeshBasicMaterial({color:0xe8fdff,transparent:true,opacity:1,depthTest:false,depthWrite:false});
const sphere=new THREE.SphereGeometry(.027,10,8);
for(const [name,parent] of definitions){
 const p=points.get(name);
 const joint=new THREE.Mesh(sphere,jointMaterial);joint.position.copy(p);joint.renderOrder=40;overlay.add(joint);
 if(parent){
  const q=points.get(parent),v=p.clone().sub(q);
  const seg=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,v.length(),8),material);
  seg.position.copy(p).add(q).multiplyScalar(.5);seg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());seg.renderOrder=39;overlay.add(seg);
 }
}
const rigControls=document.createElement('div');rigControls.className='rig-controls';
rigControls.innerHTML='<span>RIG VIEW // &nbsp;</span><button id="rigHologram" type="button">HOLOGRAM</button><button id="rigOverlay" type="button">BONE OVERLAY</button><button id="rigBones" type="button">BONES ONLY</button>';
document.querySelector('footer').prepend(rigControls);
let rigMode='overlay';
function showRig(mode){
 rigMode=mode;
 rigRoot.visible=mode!=='hologram';
 sourceVisuals.forEach(x=>x.visible=mode!=='bones');
 for(let [name,value] of [['rigHologram','hologram'],['rigOverlay','overlay'],['rigBones','bones']]){
  document.getElementById(name).classList.toggle('active',value===mode);
  document.getElementById(name).setAttribute('aria-pressed',String(value===mode));
 }
}
document.getElementById('rigHologram').addEventListener('click',()=>showRig('hologram'));
document.getElementById('rigOverlay').addEventListener('click',()=>showRig('overlay'));
document.getElementById('rigBones').addEventListener('click',()=>showRig('bones'));
pauseAt(0);showRig('overlay');
window.khoaRigPreview=Object.freeze({state:()=>({mode:rigMode,boneCount:skeleton.bones.length,skinned:false,pose:'neutral',names:[...boneByName.keys()]})});
