/* V9 sculpted muscle-separation study.
Original CC-BY Khoa bust stays byte-for-byte; original lower source is unavailable.
New pelvis, legs, hands, and feet are procedural prototype geometry rendered as
cyan point surfaces. They are not a recovered original or production rig. */
const extensionRoot=new THREE.Group();extensionRoot.name='ProceduralFullBodyExtension';body.add(extensionRoot);
const surfaces=[];
const loY=-4.46;const fullGround=-5.462;
function extendY(y){const f=THREE.MathUtils.smoothstep(y,-3.15,-2.46),s=THREE.MathUtils.smoothstep(y,-4.08,-3.52);return y-.275*(1-f)-.275*(1-s);}function addSurface(geo,kind){if(kind==="leg"||kind==="foot"){const p=geo.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i);if(y< -2.20)p.setY(i,extendY(-2.20+(y+2.20)*1.20));}p.needsUpdate=true;geo.computeVertexNormals();}surfaces.push({geo,kind});return geo;}
function interpProfile(knots,y){
 if(y<=knots[0][0])return knots[0].slice(1);
 if(y>=knots.at(-1)[0])return knots.at(-1).slice(1);
 let k=0;while(k<knots.length-2&&y>knots[k+1][0])k++;
 const t=(y-knots[k][0])/(knots[k+1][0]-knots[k][0]),e=t*t*(3-2*t);
 return knots[k].slice(1).map((x,i)=>x+(knots[k+1][i+1]-x)*e);
}
function ringProfile(knots,kind,steps=80,sides=48){
 const p=[],idx=[],lo=knots[0][0],hi=knots.at(-1)[0];
 for(let j=0;j<=steps;j++){
  const y=lo+(hi-lo)*j/steps,[cx,cz,rx,rz]=interpProfile(knots,y);
  for(let k=0;k<sides;k++){let a=k/sides*Math.PI*2;p.push(cx+rx*Math.cos(a),y,cz+rz*Math.sin(a));}
 }
 for(let j=0;j<steps;j++)for(let k=0;k<sides;k++){
  const a=j*sides+k,b=j*sides+(k+1)%sides,c=(j+1)*sides+k,d=(j+1)*sides+(k+1)%sides;idx.push(a,c,b,b,c,d);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return addSurface(g,kind);
}
function ellipsoid(cx,cy,cz,rx,ry,rz,kind,rot=0){
 const g=new THREE.SphereGeometry(1,40,28);g.scale(rx,ry,rz);if(rot)g.rotateY(rot);g.translate(cx,cy,cz);
 const p=g.attributes.position;
 if(kind==='foot')for(let i=0;i<p.count;i++)if(p.getY(i)<loY)p.setY(i,loY);
 p.needsUpdate=true;g.computeVertexNormals();return addSurface(g,kind);
}
// Match measured original waist cut around x ±0.537 and z [-0.424,+0.411].
const pelvisKnots=[[-2.40,0,-.045,.37,.26],[-2.28,0,-.06,.56,.32],[-2.12,0,-.045,.61,.375],[-1.96,0,-.018,.57,.405],[-1.76,0,.015,.515,.395]];
const pv=[],pi=[],pn=85,ps=96;
for(let j=0;j<=pn;j++){let y=-2.40+.64*j/pn;const [cx,cz,rx,rz]=interpProfile(pelvisKnots,y);
 for(let k=0;k<ps;k++){let a=k/ps*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);let posterior=Math.max(0,-sn),front=Math.max(0,sn);
 let glute=Math.exp(-(((y+2.19)/.22)**2))*posterior*(.055+.06*Math.abs(c));let midline=Math.exp(-((c/.15)**2))*posterior*.055*Math.exp(-(((y+2.24)/.22)**2));
 pv.push(cx+rx*c,y,cz+rz*sn-glute+midline-.046*front*Math.exp(-(((y+2.22)/.18)**2)));}
}
for(let j=0;j<pn;j++)for(let k=0;k<ps;k++){let a=j*ps+k,b=j*ps+(k+1)%ps,c=a+ps,d=b+ps;pi.push(a,c,b,b,c,d);}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));pg.setIndex(pi);pg.computeVertexNormals();addSurface(pg,'pelvis');
for(const sign of [-1,1]){
 const X=x=>sign*x;
 // Real section geometry: asymmetric thigh lobes, patella, tibia and paired calf lobes.
 const legKnots=[[-4.34,X(.375),-.012,.104,.115],[-4.17,X(.375),-.018,.113,.125],[-3.99,X(.370),-.047,.150,.171],[-3.77,X(.361),-.095,.197,.231],[-3.60,X(.354),-.077,.207,.223],[-3.46,X(.346),-.040,.165,.170],[-3.33,X(.342),.018,.167,.181],[-3.20,X(.340),.035,.195,.207],[-3.02,X(.331),.022,.249,.274],[-2.82,X(.322),.016,.279,.295],[-2.55,X(.310),-.035,.285,.324],[-2.27,X(.30),-.045,.276,.338],[-2.06,X(.28),-.025,.237,.303]];
 const gaussian=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
 const angular=(a,c,w)=>Math.exp(-((Math.atan2(Math.sin(a-c),Math.cos(a-c))/w)**2));
 function legPoint(y,a){
  const [cx,cz,rx,rz]=interpProfile(legKnots,y);
  // angle zero is outer leg; PI is medial. Front is PI/2, rear -PI/2.
  // Separate continuous muscle bellies whose boundaries sweep anatomically along the limb.
  let q=THREE.MathUtils.clamp((-y-2.28)/.93,0,1);
  const lat=.42+.43*q,central=1.39+.17*q,med=2.40-.20*q;
  let m=1;
  m+=.28*gaussian(y,-2.76,.39)*angular(a,lat,.39); // vastus lateralis
  m+=.25*gaussian(y,-2.77,.49)*angular(a,central,.32); // rectus femoris
  m+=.33*gaussian(y,-3.08,.22)*angular(a,med,.38); // medial quad teardrop
  m-=.15*gaussian(y,-2.82,.43)*angular(a,(lat+central)*.5,.16);
  m-=.16*gaussian(y,-2.89,.42)*angular(a,(central+med)*.5,.14);
  m+=.10*gaussian(y,-2.61,.33)*angular(a,2.80-.2*q,.38); // inner adductor
  m+=.23*gaussian(y,-3.31,.105)*angular(a,1.57,.40); // patella
  m-=.18*gaussian(y,-3.43,.088)*angular(a,1.59,.47); // infrapatellar groove
  m-=.10*gaussian(y,-3.20,.075)*angular(a,1.54,.35); // above kneecap
  m+=.10*gaussian(y,-3.39,.14)*(angular(a,.22,.30)+angular(a,2.93,.30));
  const calfT=THREE.MathUtils.clamp((-y-3.47)/.72,0,1);
  m+=.28*gaussian(y,-3.70,.24)*angular(a,-.67-.48*calfT,.38); // lateral gastrocnemius
  m+=.32*gaussian(y,-3.63,.24)*angular(a,-2.42+.28*calfT,.40); // medial gastrocnemius
  m-=.18*gaussian(y,-3.70,.24)*angular(a,-1.57,.14);
  m+=.11*gaussian(y,-3.93,.26)*angular(a,-.35,.4); // soleus taper
  m+=.19*gaussian(y,-3.88,.29)*angular(a,1.21,.25); // tibial crest
  m-=.09*gaussian(y,-3.90,.28)*angular(a,1.65,.15);
  m+=.12*gaussian(y,-4.16,.17)*angular(a,-1.57,.23); // Achilles
  m+=.13*gaussian(y,-4.22,.075)*(angular(a,0,.24)+angular(a,Math.PI,.24)); // malleoli
  m+=.16*gaussian(y,-2.80,.42)*angular(a,-.76-.25*q,.39); // lateral hamstring
  m+=.18*gaussian(y,-2.80,.40)*angular(a,-2.35+.16*q,.41); // medial hamstring
  m-=.13*gaussian(y,-2.90,.37)*angular(a,-1.57,.17);
  let x=cx+sign*rx*Math.cos(a)*m;const seam=.012+.035*gaussian(y,-3.02,.42);x=sign*Math.max(seam,sign*x);return [x,y,cz+rz*Math.sin(a)*m];
 }
 const gp=[],gi=[],steps=160,sid=80;
 for(let j=0;j<=steps;j++){const y=-4.34+2.28*j/steps;for(let k=0;k<sid;k++)gp.push(...legPoint(y,k/sid*Math.PI*2));}
 for(let j=0;j<steps;j++)for(let k=0;k<sid;k++){let a=j*sid+k,b=j*sid+(k+1)%sid,c=a+sid,d=b+sid;if(sign===1)gi.push(a,c,b,b,c,d);else gi.push(a,b,c,b,d,c);}
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));lg.setIndex(gi);lg.computeVertexNormals();addSurface(lg,'leg');
 // Foot sections along length: narrow heel, raised instep, arch, wide ball and tapered toes.
 // z+ is forward. Flat sole is a real bottom contour, not a floating ellipsoid.
 const footKnots=[[-.16,.076,.018,.078],[-.12,.106,.021,.126],[-.035,.112,.020,.202],[.055,.119,.022,.210],[.14,.132,.027,.163],[.25,.158,.020,.104],[.34,.175,.017,.085],[.41,.168,.014,.072],[.46,.135,.011,.054],[.49,.059,.004,.027],[.50,.006,0,.007]];
 const fp=[],fi=[],fs=75,fc=64;
 for(let j=0;j<=fs;j++){const z=-.16+.66*j/fs,[rx,base,top]=interpProfile(footKnots,z);
  for(let k=0;k<fc;k++){const a=k/fc*Math.PI*2,c=Math.cos(a),s=Math.sin(a);const arch=.030*gaussian(z,.13,.11)*Math.max(0,-c);const toeSkew=-sign*.035*gaussian(z,.39,.11)*c;let y=loY+base+(top-base)*Math.max(0,s);if(s<0)y=loY+base+arch*(1+ s*.6);let fore=gaussian(z,.443,.055)*Math.max(0,s);y-=.016*fore*(.5+.5*Math.cos((c+1)*Math.PI*4.4));fp.push(X(.375)+rx*c+toeSkew,y,z);}
 }
 for(let j=0;j<fs;j++)for(let k=0;k<fc;k++){let a=j*fc+k,b=j*fc+(k+1)%fc,c=a+fc,d=b+fc;fi.push(a,b,c,b,d,c);}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fg.setIndex(fi);fg.computeVertexNormals();addSurface(fg,'foot');
 // Holographic anatomy tracing: fine dotted paths follow the actual curved 3D surface.
 const traces=[
  [-2.37,-3.16,.84,1.12],[-2.42,-3.10,1.92,2.22],[-2.38,-3.19,1.53,1.55],
  [-3.17,-3.46,.38,.53],[-3.17,-3.46,2.75,2.60],
  [-3.49,-4.19,1.22,1.39],[-3.53,-4.13,-.72,-1.25],[-3.52,-4.15,-2.35,-1.88],
  [-2.46,-3.23,-.73,-.96],[-2.48,-3.23,-2.42,-2.18],[-3.68,-4.30,-1.57,-1.57]
 ];
 for(const [ya,yb,aa,ab] of traces){
  const pts=[];for(let i=0;i<52;i++){let t=i/51,y=ya+(yb-ya)*t,a=aa+(ab-aa)*t;let q=legPoint(y,a);q[1]=-2.20+(q[1]+2.20)*1.20;pts.push(...q);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const line=new THREE.Points(g,new THREE.PointsMaterial({color:0x75d9ef,size:.008,transparent:true,opacity:.13,depthWrite:false,blending:THREE.AdditiveBlending}));extensionRoot.add(line);
 }
 // Curved 3D patella rim and anterior tendon striations, point-only diagnostic traces.
 for(const [centerY,centerA,yr,ar] of [[-3.31,1.57,.105,.47],[-3.36,.17,.075,.22],[-3.36,2.97,.075,.22]]){
  const pts=[];for(let i=0;i<46;i++){let a=i/46*Math.PI*2;let q=legPoint(centerY+yr*Math.sin(a),centerA+ar*Math.cos(a));q[1]=-2.20+(q[1]+2.20)*1.20;pts.push(...q);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));extensionRoot.add(new THREE.Points(g,new THREE.PointsMaterial({color:0x69c9e6,size:.008,opacity:.10,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));
 }
 // The original cropped wrist is centred at x ±1.06, z -0.10.
 ringProfile([[-2.20,X(1.065),-.075,.109,.073],[-2.10,X(1.065),-.082,.115,.087],[-1.99,X(1.063),-.09,.090,.103],[-1.83,X(1.062),-.105,.071,.120]],'hand',42,38);
 ellipsoid(X(1.012),-2.08,-.026,.058,.125,.058,'hand');
 for(let finger=0;finger<4;finger++){
  const x=1.005+finger*.043,end=[-2.41,-2.48,-2.46,-2.39][finger],z=-.075+finger*.008;
  ringProfile([[end,X(x-.012),z+.026,.004,.004],[end+.025,X(x-.009),z+.019,.025,.023],[end+.075,X(x-.005),z+.012,.024,.027],[-2.25,X(x),z,.028,.029],[-2.16,X(x),z-.005,.031,.034]],'hand',25,18);
 }
 ringProfile([[-2.25,X(.947),.014,.008,.008],[-2.22,X(.945),.009,.027,.028],[-2.14,X(.953),-.006,.039,.037],[-2.02,X(.993),-.027,.046,.043]],'hand',30,24);
}
// Surface sampling proportional to triangle area; real procedural mesh geometry retained for future rig design.
let seed6=0x6b686f36;
function rng6(){seed6=(Math.imul(seed6,1664525)+1013904223)>>>0;return seed6/4294967296;}
const xyz=[],norm=[],seeds=[],alpha=[],kind9=[],starts9=[];
const av6=new THREE.Vector3(),bv6=new THREE.Vector3(),cv6=new THREE.Vector3();
const nA6=new THREE.Vector3(),nB6=new THREE.Vector3(),nC6=new THREE.Vector3(),e16=new THREE.Vector3(),e26=new THREE.Vector3(),pt6=new THREE.Vector3(),nn6=new THREE.Vector3();
let surfaceVertices=0,surfaceTriangles=0,groundMin=1;
function ease6(a,b,x){let t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
for(const {geo,kind} of surfaces){
 const p=geo.attributes.position,n=geo.attributes.normal,ix=geo.index;
 const triN=(ix?ix.count:p.count)/3,cum=[],tris=[];
 let area=0;surfaceVertices+=p.count;surfaceTriangles+=triN;
 for(let i=0;i<p.count;i++)groundMin=Math.min(groundMin,p.getY(i));
 for(let i=0;i<triN;i++){
  const a=ix?ix.getX(i*3):i*3,b=ix?ix.getX(i*3+1):i*3+1,c=ix?ix.getX(i*3+2):i*3+2;
  av6.fromBufferAttribute(p,a);bv6.fromBufferAttribute(p,b);cv6.fromBufferAttribute(p,c);
  e16.subVectors(bv6,av6);e26.subVectors(cv6,av6);const ar=e16.cross(e26).length()*.5;
  if(ar>1e-10){area+=ar;cum.push(area);tris.push([a,b,c]);}
 }
 const count=Math.max(18,Math.round(area*(LITE?1700:3100)));
 for(let j=0;j<count;j++){
  const target=rng6()*area;let l=0,h=cum.length-1;while(l<h){const m=(l+h)>>>1;if(target>cum[m])l=m+1;else h=m;}
  const [a,b,c]=tris[l],r1=Math.sqrt(rng6()),r2=rng6(),aW=1-r1,bW=r1*(1-r2),cW=r1*r2;
  av6.fromBufferAttribute(p,a);bv6.fromBufferAttribute(p,b);cv6.fromBufferAttribute(p,c);
  pt6.copy(av6).multiplyScalar(aW).addScaledVector(bv6,bW).addScaledVector(cv6,cW);
  nA6.fromBufferAttribute(n,a);nB6.fromBufferAttribute(n,b);nC6.fromBufferAttribute(n,c);nn6.copy(nA6).multiplyScalar(aW).addScaledVector(nB6,bW).addScaledVector(nC6,cW).normalize();
  let a6=1;if(kind==="leg"&&pt6.y> -2.34){const qx=pt6.x/.59,qz=(pt6.z+.015)/.34;if(qx*qx+qz*qz<.90)continue;}if(kind==="pelvis"&&pt6.y< -2.12){const qx=(Math.abs(pt6.x)-.30)/.277,qz=(pt6.z+.015)/.32;if(qx*qx+qz*qz<.86)continue;}
  if(kind==='pelvis')a6=1-ease6(-1.96,-1.76,pt6.y);if(kind==='leg')a6*=.89+.11*Math.sin(pt6.y*29+pt6.x*15)**2;
  if(kind==='hand')a6*=1-ease6(-1.98,-1.83,pt6.y);
    const jitter=(rng6()-.5)*.035;pt6.addScaledVector(nn6,jitter);pt6.y=Math.max(fullGround,pt6.y);
  const grain=.38+.62*Math.pow(rng6(),.55);a6*=grain;xyz.push(pt6.x,pt6.y,pt6.z);norm.push(nn6.x,nn6.y,nn6.z);seeds.push(rng6());alpha.push(a6);kind9.push(0);starts9.push(pt6.x,pt6.y,pt6.z);
  if(rng6()<.30&&kind==='leg'&&pt6.y> -5.18){
   pt6.addScaledVector(nn6,-(.012+Math.pow(rng6(),1.5)*.14));
   xyz.push(pt6.x,pt6.y,pt6.z);norm.push(nn6.x,nn6.y,nn6.z);seeds.push(rng6());alpha.push(a6*.83);kind9.push(0);starts9.push(pt6.x,pt6.y,pt6.z);
  }
  if(rng6()<.12&&kind==='leg'&&pt6.y> -5.15){
   pt6.addScaledVector(nn6,.022+Math.pow(rng6(),1.7)*.08);
   xyz.push(pt6.x,pt6.y,pt6.z);norm.push(nn6.x,nn6.y,nn6.z);seeds.push(rng6());alpha.push(a6*.52);kind9.push(2);starts9.push(pt6.x,pt6.y,pt6.z);
  }
 }
}
for(const child of extensionRoot.children){child.visible=false;}const lowerGeo=new THREE.BufferGeometry();lowerGeo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));lowerGeo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));lowerGeo.setAttribute('aSeed',new THREE.Float32BufferAttribute(seeds,1));lowerGeo.setAttribute('aBlend',new THREE.Float32BufferAttribute(alpha,1));
// Restore upper body opacity at the measured waist cut, only in this V6 material instance.
const origShader=partMat.vertexShader;
partMat.vertexShader=origShader.replace(/vA=a\*smoothstep\([^;]+\); vC=c;/,'vA=a; vC=c;');
if(origShader===partMat.vertexShader)throw Error('V6 waist transition patch not found');
partMat.vertexShader=partMat.vertexShader.replace('(5.0/-mv.z)','(6.8/-mv.z)');partMat.needsUpdate=true;
 lowerGeo.setAttribute('aKind',new THREE.Float32BufferAttribute(kind9,1));
 lowerGeo.setAttribute('aStart',new THREE.Float32BufferAttribute(starts9,3));
 const lowerMat=partMat.clone();lowerMat.uniforms=U;
 lowerMat.vertexShader=partMat.vertexShader.replace('attribute float aSeed,aKind;','attribute float aSeed,aKind,aBlend;').replace('vA=a; vC=c;','vA=(a*.62+0.34*tw)*aBlend; vC=c;');
 if(!lowerMat.vertexShader.includes('vA=(a*.62+0.34*tw)*aBlend'))throw Error('Original Khoa particle blend patch failed');
 lowerMat.needsUpdate=true;extensionRoot.add(new THREE.Points(lowerGeo,lowerMat));
// Upper-only neutral rig is not a full-body rig; hide its overlay control in this full-body baseline.
showRig('hologram');document.querySelector('.rig-controls').style.display='none';
pauseAt(0);
const stage6=document.getElementById('stage');
stage6.dataset.extensionVertices=String(surfaceVertices);stage6.dataset.extensionTriangles=String(surfaceTriangles);stage6.dataset.extensionParticles=String(seeds.length);stage6.dataset.ground=groundMin.toFixed(3);stage6.dataset.platformY=table.position.y.toFixed(3);stage6.dataset.upperSource='original-cropped-bust';stage6.dataset.fullRig='false';stage6.dataset.legDetail='sculpted-continuous-muscle-bellies-and-joint-landmarks';stage6.dataset.anatomyTraceCount="0";stage6.dataset.lowerMaterial="original-khoa-particle-shader";stage6.dataset.crotchRatio=String(((-2.4-groundMin)/(Y1-groundMin)).toFixed(3));stage6.dataset.v8CrotchRatio=String(((-2.4+4.912)/(Y1+4.912)).toFixed(3));stage6.dataset.meshTop=String(Y1);
window.khoaFullBody=Object.freeze({state:()=>({upperVertices:NV,extensionSurfaceVertices:surfaceVertices,extensionTriangles:surfaceTriangles,extensionParticles:seeds.length,ground:groundMin,platformY:table.position.y,fullBodyRig:false,angle:deg})});
