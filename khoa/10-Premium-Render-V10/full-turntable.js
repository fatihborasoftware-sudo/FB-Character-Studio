/* Real-time neutral pose rotation. Angle is applied to the THREE.Group containing original Khoa geometry. */
U.uBuild.value=1;
U.uBody.value=1;
U.uTime.value=0;
U.uBeat.value=0;
core.position.set(0,.58,.3);
coreHot.position.copy(core.position);
const table=new THREE.Group();
table.position.y=-5.462; scene.add(table);
const plate=new THREE.Mesh(new THREE.CylinderGeometry(1.51,1.62,.10,96), new THREE.MeshBasicMaterial({color:0x071522}));
plate.position.y=-.05;table.add(plate);
function ring(radius,color,opacity){
 const g=new THREE.RingGeometry(radius-.008,radius+.008,128);
 const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false}));
 o.rotation.x=-Math.PI/2;o.position.y=.007;table.add(o);return o;
}
ring(1.49,0x398fb4,.95);ring(1.37,0x226080,.8);ring(1.08,0x16344e,.8);ring(.78,0x204d66,.65);
let ticks=[];
for(let i=0;i<72;i++){
 let a=i*Math.PI/36,inner=i%9===0?1.40:1.45;
 ticks.push(Math.sin(a)*inner,.012,Math.cos(a)*inner,Math.sin(a)*1.50,.012,Math.cos(a)*1.50);
}
let tickGeo=new THREE.BufferGeometry();tickGeo.setAttribute('position',new THREE.Float32BufferAttribute(ticks,3));
table.add(new THREE.LineSegments(tickGeo,new THREE.LineBasicMaterial({color:0x2f7291,transparent:true,opacity:.65})));
const pointer=new THREE.Mesh(new THREE.SphereGeometry(.026,10,8),new THREE.MeshBasicMaterial({color:0xffb347}));
table.add(pointer);
const play=$('play'),scrub=$('scrub'),speed=$('speed'),quality=$('quality'),display=$('angle'),viewLabel=$('viewLabel');
const angles=[...document.querySelectorAll('[data-deg]')];
let deg=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,rate=1,drag=null,last=performance.now(),motionClock=0,frameCount=0,failures=0;
let isLite=LITE, legFocus=false;
function wrap(a){return ((a%360)+360)%360;}
function setAngle(a){
 deg=wrap(a);body.rotation.y=deg*Math.PI/180;
 pointer.position.set(1.47*Math.sin(body.rotation.y),.025,1.47*Math.cos(body.rotation.y));
 const n=Math.round(deg)%360;
 display.textContent=String(n).padStart(3,'0')+'°';
 scrub.value=String(n);
 const heading=Math.round(deg/45)%8;
 viewLabel.textContent=['FRONT','THREE QUARTER','PROFILE','REAR QUARTER','BACK','REAR QUARTER','PROFILE','THREE QUARTER'][heading];
 angles.forEach(b=>b.classList.toggle('active',Number(b.dataset.deg)===heading*45));
}
function setPlaying(v){playing=v;play.textContent=v?'Ⅱ PAUSE':'▶ PLAY';play.setAttribute('aria-pressed',String(v));}
function pauseAt(a){setPlaying(false);setAngle(a);}
play.addEventListener('click',()=>setPlaying(!playing));
$('reset').addEventListener('click',()=>pauseAt(0));
$('stepLeft').addEventListener('click',()=>pauseAt(deg-15));
$('stepRight').addEventListener('click',()=>pauseAt(deg+15));
scrub.addEventListener('input',()=>pauseAt(Number(scrub.value)));
speed.addEventListener('change',()=>rate=Number(speed.value));
angles.forEach(b=>b.addEventListener('click',()=>pauseAt(Number(b.dataset.deg))));
quality.addEventListener('click',()=>{
 isLite=!isLite;quality.textContent=isLite?'BLOOM ACTIVE':'LITE MODE';
 $('renderLabel').textContent=isLite?'LITE DISPLAY':'PARTICLE + BLOOM';resize();
});
const cv=renderer.domElement;
cv.addEventListener('pointerdown',e=>{setPlaying(false);drag={x:e.clientX,angle:deg};cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(drag) setAngle(drag.angle+(e.clientX-drag.x)*.55);});
cv.addEventListener('pointerup',()=>drag=null);cv.addEventListener('pointercancel',()=>drag=null);
document.addEventListener('keydown',e=>{
 if(e.target.matches('button,input,select'))return;
 if(e.code==='Space'){e.preventDefault();setPlaying(!playing);}
 if(e.code==='ArrowRight'){e.preventDefault();pauseAt(deg+15);}
 if(e.code==='ArrowLeft'){e.preventDefault();pauseAt(deg-15);}
});
function resize(){
 const w=Math.max(1,$('stage').clientWidth),h=Math.max(1,$('stage').clientHeight);
 renderer.setPixelRatio(isLite?Math.min(devicePixelRatio,1):Math.min(devicePixelRatio,1.25,1600/w,1000/h));renderer.setSize(w,h);
 camera.aspect=w/h;camera.position.set(0,-.45,w/h<.85?18.0:14.8);camera.lookAt(0,-2.23,0);if(legFocus){camera.position.set(0,-3.35,w/h<.85?10.0:8.4);camera.lookAt(0,-3.64,0);}camera.updateProjectionMatrix();
 U.uPix.value=renderer.getPixelRatio();
 if(post.rt){post.rt.dispose();post.mips.forEach(m=>{m.a.dispose();m.b.dispose();});post.rt=null;}
 if(!isLite){
  try{ makeTargets(Math.floor(w*renderer.getPixelRatio()),Math.floor(h*renderer.getPixelRatio()));}
  catch(e){isLite=true;console.warn('Bloom disabled',e);}
 }
 quality.textContent=isLite?'BLOOM MODE':'LITE MODE';
 $('renderLabel').textContent=isLite?'LITE DISPLAY':'PARTICLE + BLOOM';
}
$('legFocus').addEventListener('click',()=>{legFocus=!legFocus;$('legFocus').textContent=legFocus?'FULL VIEW':'LEG CLOSE-UP';$('legFocus').setAttribute('aria-pressed',String(legFocus));$('stage').dataset.legFocus=String(legFocus);resize();});window.addEventListener('resize',resize);
new ResizeObserver(resize).observe($('stage'));
setPlaying(playing);setAngle(0);resize();
function render(now){
 const dt=Math.min(.10,Math.max(0,(now-last)/1000));last=now;
 // Keep the neutral particle pose; no fabricated skeleton or fixed-frame playback.
 if(playing){setAngle(deg+dt*24*rate);motionClock+=dt;}
 U.uTime.value=motionClock;
 U.uBeat.value=(motionClock*.75)%1;
 const face=Math.max(0,Math.cos(body.rotation.y));
 core.material.opacity=.16+.28*face;coreHot.material.opacity=.05+.45*face;
 if(!document.hidden){
  try{if(isLite){renderer.setRenderTarget(null);renderer.clear();renderer.render(scene,camera);} else composite();frameCount++;}
  catch(e){failures++;if(!isLite){isLite=true;resize();} else {console.error(e);$('error').style.display='grid';return;}}
 }
 requestAnimationFrame(render);
}
requestAnimationFrame(render);
window.khoaTurntable=Object.freeze({state:()=>({angle:deg,actualRotation:body.rotation.y,playing,rate,particleCount:NB,meshVertices:NV,meshTriangles:NTRI,frameCount,failures,mode:isLite?'lite':'bloom',center:[...body.position.toArray()]}),seek:pauseAt});
window.addEventListener('error',e=>{if(frameCount===0)$('error').style.display='grid';});
