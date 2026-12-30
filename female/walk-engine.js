/* Original two-bone planted-target treadmill walk proof, MIT. Source-weighted asset data is separate. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./three.min.js'));else root.WalkEngine=factory(root.THREE);})(typeof window!=='undefined'?window:globalThis,function(T){
'use strict';
const CYCLE=1.50,STANCE=.60,STEP=.185,BELT=2*STEP/(CYCLE*STANCE),R=Math.PI/180;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));},mod=x=>((x%1)+1)%1;
const v=a=>new T.Vector3(...a),I=()=>new T.Matrix4(),translation=p=>new T.Matrix4().makeTranslation(p.x,p.y,p.z);
function pivot(p,angles){return translation(p).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...angles,'YXZ'))).multiply(translation(p.clone().negate()));}
function mapBone(a,b,c,d){const r=new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),d.clone().sub(c).normalize());return translation(c).multiply(new T.Matrix4().makeRotationFromQuaternion(r)).multiply(translation(a.clone().negate()));}
const tables=new WeakMap(),rootTables=new WeakMap(),N=512;
function rawTrack(p){
 let z,pitch,toe,lift=0,contact=p<STANCE;
 if(contact){let u=p/STANCE;z=STEP-2*STEP*u;pitch=-13*(1-smooth(u/.18))+25*smooth((u-.68)/.32);toe=-4*(1-smooth(u/.18))-27*smooth((u-.68)/.32);}
 else{let u=(p-STANCE)/(1-STANCE),h=smooth(u),t=-BELT*CYCLE*(1-STANCE);z=-STEP+2*STEP*h+t*(u-h);pitch=25*(1-smooth(u/.50))-13*smooth((u-.54)/.46);toe=-27*(1-smooth(u/.43))-4*smooth((u-.65)/.35);lift=.069*64*Math.pow(u*(1-u),3);}
 return {z,pitch,toe,lift,contact,flat:contact&&p/STANCE>=.18&&p/STANCE<=.68};
}
// Actual source sole samples: preserve ground contact with combined ankle
// and toe/ball flex, and compensate rotation around the lowest heel/toe region.
function soleFit(sole,pitch,toe){
 const c=Math.cos(pitch*R),s=Math.sin(pitch*R),ct=Math.cos(toe*R),st=Math.sin(toe*R),by=sole.toeRelative[0],bz=sole.toeRelative[1];
 let min=Infinity,arr=[];
 for(const [y,z,w] of sole.samples){const dy=y-by,dz=z-bz,ty=by+ct*dy-st*dz,tz=bz+st*dy+ct*dz,yy=y+(ty-y)*w,zz=z+(tz-z)*w,py=c*yy-s*zz,pz=s*yy+c*zz;min=Math.min(min,py);arr.push([py,z-pz,z]);}
 let corr=0,anchor=0,n=0,soft=0;for(const a of arr){const w=Math.exp(-Math.pow((a[0]-min)/.0025,2));corr+=a[1]*w;anchor+=a[2]*w;n+=w;soft+=Math.exp(-(a[0]-min)/.000045);}return{y:-min+.000045*Math.log(soft),z:n?corr/n:0,anchor:n?anchor/n:0};
}
function track(p,sole){
 const x=rawTrack(p);let table=tables.get(sole);
 if(!table){table=[];for(let i=0;i<=N;i++){const q=rawTrack(i/N);table.push(soleFit(sole,q.pitch,q.toe));}tables.set(sole,table);}
 const q=p*N,i=Math.min(N-1,Math.floor(q)),u=q-i,a=table[i],b=table[i+1],mix=(x,y)=>x+(y-x)*u;
 const correction=mix(a.z,b.z);return {...x,z:x.z+correction,y:mix(a.y,b.y)+x.lift,contactAnchor:mix(a.anchor,b.anchor),rollCorrection:correction};
}
function solve(a,b,c,H,A){
 const l1=a.distanceTo(b),l2=b.distanceTo(c),d=A.clone().sub(H),length=d.length(),reach=clamp(length,Math.abs(l1-l2)+1e-5,l1+l2-1e-5),axis=d.clone().normalize();
 const bend=new T.Vector3(0,0,1).addScaledVector(axis,-axis.z).normalize(),along=(l1*l1-l2*l2+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 const K=H.clone().addScaledVector(axis,along).addScaledVector(bend,height);
 return {knee:K,error:Math.abs(length-reach),bendForward:K.clone().sub(H.clone().addScaledVector(axis,along)).dot(bend)};
}
function pelvisParameters(p,natural){const wave=2*Math.PI*p;return natural?{x:.021*Math.sin(wave),yaw:-3.4*Math.cos(wave),roll:2.1*Math.sin(wave)}:{x:.0035*Math.sin(wave),yaw:0,roll:0};}
function pelvisMatrix(p,lm,y,natural){const r=pelvisParameters(p,natural),shift=translation(new T.Vector3(r.x,y,0));return natural?shift.multiply(pivot(v(lm.pelvis),[0,r.yaw*R,r.roll*R])):shift;}
function pelvisY(p,data,natural){
 let modes=rootTables.get(data);if(!modes){modes={};rootTables.set(data,modes);}const key=natural?"natural":"original";let r=modes[key];if(!r){const bounds=[],lm=data.joints;
 for(let j=0;j<N;j++){const phase=j/N,sway=pelvisParameters(phase,natural).x,pelvis=pelvisMatrix(phase,lm,0,natural),limits=[];
  for(const [side,q]of [['L',phase],['R',mod(phase+.5)]]){const h=v(lm[side+'hi']),k=v(lm[side+'kn']),a=v(lm[side+'an']),f=track(q,data.soles[side]),L=h.distanceTo(k)+k.distanceTo(a)-.0015,hip=natural?h.clone().applyMatrix4(pelvis):h,dx=natural?a.x-hip.x:a.x-h.x-sway,dz=a.z+f.z-hip.z;limits.push(f.y+Math.sqrt(Math.max(.0001,L*L-dx*dx-dz*dz))-hip.y);}
  bounds.push(Math.min(-.006,limits[0],limits[1])-.0012);
 }
 // Find a continuously differentiable, small-amplitude two-step trajectory
 // lying under the whole sampled leg reach envelope. No hard min in playback.
 const amplitude=.0035;let best={base:-Infinity,phase:0};for(let i=0;i<180;i++){const phase=i*Math.PI/90;let base=Infinity;for(let j=0;j<N;j++)base=Math.min(base,bounds[j]-amplitude*Math.cos(4*Math.PI*j/N+phase));if(base>best.base)best={base,phase};}r={base:best.base-.0008,phase:best.phase,amplitude};modes[key]=r;}
 return r.base+r.amplitude*Math.cos(4*Math.PI*p+r.phase);
}
function sample(time,data,natural=true){
 const p=mod(time/CYCLE),lm=data.joints,mat=Array.from({length:16},I),joints={},feet={};
  // Keep the stance leg nearly extended at midstance, lowering the pelvis only
 // as required by the actual target reach (instead of a constant crouch).
 const pelvis=pelvisParameters(p,natural),sway=pelvis.x,rootY=pelvisY(p,data,natural);
 const shift=new T.Vector3(sway,rootY,0);
 mat[0].copy(pelvisMatrix(p,lm,rootY,natural));
 if(natural){
  // A small, source-weighted rib cage counterrotation opposing pelvic yaw/roll.
  // Compensate through the neck, then stabilize the head's world orientation
  // using an actual local quaternion around its source joint, never scaling.
  const wave=2*Math.PI*p,cy=Math.cos(wave),sy=Math.sin(wave),pitch=.72*Math.sin(2*wave),chestYaw=4.15*cy,chestRoll=-1.05*sy;
  mat[1].copy(mat[0]).multiply(pivot(v(lm.chest),[pitch*R,(chestYaw-pelvis.yaw)*R,(chestRoll-pelvis.roll)*R]));
  mat[2].copy(mat[1]).multiply(pivot(v(lm.neck),[-.58*pitch*R,-.58*chestYaw*R,-.58*chestRoll*R]));
  const target=new T.Quaternion().setFromEuler(new T.Euler(.18*Math.sin(2*wave)*R,.38*cy*R,.18*sy*R,'YXZ')),parent=new T.Quaternion().setFromRotationMatrix(mat[2]),local=parent.invert().multiply(target),h=v(lm.head);
  mat[3].copy(mat[2]).multiply(translation(h)).multiply(new T.Matrix4().makeRotationFromQuaternion(local)).multiply(translation(h.clone().negate()));
 }else{
  mat[1].copy(mat[0]).multiply(pivot(v(lm.chest),[.32*R*Math.sin(4*Math.PI*p),(1.35*Math.cos(2*Math.PI*p)-1.15*pelvis.yaw)*R,(.35*Math.sin(2*Math.PI*p)-.85*pelvis.roll)*R]));
  mat[2].copy(mat[1]).multiply(pivot(v(lm.neck),[-.2*R,-.6*R*Math.cos(2*Math.PI*p),0]));
  mat[3].copy(mat[2]).multiply(pivot(v(lm.head),[0,-1.0*R*Math.cos(2*Math.PI*p),0]));
 }
 for(const [side,i,phase] of [['L',4,p],['R',7,mod(p+.5)]]){
  const a=v(lm[side+'hi']),b=v(lm[side+'kn']),c=v(lm[side+'an']),H=a.clone().applyMatrix4(mat[0]);
  const t=track(phase,data.soles[side]),A=new T.Vector3(c.x,t.y,c.z+t.z),sol=solve(a,b,c,H,A),K=sol.knee;
  mat[i].copy(mapBone(a,b,H,K));mat[i+1].copy(mapBone(b,c,K,A));mat[i+2].copy(translation(A).multiply(new T.Matrix4().makeRotationX(t.pitch*R)).multiply(translation(c.clone().negate())));
  const toeI=side==='L'?14:15,ball=v(data.soles[side].toePivot);mat[toeI].copy(mat[i+2]).multiply(pivot(ball,[t.toe*R,0,0]));joints[side+'hi']=H;joints[side+'kn']=K;joints[side+'an']=A;joints[side+'to']=v(lm[side+'to']).applyMatrix4(mat[i+2]);joints[side+'ball']=ball.clone().applyMatrix4(mat[toeI]);joints[side+'tip']=v(data.soles[side].toeTip).applyMatrix4(mat[toeI]);feet[side]={...t,phase,ankle:A.toArray(),knee:K.toArray(),reachError:sol.error,bendForward:sol.bendForward};
 }
 for(const [side,i,phase] of [['L',10,p],['R',12,mod(p+.5)]]){
  const q=Math.cos(2*Math.PI*phase),swing=13.5*q*R,elbow=(-5-3.0*(1-q))*R;
  mat[i].copy(mat[1]).multiply(pivot(v(lm[side+'sh']),[swing,0,natural?(side==="L"?1:-1)*5.3*R:0]));mat[i+1].copy(mat[i]).multiply(pivot(v(lm[side+'el']),[elbow,0,0]));
  joints[side+'sh']=v(lm[side+'sh']).applyMatrix4(mat[i]);joints[side+'el']=v(lm[side+'el']).applyMatrix4(mat[i]);joints[side+'wr']=v(lm[side+'wr']).applyMatrix4(mat[i+1]);joints[side+'ha']=v(lm[side+'ha']).applyMatrix4(mat[i+1]);
 }
 for(const [k,i] of [['head',3],['neck',2],['chest',1],['waist',0],['pelvis',0]])joints[k]=v(lm[k]).applyMatrix4(mat[i]);
 return {mat,joints,feet,phase:p,beltDistance:time*BELT,rootY:shift.y,pelvisX:pelvis.x,pelvisYaw:pelvis.yaw,pelvisRoll:pelvis.roll,natural};
}
return {CYCLE,STANCE,STEP,BELT,sample,track,helpers:{v,I,translation,pivot,mapBone,solve,soleFit,R,clamp,smooth,mod}};
});
