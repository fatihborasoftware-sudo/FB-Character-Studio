/* Original stair locomotion study; shared F015 IK/foot helpers, MIT. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./three.min.js'),require('./walk-engine.js'));else root.StairEngine=factory(root.THREE,root.WalkEngine);})(typeof window!=='undefined'?window:globalThis,function(T,W){
'use strict';
const {v,I,translation,pivot,mapBone,solve,soleFit,R,clamp,smooth}=W.helpers;
const RISER=.15,TREAD=.32,FIRST=.22,SECOND=FIRST+TREAD,END=.99,WIDTH=.58,STEP_SECONDS=1.45,DURATION=STEP_SECONDS*3,N=256;
const mix=(a,b,t)=>a+(b-a)*t;
const heightAt=z=>z>=SECOND?2*RISER:z>=FIRST?RISER:0;
const landing=[{L:[0,0],R:[0,0]},{L:[FIRST+.065,RISER],R:[0,0]},{L:[FIRST+.065,RISER],R:[SECOND+.065,2*RISER]},{L:[SECOND+.065,2*RISER],R:[SECOND+.065,2*RISER]}];
const rootsZ=[0,.145,.435,SECOND+.065],rootsY=[0,-.019,.120,.286];
const tables=new WeakMap();
function phaseAt(t){const q=clamp(t/STEP_SECONDS,0,3),segment=Math.min(2,Math.floor(q)),u=q-segment;return {segment,u,phase:q/3,complete:q>=3,swing:segment===1?'R':'L'};}
function rawFoot(t,side,sole){const ph=phaseAt(t),a=landing[ph.segment][side],b=landing[ph.segment+1][side],swing=ph.swing===side&&ph.u>0&&ph.u<1,u=ph.u;
 if(!swing){const q=u>=1?b:a;return {z:q[0],h:q[1],pitch:0,toe:0,lift:0,contact:true,flat:true,step:Math.round(q[1]/RISER)};}
 const progress=smooth((u-.10)/.90),rise=smooth(u/.40),lift=.060*64*Math.pow(u*(1-u),3),surface=mix(a[1],b[1],rise);
 // Early lift before advancing through the riser; toe-off then level landing.
 const pitch=14*smooth(u/.12)*(1-smooth((u-.12)/.25))-6*smooth((u-.30)/.20)*(1-smooth((u-.65)/.35)),toe=-14*smooth(u/.12)*(1-smooth((u-.12)/.28));
 return {z:mix(a[0],b[0],progress),h:surface,pitch,toe,lift,contact:false,flat:false,step:Math.round(b[1]/RISER)};
}
function rawTrack(t,side,data){const sole=data.soles[side],q=rawFoot(t,side,sole),fit=soleFit(sole,q.pitch,q.toe);return {...q,y:q.h+fit.y+q.lift,z:q.z+fit.z,rollCorrection:fit.z};}
function makeTable(data){const lm=data.joints,feet={L:[],R:[]},upper=[],desired=[],rootZ=[],sway=[];
 for(let j=0;j<=N*3;j++){const t=j/N*STEP_SECONDS,ph=phaseAt(t),h=smooth(ph.u),rz=mix(rootsZ[ph.segment],rootsZ[ph.segment+1],h),ry=mix(rootsY[ph.segment],rootsY[ph.segment+1],h),sx=(ph.swing==='L'?-1:1)*.007*Math.sin(Math.PI*ph.u);
  rootZ.push(rz);desired.push(ry);sway.push(sx);const reach=[];
  for(const side of ['L','R']){const f=rawTrack(t,side,data);feet[side].push(f);const a=v(lm[side+'hi']),b=v(lm[side+'kn']),c=v(lm[side+'an']),len=a.distanceTo(b)+b.distanceTo(c)-.0025,dx=c.x-a.x-sx,dz=c.z+f.z-a.z-rz;reach.push(f.y+Math.sqrt(Math.max(.0001,len*len-dx*dx-dz*dz))-a.y);}
  upper.push(Math.min(...reach)-.0012);
 }
 // Conservative continuous pelvis plan, smoothed offline rather than hard
 // min during playback; slight conservative offset retains feasible IK.
 const clipped=desired.map((y,i)=>Math.min(y,upper[i])),radius=8,filtered=clipped.map((y,i)=>{let sum=0,ww=0;for(let j=-radius;j<=radius;j++){let w=(radius+1-Math.abs(j));sum+=clipped[clamp(i+j,0,clipped.length-1)]*w;ww+=w;}return sum/ww;});let margin=0;for(let i=0;i<filtered.length;i++)margin=Math.max(margin,filtered[i]-upper[i]);const rootY=filtered.map(y=>y-margin-.0005);
 return {feet,rootY,rootZ,sway};
}
function sample(t,data){t=clamp(t,0,DURATION);let tab=tables.get(data);if(!tab){tab=makeTable(data);tables.set(data,tab);}const ph=phaseAt(t),x=t/STEP_SECONDS*N,i=Math.min(N*3-1,Math.floor(x)),u=x-i,interp=(a)=>mix(a[i],a[i+1],u);
 const lm=data.joints,mat=Array.from({length:16},I),joints={},feet={},shift=new T.Vector3(interp(tab.sway),interp(tab.rootY),interp(tab.rootZ));
 mat[0].copy(translation(shift));const lean=4.0*Math.sin(Math.PI*ph.u),swing=(ph.swing==='L'?1:-1)*Math.sin(Math.PI*ph.u);mat[1].copy(mat[0]).multiply(pivot(v(lm.chest),[lean*R,-swing*1.3*R,.25*swing*R]));mat[2].copy(mat[1]).multiply(pivot(v(lm.neck),[-lean*.35*R,0,0]));mat[3].copy(mat[2]).multiply(pivot(v(lm.head),[-lean*.20*R,0,0]));
 for(const [side,n]of [['L',4],['R',7]]){const a=v(lm[side+'hi']),b=v(lm[side+'kn']),c=v(lm[side+'an']),H=a.clone().applyMatrix4(mat[0]),arr=tab.feet[side],f={};for(const k of ['y','z','h','pitch','toe','lift','rollCorrection'])f[k]=mix(arr[i][k],arr[i+1][k],u);const q=rawFoot(t,side,data.soles[side]);Object.assign(f,{contact:q.contact,flat:q.flat,step:q.step});const A=new T.Vector3(c.x,f.y,c.z+f.z),sol=solve(a,b,c,H,A),K=sol.knee;
  mat[n].copy(mapBone(a,b,H,K));mat[n+1].copy(mapBone(b,c,K,A));mat[n+2].copy(translation(A).multiply(new T.Matrix4().makeRotationX(f.pitch*R)).multiply(translation(c.clone().negate())));const toeI=side==='L'?14:15,ball=v(data.soles[side].toePivot);mat[toeI].copy(mat[n+2]).multiply(pivot(ball,[f.toe*R,0,0]));
  joints[side+'hi']=H;joints[side+'kn']=K;joints[side+'an']=A;joints[side+'to']=v(lm[side+'to']).applyMatrix4(mat[n+2]);joints[side+'ball']=ball.clone().applyMatrix4(mat[toeI]);joints[side+'tip']=v(data.soles[side].toeTip).applyMatrix4(mat[toeI]);feet[side]={...f,ankle:A.toArray(),knee:K.toArray(),reachError:sol.error,bendForward:sol.bendForward};
 }
 for(const [side,n]of [['L',10],['R',12]]){let a=(side===ph.swing?1:-1)*Math.sin(Math.PI*ph.u)*8*R,elbow=(-3-4*Math.sin(Math.PI*ph.u))*R;mat[n].copy(mat[1]).multiply(pivot(v(lm[side+'sh']),[a,0,0]));mat[n+1].copy(mat[n]).multiply(pivot(v(lm[side+'el']),[elbow,0,0]));joints[side+'sh']=v(lm[side+'sh']).applyMatrix4(mat[n]);joints[side+'el']=v(lm[side+'el']).applyMatrix4(mat[n+1]);joints[side+'wr']=v(lm[side+'wr']).applyMatrix4(mat[n+1]);joints[side+'ha']=v(lm[side+'ha']).applyMatrix4(mat[n+1]);}
 for(const [k,n]of [['head',3],['neck',2],['chest',1],['waist',0],['pelvis',0]])joints[k]=v(lm[k]).applyMatrix4(mat[n]);
 return {mat,joints,feet,phase:ph.phase,segment:ph.segment,complete:ph.complete,rootY:shift.y,rootZ:shift.z,beltDistance:0};
}
return {RISER,TREAD,FIRST,SECOND,END,WIDTH,STEP_SECONDS,DURATION,heightAt,sample};
});