/* V10 rendering-only candidate. V9 geometry file is byte-identical. */
const qualityStage=document.getElementById('stage');
const premiumUniforms=U;premiumUniforms.uPremium=premiumRender;
function shadeParticle(mat,isLower){
 let shader=mat.vertexShader.replace('uniform float uBuild,uLevel','uniform float uPremium; uniform float uBuild,uLevel');
 const anchor='vA=a; vC=c;';
 const low='vA=(a*.62+0.34*tw)*aBlend; vC=c;';
 const lights='vec3 pn=normalize(mat3(modelMatrix)*n); float facing=smoothstep(-.12,.70,dot(pn,V)); float key=.55+.45*max(0.,dot(pn,normalize(vec3(-.45,.72,.78)))); float fill=.30+.70*facing;';
 const source=isLower?low:anchor;
 if(!shader.includes(source))throw Error('V10 particle shader anchor missing');
 const finish=isLower?'vA=mix((a*.62+.34*tw)*aBlend,(a*.88*key+.45*tw*fill)*aBlend,uPremium);':'vA=mix(a,a*(.84+.22*key)+.27*tw*fill*(1.-clamp(cw,0.,1.)),uPremium);';
 shader=shader.replace(source,lights+finish+'vC=mix(c,c*vec3(.94,1.0,1.02),uPremium*.42);');
 mat.vertexShader=shader;mat.uniforms=premiumUniforms;mat.needsUpdate=true;
}
shadeParticle(partMat,false);shadeParticle(lowerMat,true);
// restrained contact illumination/shadow at actual foot positions; follows turntable rotation.
const contact=new THREE.Group();contact.position.y=table.position.y+.003;scene.add(contact);
const contactMat=new THREE.ShaderMaterial({uniforms:{uPremium:premiumRender},transparent:true,depthWrite:false,
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform float uPremium;varying vec2 vUv;void main(){vec2 q=(vUv-.5)*2.;float r2=dot(q,q);float dark=exp(-r2*7.5);float reflected=exp(-r2*2.4);vec3 col=mix(vec3(.018,.052,.070),vec3(.005,.009,.014),dark);gl_FragColor=vec4(col,(.22*reflected+.26*dark)*uPremium);}'});
for(const x of [-.375,.375]){let mesh=new THREE.Mesh(new THREE.PlaneGeometry(.62,.90,1,1),contactMat);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,0,.15);contact.add(mesh);}
const mode=document.getElementById('renderMode');let premium=true;
function updateMode(){premiumRender.value=premium?1:0;mode.textContent=premium?'PREMIUM ON':'STANDARD ON';mode.setAttribute('aria-pressed',String(premium));qualityStage.dataset.renderMode=premium?'premium':'standard';contact.visible=premium;plate.material.color.setHex(premium?0x0b1e2a:0x071522);}
mode.addEventListener('click',()=>{premium=!premium;updateMode();});
updateMode();
let lastReport=performance.now(),oldFrames=frameCount;
function syncContact(now){contact.rotation.y=body.rotation.y;if(now-lastReport>1500){qualityStage.dataset.measuredFps=((frameCount-oldFrames)*1000/(now-lastReport)).toFixed(1);qualityStage.dataset.renderFrames=String(frameCount);qualityStage.dataset.renderFailures=String(failures);lastReport=now;oldFrames=frameCount;}requestAnimationFrame(syncContact);}
requestAnimationFrame(syncContact);
qualityStage.dataset.renderCandidate='matched-v9-geometry-compact-glow-particle-depth-contact';