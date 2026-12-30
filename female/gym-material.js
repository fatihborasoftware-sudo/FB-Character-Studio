const GYM_ANATOMY_FRAGMENT = `
uniform float uGymFocus,uHairStyle;
uniform vec3 eyeL,eyeR;
uniform sampler2D hairTex;uniform float longStyle;
varying vec3 n,V,P,WP;varying float K,gymArmWeight;varying vec2 hairUV;
const float PI=3.14159265359;
float ga(float x,float w){return exp(-pow(x/w,2.));}
float angdiff(float a,float b){return atan(sin(a-b),cos(a-b));}
float between(float y,float low,float high,float feather){return smoothstep(low,low+feather,y)*(1.-smoothstep(high-feather,high,y));}
float ridge(float q){float f=fwidth(q);float a=1.-smoothstep(.55,2.7,f),b=1.-smoothstep(.55,2.7,f*1.97),c=1.-smoothstep(.55,2.7,f*.49);return .66*a*sin(q)+.18*b*sin(q*1.97+.6)+.16*c*sin(q*.49+1.9); }
struct Anatomy {float height;float coverage;float grooves;float fibers;float selected;};
// A tapered longitudinal bundle on an angular or planar anatomical chart.
// All coordinates belong to the approved rest mesh; no body vertices are moved.
void bundle(inout Anatomy A,float u,float y,float low,float high,float center,float width,float bend,float bulge,float relief,float freq,float drift,float gate,float selectedFlag,float angular){
 if(y<low-.012||y>high+.012||gate<.001)return;float t=clamp((y-low)/max(high-low,.001),0.,1.);
 float end=between(y,low,high,min(.032,(high-low)*.16));
 float taper=.15+.85*pow(max(sin(PI*t),0.),.44);
 float axis=center+bend*(t-.5)+bulge*sin(PI*t);
 float delta=angular>.5?angdiff(u,axis):u-axis;
 float d=delta/(width*taper);
 float shell=(1.-smoothstep(.80,1.07,abs(d)))*end*gate;
 float mound=pow(max(0.,1.-d*d),.64)*end*gate;
 float groove=(smoothstep(.62,.91,abs(d))*(1.-smoothstep(.91,1.14,abs(d))))*end*gate;
 // Fine longitudinal fascicles: gently drift along the anatomical centerline.
 float lean=angular>.5?0.:(center>.07?(bend>0.?-.43:.44):.10);float q=(delta+drift*sin(t*PI*1.25)+lean*(y-low))*freq;
 float broad=ridge(q*.28+.36*sin(q*.13));float fine=ridge(q);
 float micro=.62*fine+.27*broad+.10*ridge(q*1.71+.8);
 A.height+=relief*mound+.000035*micro*shell;
 A.coverage=max(A.coverage,shell);
 A.grooves=max(A.grooves,groove);
 A.fibers+=micro*shell;
 A.selected=max(A.selected,selectedFlag*pow(max(mound,0.),.72));
}
// Rectus: continuous paired vertical columns with short transverse tendinous intersections.
void rectus(inout Anatomy A,float x,float y,float low,float high,float width,float center,float gate,float selectedFlag){
 if(y<low-.012||y>high+.012||gate<.001)return;float t=clamp((y-low)/(high-low),0.,1.);
 float ax=center+.006*(t-.5)+.002*sin(t*PI);
 float cross=(x-ax)/(width*(.87+.13*sin(PI*t)));
 float curve=.0045*cos(cross*1.9)+.0025*sin(cross*3.1+low*31.);
 float warpedY=y+curve;float end=between(warpedY,low,high,.009);
 float outer=(1.-smoothstep(.78,1.03,abs(cross)))*end*gate;
 float dome=pow(max(0.,1.-cross*cross),.77)*end*gate;
 float fillet=sin(PI*t);
 float q=(x-ax+.0016*sin(t*PI))*2450.;
 float fiber=.70*ridge(q)+.24*ridge(q*.30)+.08*ridge(q*1.55);
 A.height+=.0020*dome*(.47+.53*fillet)+.000035*fiber*outer;
 A.coverage=max(A.coverage,outer);
 A.grooves=max(A.grooves,(1.-end)*between(y,low-.004,high+.004,.004)*gate*(1.-smoothstep(.75,1.05,abs(cross))));
 A.fibers+=fiber*outer;A.selected=max(A.selected,selectedFlag*pow(max(dome,0.),.70));
}
// Surface-gradient normal modification: sculpted lighting relief, no geometric body morph.
vec3 bumpNormal(vec3 base,float h){
 vec3 sx=dFdx(WP),sy=dFdy(WP);
 vec3 rx=cross(sy,base),ry=cross(base,sx);
 float det=dot(sx,rx);
 vec3 g=(rx*dFdx(h)+ry*dFdy(h))*sign(det)/(max(abs(det),1.e-8));
 float mag=length(g);g*=min(1.,.58/max(mag,.001));
 return normalize(base-g);
}
void main(){
 vec3 N=normalize(n),v=normalize(V);vec3 L=normalize(vec3(-.48,.75,.54));vec3 F=normalize(vec3(.64,.25,.68));vec3 R=normalize(vec3(.25,.43,-.86));
 float x=abs(P.x),y=P.y,z=P.z;
 float front=smoothstep(.025,.080,z),back=1.-smoothstep(-.052,.015,z);
 float arm=smoothstep(.22,.72,gymArmWeight),body=1.-arm;
 float legActive=(uGymFocus<.5||(uGymFocus>2.5&&uGymFocus<3.5))?1.:0.;
 float armActive=(uGymFocus>.5&&uGymFocus<1.5)||(uGymFocus>2.5&&uGymFocus<3.5)?1.:0.;
 float coreActive=(uGymFocus>1.5&&uGymFocus<3.5)?1.:0.;
 Anatomy A=Anatomy(0.,0.,0.,0.,0.);
 // Actual measured rest-space limb centerlines, mirrored left/right.
 float thighCenter=mix(.080,.094,smoothstep(.48,.82,y));
 float thighZ=mix(.015,.025,smoothstep(.48,.68,y));
 float th=atan((x-thighCenter)/.082,(z-thighZ)/.085);
 // Rectus femoris, vastus lateralis, vastus medialis, adductor; differing insertions.
 // Quad and medial chart: anterior origin, lower taper and patellar tendon separation.
 bundle(A,th,y,.50,.855,.06,.57,-.12,.045,.0031,118.,.022,body,legActive,1.);
 bundle(A,th,y,.49,.858,.91,.68,-.20,-.055,.0034,113.,.033,body,legActive,1.);
 bundle(A,th,y,.465,.785,-.79,.57,.26,.05,.0028,122.,-.025,body,legActive,1.);
 bundle(A,th,y,.555,.858,-1.61,.56,.31,.06,.0019,110.,.022,body,legActive*.78,1.);
 // Hamstrings (medial/lateral) and upper posterior gluteal region, garment still covers pelvis.
 bundle(A,th,y,.505,.855,2.52,.61,.22,.035,.0030,115.,.027,body,legActive,1.);
 bundle(A,th,y,.515,.855,-2.58,.57,-.17,-.045,.0028,119.,-.020,body,legActive,1.);
 bundle(A,th,y,.765,.947,2.13,.65,.30,.10,.0026,110.,.052,body,legActive*.78,1.);
 // Calf chart, medial/lateral gastroc; front tibialis and side peroneals.
 float ca=atan((x-mix(.061,.083,smoothstep(.09,.38,y)))/.050,(z+.006)/.054);
 bundle(A,ca,y,.16,.455,2.57,.75,-.12,.08,.0033,110.,.04,body,legActive,1.);
 bundle(A,ca,y,.18,.455,-2.48,.70,.24,-.07,.0031,116.,-.035,body,legActive,1.);
 bundle(A,ca,y,.085,.435,.22,.53,.16,.035,.0020,108.,.025,body,legActive*.85,1.);
 bundle(A,ca,y,.10,.398,1.28,.53,-.26,.04,.0017,101.,.032,body,legActive*.70,1.);
 bundle(A,ca,y,.12,.380,-1.36,.49,.21,-.035,.0015,105.,-.025,body,legActive*.68,1.);
 // Patella, quadriceps and Achilles tendinous transition: pale, low-relief, never red.
 float patella=ga(y-.466,.029)*ga(x-.078,.034)*front*body;
 float achilles=ga(y-.133,.075)*ga(angdiff(ca,PI),.25)*body;float lateralBand=ga(angdiff(th,1.55+.10*sin(y*8.)),.19)*between(y,.47,.88,.055)*body;
 A.height+=.0011*patella+.00055*achilles+.0007*lateralBand;
 // Arms: round surface chart with separate deltoid heads, biceps, triceps and forearm.
 float acx=mix(.198,.174,smoothstep(.93,1.33,y));
 float armTheta=atan((x-acx)/.037,(z+.005)/.048);
 bundle(A,armTheta,y,1.236,1.382,.40,.69,-.45,.17,.0032,84.,.041,arm,armActive,1.);
 bundle(A,armTheta,y,1.223,1.37,1.55,.68,.12,.12,.0035,92.,.035,arm,armActive,1.);
 bundle(A,armTheta,y,1.23,1.377,2.64,.62,.42,-.19,.0030,91.,.04,arm,armActive,1.);
 bundle(A,armTheta,y,1.095,1.266,-.34,.50,-.18,.03,.0029,102.,.020,arm,armActive,1.);
 bundle(A,armTheta,y,1.105,1.273,.35,.51,-.16,.02,.0026,98.,.02,arm,armActive,1.);
 bundle(A,armTheta,y,1.09,1.279,2.37,.67,.19,.03,.0030,100.,.03,arm,armActive,1.);
 bundle(A,armTheta,y,1.075,1.258,-2.59,.57,-.17,-.04,.0028,102.,-.04,arm,armActive,1.);
 bundle(A,armTheta,y,.911,1.103,.16,.58,.34,.045,.0019,111.,.035,arm,armActive,1.);
 bundle(A,armTheta,y,.93,1.118,1.12,.55,-.29,-.03,.0018,111.,.033,arm,armActive,1.);
 bundle(A,armTheta,y,.900,1.103,2.37,.64,.2,.025,.0017,109.,-.023,arm,armActive,1.);
 bundle(A,armTheta,y,.909,1.109,-1.83,.65,-.25,-.05,.0018,110.,.030,arm,armActive,1.);
 // Front trunk: rectus bands, diagonal oblique fascicles and serratus under garment edge.
 rectus(A,x,y,.944,1.002,.025,.029,front*body,coreActive);
 rectus(A,x,y,1.006,1.060,.029,.034,front*body,coreActive);
 rectus(A,x,y,1.063,1.117,.031,.036,front*body,coreActive);
 rectus(A,x,y,1.119,1.183,.028,.039,front*body,coreActive);
 bundle(A,x,y,.939,1.155,.100,.057,-.025,.008,.0019,1950.,.021,front*body,coreActive,0.);
 bundle(A,x,y,1.100,1.255,.112,.050,.06,.004,.0010,1800.,.021,front*body,coreActive,0.);
 // Back: erector columns, latissimus and trapezius with diagonal fiber orientations.
 bundle(A,x,y,.926,1.277,.038,.031,.012,-.003,.0020,2500.,.010,back*body,coreActive,0.);
 bundle(A,x,y,1.023,1.340,.102,.069,.075,.01,.0023,1600.,.033,back*body,coreActive,0.);
 bundle(A,x,y,1.231,1.411,.070,.070,-.045,.013,.0019,1800.,.027,back*body,coreActive,0.);
 bundle(A,x,y,1.356,1.471,.054,.028,-.035,.004,.0009,2100.,.008,body*smoothstep(-.015,.045,z),coreActive*.20,0.);
 // Fine pale fascia between groups; smooth continuous silver surface.
 float tendon=patella+achilles*.80+lateralBand*.85+ga(y-1.095,.016)*arm*.68;
 float coreHeight=A.height;
 vec3 geomN=N;
 if(K<.5)N=bumpNormal(N,coreHeight);
 float key=max(dot(N,L),0.),fill=max(dot(N,F),0.),rim=max(dot(N,R),0.),edge=pow(1.-abs(dot(N,v)),2.3);
 float soft=clamp(.39+.59*key+.18*fill+.15*rim,0.,1.24);
 float spec=pow(max(dot(N,normalize(L+v)),0.),30.);
 vec3 tone;
 if(K>2.5){
   if(longStyle>.5&&texture2D(hairTex,hairUV).a<.24)discard;
   float ang=atan(P.x,P.z-.018),flow=ang*154.+P.y*21.+3.5*sin(ang*2.+P.y*14.);
   if(uHairStyle>3.5&&P.z<-.072)flow=hairUV.x*450.+3.*sin(hairUV.x*12.+hairUV.y*7.);
   float stripe=ridge(flow);tone=vec3(.063,.059,.054)*(.60+.82*key+.20*fill)+vec3(.18)*spec+vec3(.025*stripe)+vec3(.037)*rim; if(uHairStyle>3.5&&hairUV.y>.02&&P.z<-.072)tone+=vec3(.020,.018,.016)*smoothstep(.47,1.,hairUV.y);
 }else if(K>.5&&K<1.5){
   float weave=.007*ridge(P.y*1080.+P.x*54.);
   tone=vec3(.058,.061,.065)*(.58+.70*key+.10*fill)+vec3(.030)*spec+vec3(weave);
 }else if(K>1.5){
   vec3 e=P.x<0.?eyeL:eyeR;float dist=length((P.xy-e.xy)*vec2(1.,1.04));
   float iris=(1.-smoothstep(.0054,.0068,dist))*smoothstep(e.z,e.z+.003,P.z);
   float pupil=(1.-smoothstep(.0027,.0035,dist))*iris;
   tone=mix(vec3(.88,.89,.89)*(.67+.33*key),vec3(.34,.34,.33),iris);tone=mix(tone,vec3(.050),pupil);
   tone+=vec3(.30)*ga(length(P.xy-e.xy-vec2(-.0018,.002)),.0007)*iris;
 }else{
   float face=smoothstep(1.43,1.52,y),bodyDetail=1.-face;
   float grooves=clamp(A.grooves,0.,1.),fibers=clamp(A.fibers,-.85,.85);
   vec3 pearl=vec3(.82,.825,.827);
   pearl-=vec3(.085)*A.coverage;pearl+=vec3(.090)*tendon;
   pearl+=vec3(.030)*grooves;
   // Sculpted highlights and fiber relief, unlike purely colored stripes.
   tone=pearl*soft+vec3(.135*bodyDetail+.035*face)*spec+vec3(.027)*rim-vec3(.029)*edge*bodyDetail;
   float selected=smoothstep(.09,.90,A.selected)*(1.-clamp(tendon*.60,0.,.65));
   vec3 vermilion=mix(vec3(.44,.104,.080),vec3(.80,.285,.184),key*.76+.10);
   vermilion=(vermilion*(.70+.34*fill+.08*rim))+vec3(.045)*spec;
   tone=mix(tone,vermilion,selected*.94);
   tone+=vec3(.096*fibers)*bodyDetail;
   float faceFront=smoothstep(.04,.10,z);vec3 e=P.x<0.?eyeL:eyeR;
   float brow=ga(y-e.y-.017,.002)*ga(P.x-e.x,.017),lip=ga(y-1.510,.002)*ga(P.x,.020);
   tone-=vec3(.105*brow+.075*lip)*faceFront;
 }
 gl_FragColor=vec4(clamp(tone,vec3(0.),vec3(1.)),1.);
}
`;
