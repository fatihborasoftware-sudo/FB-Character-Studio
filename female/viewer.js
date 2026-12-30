(()=>{
'use strict';
const $=x=>document.getElementById(x),box=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){$('error').hidden=false;return;}
renderer.autoClear=false;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setScissorTest(true);box.appendChild(renderer.domElement);
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const qp=new Uint16Array(bytes(REVIEW_MESH.positions).buffer),qn=new Int8Array(bytes(REVIEW_MESH.normals).buffer),ix=new Uint32Array(bytes(REVIEW_MESH.indices).buffer),matid=new Uint8Array(bytes(REVIEW_MESH.materials).buffer);
const pos=new Float32Array(qp.length),norm=new Float32Array(qn.length),mk=new Float32Array(matid.length);
let eyes=[[],[]];
for(let i=0;i<qp.length;i+=3){for(let q=0;q<3;q++){pos[i+q]=REVIEW_MESH.qlo[q]+qp[i+q]/65535*(REVIEW_MESH.qhi[q]-REVIEW_MESH.qlo[q]);norm[i+q]=qn[i+q]/127;}let k=matid[i/3];mk[i/3]=k;if(k===2)eyes[pos[i]<0?0:1].push([pos[i],pos[i+1],pos[i+2]]);}
let ec=eyes.map(v=>new THREE.Vector3(...[0,1,2].map(i=>v.reduce((s,p)=>s+p[i],0)/Math.max(v.length,1))));
const mesh=new THREE.BufferGeometry();mesh.setAttribute('position',new THREE.BufferAttribute(pos,3));mesh.setAttribute('normal',new THREE.BufferAttribute(norm,3));mesh.setAttribute('aKind',new THREE.BufferAttribute(mk,1));mesh.setIndex(new THREE.BufferAttribute(ix,1));
const scenes=[],groups=[],cams=[];
let bg=[0xf2eee4,0xf2eee4,0xf2eee4];
for(let i=0;i<3;i++){let s=new THREE.Scene(),g=new THREE.Group();s.background=new THREE.Color(bg[i]);s.add(g);let c=new THREE.OrthographicCamera(-.6,.6,1,-1,.01,30);c.position.set(0,.86,5);c.lookAt(0,.86,0);scenes.push(s);groups.push(g);cams.push(c);}
const pencilVS='attribute float aKind;varying vec3 n,V,P;varying float K;void main(){vec4 wp=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);V=normalize(cameraPosition-wp.xyz);P=position;K=aKind;gl_Position=projectionMatrix*viewMatrix*wp;}';
const pencilFS='uniform float deep;uniform vec3 eyeL,eyeR;varying vec3 n,V,P;varying float K;float hash(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 N=normalize(n),v=normalize(V);float key=clamp(dot(N,normalize(vec3(-.56,.79,.55)))*.62+.38,0.,1.);float fill=clamp(dot(N,normalize(vec3(.7,.2,.35))),0.,1.);float edge=pow(1.-abs(dot(N,v)),2.4);float b=.79;if(K>.5&&K<1.5)b=mix(.66,.54,deep);else if(K>2.5)b=mix(.50,.31,deep);else if(K>1.5){b=.86;vec3 e=P.x<0.?eyeL:eyeR;float r=length((P.xy-e.xy)*vec2(1.,1.12));if(P.z>e.z+.001){b=mix(b,.38,1.-smoothstep(.005,.007,r));b=mix(b,.18,1.-smoothstep(.0027,.004,r));}}else b=mix(.86,.80,deep);float shade=mix(.77+.23*key,.54+.46*key,deep)+fill*.035;float y=b*shade;float ink=hash(gl_FragCoord.xy)-.5;float hatch=sin((gl_FragCoord.x*.81+gl_FragCoord.y)*.78)*.5+.5;y-=edge*mix(.065,.13,deep);y-=hatch*(1.-key)*.018*deep;y+=ink*mix(.032,.043,deep);if(K>2.5)y-=.024*(.5+.5*sin(P.y*220.+P.x*140.));gl_FragColor=vec4(vec3(y*1.018,y,y*.965),1.);}';
const pencil=(d)=>new THREE.ShaderMaterial({uniforms:{deep:{value:d},eyeL:{value:ec[0]},eyeR:{value:ec[1]}},vertexShader:pencilVS,fragmentShader:pencilFS,side:THREE.DoubleSide});
const soft=pencil(0),deep=pencil(1);
groups[1].add(new THREE.Mesh(mesh,soft));const finish=new THREE.Mesh(mesh,deep);groups[2].add(finish);
const ghost=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
vertexShader:pencilVS,fragmentShader:'varying vec3 n,V,P;varying float K;void main(){float edge=pow(1.-abs(dot(normalize(n),normalize(V))),2.);float a=.025+edge*.52;if(K>2.5||K>.5&&K<1.5)a+=.03;gl_FragColor=vec4(.29,.27,.24,a);}'});
groups[0].add(new THREE.Mesh(mesh,ghost));
function line(g,p,color,opacity=.6){let geo=new THREE.BufferGeometry().setFromPoints(p.map(a=>new THREE.Vector3(...a)));g.add(new THREE.Line(geo,new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false})));}
let lm=STUDY_META.landmarks,L=[];
for(const [a,b]of [['head','neck'],['neck','chest'],['chest','waist'],['waist','pelvis'],['Lsh','Rsh'],['Lhi','Rhi']])L.push([a,b]);
for(let q of ['L','R'])L.push(['neck',q+'sh'],[q+'sh',q+'el'],[q+'el',q+'wr'],[q+'wr',q+'ha'],['pelvis',q+'hi'],[q+'hi',q+'kn'],[q+'kn',q+'an'],[q+'an',q+'to']);
for(const [a,b]of L)line(groups[0],[lm[a],lm[b]],0x7b7165,.68);
for(const [k,p]of Object.entries(lm)){const joint=new THREE.Mesh(new THREE.SphereGeometry(.006,10,7),new THREE.MeshBasicMaterial({color:0x928573,transparent:true,opacity:.86,depthWrite:false}));joint.position.set(...p);groups[0].add(joint);}
for(const yy of [0,lm.Lan[1],lm.Lkn[1],lm.Lwr[1],lm.Lhi[1],lm.waist[1],lm.Lsh[1],lm.neck[1],STUDY_META.fullHeight])line(groups[0],[[-.25,yy,.22],[.25,yy,.22]],0x8f8272,.37);
line(groups[0],[[0,0,.22],[0,STUDY_META.fullHeight,.22]],0xa19382,.42);
for(let i=0;i<=8;i++){let yy=STUDY_META.fullHeight*i/8;line(groups[0],[[-.27,yy,.22],[-.24,yy,.22]],0x817564,.65);}
function ground(i,clr){const s=scenes[i];const geo=new THREE.PlaneGeometry(.54,.30),m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{opacity:{value:i===0?.05:.15}},vertexShader:'varying vec2 uvv;void main(){uvv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 uvv;uniform float opacity;void main(){vec2 q=(uvv-.5)*vec2(2.,2.);gl_FragColor=vec4(.24,.21,.18,exp(-dot(q,q)*6.)*opacity);}'});let sh=new THREE.Mesh(geo,m);sh.rotation.x=-Math.PI/2;sh.position.y=-.007;s.add(sh);line(s,[[-.29,-.004,0],[.29,-.004,0]],clr,.35);}
ground(0,0x75695b);ground(1,0x75695b);ground(2,0x75695b);
// Optional actual hologram derived from the exact clothed mesh, not the default sketch.
const d=new Float32Array(bytes(FEMALE_PARTICLES).buffer),N=d.length/8,pp=new Float32Array(N*3),nn=new Float32Array(N*3),se=new Float32Array(N),ki=new Float32Array(N);
for(let i=0;i<N;i++){for(let j=0;j<3;j++){pp[i*3+j]=d[i*8+j];nn[i*3+j]=d[i*8+j+3];}se[i]=d[i*8+6];ki[i]=d[i*8+7];}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('normal',new THREE.BufferAttribute(nn,3));pg.setAttribute('aSeed',new THREE.BufferAttribute(se,1));pg.setAttribute('aKind',new THREE.BufferAttribute(ki,1));
const U={uTime:{value:0},uPix:{value:renderer.getPixelRatio()}};
const hm=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute float aSeed,aKind;uniform float uTime,uPix;varying vec3 vC;varying float vA;void main(){vec4 wp=modelMatrix*vec4(position,1.);vec3 V=normalize(cameraPosition-wp.xyz),n=normalize(mat3(modelMatrix)*normal);float rim=pow(1.-abs(dot(n,V)),1.8);float lit=clamp(dot(n,normalize(vec3(-.4,.75,.55)))*.5+.5,0.,1.);float face=exp(-pow((position.y-1.55)/.085,2.)-pow(position.x/.07,2.)-pow((position.z-.075)/.08,2.));vC=mix(mix(vec3(.05,.38,.55),vec3(.3,.87,1.),lit*.75+rim*.2),vec3(1.,.54,.15),face*.65);vA=(.23+.47*rim+.12*lit)*(.81+.19*sin(uTime*2.+aSeed*40.))*mix(1.,.58,aKind);gl_PointSize=(1.27+1.18*rim+.35*aSeed)*uPix;gl_Position=projectionMatrix*viewMatrix*wp;}',fragmentShader:'varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC*.95,vA*smoothstep(.5,.1,d));}'});
const hologram=new THREE.Points(pg,hm);groups[2].add(hologram);hologram.visible=false;
let hp=[];for(let i=0;i<1800;i++){let a=i*2.399963229,y=1-2*(i+.5)/1800,rr=Math.sqrt(1-y*y);hp.push(.032+.032*rr*Math.cos(a),1.25+.04*y,.026+.024*rr*Math.sin(a));}
let hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));const heart=new THREE.Points(hg,new THREE.PointsMaterial({color:0xf94150,size:.004,transparent:true,opacity:.72,depthWrite:false,blending:THREE.AdditiveBlending}));groups[2].add(heart);heart.visible=false;
let angle=0,playing=false,mode=false,heartOn=true,focus=false,high=true,speed=1,W=1,H=1,last=0,visible=true,drag=null,err=0,frames=0;
function turn(v){angle=((Number(v)%360)+360)%360;groups.forEach(g=>g.rotation.y=angle*Math.PI/180);$('angle').textContent=String(Math.round(angle)%360).padStart(3,'0')+'°';$('scrub').value=angle;document.querySelectorAll('[data-angle]').forEach(b=>b.classList.toggle('active',Math.abs(angle-Number(b.dataset.angle))<1));}
function play(v){playing=v;$('play').textContent=v?'Ⅱ PAUSE':'▶ PLAY';$('play').setAttribute('aria-pressed',String(v));}
function fit(){W=Math.max(1,box.clientWidth);H=Math.max(1,box.clientHeight);renderer.setSize(W,H,false);let a=W/3/H,half=focus?.52:.945,cy=focus?1.365:.866;for(let c of cams){c.left=-half*a;c.right=half*a;c.top=half;c.bottom=-half;c.position.set(0,cy,5);c.lookAt(0,cy,0);c.updateProjectionMatrix();}}
function switchMode(v){mode=v;finish.visible=!v;hologram.visible=v;heart.visible=v&&heartOn;bg[2]=v?0x040b12:0xf2eee4;scenes[2].background.setHex(bg[2]);$('mode').textContent=v?'SKETCH STUDY':'HOLOGRAM';$('third').textContent=v?'Particle hologram':'Finished graphite';$('thirdSub').textContent=v?'ORGANIC CYAN DOTS · SAME MODEL':'DEEPER GRAPHITE · SAME FORM';$('heart').disabled=!v;$('quality').disabled=!v;}
$('play').onclick=()=>play(!playing);$('reset').onclick=()=>{play(false);focus=false;$('focus').textContent='PORTRAIT';fit();turn(0);};$('prev').onclick=()=>{play(false);turn(angle-15);};$('next').onclick=()=>{play(false);turn(angle+15);};
$('speed').onchange=e=>speed=Number(e.target.value);$('scrub').oninput=e=>{play(false);turn(e.target.value);};document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{play(false);turn(b.dataset.angle);});
$('mode').onclick=()=>switchMode(!mode);$('heart').onclick=()=>{heartOn=!heartOn;heart.visible=mode&&heartOn;$('heart').textContent=heartOn?'HEART ON':'HEART OFF';$('heart').setAttribute('aria-pressed',String(heartOn));};
$('quality').onclick=()=>{high=!high;pg.setDrawRange(0,high?N:30000);$('quality').textContent=high?'PREMIUM · 84K':'LITE · 30K';};$('focus').onclick=()=>{focus=!focus;$('focus').textContent=focus?'FULL BODY':'PORTRAIT';fit();};
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:angle};play(false);renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(drag)turn(drag.a+(e.clientX-drag.x)*.55);});renderer.domElement.addEventListener('pointerup',()=>drag=null);renderer.domElement.addEventListener('pointercancel',()=>drag=null);window.addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(box);document.addEventListener('visibilitychange',()=>{visible=!document.hidden;last=0;});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();err++;$('error').hidden=false;});
window.femaleStudy={state:()=>({build:'F003',oneCanvas:box.querySelectorAll('canvas').length,angle,angles:groups.map(g=>g.rotation.y*180/Math.PI),sameGeometry:true,views:3,mode:mode?'hologram':'graphite',playing,triangles:REVIEW_MESH.triangles,particles:N,errors:err,frames,rigged:false})};
turn(0);play(false);switchMode(false);fit();let start=performance.now();
function frame(now){requestAnimationFrame(frame);if(!visible){last=0;return;}let dt=last?Math.min(.06,(now-last)/1000):0;last=now;if(playing)turn(angle+dt*9*speed);U.uTime.value=(now-start)/1000;for(let i=0;i<3;i++){let x=Math.floor(i*W/3),w=Math.floor((i+1)*W/3)-x;renderer.setViewport(x,0,w,H);renderer.setScissor(x,0,w,H);renderer.setClearColor(bg[i],1);renderer.clear(true,true,true);renderer.render(scenes[i],cams[i]);}frames++;}requestAnimationFrame(frame);
})();

