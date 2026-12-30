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
const uvBuffer=new Uint16Array(bytes(REVIEW_MESH.uvs).buffer),uvFloat=new Float32Array(uvBuffer.length);for(let i=0;i<uvBuffer.length;i++)uvFloat[i]=uvBuffer[i]/65535;mesh.setAttribute('uv',new THREE.BufferAttribute(uvFloat,2));
const tex=new THREE.TextureLoader().load(LONG_HAIR_TEXTURE);const hairUniform={value:0},hairTexture={value:tex},hairNormal={value:new THREE.TextureLoader().load(LONG_HAIR_NORMAL)};
const boneMats=Array.from({length:4},()=>new THREE.Matrix4()),boneUniform={value:boneMats},breathUniform={value:0},fitUniform={value:0},blinkUniform={value:0},handUniform={value:1};
function bindBlink(g,id,particle){const b=id==='bun'?BLINK_DATA.base:BLINK_DATA.variants[id],n=g.getAttribute('position').count,rows=particle?b.particleRows:BLINK_DATA.base.vertexRows,d=new Float32Array(n*3),nd=new Float32Array(n*3);for(const row of rows){const i=row[0]*3;if(i+2>=d.length)throw Error('blink index outside mesh');for(let j=0;j<3;j++){d[i+j]=row[1+j]*1e-6;nd[i+j]=row[4+j]*1e-5;}}g.setAttribute('aBlinkDelta',new THREE.BufferAttribute(d,3));g.setAttribute('aBlinkNormal',new THREE.BufferAttribute(nd,3));const h=id==='bun'?HAND_DATA.base:HAND_DATA.variants[id],hr=particle?h.particleRows:HAND_DATA.base.vertexRows,hd=new Float32Array(n*3),hn=new Float32Array(n*3);for(const r of hr){const i=r[0]*3;if(i+2>=hd.length)throw Error('hand index outside mesh');for(let j=0;j<3;j++){hd[i+j]=r[1+j]*1e-6;hn[i+j]=r[4+j]*1e-5;}}g.setAttribute('aHandDelta',new THREE.BufferAttribute(hd,3));g.setAttribute('aHandNormal',new THREE.BufferAttribute(hn,3));}
bindBlink(mesh,'bun',false);
let blinkAuto=false,blinkHold=false,blinkElapsed=0,blinkClock=0,blinkNext=3.5,blinkActive=false,blinkSlow=false,blinkSeed=0x46424c4b,blinkDouble=false;
function blinkRand(){blinkSeed=(Math.imul(blinkSeed,1664525)+1013904223)>>>0;return blinkSeed/4294967296;}
function beginBlink(slow=false){blinkHold=false;blinkActive=true;blinkSlow=slow;blinkElapsed=0;}
function updateBlink(dt){if(blinkHold){blinkUniform.value=1;}else if(blinkActive){blinkElapsed+=dt;let t=blinkElapsed/(blinkSlow?3.2:1),close=.115,hold=.035,open=.145;if(t<close){let q=t/close;blinkUniform.value=q*q*(3-2*q);}else if(t<close+hold)blinkUniform.value=1;else if(t<close+hold+open){let q=(t-close-hold)/open;blinkUniform.value=1-q*q*(3-2*q);}else{blinkUniform.value=0;blinkActive=false;blinkClock=0;if(blinkAuto&&blinkDouble){blinkNext=.28;blinkDouble=false;}else{blinkNext=3.0+blinkRand()*3.2;blinkDouble=blinkRand()<.15;}}}else if(blinkAuto){blinkClock+=dt;if(blinkClock>=blinkNext)beginBlink();}else blinkUniform.value=0;
const label=blinkHold?'Closed · hold':blinkActive?'Blinking':blinkAuto?'Auto · open':'Eyes open';if($('blinkReadout').textContent!==label)$('blinkReadout').textContent=label;}
const breathGLSL="uniform float uBreath,uBodyFit,uBlink,uHand; attribute vec3 aBlinkDelta,aBlinkNormal,aHandDelta,aHandNormal;\nfloat breathGauss(float x,float w){return exp(-pow(x/w,2.));}\nvec3 breathingPoint(vec3 p){\n if(uBodyFit>0.00001){float ax=abs(p.x);float region=breathGauss(ax-.088,.052)*breathGauss(p.y-1.223,.066)*smoothstep(.05,.105,p.z)*(1.-smoothstep(.147,.19,ax))*smoothstep(1.12,1.155,p.y)*(1.-smoothstep(1.29,1.33,p.y));p+=uBodyFit*region*vec3(sign(p.x)*.0015,0.,.008);}\n if(uBreath<=0.00001)return p;\n float torso=(1.-smoothstep(.128,.188,abs(p.x)))*smoothstep(.94,.985,p.y)*(1.-smoothstep(1.17,1.205,p.y))*(1.-smoothstep(.2,.65,aSkin.w));\n float ribs=breathGauss(p.y-1.135,.057)*(1.-smoothstep(1.16,1.205,p.y)),abd=breathGauss(p.y-1.055,.068)*(1.-smoothstep(1.145,1.18,p.y));\n float front=smoothstep(.005,.060,p.z);\n return p+uBreath*torso*vec3(p.x*(.027*ribs+.018*abd),.0015*ribs,front*(.0045*ribs+.015*abd));\n}\nvec3 breathingNormal(vec3 p,vec3 normal,vec3 pm){\n if(uBreath<=0.00001&&uBodyFit<=0.00001)return normal;\n vec3 n=normalize(normal);vec3 axis=abs(n.y)<.90?vec3(0.,1.,0.):vec3(1.,0.,0.);\n vec3 t=normalize(cross(axis,n)),b=cross(n,t);\n vec3 a=breathingPoint(p+t*.0007)-pm,c=breathingPoint(p+b*.0007)-pm;\n return normalize(cross(a,c)+n*1.e-12);\n}";
const bind=(g,arr)=>{const w=bytes(arr);if(w.length!==g.getAttribute('position').count*4)throw Error('skin size mismatch');g.setAttribute('aSkin',new THREE.BufferAttribute(w,4,true));};
bind(mesh,MOTION_DATA.base.vertexWeights);
const walkMats=Array.from({length:16},()=>new THREE.Matrix4()),walkUniform={value:walkMats},walkMixUniform={value:0};
const baseWalk=bytes(WALK_DATA.base.vertexWeights);
function walkWeights(id,particle){if(id==='bun')return bytes(particle?WALK_DATA.base.particleWeights:WALK_DATA.base.vertexWeights);const v=WALK_DATA.variants[id];if(particle)return bytes(v.particleWeights);const prefix=baseWalk.subarray(0,WALK_DATA.baseVerts*16),tail=bytes(v.vertexTail),data=new Uint8Array(prefix.length+tail.length);data.set(prefix);data.set(tail,prefix.length);return data;}
function bindWalk(g,id,particle){const w=walkWeights(id,particle),n=g.getAttribute('position').count;if(w.length!==n*16)throw Error('walk binding size');for(let a=0;a<4;a++){const arr=new Uint8Array(n*4);for(let i=0;i<n;i++)arr.set(w.subarray(i*16+a*4,i*16+a*4+4),i*4);g.setAttribute('aWalk'+a,new THREE.BufferAttribute(arr,4,true));}}
bindWalk(mesh,'bun',false);
const scenes=[],groups=[],cams=[];
let bg=[0xf2eee4,0xf2eee4,0xf2eee4];
for(let i=0;i<3;i++){let s=new THREE.Scene(),g=new THREE.Group();s.background=new THREE.Color(bg[i]);s.add(g);let c=new THREE.OrthographicCamera(-.6,.6,1,-1,.01,30);c.position.set(0,.86,5);c.lookAt(0,.86,0);scenes.push(s);groups.push(g);cams.push(c);}
const pencilVS='attribute float aKind;attribute vec4 aSkin;uniform mat4 uBones[4];attribute vec4 aWalk0,aWalk1,aWalk2,aWalk3;uniform mat4 uWalkBones[16];uniform float uWalkMix;varying vec3 n,V,P;varying float K;varying vec2 hairUV;varying vec3 WP;'+breathGLSL+'void main(){hairUV=uv;mat4 skin=aSkin.x*uBones[0]+aSkin.y*uBones[1]+aSkin.z*uBones[2]+aSkin.w*uBones[3];if(uWalkMix>0.0){mat4 gait=aWalk0.x*uWalkBones[0]+aWalk0.y*uWalkBones[1]+aWalk0.z*uWalkBones[2]+aWalk0.w*uWalkBones[3]+aWalk1.x*uWalkBones[4]+aWalk1.y*uWalkBones[5]+aWalk1.z*uWalkBones[6]+aWalk1.w*uWalkBones[7]+aWalk2.x*uWalkBones[8]+aWalk2.y*uWalkBones[9]+aWalk2.z*uWalkBones[10]+aWalk2.w*uWalkBones[11]+aWalk3.x*uWalkBones[12]+aWalk3.y*uWalkBones[13]+aWalk3.z*uWalkBones[14]+aWalk3.w*uWalkBones[15];skin=skin*(1.0-uWalkMix)+gait*uWalkMix;}vec3 mp=position,mn=normal;if(uBlink>0.000001&&(dot(aBlinkDelta,aBlinkDelta)+dot(aBlinkNormal,aBlinkNormal))>0.000000000001){mp+=uBlink*aBlinkDelta;mn=normalize(normal+uBlink*aBlinkNormal);}if(uHand>0.000001&&(dot(aHandDelta,aHandDelta)+dot(aHandNormal,aHandNormal))>0.000000000001){mp+=uHand*aHandDelta;mn=normalize(mn+uHand*aHandNormal);}vec3 bp=breathingPoint(mp),bn=breathingNormal(mp,mn,bp);vec4 wp=modelMatrix*skin*vec4(bp,1.);WP=wp.xyz;n=normalize(mat3(modelMatrix*skin)*bn);V=normalize(cameraPosition-wp.xyz);P=position;K=aKind;gl_Position=projectionMatrix*viewMatrix*wp;}';
const pencilFS="uniform float deep;uniform vec3 eyeL,eyeR;uniform sampler2D hairTex;uniform sampler2D hairNorm;uniform float longStyle;varying vec3 n,V,P;varying float K;varying vec2 hairUV;varying vec3 WP;\nfloat hash(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}\nfloat ga(float x,float w){return exp(-pow(x/w,2.));}\nvoid main(){\n vec3 N=normalize(n),v=normalize(V);\n float key=clamp(dot(N,normalize(vec3(-.48,.74,.63)))*.66+.34,0.,1.);\n float fill=clamp(dot(N,normalize(vec3(.67,.21,.44))),0.,1.);\n float edge=pow(1.-abs(dot(N,v)),2.2);\n float b=.80;\n if(K>.5&&K<1.5){\n   b=mix(.63,.48,deep);b+=.012*sin(P.y*680.+P.x*87.);\n }else if(K>2.5){\n   b=mix(.55,.39,deep);\n   vec3 H=normalize(normalize(vec3(-.48,.74,.63))+v);\n   if(longStyle>.5&&K<3.5){\n     vec4 h=texture2D(hairTex,hairUV);\n     float cov=smoothstep(.23,.40,h.a);\n     if(hash(floor(gl_FragCoord.xy))>cov)discard;\n     vec3 dp1=dFdx(WP),dp2=dFdy(WP);vec2 du1=dFdx(hairUV),du2=dFdy(hairUV);\n     float det=du1.x*du2.y-du1.y*du2.x;\n     vec3 T=normalize(dp1*du2.y-dp2*du1.y+vec3(1.e-7))*sign(det+1.e-12);\n     vec3 B=normalize(-dp1*du2.x+dp2*du1.x+vec3(1.e-7))*sign(det+1.e-12);\n     vec3 normalTex=texture2D(hairNorm,hairUV).xyz*2.-1.;\n     N=normalize(N+T*normalTex.x*.24+B*normalTex.y*.24);\n     key=clamp(dot(N,normalize(vec3(-.48,.74,.63)))*.66+.34,0.,1.);\n     fill=clamp(dot(N,normalize(vec3(.67,.21,.44))),0.,1.);\n     edge=pow(1.-abs(dot(N,v)),2.2);\n     float l=dot(h.rgb,vec3(.2126,.7152,.0722));\n     b+=.36*(l-.25);\n     float ribbon=pow(max(0.,1.-abs(dot(B,H))),14.)*pow(max(dot(N,H),0.),3.);\n     b+=.080*ribbon;\n     float crownRibbon=exp(-pow((P.y-1.648)/.038,2.))*max(0.,dot(N,H));b+=.055*crownRibbon;\n     float root=exp(-pow((P.y-1.68)/.035,2.));\n     b-=.020*root;\n   }else{\n     float ang=atan(P.x,P.z-.035);\n     float flow=ang*70.+P.y*20.+2.2*sin(ang*3.+P.y*27.);\n     float fine=sin(flow)+.30*sin(flow*2.5+1.2);\n     b+=.012*fine+.010*sin(ang*12.+P.y*17.);\n     b+=.050*pow(max(dot(N,H),0.),7.);\n   }\n }else if(K>1.5){\n   vec3 e=P.x<0.?eyeL:eyeR;vec2 d=(P.xy-e.xy)*vec2(1.,1.04);float r=length(d);\n   b=.77;\n   if(P.z>e.z+.001){\n     float iris=1.-smoothstep(.0056,.0067,r);\n     float ridge=.035*sin(atan(d.y,d.x)*32.+r*1900.);\n     b=mix(b,.25+ridge,iris);\n     b=mix(b,.10,1.-smoothstep(.0027,.0036,r));\n     b=mix(b,.93,ga(length(d-vec2(-.0018,.0022)),.00085)*.82);\n   }\n }else{\n   b=mix(.865,.80,deep);\n   float front=smoothstep(.035,.095,P.z);\n   vec3 e=P.x<0.?eyeL:eyeR;float ex=P.x-e.x;\n   float sideFace=ga(P.y-1.58,.080)*front;\n   float browY=e.y+.018+.003*(1.-pow(clamp(ex/.019,-1.,1.),2.));\n   float brow=ga(P.y-browY,.0017)*ga(ex,.016);\n   float eyelid=ga(P.y-(e.y+.004),.0019)*ga(ex,.011);\n   float under=ga(P.y-(e.y-.009),.004)*ga(ex,.012);\n   float lip=ga(P.y-(1.510+.0018*pow(clamp(P.x/.025,-1.,1.),2.)),.0017)*ga(P.x,.019);\n   float lowerLip=ga(P.y-1.506,.0040)*ga(P.x,.017);\n   float cheek=ga(P.y-1.542,.019)*ga(abs(P.x)-.045,.016);\n   b-=front*(.084*brow+.038*eyelid+.027*under+.077*lip+.026*lowerLip+.018*cheek);\n   b+=sideFace*.006;\n   // Navel contrast follows the actual local abdominal depression; no body mesh displacement.\n   float belly=smoothstep(.086,.111,P.z);\n   float navelCore=ga(P.x,.0044)*ga(P.y-1.031,.0032);\n   float navelRim=ga(P.x,.008)*ga(P.y-1.032,.008);\n   float navelLower=ga(P.x,.006)*ga(P.y-1.026,.0025);\n   b-=belly*(.155*navelCore+.025*navelRim);b+=belly*.038*navelLower;\n }\n float ax=abs(P.x);\n float ao=0.;\n if(K<.5){ao+=.095*ga(P.y-1.423,.026)*ga(ax,.075)*smoothstep(-.03,.07,P.z);ao+=.064*ga(P.y-1.225,.08)*ga(ax-.175,.043);ao+=.032*ga(P.y-1.02,.054)*ga(ax-.12,.046);ao+=.025*ga(P.y-.47,.045)*ga(ax-.08,.07);ao+=.048*ga(P.y-.075,.027);ao+=.047*ga(P.y,.024);}\n float shade=(mix(.72+.28*key,.49+.51*key,deep)+fill*.043)*(1.-ao*(.60+.40*deep));\n float y=b*shade;\n float grain=(hash(gl_FragCoord.xy)-.5);\n float hatch=sin((gl_FragCoord.x*.78+gl_FragCoord.y)*.82)*.5+.5;\n float cross=sin((gl_FragCoord.x*-.55+gl_FragCoord.y)*1.12)*.5+.5;\n y-=edge*mix(.078,.135,deep);\n y-=(hatch*.014+cross*.009)*(1.-key)*deep;\n y+=grain*mix(.017,.027,deep);\n gl_FragColor=vec4(vec3(y*1.018,y,y*.965),1.);\n}";
const pencil=(d)=>new THREE.ShaderMaterial({uniforms:{uWalkBones:walkUniform,uWalkMix:walkMixUniform,uBones:boneUniform,uBreath:breathUniform,uBodyFit:fitUniform,uBlink:blinkUniform,uHand:handUniform,deep:{value:d},eyeL:{value:ec[0]},eyeR:{value:ec[1]},hairTex:hairTexture,hairNorm:hairNormal,longStyle:hairUniform},extensions:{derivatives:true},vertexShader:pencilVS,fragmentShader:pencilFS,side:THREE.DoubleSide});
const soft=pencil(0),deep=pencil(1);
// Rendering-only color materials: reuse exact F012 vertex shader and existing normal/UV/lighting calculation.
// Original graphite fragment shader remains untouched. Color mode adds authored material response, not a photo texture.
const colorOutput = [
 'vec3 tone;',
 'if(K>.5&&K<1.5){',
 '  vec3 fabric=mix(vec3(.21,.29,.32),vec3(.28,.39,.41),smoothstep(1.03,1.15,P.y));',
 '  tone=fabric*clamp(y/.57,.50,1.40);',
 '}else if(K>2.5){',
 '  vec3 brown=vec3(.30,.19,.121);',
 '  if(longStyle>.5&&K<3.5){vec3 texCol=texture2D(hairTex,hairUV).rgb;float lum=dot(texCol,vec3(.2126,.7152,.0722));brown=mix(brown,brown*clamp(.8+.60*lum,.72,1.32),.48);}',
 '  float hairLight=clamp(y/.49,.34,1.53);tone=brown*hairLight+vec3(.027,.015,.008)*pow(max(key,0.),4.);',
 '}else if(K>1.5){',
 '  vec3 e=P.x<0.?eyeL:eyeR;vec2 d=(P.xy-e.xy)*vec2(1.,1.04);float r=length(d);',
 '  tone=vec3(.90,.87,.81)*clamp(y/.77,.67,1.12);',
 '  if(P.z>e.z+.001){float iris=1.-smoothstep(.0056,.0067,r);float pupil=1.-smoothstep(.0027,.0036,r);float pattern=.5+.5*sin(atan(d.y,d.x)*32.+r*1900.);tone=mix(tone,vec3(.31,.24,.14)*(.78+.25*pattern),iris);tone=mix(tone,vec3(.042,.032,.029),pupil);tone=mix(tone,vec3(.97,.93,.85),ga(length(d-vec2(-.0018,.0022)),.00085)*.65);}',
 '}else{',
 '  vec3 skin=vec3(.93,.745,.635);',
 '  float front=smoothstep(.035,.095,P.z);float cheeks=ga(P.y-1.542,.023)*ga(abs(P.x)-.043,.021)*front;',
 '  float lips=ga(P.y-1.509,.0050)*ga(P.x,.020)*front;',
 '  float ears=ga(P.y-1.565,.023)*ga(abs(P.x)-.068,.014);',
 '  skin=mix(skin,vec3(.91,.64,.55),.18*cheeks+.18*ears);',
 '  skin=mix(skin,vec3(.71,.42,.40),.43*lips);',
 '  float fine=(hash(gl_FragCoord.xy)-.5)*.010;',
 '  float skinLight=clamp(y/mix(.865,.80,deep),.43,1.16);',
 '  tone=skin*skinLight+vec3(fine);',
 '}',
 'tone=clamp(tone,vec3(0.),vec3(1.));gl_FragColor=vec4(tone,1.);'
].join('\n');
const colorFS=pencilFS.replace('y-=(hatch*.014+cross*.009)*(1.-key)*deep;','y-=(hatch*.003+cross*.002)*(1.-key)*deep;').replace('gl_FragColor=vec4(vec3(y*1.018,y,y*.965),1.);',colorOutput);
if(!colorFS.includes('vec3 skin=vec3(.93,.745,.635)'))throw Error('color shader replacement missing');
// Separate authored studio material; no new skin texture or geometry.
const realisticOutput = [
 'vec3 tone;vec3 light=normalize(vec3(-.55,.68,.53)),fillDir=normalize(vec3(.7,.17,.55));',
 'float ndl=max(dot(N,light),0.);float wrap=clamp((dot(N,light)+.32)/1.32,0.,1.);float fill2=max(dot(N,fillDir),0.);',
 'vec3 H2=normalize(light+v);float spec=pow(max(dot(N,H2),0.),32.);float rim=pow(1.-abs(dot(N,v)),3.);',
 'if(K>.5&&K<1.5){',
 ' vec3 fabric=mix(vec3(.075,.145,.163),vec3(.126,.244,.255),smoothstep(1.03,1.15,P.y));',
 ' float weave=sin(P.y*760.)*sin(P.x*820.);tone=fabric*(.61+.66*ndl+.12*fill2)+vec3(.023)*pow(max(dot(N,H2),0.),13.)+vec3(.007*weave);',
 '}else if(K>2.5){',
 ' vec3 brown=vec3(.23,.128,.068);float textureLight=.5;',
 ' if(longStyle>.5&&K<3.5){vec4 hc=texture2D(hairTex,hairUV);textureLight=dot(hc.rgb,vec3(.2126,.7152,.0722));brown*=clamp(.62+1.1*textureLight,.57,1.36);}',
 ' float strand=sin(atan(P.x,P.z-.035)*89.+P.y*35.);',
 ' tone=brown*clamp(y/.40,.32,1.65)+vec3(.075,.044,.023)*pow(max(dot(N,H2),0.),14.)+vec3(.009*strand);',
 '}else if(K>1.5){',
 ' vec3 e=P.x<0.?eyeL:eyeR;vec2 d=(P.xy-e.xy)*vec2(1.,1.04);float r=length(d);',
 ' tone=vec3(.90,.865,.817)*(.68+.30*wrap);',
 ' if(P.z>e.z+.001){float iris=1.-smoothstep(.0055,.0067,r);float pupil=1.-smoothstep(.0027,.0036,r);float radial=.5+.5*sin(atan(d.y,d.x)*39.+r*1830.);vec3 ir=mix(vec3(.23,.18,.11),vec3(.49,.36,.19),radial);ir=mix(ir,vec3(.11,.10,.08),smoothstep(.005,.0064,r));tone=mix(tone,ir,iris);tone=mix(tone,vec3(.024,.022,.019),pupil);tone=mix(tone,vec3(.98,.96,.92),ga(length(d-vec2(-.0018,.0022)),.00085)*.85);}',
 '}else{',
 ' vec3 skin=vec3(.89,.666,.535);float front=smoothstep(.035,.095,P.z);vec3 e=P.x<0.?eyeL:eyeR;',
 ' float cheek=ga(P.y-1.542,.023)*ga(abs(P.x)-.043,.024)*front;float ear=ga(P.y-1.565,.024)*ga(abs(P.x)-.068,.014);',
 ' float lip=ga(P.y-1.509,.0047)*ga(P.x,.020)*front;float lower=ga(P.y-1.506,.0024)*ga(P.x,.012)*front;',
 ' float brow=ga(P.y-(e.y+.018+.003*(1.-pow(clamp((P.x-e.x)/.019,-1.,1.),2.))),.0017)*ga(P.x-e.x,.016)*front;',
 ' float blush=cheek*.22+ear*.25+ga(P.y-.48,.034)*ga(abs(P.x)-.09,.05)*.08;',
 ' skin=mix(skin,vec3(.86,.49,.40),blush);skin=mix(skin,vec3(.67,.36,.34),.59*lip);skin=mix(skin,vec3(.35,.20,.15),brow*.49);',
 ' float macro=sin(P.y*61.+sin(P.z*37.))*sin(P.x*48.+P.z*35.);float micro=sin(P.x*1020.+sin(P.z*790.))*sin(P.y*1010.+P.z*480.);',
 ' skin+=vec3(.013,.008,.006)*macro+vec3(.004)*micro;',
 ' float shadow=clamp(.54+.35*wrap+.15*fill2,0.,1.10)*(1.-ao*.86);float feature=clamp(b/mix(.865,.80,deep),.69,1.06);',
 ' tone=skin*shadow*feature+vec3(.035,.012,.006)*rim*wrap+vec3(.027,.021,.016)*spec*(.5+lower*.7);',
 '}',
 'gl_FragColor=vec4(clamp(tone,vec3(0.),vec3(1.)),1.);'
].join('\n');
const realisticFS=pencilFS.replace('gl_FragColor=vec4(vec3(y*1.018,y,y*.965),1.);',realisticOutput);
const realisticMaterial=pencil(1);realisticMaterial.fragmentShader=realisticFS;realisticMaterial.needsUpdate=true;

const colorSoft=pencil(0),colorDeep=pencil(1);colorSoft.fragmentShader=colorDeep.fragmentShader=colorFS;
colorSoft.needsUpdate=colorDeep.needsUpdate=true;

const middle=new THREE.Mesh(mesh,soft);groups[1].add(middle);const finish=new THREE.Mesh(mesh,deep);groups[2].add(finish);
const ghost=new THREE.ShaderMaterial({uniforms:{uWalkBones:walkUniform,uWalkMix:walkMixUniform,uBones:boneUniform,uBreath:breathUniform,uBodyFit:fitUniform,uBlink:blinkUniform,uHand:handUniform,hairTex:hairTexture,longStyle:hairUniform},transparent:true,depthWrite:false,side:THREE.DoubleSide,
vertexShader:pencilVS,fragmentShader:'uniform sampler2D hairTex;uniform float longStyle;varying vec2 hairUV;varying vec3 n,V,P;varying float K;void main(){if(K>2.5&&K<3.5&&longStyle>.5&&texture2D(hairTex,hairUV).a<.24)discard;float edge=pow(1.-abs(dot(normalize(n),normalize(V))),2.);float a=.025+edge*.52;if(K>2.5)a*=.32;else if(K>.5&&K<1.5)a+=.03;gl_FragColor=vec4(.29,.27,.24,a);}'});
const construction=new THREE.Mesh(mesh,ghost);groups[0].add(construction);
const colorGhost=ghost.clone();colorGhost.uniforms=ghost.uniforms;
colorGhost.fragmentShader=ghost.fragmentShader.replace('gl_FragColor=vec4(.29,.27,.24,a);','vec3 c=K>2.5?vec3(.39,.26,.18):K>.5&&K<1.5?vec3(.24,.40,.43):K>1.5?vec3(.50,.40,.32):vec3(.77,.49,.36);gl_FragColor=vec4(c,a);');
colorGhost.needsUpdate=true;
function line(g,p,color,opacity=.6){let geo=new THREE.BufferGeometry().setFromPoints(p.map(a=>new THREE.Vector3(...a)));const object=new THREE.Line(geo,new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));g.add(object);return object;}
let lm=STUDY_META.landmarks,L=[];
for(const [a,b]of [['head','neck'],['neck','chest'],['chest','waist'],['waist','pelvis'],['Lsh','Rsh'],['Lhi','Rhi']])L.push([a,b]);
for(let q of ['L','R'])L.push(['neck',q+'sh'],[q+'sh',q+'el'],[q+'el',q+'wr'],[q+'wr',q+'ha'],['pelvis',q+'hi'],[q+'hi',q+'kn'],[q+'kn',q+'an'],[q+'an',q+'to']);
const movingLines=L.map(([a,b])=>({a,b,line:line(groups[0],[lm[a],lm[b]],0x7b7165,.68)}));for(const v of movingLines)v.line.frustumCulled=false;
const movingJoints={};for(const [k,p]of Object.entries(lm)){const joint=new THREE.Mesh(new THREE.SphereGeometry(.006,10,7),new THREE.MeshBasicMaterial({color:0x928573,transparent:true,opacity:.86,depthWrite:false}));joint.position.set(...p);groups[0].add(joint);movingJoints[k]=joint;}
for(const yy of [0,lm.Lan[1],lm.Lkn[1],lm.Lwr[1],lm.Lhi[1],lm.waist[1],lm.Lsh[1],lm.neck[1],STUDY_META.fullHeight])line(groups[0],[[-.25,yy,.22],[.25,yy,.22]],0x8f8272,.37);
line(groups[0],[[0,0,.22],[0,STUDY_META.fullHeight,.22]],0xa19382,.42);
for(let i=0;i<=8;i++){let yy=STUDY_META.fullHeight*i/8;line(groups[0],[[-.27,yy,.22],[-.24,yy,.22]],0x817564,.65);}
function ground(i,clr){const s=scenes[i];const geo=new THREE.PlaneGeometry(.54,.30),m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{opacity:{value:i===0?.05:.15}},vertexShader:'varying vec2 uvv;void main(){uvv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 uvv;uniform float opacity;void main(){vec2 q=(uvv-.5)*vec2(2.,2.);gl_FragColor=vec4(.24,.21,.18,exp(-dot(q,q)*6.)*opacity);}'});let sh=new THREE.Mesh(geo,m);sh.rotation.x=-Math.PI/2;sh.position.y=-.007;s.add(sh);line(s,[[-.29,-.004,0],[.29,-.004,0]],clr,.35);}
ground(0,0x75695b);ground(1,0x75695b);ground(2,0x75695b);
// Optional actual hologram derived from the exact clothed mesh, not the default sketch.
const d=new Float32Array(bytes(FEMALE_PARTICLES).buffer),N=d.length/8,pp=new Float32Array(N*3),nn=new Float32Array(N*3),se=new Float32Array(N),ki=new Float32Array(N);
for(let i=0;i<N;i++){for(let j=0;j<3;j++){pp[i*3+j]=d[i*8+j];nn[i*3+j]=d[i*8+j+3];}se[i]=d[i*8+6];ki[i]=d[i*8+7];}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('normal',new THREE.BufferAttribute(nn,3));pg.setAttribute('aSeed',new THREE.BufferAttribute(se,1));pg.setAttribute('aKind',new THREE.BufferAttribute(ki,1));
bind(pg,MOTION_DATA.base.particleWeights);bindWalk(pg,'bun',true);bindBlink(pg,'bun',true);const U={uWalkBones:walkUniform,uWalkMix:walkMixUniform,uBones:boneUniform,uBreath:breathUniform,uBodyFit:fitUniform,uBlink:blinkUniform,uHand:handUniform,uTime:{value:0},uPix:{value:renderer.getPixelRatio()}};
const hm=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute float aSeed,aKind;attribute vec4 aSkin;uniform mat4 uBones[4];attribute vec4 aWalk0,aWalk1,aWalk2,aWalk3;uniform mat4 uWalkBones[16];uniform float uWalkMix;uniform float uTime,uPix;varying vec3 vC;varying float vA;'+breathGLSL+'void main(){mat4 skin=aSkin.x*uBones[0]+aSkin.y*uBones[1]+aSkin.z*uBones[2]+aSkin.w*uBones[3];if(uWalkMix>0.0){mat4 gait=aWalk0.x*uWalkBones[0]+aWalk0.y*uWalkBones[1]+aWalk0.z*uWalkBones[2]+aWalk0.w*uWalkBones[3]+aWalk1.x*uWalkBones[4]+aWalk1.y*uWalkBones[5]+aWalk1.z*uWalkBones[6]+aWalk1.w*uWalkBones[7]+aWalk2.x*uWalkBones[8]+aWalk2.y*uWalkBones[9]+aWalk2.z*uWalkBones[10]+aWalk2.w*uWalkBones[11]+aWalk3.x*uWalkBones[12]+aWalk3.y*uWalkBones[13]+aWalk3.z*uWalkBones[14]+aWalk3.w*uWalkBones[15];skin=skin*(1.0-uWalkMix)+gait*uWalkMix;}vec3 mp=position,mn=normal;if(uBlink>0.000001&&(dot(aBlinkDelta,aBlinkDelta)+dot(aBlinkNormal,aBlinkNormal))>0.000000000001){mp+=uBlink*aBlinkDelta;mn=normalize(normal+uBlink*aBlinkNormal);}if(uHand>0.000001&&(dot(aHandDelta,aHandDelta)+dot(aHandNormal,aHandNormal))>0.000000000001){mp+=uHand*aHandDelta;mn=normalize(mn+uHand*aHandNormal);}vec3 bp=breathingPoint(mp),bn=breathingNormal(mp,mn,bp);vec4 wp=modelMatrix*skin*vec4(bp,1.);vec3 V=normalize(cameraPosition-wp.xyz),n=normalize(mat3(modelMatrix*skin)*bn);float rim=pow(1.-abs(dot(n,V)),1.8);float lit=clamp(dot(n,normalize(vec3(-.4,.75,.55)))*.5+.5,0.,1.);float face=exp(-pow((position.y-1.55)/.085,2.)-pow(position.x/.07,2.)-pow((position.z-.075)/.08,2.));vC=mix(mix(vec3(.05,.38,.55),vec3(.3,.87,1.),lit*.75+rim*.2),vec3(1.,.54,.15),face*.65);vA=(.23+.47*rim+.12*lit)*(.81+.19*sin(uTime*2.+aSeed*40.))*mix(1.,.58,aKind);gl_PointSize=(1.27+1.18*rim+.35*aSeed)*uPix;gl_Position=projectionMatrix*viewMatrix*wp;}',fragmentShader:'varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC*.95,vA*smoothstep(.5,.1,d));}'});
const hologram=new THREE.Points(pg,hm);groups[2].add(hologram);hologram.visible=false;
let hp=[];for(let i=0;i<1800;i++){let a=i*2.399963229,y=1-2*(i+.5)/1800,rr=Math.sqrt(1-y*y);hp.push(.032+.032*rr*Math.cos(a),1.25+.04*y,.026+.024*rr*Math.sin(a));}
let hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));const heart=new THREE.Points(hg,new THREE.PointsMaterial({color:0xf94150,size:.004,transparent:true,opacity:.72,depthWrite:false,blending:THREE.AdditiveBlending}));groups[2].add(heart);heart.visible=false;
let style="bun",activeMesh=mesh,activePoints=pg;
let motionPaused=false,stairMode=false,naturalHipSway=true;let angle=0,playing=false,mode=false,heartOn=true,focus=0,high=true,speed=1,W=1,H=1,last=0,visible=true,drag=null,err=0,frames=0;
function combine(k,variant){const base=bytes(REVIEW_MESH[k]).subarray(0,HAIR_STYLES.counts[k]),tail=bytes(variant.mesh[k]),out=new Uint8Array(base.length+tail.length);out.set(base);out.set(tail,base.length);return out.buffer;}
function makeHairMesh(v){const p=new Uint16Array(combine('positions',v)),n=new Int8Array(combine('normals',v)),ix=new Uint32Array(combine('indices',v)),k=new Uint8Array(combine('materials',v)),pos=new Float32Array(p.length),norm=new Float32Array(n.length),kind=new Float32Array(k.length);for(let i=0;i<p.length;i++){let j=i%3;pos[i]=REVIEW_MESH.qlo[j]+p[i]/65535*(REVIEW_MESH.qhi[j]-REVIEW_MESH.qlo[j]);norm[i]=n[i]/127;}kind.set(k);const u=new Uint16Array(combine('uvs',v)),uv=new Float32Array(u.length);for(let i=0;i<u.length;i++)uv[i]=u[i]/65535;const g=new THREE.BufferGeometry();g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(norm,3));g.setAttribute('aKind',new THREE.BufferAttribute(kind,1));g.setIndex(new THREE.BufferAttribute(ix,1));return g;}
function makeHairParticles(v){const a=new Float32Array(bytes(v.particles).buffer),n=a.length/8,p=new Float32Array(n*3),no=new Float32Array(n*3),se=new Float32Array(n),ki=new Float32Array(n);for(let i=0;i<n;i++){for(let j=0;j<3;j++){p[i*3+j]=a[i*8+j];no[i*3+j]=a[i*8+j+3];}se[i]=a[i*8+6];ki[i]=a[i*8+7];}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(no,3));g.setAttribute('aSeed',new THREE.BufferAttribute(se,1));g.setAttribute('aKind',new THREE.BufferAttribute(ki,1));return g;}
function selectStyle(id){if(id===style)return;const variant=HAIR_STYLES.variants[id];if(id!=='bun'&&!variant)return;const nextMesh=id==='bun'?mesh:makeHairMesh(variant),pointGeo=id==='bun'?pg:makeHairParticles(variant);const binding=id==='bun'?MOTION_DATA.base:MOTION_DATA.variants[id];bind(nextMesh,binding.vertexWeights);bind(pointGeo,binding.particleWeights);bindWalk(nextMesh,id,false);bindWalk(pointGeo,id,true);bindBlink(nextMesh,id,false);bindBlink(pointGeo,id,true);construction.geometry=middle.geometry=finish.geometry=nextMesh;hologram.geometry=pointGeo;pointGeo.setDrawRange(0,high?N:30000);if(activeMesh!==mesh)activeMesh.dispose();if(activePoints!==pg)activePoints.dispose();activeMesh=nextMesh;activePoints=pointGeo;style=id;hairUniform.value=id==='long'?1:0;$('styleName').textContent=id==='bun'?'Original swept bun':variant.label;$('hairstyle').value=id;}
$('hairstyle').onchange=e=>selectStyle(e.target.value);
$('movementSelect').onchange=e=>{const m=e.target.value;if(m==='walk')startWalk();else if(m==='stairs')startStairs();else setMotion(m,true);syncControls();};
$('motionPlay').onclick=()=>{if(walking){$('walkPause').click();}else if(motion==='neutral'){setMotion('idle');}else{motionPaused=!motionPaused;}syncControls();};
$('detailSelect').onchange=e=>{focus=Number(e.target.value);fit();};
$('handPose').onchange=e=>{handUniform.value=e.target.value==='relaxed'?1:0;};
$('hipSway').onchange=e=>{naturalHipSway=e.target.value==='natural';if(walking&&!stairMode){walkRunning=false;updateWalk(0);syncControls();}};
$('closeInspector').onclick=()=>{$('inspector').open=false;};
function setIf(el,value){if(el.textContent!==value)el.textContent=value;}
function syncControls(){const m=walking?(stairMode?'stairs':'walk'):motion==='idle'?'idle':motion==='breath'||motion==='hold'?'breath':'neutral';const select=$('movementSelect');if(select.value!==m)select.value=m;setIf($('motionPlay'),walking?(stairMode?(walkTime>=StairEngine.DURATION?'Replay stairs':walkRunning?'Pause climb':'Resume climb'):(walkRunning?'Pause walk':'Resume walk')):motion==='neutral'?'Start idle':motionPaused?'Resume motion':'Pause motion');}
$('bodyfit').onchange=e=>{fitUniform.value=e.target.value==='fuller'?1:0;};
$('blinkToggle').onclick=()=>{blinkAuto=!blinkAuto;blinkHold=false;blinkActive=false;blinkClock=0;blinkUniform.value=0;$('blinkToggle').textContent=blinkAuto?'Blink on':'Blink off';$('blinkToggle').setAttribute('aria-pressed',String(blinkAuto));};
$('blinkNow').onclick=()=>beginBlink(true);
$('blinkClosed').onclick=()=>{blinkHold=true;blinkActive=false;blinkUniform.value=1;};
$('blinkOpen').onclick=()=>{blinkHold=false;blinkActive=false;blinkAuto=false;blinkUniform.value=0;$('blinkToggle').textContent='Blink off';$('blinkToggle').setAttribute('aria-pressed','false');};
// Hierarchical pivot transforms on the already baked, approved neutral rest mesh.
// Chest parent of neck, neck parent of head; static root, no leg displacement.
const pivots=MOTION_DATA.base.joints,rad=Math.PI/180;
let motion='neutral',motionTime=0,yaw=0,pitch=0,roll=0,breath=0;
let walking=false,walkRunning=false,walkTime=0,walkBlend=0;
const toeGuides={};for(const side of ['L','R']){const g=new THREE.Group();groups[0].add(g);g.visible=false;const seg=line(g,[[0,0,0],[0,0,0],[0,0,0]],0x68553f,.88);seg.frustumCulled=false;const dots=[0,1].map(()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.005,10,7),new THREE.MeshBasicMaterial({color:0x745e43,transparent:true,opacity:.9,depthWrite:false}));g.add(m);return m;});toeGuides[side]={g,seg,dots};}
const beltGroups=groups.map(g=>{const belt=new THREE.Group();g.add(belt);belt.visible=false;for(let i=0;i<9;i++){const z=-.48+i*.12;const marker=line(belt,[[-.20,-.005,z-.025],[-.20,-.005,z+.025],[.20,-.005,z+.025],[.20,-.005,z-.025]],0x8e806d,.60);marker.userData.baseZ=z;}return belt;});
const pivot=(point,angles,translation=[0,0,0])=>{
 const m=new THREE.Matrix4().makeTranslation(...point);
 const r=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...angles,'YXZ'));
 return m.multiply(r).multiply(new THREE.Matrix4().makeTranslation(-point[0],-point[1],-point[2])).premultiply(new THREE.Matrix4().makeTranslation(...translation));
};
function landmarkBone(k){if(k==='head')return 3;if(k==='neck')return 2;if(k==='chest'||/^[LR](sh|el|wr|ha)$/.test(k))return 1;return 0;}
function pointAt(k){return new THREE.Vector3(...lm[k]).applyMatrix4(boneMats[landmarkBone(k)]);}
function pose(){
 breathUniform.value=breath;
 boneMats[0].identity();
 boneMats[1].copy(pivot(pivots.chest,[breath*.16*rad,0,roll*.12*rad],[0,breath*.0035,0]));
 boneMats[2].copy(boneMats[1]).multiply(pivot(pivots.neck,[pitch*.30*rad,yaw*.18*rad,roll*.30*rad]));
 boneMats[3].copy(boneMats[2]).multiply(pivot(pivots.head,[pitch*.70*rad,yaw*.82*rad,roll*.70*rad]));
 for(const [k,m] of Object.entries(movingJoints))m.position.copy(pointAt(k));
 for(const o of movingLines){const a=pointAt(o.a),b=pointAt(o.b),at=o.line.geometry.getAttribute('position');at.setXYZ(0,a.x,a.y,a.z);at.setXYZ(1,b.x,b.y,b.z);at.needsUpdate=true;}
 heart.matrixAutoUpdate=false;heart.matrix.copy(boneMats[1]);heart.matrixWorldNeedsUpdate=true;const yr=Math.round(yaw*10)/10,br=Math.round(breath*100);$('motionStats').textContent='HEAD '+yr.toFixed(1)+'° / '+(motion==='hold'?'INHALE HOLD':motion==='breath'||motion==='idle'?(Math.sin(motionTime*2*Math.PI/4.8)>=0?'INHALE':'EXHALE'):'BREATH')+' '+br+'%';$('breathMeter').style.width=br+'%';box.dataset.headYaw=String(yr);box.dataset.breath=String(br);
}
function setMotion(m,instant=false){
 if(walking)stopWalk();motion=m;motionTime=0;motionPaused=false;if(instant){yaw=pitch=roll=breath=0;pose();}
 $('breathDemo').setAttribute('aria-pressed',String(m==='breath'));$('breathDemo').textContent=m==='breath'?'BREATH DEMO ON':'BREATH DEMO';$('inhaleHold').classList.toggle('active',m==='hold');$('idle').setAttribute('aria-pressed',String(m==='idle'));$('idle').textContent=m==='idle'?'IDLE ON':'IDLE OFF';
 $('lookLeft').classList.toggle('active',m==='left');$('lookRight').classList.toggle('active',m==='right');
 $('motionLabel').textContent=m==='breath'?'BREATH DEMO':m==='hold'?'INHALE HOLD':m==='idle'?'WEIGHTED UPPER-BODY IDLE':m==='left'?'LOOK LEFT':m==='right'?'LOOK RIGHT':'NEUTRAL';
}
function animateMotion(dt){
 if(!dt||motionPaused)return;if(motion==='neutral'&&Math.max(Math.abs(yaw),Math.abs(pitch),Math.abs(roll),Math.abs(breath))<.0001){if(yaw||pitch||roll||breath){yaw=pitch=roll=breath=0;pose();}return;}
 motionTime+=dt;let tarYaw=0,tarPitch=0,tarRoll=0,tarBreath=0;
 if(motion==='idle'){tarYaw=8*Math.sin(motionTime*.64);tarPitch=.75*Math.sin(motionTime*.93);tarRoll=.65*Math.sin(motionTime*.43);tarBreath=.5-.5*Math.cos(motionTime*2*Math.PI/4.8);}
 else if(motion==='breath'){tarBreath=.5-.5*Math.cos(motionTime*2*Math.PI/4.8);tarPitch=-.14*tarBreath;}else if(motion==='hold'){tarBreath=1;tarPitch=-.14;}else if(motion==='left'||motion==='right'){tarYaw=motion==='left'?10:-10;tarPitch=-.7;tarRoll=motion==='left'?.45:-.45;}
 const k=1-Math.exp(-2.5*dt);yaw+=(tarYaw-yaw)*k;pitch+=(tarPitch-pitch)*k;roll+=(tarRoll-roll)*k;breath+=(tarBreath-breath)*(1-Math.exp(-6*dt));pose();
}
$('breathDemo').onclick=()=>setMotion(motion==='breath'?'neutral':'breath');$('inhaleHold').onclick=()=>setMotion(motion==='hold'?'neutral':'hold');$('idle').onclick=()=>setMotion(motion==='idle'?'neutral':'idle');
$('lookLeft').onclick=()=>setMotion('left');$('lookRight').onclick=()=>setMotion('right');$('neutral').onclick=()=>setMotion('neutral');
const stairGroups=groups.map((g,i)=>{const stairs=new THREE.Group();g.add(stairs);stairs.visible=false;const basic=c=>new THREE.MeshBasicMaterial({color:c});const mat=[basic(0xb6aa96),basic(0xb6aa96),basic(0xe1d6c3),basic(0x9c8c76),basic(0xc5b7a3),basic(0xbfb09d)];for(const [z0,z1,h]of [[StairEngine.FIRST,StairEngine.SECOND,StairEngine.RISER],[StairEngine.SECOND,StairEngine.END,StairEngine.RISER*2]]){const ge=new THREE.BoxGeometry(StairEngine.WIDTH,h,z1-z0),m=new THREE.Mesh(ge,mat);m.position.set(0,h/2,(z0+z1)/2);stairs.add(m);const edging=new THREE.LineSegments(new THREE.EdgesGeometry(ge),new THREE.LineBasicMaterial({color:0x8d7a63,transparent:true,opacity:.75}));edging.position.copy(m.position);stairs.add(edging);}const ge=new THREE.BoxGeometry(StairEngine.WIDTH,.018,StairEngine.FIRST+.34),m=new THREE.Mesh(ge,mat);m.position.set(0,-.010,(StairEngine.FIRST-.34)/2);stairs.add(m);return stairs;});
function stopWalk(){const wasStairs=stairMode;stairMode=false;for(const s of stairGroups)s.visible=false;if(wasStairs)fit();walking=false;walkRunning=false;walkBlend=0;walkMixUniform.value=0;for(const b of beltGroups)b.visible=false;for(const t of Object.values(toeGuides))t.g.visible=false;$('footStats').textContent='';$('walk').textContent='WALK';$('walk').setAttribute('aria-pressed','false');$('walkPause').textContent='PAUSE WALK';$('walkPause').disabled=true;}
function startWalk(time=0,running=true,instant=false){setMotion('neutral',true);play(false);walking=true;walkRunning=running;walkTime=time;walkBlend=instant?1:0;$('walk').textContent='WALK ON';$('walk').setAttribute('aria-pressed','true');$('walkPause').disabled=false;$('walkPause').textContent=running?'PAUSE WALK':'RESUME WALK';for(const b of beltGroups)b.visible=true;for(const t of Object.values(toeGuides))t.g.visible=true;updateWalk(0);}
function startStairs(t=0,running=true){setMotion('neutral',true);play(false);stairMode=true;walking=true;walkRunning=running;walkTime=t;walkBlend=1;focus=0;$('detailSelect').value='0';for(const b of beltGroups)b.visible=false;for(const s of stairGroups)s.visible=true;for(const t of Object.values(toeGuides))t.g.visible=true;$('walkPause').disabled=false;turn(90);fit();updateWalk(0);}
function updateWalk(dt){
 if(!walking)return;if(walkRunning)walkTime+=dt*speed;if(stairMode&&walkTime>=StairEngine.DURATION){walkTime=StairEngine.DURATION;walkRunning=false;}walkBlend=Math.min(1,walkBlend+dt*3.3);
 const g=stairMode?StairEngine.sample(walkTime,WALK_DATA.base):WalkEngine.sample(walkTime,WALK_DATA.base,naturalHipSway);for(let i=0;i<16;i++)walkMats[i].copy(g.mat[i]);walkMixUniform.value=walkBlend;
 const pos=k=>new THREE.Vector3(...lm[k]).lerp(g.joints[k],walkBlend);
 for(const [k,m] of Object.entries(movingJoints))m.position.copy(pos(k));
 for(const o of movingLines){const a=pos(o.a),b=pos(o.b),at=o.line.geometry.getAttribute('position');at.setXYZ(0,a.x,a.y,a.z);at.setXYZ(1,b.x,b.y,b.z);at.needsUpdate=true;}
 heart.matrix.copy(g.mat[1]);heart.matrixWorldNeedsUpdate=true;
 for(const side of ['L','R']){const t=toeGuides[side],ankle=g.joints[side+'an'],ball=g.joints[side+'ball'],tip=g.joints[side+'tip'];const attr=t.seg.geometry.getAttribute('position');for(const [i,p]of [[0,ankle],[1,ball],[2,tip]])attr.setXYZ(i,p.x,p.y,p.z);attr.needsUpdate=true;t.dots[0].position.copy(ball);t.dots[1].position.copy(tip);}
 $('footStats').textContent='L ankle '+g.feet.L.pitch.toFixed(0)+'° / toe '+g.feet.L.toe.toFixed(0)+'°  ·  R ankle '+g.feet.R.pitch.toFixed(0)+'° / toe '+g.feet.R.toe.toFixed(0)+'°';box.dataset.leftAnkle=g.feet.L.pitch.toFixed(2);box.dataset.leftToe=g.feet.L.toe.toFixed(2);box.dataset.rightAnkle=g.feet.R.pitch.toFixed(2);box.dataset.rightToe=g.feet.R.toe.toFixed(2);
 if(!stairMode)for(const belt of beltGroups)for(const marker of belt.children){const z=marker.userData.baseZ;marker.position.z=((z-g.beltDistance+.48)%1.08+1.08)%1.08-.48-z;}
 const contacts=(g.feet.L.contact?'L STANCE':'L SWING')+' / '+(g.feet.R.contact?'R STANCE':'R SWING');
 $('motionLabel').textContent=stairMode?(g.complete?'STAIRS · TOP REACHED':'STAIR CLIMB'+(walkRunning?'':' PAUSED')):'TREADMILL WALK'+(walkRunning?'':' PAUSED');$('motionStats').textContent=stairMode?'TREAD L '+g.feet.L.step+' / R '+g.feet.R.step+' · '+Math.round(g.phase*100)+'%':contacts+' · '+Math.round(g.phase*100)+'%';$('breathMeter').style.width='0%';box.dataset.walkPhase=String(g.phase.toFixed(3));box.dataset.walkContacts=contacts;box.dataset.walkReachError=String(Math.max(g.feet.L.reachError,g.feet.R.reachError));if(!stairMode){box.dataset.pelvisX=String(g.pelvisX.toFixed(4));box.dataset.pelvisYaw=String(g.pelvisYaw.toFixed(2));box.dataset.pelvisRoll=String(g.pelvisRoll.toFixed(2));setIf($('hipStats'),"Pelvis "+(g.pelvisX*1000).toFixed(0)+"mm · yaw "+g.pelvisYaw.toFixed(1)+"° · roll "+g.pelvisRoll.toFixed(1)+"°");}else setIf($('hipStats'),"Hip sway applies to level walking");
}
$('walk').onclick=()=>walking?setMotion('neutral',true):startWalk();
$('walkPause').onclick=()=>{if(walking){if(stairMode&&walkTime>=StairEngine.DURATION){walkTime=0;walkRunning=true;}else walkRunning=!walkRunning;$('walkPause').textContent=walkRunning?'PAUSE WALK':'RESUME WALK';}};
$('stairFirst').onclick=()=>startStairs(StairEngine.STEP_SECONDS,false);
$('stairSecond').onclick=()=>startStairs(StairEngine.STEP_SECONDS*2,false);
$('stairTop').onclick=()=>startStairs(StairEngine.DURATION,false);
$('stepA').onclick=()=>startWalk(WalkEngine.CYCLE*.19,false,true);$('stepB').onclick=()=>startWalk(WalkEngine.CYCLE*.69,false,true);$('heelStrike').onclick=()=>startWalk(WalkEngine.CYCLE*.005,false,true);$('midStance').onclick=()=>startWalk(WalkEngine.CYCLE*.28,false,true);$('toeOff').onclick=()=>startWalk(WalkEngine.CYCLE*(WalkEngine.STANCE-.01),false,true);
function turn(v){angle=((Number(v)%360)+360)%360;groups.forEach(g=>g.rotation.y=angle*Math.PI/180);$('angle').textContent=String(Math.round(angle)%360).padStart(3,'0')+'°';$('scrub').value=angle;if(stairMode)fit();document.querySelectorAll('[data-angle]').forEach(b=>b.classList.toggle('active',Math.abs(angle-Number(b.dataset.angle))<1));}
function play(v){playing=v;$('play').textContent=v?'Stop rotation':'Rotate';$('play').setAttribute('aria-pressed',String(v));}
let resizeCount=0;let visualStyle="graphite";
function fit(){const newW=Math.max(1,box.clientWidth),newH=Math.max(1,box.clientHeight);if(newW!==W||newH!==H){W=newW;H=newH;renderer.setSize(W,H,false);resizeCount++;}let a=W/3/H,half=focus===6?.34:(focus===5?Math.max(.24,.27/a):(focus===4?Math.max(.37,.39/a):(focus===3?.24:(focus===2?.165:(focus===1?.52:.945))))),cy=focus===6?1.13:(focus===5?.84:(focus===4?.28:(focus===3?1.515:(focus===2?1.575:(focus===1?1.365:.866)))));if(stairMode){if(focus===0){half=Math.max(1.17,.70/a);cy=1.02;}else if(focus===4){half=Math.max(.57,.64/a);cy=.43;}else{half=Math.max(half+.15,.40/a);cy+=.15;}}let cx=stairMode?.37*Math.sin(angle*Math.PI/180):0;for(let c of cams){const span=visualStyle==='realistic'||visualStyle==='construction'?a*3:a;c.left=-half*span;c.right=half*span;c.top=half;c.bottom=-half;c.position.set(cx,cy,5);c.lookAt(cx,cy,0);c.updateProjectionMatrix();}}
function switchMode(v){
 visualStyle=typeof v==='boolean'?(v?'hologram':'graphite'):v;mode=visualStyle==='hologram';
 const color=visualStyle==='color',realistic=visualStyle==='realistic',single=realistic||visualStyle==='construction';finish.visible=!mode;hologram.visible=mode;heart.visible=mode&&heartOn;
 construction.material=color?colorGhost:ghost;middle.material=color?colorSoft:soft;finish.material=realistic?realisticMaterial:color?colorDeep:deep;
 bg[2]=mode?0x040b12:realistic?0xbfc7c5:0xf2eee4;scenes[2].background.setHex(bg[2]);
 $('mode').value=visualStyle;$('hologramOptions').hidden=!mode;
 $('third').textContent=mode?'Particle hologram':color?'Finished color':'Finished graphite';
 $('secondSub').textContent=color?'SOFT COLOR ANATOMY':'SOFT GRAPHITE ANATOMY';
 $('thirdSub').textContent=mode?'ORGANIC CYAN DOTS · SAME MODEL':color?'NATURAL COLOR · SAME FORM':'DEEPER GRAPHITE · SAME FORM';
 $('heart').disabled=!mode;$('quality').disabled=!mode;
 box.dataset.visualStyle=visualStyle;document.body.dataset.layer=visualStyle;box.setAttribute('aria-label',realistic?'Single realistic studio view of the shared character':single?'Single construction and rig view':'Three synchronized anatomical studies');
 $('studioHeading').textContent=realistic?'Realistic Render Studio':'Construction / Rig';
 $('studioCaption').textContent=realistic?'MATERIAL AND STUDIO LIGHTING · SAME CHARACTER':'ANATOMICAL CONSTRUCTION · SOURCE JOINTS';
 $('studioBadge').textContent=realistic?'F018-PUBLIC · PROCEDURAL REALISM':'F018-PUBLIC · NATURAL HIP WEIGHT TRANSFER';
 $('studyTitle').textContent=realistic?'Realistic Render Studio':single?'Construction / Rig':'Female Anatomy - Three Stages';
 fit();
}
$('play').onclick=()=>play(!playing);$('reset').onclick=()=>{play(false);blinkHold=false;blinkActive=false;blinkClock=0;blinkUniform.value=0;blinkAuto=false;$('blinkToggle').textContent='Blink off';$('blinkToggle').setAttribute('aria-pressed','false');setMotion('neutral',true);focus=0;$('focus').textContent='PORTRAIT';$('hairfocus').textContent='HAIR DETAIL';$('feetfocus').textContent='FEET DETAIL';fit();turn(0);$('detailSelect').value='0';};$('prev').onclick=()=>{play(false);turn(angle-15);};$('next').onclick=()=>{play(false);turn(angle+15);};
$('speed').onchange=e=>speed=Number(e.target.value);$('scrub').oninput=e=>{play(false);turn(e.target.value);};document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{play(false);turn(b.dataset.angle);});
$('mode').onchange=e=>switchMode(e.target.value);$('heart').onclick=()=>{heartOn=!heartOn;heart.visible=mode&&heartOn;$('heart').textContent=heartOn?'HEART ON':'HEART OFF';$('heart').setAttribute('aria-pressed',String(heartOn));};
$('quality').onclick=()=>{high=!high;activePoints.setDrawRange(0,high?N:30000);$('quality').textContent=high?'84K points':'30K points';};$('feetfocus').onclick=()=>{focus=focus===4?0:4;$('feetfocus').textContent=focus===4?'FULL BODY':'FEET DETAIL';$('hairfocus').textContent='HAIR DETAIL';$('focus').textContent='PORTRAIT';fit();};$('hairfocus').onclick=()=>{$('feetfocus').textContent='FEET DETAIL';focus=focus===3?0:3;$('hairfocus').textContent=focus===3?'FULL BODY':'HAIR DETAIL';$('focus').textContent='PORTRAIT';fit();};$('focus').onclick=()=>{$('hairfocus').textContent='HAIR DETAIL';$('feetfocus').textContent='FEET DETAIL';focus=focus>=3?1:(focus+1)%3;$('focus').textContent=focus===1?'FACE DETAIL':focus===2?'FULL BODY':'PORTRAIT';fit();};
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:angle};play(false);renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(drag)turn(drag.a+(e.clientX-drag.x)*.55);});renderer.domElement.addEventListener('pointerup',()=>drag=null);renderer.domElement.addEventListener('pointercancel',()=>drag=null);window.addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(box);document.addEventListener('visibilitychange',()=>{visible=!document.hidden;last=0;});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();err++;$('error').hidden=false;});
window.femaleStudy={state:()=>({build:'F018-PUBLIC',stairMode,naturalHipSway,handPose:handUniform.value?'relaxed':'original',blink:blinkUniform.value,blinkAuto,blinkHold,bodyFit:fitUniform.value?'fuller':'original',hairStyle:style,oneCanvas:box.querySelectorAll('canvas').length,angle,angles:groups.map(g=>g.rotation.y*180/Math.PI),sameGeometry:true,views:visualStyle==='realistic'||visualStyle==='construction'?1:3,mode:visualStyle,playing,triangles:style==='bun'?REVIEW_MESH.triangles:HAIR_STYLES.variants[style].triangles,particles:N,errors:err,frames,rigged:true,limitedUpperBody:!walking,motion:walking?(stairMode?'stairs':'treadmill-walk'):motion,yaw,pitch,breath,walking,walkTime,walkRunning})};
turn(0);play(false);switchMode(new URLSearchParams(location.search).get('layer')==='realistic'?'realistic':false);fit();selectStyle('long');setMotion('neutral',true);let start=performance.now();
const frameQA=new URLSearchParams(location.search).has('qa');let qaAction='',qaBaseline=null;
if(frameQA){$('qaPanel').hidden=false;$('qaBaseline').onclick=()=>qaAction='baseline';$('qaCompare').onclick=()=>qaAction='compare';}
function captureFrameQA(){const action=qaAction;qaAction='';const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);const signature=[w,h,angle,focus,visualStyle,walking,stairMode,naturalHipSway,walking?walkTime:motionTime,yaw,pitch,roll,breath,style,fitUniform.value,handUniform.value].join('|');
if(action==='baseline'){qaBaseline={pixels,signature,resizeCount,w,h,blink:blinkUniform.value};$('qaOutput').textContent='BASELINE '+w+'×'+h+' · resize '+resizeCount+' · lid '+blinkUniform.value;return;}
if(!qaBaseline||qaBaseline.signature!==signature){$('qaOutput').textContent='INCONCLUSIVE: fixed camera/pose/size needed\n'+signature;return;}
const rects=[];const single=visualStyle==='realistic'||visualStyle==='construction',active=visualStyle==='construction'?0:2;for(let i=single?active:0;i<(single?active+1:3);i++){let wx=single?0:Math.floor(i*w/3),ww=single?w:Math.floor((i+1)*w/3)-wx;let xx=[],yy=[];groups[i].updateMatrixWorld(true);cams[i].updateMatrixWorld(true);for(let x of [-.078,.078])for(let y of [1.505,1.645])for(let z of [.025,.155]){let q=new THREE.Vector3(x,y,z).applyMatrix4(groups[i].matrixWorld).project(cams[i]);xx.push(wx+(q.x+1)*ww/2);yy.push((q.y+1)*h/2);}rects.push([Math.min(...xx)-8,Math.max(...xx)+8,Math.min(...yy)-8,Math.max(...yy)+8]);}
let inside=0,outside=0,changed=0,maxOutside=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,d=Math.max(Math.abs(pixels[k]-qaBaseline.pixels[k]),Math.abs(pixels[k+1]-qaBaseline.pixels[k+1]),Math.abs(pixels[k+2]-qaBaseline.pixels[k+2]));if(d>2){changed++;const r=rects[single?0:Math.min(2,Math.floor(x*3/w))];if(x>=r[0]&&x<=r[1]&&y>=r[2]&&y<=r[3])inside++;else {outside++;maxOutside=Math.max(d,maxOutside);}}}
$('qaOutput').textContent=JSON.stringify({size:[w,h],baselineBlink:qaBaseline.blink,currentBlink:blinkUniform.value,changedPixels:changed,insideEyeRegion:inside,outsideEyeRegion:outside,maxOutside,bufferResizes:resizeCount-qaBaseline.resizeCount});}
function frame(now){requestAnimationFrame(frame);if(!visible){last=0;return;}let elapsed=last?Math.min(.065,(now-last)/1000):0;last=now;if(playing)turn(angle+Math.min(.06,elapsed)*9*speed);animateMotion(elapsed);updateWalk(elapsed);updateBlink(elapsed);syncControls();U.uTime.value=frameQA?0:(now-start)/1000;const single=visualStyle==='realistic'||visualStyle==='construction';const active=visualStyle==='construction'?0:2;for(let i=single?active:0;i<(single?active+1:3);i++){let x=single?0:Math.floor(i*W/3),w=single?W:Math.floor((i+1)*W/3)-x;renderer.setViewport(x,0,w,H);renderer.setScissor(x,0,w,H);renderer.setClearColor(bg[i],1);renderer.clear(true,true,true);renderer.render(scenes[i],cams[i]);}frames++;if(frameQA&&qaAction)captureFrameQA();}requestAnimationFrame(frame);
})();

