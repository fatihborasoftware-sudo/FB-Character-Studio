// F003: actual MakeHuman CC0 adult anatomical topology and source weights.
// Custom offline morph/pose/garment fitter; no MakeHuman program code imported.
const fs=require('fs'),path=require('path'),src=f=>path.join('source',f),read=f=>fs.readFileSync(src(f),'utf8');
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1)),avg=a=>mul(a.reduce(add,Array(a[0].length).fill(0)),1/a.length),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function obj(f){let verts=[],uvs=[],faces=[],group='body';for(let l of read(f).split(/\r?\n/)){const q=l.trim().split(/\s+/);if(q[0]==='v')verts.push(q.slice(1,4).map(Number));if(q[0]==='vt')uvs.push(q.slice(1,3).map(Number));if(q[0]==='g')group=q[1];if(q[0]==='f')faces.push({g:group,ids:q.slice(1).map(a=>parseInt(a.split('/')[0])-1),uv:q.slice(1).map(a=>parseInt(a.split('/')[1])-1)});}return{verts,uvs,faces};}
let base=obj('base.obj'),V=base.verts.map(a=>[...a]);const groups={};for(let f of base.faces)(groups[f.g]??=[]).push(f.ids);
for(let file of ['caucasian-female-young.target','universal-female-young-averagemuscle-averageweight.target'])for(let l of read(file).split(/\r?\n/)){if(!/^\d/.test(l))continue;let [i,x,y,z]=l.trim().split(/\s+/).map(Number);V[i]=add(V[i],[x,y,z]);}
const sk=JSON.parse(read('default.mhskel')),weights=JSON.parse(read('default_weights.mhw')).weights;
function joint(name){let inds=sk.joints[name];if(!inds)throw Error('Missing official joint '+name);return avg(inds.map(i=>V[i]));}
const rad=d=>d*Math.PI/180;
const rz=(v,a)=>[Math.cos(a)*v[0]-Math.sin(a)*v[1],Math.sin(a)*v[0]+Math.cos(a)*v[1],v[2]];
const rx=(v,a)=>[v[0],Math.cos(a)*v[1]-Math.sin(a)*v[2],Math.sin(a)*v[1]+Math.cos(a)*v[2]];
const ry=(v,a)=>[Math.cos(a)*v[0]+Math.sin(a)*v[2],v[1],-Math.sin(a)*v[0]+Math.cos(a)*v[2]];
const rot=(p,center,fn,a)=>add(center,fn(sub(p,center),a));
const desc=(name,parent)=>{let q=name;while(q){if(q===parent)return true;q=sk.bones[q]?.parent;}return false;};
// F006 limited actual source-weighted hierarchy on the approved posed rest mesh.
// Root remains static. Aggregate official head/neck/spine01 descendants to a
// four-joint proof; all lower-body and lower-spine influences remain root.
const normalizeW=w=>{const a=w.map(x=>Math.max(0,Number.isFinite(x)?x:0)),n=a.reduce((s,x)=>s+x,0);return n?a.map(x=>x/n):[1,0,0,0];};
const sourceW=Array.from({length:V.length},()=>[0,0,0,0]);
for(const [b,arr] of Object.entries(weights)){const i=desc(b,'head')?3:desc(b,'neck01')?2:desc(b,'spine01')?1:0;for(const [vi,w] of arr)sourceW[vi][i]+=w;}
for(let i=0;i<sourceW.length;i++)sourceW[i]=normalizeW(sourceW[i]);
const walkN=16,zero=()=>Array(walkN).fill(0),rigidHead=()=>{let w=zero();w[3]=1;return w;};
const normalizeWalk=w=>{const a=w.map(x=>Math.max(0,Number.isFinite(x)?x:0)),n=a.reduce((s,x)=>s+x,0);if(n)return a.map(x=>x/n);const v=zero();v[0]=1;return v;};
const sourceWalk=Array.from({length:V.length},zero);
function walkBone(b){for(const [i,side] of [[14,'L'],[15,'R']])if([1,2,3,4,5].some(n=>desc(b,'toe'+n+'-1.'+side)))return i;if(desc(b,'head'))return 3;if(desc(b,'neck01'))return 2;
for(const [j,side] of [[4,'L'],[7,'R']]){if(desc(b,'foot.'+side))return j+2;if(desc(b,'lowerleg01.'+side))return j+1;if(desc(b,'upperleg01.'+side))return j;}
for(const [j,side] of [[10,'L'],[12,'R']]){if(desc(b,'lowerarm01.'+side))return j+1;if(desc(b,'upperarm01.'+side))return j;}
return desc(b,'spine01')?1:0;}
for(const [b,arr] of Object.entries(weights)){const i=walkBone(b);for(const [vi,w]of arr)sourceWalk[vi][i]+=w;}
for(let i=0;i<sourceWalk.length;i++)sourceWalk[i]=normalizeWalk(sourceWalk[i]);
const cat={};for(const b of Object.keys(weights)){
 let k='body';for(const s of ['L','R']){
  if(desc(b,'lowerarm01.'+s))k='fore'+s;
  else if(desc(b,'upperarm01.'+s))k='arm'+s;
  if(desc(b,'foot.'+s))k='foot'+s;
  else if(desc(b,'upperleg01.'+s))k='leg'+s;
 }cat[b]=k;
}
let J={};
for(const s of ['L','R']){
 const sign=s==='L'?1:-1;
 const shoulder=joint('upperarm01.'+s+'____head'),elbow=joint('lowerarm01.'+s+'____head'),hip=joint('upperleg01.'+s+'____head'),ankle=joint('foot.'+s+'____head');
 J[s]={shoulder,elbow,hip,ankle,armA:rad(-sign*36),legA:rad(-sign*8.8),foreA:rad(30)};
}
function transform(v,k){
 if(k==='body')return v;
 let s=k.at(-1),j=J[s],x=v;
 if(k.startsWith('arm')||k.startsWith('fore')){
  x=rot(x,j.shoulder,rz,j.armA);
  if(k.startsWith('fore'))x=rot(x,rot(j.elbow,j.shoulder,rz,j.armA),rx,j.foreA);
  return x;
 }
 if(k.startsWith('leg')||k.startsWith('foot')){
  x=rot(x,j.hip,rz,j.legA);
  if(k.startsWith('foot'))x=rot(x,rot(j.ankle,j.hip,rz,j.legA),rz,-j.legA);
  return x;
 }
 return v;
}
const wv=Array.from({length:V.length},()=>({}));
for(const[b,arr]of Object.entries(weights))for(const[i,w]of arr)wv[i][cat[b]]=(wv[i][cat[b]]||0)+w;
let posed=V.map((v,i)=>{let ws=wv[i],sum=Object.values(ws).reduce((a,b)=>a+b,0);if(sum<1e-10)return v;let a=[0,0,0];for(let[k,w]of Object.entries(ws))a=add(a,mul(transform(v,k),w/sum));return a;});
const idsBody=[...new Set(groups.body.flat())];let floor=Math.min(...idsBody.map(i=>posed[i][1])),top=Math.max(...idsBody.map(i=>posed[i][1])),scale=1.68/(top-floor);
// Pose and fit garments from official barycentric mappings and correct axis scales.
const masked=new Set();
function fit(f){
 const lines=read(f).split(/\r?\n/);let map=[],sc=[1,1,1],mode='',objName='';
 for(let l of lines){l=l.trim();if(!l||l.startsWith('#'))continue;let q=l.split(/\s+/);
  if(q[0]==='obj_file')objName=q[1];
  if(/^[xyz]_scale$/.test(q[0])){let c='xyz'.indexOf(q[0][0]);sc[c]=Math.abs(V[+q[1]][c]-V[+q[2]][c])/Number(q[3]);}
  if(q[0]==='verts'){mode='map';continue;}if(q[0]==='delete_verts'){mode='delete';continue;}
  if(mode==='map'&&/^\d+$/.test(q[0])){if(q.length===1)map.push({i:[+q[0]],w:[1],d:[0,0,0]});else if(q.length>=9)map.push({i:q.slice(0,3).map(Number),w:q.slice(3,6).map(Number),d:q.slice(6,9).map(Number)});}
  if(mode==='delete'&&/^\d+$/.test(q[0])){for(let j=0;j<q.length;j++){let n=+q[j];if(!Number.isFinite(n))continue;if(q[j+1]==='-'){let e=+q[j+2];for(let k=n;k<=e;k++)masked.add(k);j+=2;}else masked.add(n);}}
 }
 let o=obj(objName);if(map.length!==o.verts.length)throw Error('Asset map size '+f+' '+map.length+'/'+o.verts.length);
 let fitted=map.map(m=>{let v=[0,0,0];for(let k=0;k<m.i.length;k++)v=add(v,mul(posed[m.i[k]],m.w[k]));return add(v,m.d.map((x,i)=>x*sc[i]));});
 const w=map.map(m=>normalizeW(m.i.reduce((a,i,k)=>add(a,mul(sourceW[i],m.w[k])),[0,0,0,0])));
 const walkW=map.map(m=>normalizeWalk(m.i.reduce((a,i,k)=>add(a,mul(sourceWalk[i],m.w[k])),zero())));
 return{v:fitted,f:o.faces.map(x=>x.ids),uvs:o.uvs,uvFaces:o.faces.map(x=>x.uv),name:f,w,walkW};
}
const topGar=fit('wolgade_female_top_01.mhclo'),briefGar=fit('wolgade_female_panties_01.mhclo'),eyes=fit('low-poly.mhclo');
// Fit the underwear surface outward only; never alter the approved body or eyes.
briefGar.v=briefGar.v.map(p=>{const x=p[0],z=p[2]-.10,len=Math.hypot(x,z)||1,clearance=.080+.040*Math.pow(Math.abs(x)/len,2);return[p[0]+x/len*clearance,p[1],p[2]+z/len*clearance];});
let hair=null;let hairFile=process.argv[2]||null;const keepMask=[...masked];if(hairFile&&hairFile!=='original_ponytail'){hair=fit(hairFile);masked.clear();for(const i of keepMask)masked.add(i);}
console.log('Garment delete group',masked.size,'cloth',topGar.v.length,briefGar.v.length,'eyes',eyes.v.length,'hair',hair?.v.length??0);
// Subdivide actual quad topology once. Hidden covered body faces retain neighbor geometry for smooth subdivision, are not rendered.
function compact(v,f,hide=[]){const ids=[...new Set(f.flat())],m=new Map(ids.map((id,i)=>[id,i]));return {v:ids.map(i=>v[i]),f:f.map(x=>x.map(i=>m.get(i))),hide};}
function subd(o){
 const {v,f,hide}=o,fp=f.map(x=>avg(x.map(i=>v[i]))),edges=new Map(),vf=Array.from({length:v.length},()=>[]),ve=Array.from({length:v.length},()=>new Set());
 const ek=(a,b)=>a<b?a+','+b:b+','+a;
 for(let i=0;i<f.length;i++){let a=f[i];for(let j=0;j<a.length;j++){let s=a[j],t=a[(j+1)%a.length],k=ek(s,t);vf[s].push(i);ve[s].add(t);ve[t].add(s);let e=edges.get(k);if(!e)edges.set(k,e={s,t,faces:[]});e.faces.push(i);}}
 let nv=v.map((p,i)=>{let nei=[...ve[i]],bf=nei.filter(j=>edges.get(ek(i,j)).faces.length===1);if(bf.length>=2)return mul(add(mul(p,6),add(v[bf[0]],v[bf[1]])),1/8);let n=nei.length;if(n<3||!vf[i].length)return p;let F=avg(vf[i].map(j=>fp[j])),R=avg(nei.map(j=>mul(add(p,v[j]),.5)));return mul(add(add(F,mul(R,2)),mul(p,n-3)),1/n);});
 for(let e of edges.values()){e.idx=nv.length;let pe=add(v[e.s],v[e.t]);nv.push(e.faces.length===2?mul(add(pe,add(fp[e.faces[0]],fp[e.faces[1]])),.25):mul(pe,.5));}
 let fi=nv.length;nv.push(...fp);let nf=[],nh=[];for(let i=0;i<f.length;i++){let a=f[i];for(let j=0;j<a.length;j++){let p=a[j],q=a[(j+1)%a.length],r=a[(j+a.length-1)%a.length];nf.push([p,edges.get(ek(p,q)).idx,fi+i,edges.get(ek(r,p)).idx]);nh.push(hide[i]||false);}}return{v:nv,f:nf,hide:nh};
}
// Body delete masks are the supplied garment asset's own coverage group.
const bodyFaces=groups.body;
// F011: derive actual eyelid shape from official CC0 pose units 10-13.
// The BVH is Z-up, its X axis agrees with MakeHuman native X; these four
// frames contain only local X rotations. No eyeball, hair, or facial-expression
// substitutions: rotate source-weighted upper/lower lid skin around source joints.
const bvh=read('face-poseunits.bvh'),faceUnits=JSON.parse(read('face-poseunits.json'));
const [hier,mo]=bvh.split('MOTION'),frames=mo.trim().split(/\r?\n/).slice(2).map(l=>l.trim().split(/\s+/).map(Number));
let channels=0,lastBone='',chan={};for(const l of hier.split(/\r?\n/)){let a=l.trim().split(/\s+/);if(a[0]==='ROOT'||a[0]==='JOINT')lastBone=a[1];if(a[0]==='CHANNELS'){chan[lastBone]={start:channels,labels:a.slice(2)};channels+=+a[1];}}
const lidUnits=[['orbicularis03.L','LeftUpperLidClosed'],['orbicularis03.R','RightUpperLidClosed'],['orbicularis04.L','LeftLowerLidUp'],['orbicularis04.R','RightLowerLidUp']];
const lidD=posed.map(()=>[0,0,0]),totalW=Array(V.length).fill(0);
for(const arr of Object.values(weights))for(const [i,w]of arr)totalW[i]+=w;
const lidMeta=[];
for(const [name,unitName]of lidUnits){const c=chan[name],frame=frames[faceUnits.framemapping.indexOf(unitName)],angle=frame[c.start+c.labels.indexOf('Xrotation')];const pivot=joint(name+'____head');if(!Number.isFinite(angle)||!weights[name])throw Error('Missing eyelid data '+name);
 lidMeta.push({name,unitName,angle,sourceVertexCount:weights[name].length,pivot:pivot.map((x,i)=>i===0?x*scale:i===1?(x-floor)*scale:(x-.25)*scale)});
 for(const [i,w]of weights[name]){const d=sub(rot(posed[i],pivot,rx,rad(angle)),posed[i]);lidD[i]=add(lidD[i],mul(d,w/(totalW[i]||1)));}
}
/* F013: articulated relaxed finger pose, using native rest MCP/PIP/DIP pivots.
   Original mesh and rig remain unchanged; this is a reversible source-weighted
   rest-space hand pose, subsequently carried by existing arm skin transforms. */
const rod=(p,c,axis,a)=>{const v=sub(p,c),co=Math.cos(a),si=Math.sin(a);return add(c,add(add(mul(v,co),mul(cross(axis,v),si)),mul(axis,dot(axis,v)*(1-co))));};
const handD=V.map(()=>[0,0,0]),handMeta=[],fingerMats={};
const curl=[[6,8,5],[8,13,7],[11,16,9],[13,19,11],[16,23,13]];
for(const side of ['L','R']){
 const j=n=>joint(n+'.'+side+'____head'),wrist=joint('wrist.'+side+'____tail'),mid=j('finger3-1'),idx=j('finger2-1'),little=j('finger5-1'),along=unit(sub(mid,wrist)),across=unit(sub(idx,little)),normal=mul(unit(cross(along,across)),side==='L'?1:-1);
 for(let n=1;n<=5;n++)for(let k=1;k<=3;k++){const name='finger'+n+'-'+k+'.'+side,bone=sk.bones[name],pivot=joint(bone.head),tail=joint(bone.tail),dir=unit(sub(tail,pivot));let target=n===1?unit(add(mul(normal,.65),mul(unit(sub(mid,pivot)),.35))):normal;const axis=unit(cross(dir,target)),angle=curl[n-1][k-1];fingerMats[name]={pivot,axis,angle:rad(angle)};handMeta.push({name,angle,axis,pivot:pivot.map((x,i)=>i===0?x*scale:i===1?(x-floor)*scale:(x-.25)*scale)});}
}
for(const [name,arr]of Object.entries(weights)){if(!fingerMats[name])continue;for(const [i,w]of arr){let q=V[i],b=name;while(fingerMats[b]){const a=fingerMats[b];q=rod(q,a.pivot,a.axis,a.angle);b=sk.bones[b]?.parent;}const d=sub(transform(q,cat[name]),transform(V[i],cat[name]));handD[i]=add(handD[i],mul(d,w/(totalW[i]||1)));}}
// Gentle wrist abduction around the posed source wrist avoids a curled finger
// silhouette intersecting the thigh. Blend via official wrist descendants.
for(const side of ['L','R']){const sign=side==='L'?1:-1,wp=transform(joint('wrist.'+side+'____head'),'fore'+side),hw=Array(V.length).fill(0);for(const [b,arr]of Object.entries(weights))if(desc(b,'wrist.'+side))for(const[i,w]of arr)hw[i]+=w/(totalW[i]||1);
 for(let i=0;i<V.length;i++)if(hw[i]>0){const r=add(posed[i],handD[i]),q=rot(r,wp,rz,rad(sign*11));handD[i]=add(handD[i],mul(sub(q,r),clamp(hw[i],0,1)));}
}
const handBody=subd(compact(handD,bodyFaces,bodyFaces.map(f=>f.some(i=>masked.has(i))))).v;
const blinkBody=subd(compact(lidD,bodyFaces,bodyFaces.map(f=>f.some(i=>masked.has(i))))).v;
const srcBody=compact(posed,bodyFaces,bodyFaces.map(f=>f.some(i=>masked.has(i))));
const components=[
 {name:'human',kind:0,o:subd(srcBody)},
 {name:'top',kind:1,o:subd(compact(topGar.v,topGar.f))},
 {name:'briefs',kind:1,o:subd(compact(briefGar.v,briefGar.f))},
 {name:'eyes',kind:2,o:subd(compact(eyes.v,eyes.f))}
];
if(hair){
 if(hairFile==='o4saken_long01.mhclo'){
   const v=[],uv=[],f=[],map=new Map();
   // Shape only the separate long-hair surface: softly tame stray crown cards and
   // sweep the forward fringe outward around the left eye, preserving the layered look.
   const smooth=(a,b,t)=>{let x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);};
   const viewed=p=>{let X=p[0]*scale,Y=(p[1]-floor)*scale,Z=(p[2]-.25)*scale;
     const front=smooth(.065,.115,Z), fringe=front*Math.exp(-Math.pow((Y-1.568)/.055,2)-Math.pow((X+.026)/.044,2));
     X-=.022*fringe;Y+=.004*fringe;
     const crown=Math.max(0,Y-1.683);Y-=crown*.43*smooth(1.683,1.715,Y);
     return[X/scale,Y/scale+floor,Z/scale+.25];
   };
   for(let i=0;i<hair.f.length;i++){const face=hair.f[i],uvFace=hair.uvFaces[i];f.push(face.map((j,k)=>{const t=uvFace[k],key=j+','+t;if(!map.has(key)){map.set(key,v.length);v.push(viewed(hair.v[j]));uv.push(hair.uvs[t]||[0,0]);}return map.get(key);}));}
   components.push({name:'hair',kind:3,o:{v,f,uv,hide:[]}});

 }else components.push({name:'hair',kind:3,o:compact(hair.v,hair.f)});
}
// If official bun unavailable, add original swept scalp using actual body scalp topology and a restrained hair accessory.
if(!hair){
 const hs=bodyFaces.filter(f=>{let c=avg(f.map(i=>posed[i]));return c[1]>7.15||(c[1]>6.5&&c[2]<.10);});
 let cap=compact(posed,hs);let ctr=[0,7.02,.36];cap.v=cap.v.map(q=>add(ctr,mul(sub(q,ctr),1.075)));
 // Smooth only the original hairline boundary along adjacent boundary edges.
 const counts=new Map(),edge=(a,b)=>a<b?a+','+b:b+','+a;
 for(const f of cap.f)for(let i=0;i<f.length;i++){const k=edge(f[i],f[(i+1)%f.length]);counts.set(k,(counts.get(k)||0)+1);}
 const bn=new Map();for(const [k,n] of counts)if(n===1){const[a,b]=k.split(',').map(Number);if(!bn.has(a))bn.set(a,[]);if(!bn.has(b))bn.set(b,[]);bn.get(a).push(b);bn.get(b).push(a);}
 for(let pass=0;pass<4;pass++){const v=cap.v.map(q=>[...q]);for(const [i,nei] of bn)if(nei.length>=2)v[i]=add(mul(cap.v[i],.62),mul(avg(nei.map(j=>cap.v[j])),.38));cap.v=v;}
 
 components.push({name:'scalp',kind:3,o:subd(cap)});
 if(hairFile==='original_ponytail'){
  // Original swept ponytail: continuous tapered tube built in approved rest-space meters.
  const vv=[],ff=[],uv=[],nr=48,nc=48;
  const P0=[0,1.628,-.065],P1=[.012,1.680,-.176],P2=[.008,1.390,-.199],P3=[.018,1.258,-.158];
  const sample=t=>P0.map((x,i)=>(1-t)**3*x+3*(1-t)**2*t*P1[i]+3*(1-t)*t*t*P2[i]+t**3*P3[i]);
  for(let j=0;j<=nr;j++){let t=j/nr,c=sample(t),prev=sample(Math.max(0,t-.0001)),next=sample(Math.min(1,t+.0001)),d=unit(sub(next,prev)),b=unit([0,-d[2],d[1]]);
   let radius=(.018+.036*Math.sin(Math.PI*Math.pow(t,.7)))*Math.pow(1-t,.48)+.002;
   for(let i=0;i<nc;i++){let a=i/nc*2*Math.PI,r=radius*(1+.065*Math.sin(7*a+5*t)+.025*Math.cos(13*a-4*t));let q=[c[0]+r*Math.cos(a),c[1]+b[1]*r*.76*Math.sin(a),c[2]+b[2]*r*.76*Math.sin(a)];vv.push([q[0]/scale,q[1]/scale+floor,q[2]/scale+.25]);uv.push([i/nc,t]);}
  }
  for(let j=0;j<nr;j++)for(let i=0;i<nc;i++){let k=(i+1)%nc;ff.push([j*nc+i,(j+1)*nc+i,(j+1)*nc+k,j*nc+k]);}
  components.push({name:'ponytail',kind:3,o:{v:vv,f:ff,uv,hide:[]}});
 }else{
 const vv=[],ff=[],nr=29,nc=64,cy=top+.22,cz=.03;
 for(let j=0;j<=nr;j++)for(let i=0;i<nc;i++){let ph=j/nr*Math.PI,a=i/nc*Math.PI*2,rr=1+.038*Math.sin(7*a+3*ph)+.011*Math.cos(19*a-2*ph);vv.push([.35*rr*Math.sin(ph)*Math.cos(a),cy+.34*Math.cos(ph),cz+.33*rr*Math.sin(ph)*Math.sin(a)]);}
 for(let j=0;j<nr;j++)for(let i=0;i<nc;i++){let k=(i+1)%nc;ff.push([j*nc+i,j*nc+k,(j+1)*nc+k,(j+1)*nc+i]);}
 components.push({name:'bun',kind:3,o:{v:vv,f:ff,hide:[]}});}
}
// Same approved subdivision for positions; parallel interpolation of source
// weights over identical topology. Garments inherit official proxy-map weights.
const wParts={
 human:subd(compact(sourceW,bodyFaces,bodyFaces.map(f=>f.some(i=>masked.has(i))))).v,
 top:subd(compact(topGar.w,topGar.f)).v,
 briefs:subd(compact(briefGar.w,briefGar.f)).v
};
const walkParts={human:subd(compact(sourceWalk,bodyFaces,bodyFaces.map(f=>f.some(i=>masked.has(i))))).v,top:subd(compact(topGar.walkW,topGar.f)).v,briefs:subd(compact(briefGar.walkW,briefGar.f)).v};
const skin=[],walk=[];
const pos=[],idx=[],ks=[],uvs=[],parts=[],blinkDelta=[],handDelta=[];
for(const {name,kind,o}of components){
 const off=pos.length/3;for(let j=0;j<o.v.length;j++){const v=o.v[j];uvs.push(...(o.uv?.[j]||[0,0]));pos.push(v[0]*scale,(v[1]-floor)*scale,(v[2]-.25)*scale);ks.push(kind);blinkDelta.push(...(kind===0?mul(blinkBody[j],scale):[0,0,0]));handDelta.push(...(kind===0?mul(handBody[j],scale):[0,0,0]));const w=kind===2||kind===3?[0,0,0,1]:normalizeW(wParts[name][j]);skin.push(...w);walk.push(...(kind===2||kind===3?rigidHead():normalizeWalk(walkParts[name][j])));}
 let cnt=0;for(let j=0;j<o.f.length;j++){if(o.hide?.[j])continue;let f=o.f[j];for(let k=1;k<f.length-1;k++){idx.push(off+f[0],off+f[k],off+f[k+1]);cnt++;}}
 parts.push({name,kind,vertices:o.v.length,triangles:cnt});
}
const normalAcc=Array.from({length:pos.length/3},()=>[0,0,0]),at=i=>pos.slice(i*3,i*3+3);let areas=[],sum=0;
for(let t=0;t<idx.length;t+=3){let a=idx[t],b=idx[t+1],c=idx[t+2],n=cross(sub(at(b),at(a)),sub(at(c),at(a)));for(let i of [a,b,c])normalAcc[i]=add(normalAcc[i],n);sum+=Math.hypot(...n)*.5;areas.push(sum);}
let norms=normalAcc.flatMap(unit);
const closedPos=pos.map((x,i)=>x+blinkDelta[i]),closedAt=i=>closedPos.slice(i*3,i*3+3),closedNormalAcc=Array.from({length:pos.length/3},()=>[0,0,0]);
for(let t=0;t<idx.length;t+=3){let a=idx[t],b=idx[t+1],c=idx[t+2],n=cross(sub(closedAt(b),closedAt(a)),sub(closedAt(c),closedAt(a)));for(let i of [a,b,c])closedNormalAcc[i]=add(closedNormalAcc[i],n);}
const blinkNormal=closedNormalAcc.flatMap(unit).map((n,i)=>n-norms[i]),pd=[],pn=[];
const handPos=pos.map((x,i)=>x+handDelta[i]),handAt=i=>handPos.slice(i*3,i*3+3),handNormalAcc=Array.from({length:pos.length/3},()=>[0,0,0]);for(let t=0;t<idx.length;t+=3){let a=idx[t],b=idx[t+1],c=idx[t+2],n=cross(sub(handAt(b),handAt(a)),sub(handAt(c),handAt(a)));for(let i of [a,b,c])handNormalAcc[i]=add(handNormalAcc[i],n);}
const handNormal=handNormalAcc.flatMap(unit).map((n,i)=>n-norms[i]),hd=[],hn=[];
const qlo=[-.50,-.025,-.25],qhi=[.50,1.95,.40];
const QP=new Uint16Array(pos.length),QN=new Int8Array(norms.length),QI=new Uint32Array(idx),MK=new Uint8Array(ks),UV=new Uint16Array(uvs.map(u=>Math.round(clamp(u,0,1)*65535)));
for(let i=0;i<pos.length;i++){let c=i%3;QP[i]=Math.round(clamp((pos[i]-qlo[c])/(qhi[c]-qlo[c]),0,1)*65535);QN[i]=Math.round(clamp(norms[i],-1,1)*127);}
const pack=a=>Buffer.from(a.buffer).toString('base64');const data={positions:pack(QP),normals:pack(QN),indices:pack(QI),materials:pack(MK),uvs:pack(UV),qlo,qhi,vertices:pos.length/3,triangles:idx.length/3};
fs.writeFileSync('review-mesh.js','const REVIEW_MESH = '+JSON.stringify(data)+';\n');
let seed=0x46454d33;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const N=84000,points=new Float32Array(N*8),pskin=new Float32Array(N*4),pwalk=new Float32Array(N*16),hairMask=new Uint8Array(N),alpha=hairFile==='o4saken_long01.mhclo'?fs.readFileSync('hair-alpha.bin'):null;
for(let j=0;j<N;j++){let r=rng()*sum,lo=0,hi=areas.length-1;while(lo<hi){let m=(lo+hi)>>>1;if(areas[m]<r)lo=m+1;else hi=m;}let k=lo*3,a=idx[k],b=idx[k+1],c=idx[k+2];let u=Math.sqrt(rng()),v=rng()*u,w=u-v;
 if(alpha&&ks[a]===3){const tx=uvs[a*2]*(1-u)+uvs[b*2]*v+uvs[c*2]*w,ty=uvs[a*2+1]*(1-u)+uvs[b*2+1]*v+uvs[c*2+1]*w,px=Math.max(0,Math.min(1023,Math.floor(tx*1024))),py=Math.max(0,Math.min(1023,Math.floor((1-ty)*1024)));const coverage=clamp((alpha[py*1024+px]/255-.23)/.17,0,1);if(rng()>coverage){j--;continue;}}
 hairMask[j]=ks[a]===3?255:0;
 let p=add(add(mul(at(a),1-u),mul(at(b),v)),mul(at(c),w));let n=unit(add(add(mul(norms.slice(a*3,a*3+3),1-u),mul(norms.slice(b*3,b*3+3),v)),mul(norms.slice(c*3,c*3+3),w)));let d=(rng()-.65)*.003;for(let z=0;z<3;z++){points[j*8+z]=p[z]+n[z]*d;points[j*8+z+3]=n[z];}points[j*8+6]=rng();points[j*8+7]=rng()<.18?1:0;
 const delta=add(add(mul(blinkDelta.slice(a*3,a*3+3),1-u),mul(blinkDelta.slice(b*3,b*3+3),v)),mul(blinkDelta.slice(c*3,c*3+3),w));const nd=add(add(mul(blinkNormal.slice(a*3,a*3+3),1-u),mul(blinkNormal.slice(b*3,b*3+3),v)),mul(blinkNormal.slice(c*3,c*3+3),w));pd.push(...delta);pn.push(...nd);
 const hdelta=add(add(mul(handDelta.slice(a*3,a*3+3),1-u),mul(handDelta.slice(b*3,b*3+3),v)),mul(handDelta.slice(c*3,c*3+3),w)),hnd=add(add(mul(handNormal.slice(a*3,a*3+3),1-u),mul(handNormal.slice(b*3,b*3+3),v)),mul(handNormal.slice(c*3,c*3+3),w));hd.push(...hdelta);hn.push(...hnd);
 const ws=normalizeW([0,1,2,3].map(q=>skin[a*4+q]*(1-u)+skin[b*4+q]*v+skin[c*4+q]*w));for(let q=0;q<4;q++)pskin[j*4+q]=ws[q];const ww=normalizeWalk(Array.from({length:16},(_,q)=>walk[a*16+q]*(1-u)+walk[b*16+q]*v+walk[c*16+q]*w));for(let q=0;q<16;q++)pwalk[j*16+q]=ww[q];
 }
fs.writeFileSync('hair-motion-rig.json',JSON.stringify({particles:N,mask:pack(hairMask)}));
fs.writeFileSync('particles.js','const FEMALE_PARTICLES = '+JSON.stringify(pack(points))+';\n');
function sparse(d,n){let rows=[];for(let i=0;i<d.length/3;i++){const v=d.slice(i*3,i*3+3),q=n.slice(i*3,i*3+3);if(Math.max(...v.map(Math.abs),...q.map(Math.abs))>1e-7)rows.push([i,...v.map(x=>Math.round(x*1e6)),...q.map(x=>Math.round(x*1e5))]);}return rows;}
fs.writeFileSync('blink-rig-data.json',JSON.stringify({source:lidMeta,vertices:pos.length/3,particles:N,vertexRows:sparse(blinkDelta,blinkNormal),particleRows:sparse(pd,pn)}));
fs.writeFileSync('hand-rig-data.json',JSON.stringify({source:handMeta,vertices:pos.length/3,particles:N,vertexRows:sparse(handDelta,handNormal),particleRows:sparse(hd,hn)}));
function quantWeights(w){const out=new Uint8Array(w.length);for(let i=0;i<w.length;i+=4){const a=normalizeW(Array.from(w.slice(i,i+4))),q=a.map(x=>Math.floor(x*255)),order=a.map((x,j)=>[x*255-q[j],j]).sort((x,y)=>y[0]-x[0]);let miss=255-q.reduce((t,x)=>t+x,0);for(let k=0;k<miss;k++)q[order[k][1]]++;out.set(q,i);}return out;}
const skv=quantWeights(skin),skp=quantWeights(pskin);
const piv=v=>[v[0]*scale,(v[1]-floor)*scale,(v[2]-.25)*scale];
const joints={chest:piv(joint('spine01____head')),neck:piv(joint('neck01____head')),head:piv(joint('head____head'))};
const actual={vertexWeights:pack(skv),particleWeights:pack(skp),joints,vertices:pos.length/3,particles:N};
let footVertices=0,lowerNonRoot=0,movingVertices=0;
for(let i=0;i<skv.length;i+=4){if(skv[i]+skv[i+1]+skv[i+2]+skv[i+3]!==255)throw Error('non-normalized vertex');if(skv[i]<255)movingVertices++;if(pos[i/4*3+1]<.12){footVertices++;if(skv[i]!==255)lowerNonRoot++;}}
if(lowerNonRoot)throw Error('Moving sole vertices');
fs.writeFileSync('rig-data.json',JSON.stringify(actual));fs.writeFileSync('rig-qa.json',JSON.stringify({vertices:actual.vertices,particles:N,movingVertices,footVertices,lowerNonRoot,joints,normalized:true,source:'MakeHuman official aggregate source weights; garment barycentric mapping, bound after posed neutral mesh; hair/eyes rigid head'},null,2));
const fmt=v=>[v[0]*scale,(v[1]-floor)*scale,(v[2]-.25)*scale];
const landmarks={head:fmt(joint('head____head')),neck:fmt(joint('neck01____head')),chest:fmt(joint('spine01____head')),waist:fmt(joint('spine03____head')),pelvis:fmt(joint('pelvis.L____head'))};
// If source skeleton naming varies, use exact known joint helper centers instead.
function helper(g){return avg([...new Set(groups[g].flat())].map(i=>posed[i]));}
landmarks.head=fmt(helper('joint-head'));landmarks.neck=fmt(helper('joint-neck'));landmarks.chest=fmt(helper('joint-spine-1'));landmarks.waist=fmt(helper('joint-spine-3'));landmarks.pelvis=fmt(helper('joint-pelvis'));
for(const s of ['L','R']){
 let l=s.toLowerCase(),k=s;
 landmarks[k+'sh']=fmt(J[s].shoulder);landmarks[k+'el']=fmt(transform(J[s].elbow,'arm'+s));landmarks[k+'wr']=fmt(transform(joint('wrist.'+s+'____head'),'fore'+s));landmarks[k+'ha']=fmt(transform(joint('wrist.'+s+'____tail'),'fore'+s));landmarks[k+'hi']=fmt(J[s].hip);landmarks[k+'kn']=fmt(transform(joint('lowerleg01.'+s+'____head'),'leg'+s));landmarks[k+'an']=fmt(transform(J[s].ankle,'leg'+s));landmarks[k+'to']=fmt(transform(joint('foot.'+s+'____tail'),'foot'+s));
}
const meta={build:'F005-PUBLIC',source:'MakeHuman official CC0 base + adult female target + source default weights; fitted CC0 modest garment assets',sourceVertices:V.length,bodyQuads:bodyFaces.length,maskedVertices:masked.size,parts,vertices:data.vertices,triangles:data.triangles,particles:N,bodyHeight:1.68,fullHeight:Math.max(...pos.filter((_,i)=>i%3===1)),landmarks,hairSource:hairFile||'original scalp derived from CC0 topology and separate bun accessory',pose:{arms:'36 deg adduction + elbow extension',legs:'8.8 deg adduction plus foot inverse to retain sole'}};
function quantWalk(w){const out=new Uint8Array(w.length);for(let i=0;i<w.length;i+=16){const a=normalizeWalk(Array.from(w.slice(i,i+16))),q=a.map(x=>Math.floor(x*255)),order=a.map((x,j)=>[x*255-q[j],j]).sort((x,y)=>y[0]-x[0]);let miss=255-q.reduce((t,x)=>t+x,0);for(let k=0;k<miss;k++)q[order[k][1]]++;out.set(q,i);}return out;}
const wv16=quantWalk(walk),wp16=quantWalk(pwalk);
const soles={};
for(const [side,bone,toeBone] of [['L',6,14],['R',9,15]]){
 const ankle=landmarks[side+'an'],toePivot=fmt(avg([1,2,3,4,5].map(n=>transform(joint('toe'+n+'-1.'+side+'____head'),'foot'+side))));
 const toeTip=fmt(avg([1,2,3,4,5].map(n=>transform(joint('toe'+n+'-'+(n===1?2:3)+'.'+side+'____tail'),'foot'+side))));const samples=[];for(let i=0;i<ks.length;i++){const total=wv16[i*16+bone]+wv16[i*16+toeBone];if(ks[i]===0&&total>245&&pos[i*3+1]<.13)samples.push([pos[i*3+1]-ankle[1],pos[i*3+2]-ankle[2],wv16[i*16+toeBone]/total]);}
 if(!samples.length)throw Error('No sole source vertices');
 soles[side]={sampleCount:samples.length,toePivot,toeTip,toeRelative:[toePivot[1]-ankle[1],toePivot[2]-ankle[2]],samples};
}
const walkData={vertexWeights:pack(wv16),particleWeights:pack(wp16),vertices:pos.length/3,particles:N,joints:landmarks,soles,order:['root','chest','neck','head','Lthigh','Lshin','Lfoot','Rthigh','Rshin','Rfoot','Lupperarm','Lforearm','Rupperarm','Rforearm','Ltoe','Rtoe']};
fs.writeFileSync('walk-rig-data.json',JSON.stringify(walkData));
fs.writeFileSync('geometry-meta.json',JSON.stringify(meta,null,2));fs.writeFileSync('landmarks.js','const STUDY_META = '+JSON.stringify(meta)+';\n');
const stl=Buffer.alloc(84+idx.length/3*50);stl.write('F005 PUBLIC MakeHuman licensed clothed adult anatomy review',0,'ascii');stl.writeUInt32LE(idx.length/3,80);for(let t=0;t<idx.length/3;t++){let off=84+t*50,p=idx.slice(t*3,t*3+3).map(at),n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));for(let q=0;q<3;q++)stl.writeFloatLE(n[q],off+q*4);for(let q=0;q<9;q++)stl.writeFloatLE(p[Math.floor(q/3)][q%3],off+12+q*4);}
fs.writeFileSync('female-clothed-body.stl',stl);console.log(meta);

