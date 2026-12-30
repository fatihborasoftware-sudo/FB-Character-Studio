  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(30,1,0.1,100);
  const body=new THREE.Group(); scene.add(body);
  const U={uTime:{value:0},uLevel:{value:0},uBuild:{value:0},uYaw:{value:0},uPitch:{value:0},uThink:{value:0},uListen:{value:0},uDrift:{value:new THREE.Vector3()},uMood:{value:0},uSleep:{value:0},uBody:{value:0},uSpread:{value:0},uTint:{value:new THREE.Vector3(0.35,0.85,1.0)},uTintAmt:{value:0},uFx:{value:0},uFxAmt:{value:0},uBubble:{value:new THREE.Vector3(2.5,0.3,0)},uVeinCol:{value:new THREE.Color(0.22,1.0,0.42)},uBeat:{value:0},uArmL:{value:new THREE.Vector2()},uArmR:{value:new THREE.Vector2()},uArmLd:{value:new THREE.Vector2()},uArmV:{value:0},uArmRd:{value:new THREE.Vector2()},uPix:{value:renderer.getPixelRatio()}};

  // ---------- the body: the "Male Full Body Ecorche" mesh (Diego Luján García, CC-BY), cropped to a bust, 64k vertices
  const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  const Y0=-1.9, Y1=1.0, PIVOT=0.1;
  const LO=[-1.13827,-1.90000,-0.47122], HI=[1.13827,1.00000,0.47122], NV=64129, NTRI=174140;
  const raw=Uint8Array.from(atob(ECO),c=>c.charCodeAt(0));
  const q=new Uint16Array(raw.buffer,0,NV*3), qn=new Int8Array(raw.buffer,NV*6,NV*3), qk=new Uint8Array(raw.buffer,NV*9,NV), qi=new Uint16Array(raw.buffer,NV*10,NTRI*3);
  const P=new Float32Array(NV*3), NRM=new Float32Array(NV*3), TEN=new Float32Array(NV);
  for(let i=0;i<NV;i++){ for(let c=0;c<3;c++){ P[i*3+c]=LO[c]+q[i*3+c]/65535*(HI[c]-LO[c]); NRM[i*3+c]=qn[i*3+c]/127; } TEN[i]=qk[i]/255; }
  const IDX=Array.from(qi);
  // front-surface lookup (for the veins) and half-width per height
  const GC=0.03, GX=Math.ceil(2.4/GC), GY=Math.ceil(3.0/GC), gridZ=new Float32Array(GX*GY).fill(-9), rowW=new Float32Array(GY);
  for(let i=0;i<NV;i++){ const gx=Math.floor((P[i*3]+1.2)/GC), gy=Math.floor((P[i*3+1]+1.9)/GC); if(gx<0||gy<0||gx>=GX||gy>=GY) continue;
    const k=gy*GX+gx; if(P[i*3+2]>gridZ[k]) gridZ[k]=P[i*3+2]; if(Math.abs(P[i*3])>rowW[gy]) rowW[gy]=Math.abs(P[i*3]); }
  function frontZ(x,y){ const gx=Math.floor((x+1.2)/GC), gy=Math.floor((y+1.9)/GC); let best=-9;
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){ const k=(gy+dy)*GX+gx+dx; if(k>=0&&k<gridZ.length&&gridZ[k]>best) best=gridZ[k]; } return best>-8?best:0; }
  const halfW=y=>{ const gy=Math.floor((y+1.9)/GC); return gy>=0&&gy<GY?rowW[gy]:0.2; };

  const bendGLSL=`
    uniform float uYaw,uPitch,uTime;
    float bw(float y){ return smoothstep(-0.12,0.32,y); }
    vec3 rotp(vec3 q,float w){ float pit=uPitch*w, yaw=uYaw*w;
      float cy=cos(pit), sy=sin(pit); q=vec3(q.x, cy*q.y-sy*q.z, sy*q.y+cy*q.z);
      float ca=cos(yaw), sa=sin(yaw); return vec3(ca*q.x+sa*q.z, q.y, -sa*q.x+ca*q.z); }
    uniform vec2 uArmL,uArmR,uArmLd,uArmRd; uniform float uArmV;
    float aw(vec3 p,float side){ return smoothstep(0.50,0.66,p.x*side)*smoothstep(0.22,-0.12,p.y); }
    vec3 armL(vec3 p,float lag){ float side=p.x<0.0?-1.0:1.0; vec2 A=mix(side<0.0?uArmL:uArmR, side<0.0?uArmLd:uArmRd, lag); float w=aw(p,side); if(w<0.001||(abs(A.x)+abs(A.y))<0.0005) return p;
      vec3 piv=vec3(side*0.46,-0.30,0.0); vec3 q=p-piv;
      float phi=A.x*w, cz=cos(phi), sz=sin(phi); q=vec3(cz*q.x-sz*q.y, sz*q.x+cz*q.y, q.z);
      float th=A.y*w, cx=cos(th), sx=sin(th); q=vec3(q.x, cx*q.y-sx*q.z, sx*q.y+cx*q.z);
      return q+piv; }
    vec3 arm(vec3 p){ return armL(p,0.0); }
    vec3 bendL(vec3 p,float lag){ p=armL(p,lag); float w=bw(p.y); return rotp(p-vec3(0.,${PIVOT},0.),w)+vec3(0.,${PIVOT},0.); }
    vec3 bend(vec3 p){ return bendL(p,0.0); }
    vec3 bendN(vec3 n,float y){ return rotp(n,bw(y)); }
    float coreW(vec3 p,float nz){ vec3 cd=(p-vec3(0.0,0.58,0.30))*vec3(1.0,0.9,1.4); return exp(-dot(cd,cd)/(2.0*0.30*0.30))*smoothstep(-0.2,0.1,nz); }
    float wave(vec3 p,float cw){ return cw*(0.012*sin(p.x*22.0+uTime*1.6+p.y*4.0)); }`;

  // the surface: lit red muscle + pale tendon, contour rings, cyan edge glow, warm core in the head, translucent
  const bodyMat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:true,extensions:{derivatives:true},
    vertexShader:bendGLSL+`attribute float aTen; varying vec3 vP,vN,vV; varying float vY,vT;
      void main(){ vec3 p=bend(position); vY=position.y; vP=position; vT=aTen; vN=normalize(mat3(modelMatrix)*bendN(normal,position.y));
        vec4 wp=modelMatrix*vec4(p,1.0); vV=normalize(cameraPosition-wp.xyz); gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader:`uniform float uTime,uLevel,uBuild,uThink,uMood; varying vec3 vP,vN,vV; varying float vY,vT;
      float hsh(float n){ return fract(sin(n)*43758.5453); }
      void main(){
        vec3 CY=mix(vec3(0.30,0.80,1.0),vec3(1.0,0.10,0.06),uMood), OR=mix(vec3(1.0,0.5,0.1),vec3(1.0,0.16,0.04),uMood);
        float flick=mix(1.0,0.5+0.9*hsh(floor(uTime*28.0)),uMood);
        float lim=mix(${Y0.toFixed(3)}-0.05,${Y1.toFixed(3)}+0.1,uBuild); if(vY>lim) discard;
        vec3 n=normalize(vN); vec3 V=normalize(vV); float fr=pow(1.0-abs(dot(n,V)),2.2);
        float diff=max(0.,dot(n,normalize(vec3(0.45,0.7,0.65))))+0.35*max(0.,dot(n,normalize(vec3(-0.7,-0.2,0.6))));
        float spec=pow(max(0.,dot(reflect(-normalize(vec3(0.45,0.7,0.65)),n),V)),24.0);
        vec3 flesh=mix(mix(vec3(0.55,0.07,0.04),vec3(0.80,0.74,0.66),vT),vec3(0.35,0.02,0.02),uMood*0.6);
        float cw=coreW(vP,n.z);
        float yy=vY; float F=46.0; float d=abs(fract(yy*F)-0.5); float aa=fwidth(yy*F)*1.3;
        float line=1.0-smoothstep(0.10-aa,0.10+aa,d);
        float pulse=(0.8+0.2*sin(uTime*3.0)+uLevel*1.1+uThink*(0.3+0.3*sin(uTime*9.0)))*flick;
        vec3 col=flesh*(0.10+0.95*diff)+vec3(0.9,0.8,0.7)*spec*0.35;
        col+=CY*line*(0.06+0.5*fr);                 // hologram contour rings
        col+=CY*fr*0.45;                            // cyan edge glow
        col+=OR*cw*(0.3+line*1.2)*pulse*0.6;        // warm glow inside the head
        float fade=smoothstep(${Y0.toFixed(3)},${Y0.toFixed(3)}+0.6,vY);
        gl_FragColor=vec4(col*fade, 0.9*fade); }`});
  const bodyGeo=new THREE.BufferGeometry();
  bodyGeo.setAttribute('position',new THREE.BufferAttribute(P,3)); bodyGeo.setAttribute('normal',new THREE.BufferAttribute(NRM,3)); bodyGeo.setAttribute('aTen',new THREE.BufferAttribute(TEN,1)); bodyGeo.setIndex(IDX);
  // surface mesh kept out on purpose: the particle figure is the look Fatih chose

  // ---------- the particle body: points along the rings + a loose cloud around the crown; they fly in from a swirl
  const BP=[], BN=[], BS=[], BK=[], BSTART=[];
  const swirl=(seed)=>{ const ang=-Math.PI/2+seed*3.6, r=2.3+(Math.random()-0.5)*0.9; return [0.4+r*Math.cos(ang)+(Math.random()-0.5)*0.4, -0.2+r*Math.sin(ang)*0.95+(Math.random()-0.5)*0.4, 0.6+(Math.random()-0.5)*1.5]; };
  for(let i=0;i<NV;i++){ if(Math.random()<(LITE?0.75:0.35)) continue; BP.push(P[i*3],P[i*3+1],P[i*3+2]); BN.push(NRM[i*3],NRM[i*3+1],NRM[i*3+2]); BS.push(Math.random()); BK.push(0); BSTART.push(...swirl(Math.random())); }
  for(let i=0;i<NV;i++){ const y=P[i*3+1]; if(y<0.3||Math.random()<(LITE?0.95:0.8)) continue; const off=0.03+Math.pow(Math.random(),1.6)*0.35*(0.4+0.6*Math.max(0,NRM[i*3+1]));
    BP.push(P[i*3]+NRM[i*3]*off,y+NRM[i*3+1]*off,P[i*3+2]+NRM[i*3+2]*off); BN.push(NRM[i*3],NRM[i*3+1],NRM[i*3+2]); BS.push(Math.random()); BK.push(1); BSTART.push(...swirl(Math.random())); }
  for(let i=0;i<NV;i++){ const x=P[i*3], y=P[i*3+1]; if(Math.abs(x)<0.55||y>0.0||Math.random()<(LITE?0.95:0.72)) continue; const off=0.02+Math.pow(Math.random(),1.5)*0.30;
    BP.push(x+NRM[i*3]*off,y+NRM[i*3+1]*off,P[i*3+2]+NRM[i*3+2]*off); BN.push(NRM[i*3],NRM[i*3+1],NRM[i*3+2]); BS.push(Math.random()); BK.push(2); BSTART.push(...swirl(Math.random())); }
  const NB=BS.length;
  const partMat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:bendGLSL+`uniform float uBuild,uLevel,uThink,uPix,uMood,uSleep,uBody,uSpread,uTintAmt,uFx,uFxAmt; uniform vec3 uDrift,uBubble,uTint; attribute vec3 aStart; attribute float aSeed,aKind; varying vec3 vC; varying float vA;
      void main(){
        float cw=coreW(position,normal.z);
        vec3 pb=position; pb.y+=wave(position,cw);
        if(aKind>0.5&&aKind<1.5){ pb+=normal*0.03*sin(uTime*0.7+aSeed*40.0); pb.y+=0.02*sin(uTime*0.5+aSeed*17.0); pb-=uDrift*(0.3+0.9*aSeed); }
        if(aKind>1.5){ pb+=normal*(0.04*sin(uTime*0.9+aSeed*50.0)); pb.y+=0.03*sin(uTime*0.6+aSeed*23.0); pb.x+=0.02*cos(uTime*0.8+aSeed*31.0); }
        if(uFxAmt>0.0){ float hh=clamp((position.y+1.6)/2.6,0.,1.); if(uFx<1.5){ pb.y+=uFxAmt*0.05*sin(uTime*4.0+aSeed*60.0)*hh; pb.x+=uFxAmt*0.03*sin(uTime*3.0+aSeed*40.0); } else if(uFx<2.5){ pb.y-=uFxAmt*(1.0-hh)*(0.25+0.35*fract(aSeed*7.3)); pb.x+=uFxAmt*(1.0-hh)*(fract(aSeed*3.1)-0.5)*0.3; } else if(uFx<3.5){ pb+=normal*uFxAmt*0.02*sin(uTime*12.0+aSeed*90.0); } }
        vec3 p=aKind>1.5?bendL(pb,0.2+0.8*aSeed):bend(pb); if(aKind>1.5&&uArmV>0.001){ float sd=pb.x<0.0?-1.0:1.0; float w=aw(pb,sd); if(w>0.001){ vec3 dir=normalize(p-vec3(sd*0.46,-0.30,0.0)); float st=uArmV*w*(0.3+3.4*aSeed); p+=dir*st+vec3(sin(uTime*1.4+aSeed*31.0),cos(uTime*1.1+aSeed*17.0),sin(uTime*0.9+aSeed*23.0))*0.09*st; } } /* the glitter trails the arm, each speck with its own lag */ vec3 n=normalize(bendN(normal,position.y));
        // assembly: each particle flies in from the swirl on its own schedule
        float e=smoothstep(aSeed*0.55,aSeed*0.55+0.45,uBody); e=e*e*(3.0-2.0*e);
        vec3 s=aStart; s.y+=sin(uTime*2.0+aSeed*30.0)*0.05*(1.0-e);
        vec3 fly=mix(s,p,e); fly.x+=sin(e*3.1416)*(0.6*(aSeed-0.5)); fly.z+=sin(e*3.1416)*0.8;
        // glitter mode: each speck has its own resting spot spread over the window and drifts slowly around it
        float es=smoothstep(aSeed*0.6,aSeed*0.6+0.4,uSleep); es=es*es*(3.0-2.0*es);
        if(es>0.0){ vec3 rnd=vec3(fract(sin(aSeed*127.1+311.7)*43758.5453),fract(sin(aSeed*269.5+183.3)*43758.5453),fract(sin(aSeed*419.2+371.9)*43758.5453)); float role=fract(sin(aSeed*91.3+7.7)*43758.5453);
          vec3 gc=p+(rnd-0.5)*0.9+vec3(sin(uTime*0.5+aSeed*40.0),cos(uTime*0.4+aSeed*27.0),sin(uTime*0.45+aSeed*19.0))*0.12; /* stage 1: loose glitter body */
          vec3 ge; if(role<0.12){ ge=vec3((rnd.x-0.5)*6.6, 1.35-mod(uTime*(0.22+0.3*rnd.y)+rnd.x*13.0,3.7), (rnd.z-0.5)*0.6); } /* rain through the dashboard */
          else { float W=3.75,H=1.78; float t=fract(rnd.x+uTime*0.012*(rnd.y-0.5)); float per=4.0*(W+H); float d=t*per; vec2 q;
            if(d<2.0*W) q=vec2(-W+d,H); else if(d<2.0*W+2.0*H) q=vec2(W,H-(d-2.0*W)); else if(d<4.0*W+2.0*H) q=vec2(W-(d-2.0*W-2.0*H),-H); else q=vec2(-W,-H+(d-4.0*W-2.0*H));
            q*=1.0+(rnd.z-0.5)*0.11; ge=vec3(q.x, q.y-0.45, (fract(rnd.z*7.0)-0.5)*0.8)+vec3(sin(uTime*0.3+aSeed*40.0),cos(uTime*0.25+aSeed*27.0),0.0)*0.06; } /* the frame around the dashboard */
          float es2=smoothstep(rnd.y*0.5,rnd.y*0.5+0.5,uSpread); es2=es2*es2*(3.0-2.0*es2);
          fly=mix(fly,gc,es); fly=mix(fly,ge,es*es2); }
        vec4 wp=modelMatrix*vec4(fly,1.0); vec3 V=normalize(cameraPosition-wp.xyz);
        float fr=pow(1.0-abs(dot(mat3(modelMatrix)*n,V)),1.8);
        float tw=0.6+0.4*sin(uTime*(2.0+aSeed*3.0)+aSeed*50.0);
        float pulse=0.85+0.15*sin(uTime*3.0)+uLevel*1.0+uThink*0.4*sin(uTime*9.0+aSeed*6.0);
        vec3 CY=mix(vec3(0.35,0.85,1.0),vec3(1.0,0.12,0.08),uMood), OR=mix(vec3(1.0,0.55,0.12),vec3(1.0,0.2,0.05),uMood); CY=mix(CY,uTint,uTintAmt); OR=mix(OR,uTint*vec3(1.0,0.85,0.7)+vec3(0.15,0.05,0.0),uTintAmt*0.6);
        pulse*=mix(1.0,0.5+0.9*fract(sin(floor(uTime*28.0))*43758.5),uMood);
        float a; vec3 c;
        if(aKind>1.5){ float armAmt=max(abs(uArmL.x)+abs(uArmL.y),abs(uArmR.x)+abs(uArmR.y)); a=(0.05+0.35*tw)*(0.3+0.7*(1.0-aSeed))*(0.35+0.65*clamp(armAmt*2.0,0.,1.))*(1.0+uArmV*3.5); c=mix(mix(CY,vec3(0.85,0.95,1.0),tw),vec3(0.95,0.99,1.0),uArmV*0.8); }
        else if(aKind>0.5){ a=(0.08+0.2*tw)*(0.4+0.6*(1.0-aSeed)); c=CY; }
        else { a=(0.06+1.1*fr)*(0.6+0.4*tw) + cw*(0.3+0.3*tw)*pulse; c=mix(CY,OR,clamp(cw*1.5,0.,1.)); }
        a*=mix(1.4,1.0,e)*mix(1.0,0.5,smoothstep(0.2,0.4,position.y)); if(uFx>3.5){ float band=smoothstep(0.14,0.0,abs(fract(uTime*0.22)*3.6-1.9-position.y)); a+=band*uFxAmt*1.4; c=mix(c,vec3(0.6,0.85,1.0),band*uFxAmt); } if(uFx<1.5) a*=1.0+uFxAmt*0.35; a=mix(a,(0.25+0.5*tw)*(0.5+0.5*fract(aSeed*4.7)),es); c=mix(c,mix(CY,vec3(0.9,0.97,1.0),tw*0.6),es);   // the head is denser, so calmer                       // brighter while flying
        c=mix(c*1.6+vec3(0.2),c,e);
        vA=a*smoothstep(${Y0.toFixed(3)},${Y0.toFixed(3)}+0.6,position.y); vC=c;
        vec4 mv=viewMatrix*wp;
        gl_PointSize=(1.7+2.4*fr+(aKind>0.5?0.8*aSeed:0.0)+(aKind>1.5?0.9*aSeed+1.6*uArmV*aSeed:0.0)+0.8*(1.0-e)+1.4*es)*uPix*(5.0/-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; float s=smoothstep(.5,.12,d); gl_FragColor=vec4(vC*s*1.5*vA, s*vA); }`});
  const partGeo=new THREE.BufferGeometry();
  partGeo.setAttribute('position',new THREE.Float32BufferAttribute(BP,3)); partGeo.setAttribute('normal',new THREE.Float32BufferAttribute(BN,3));
  partGeo.setAttribute('aStart',new THREE.Float32BufferAttribute(BSTART,3)); partGeo.setAttribute('aSeed',new THREE.Float32BufferAttribute(BS,1)); partGeo.setAttribute('aKind',new THREE.Float32BufferAttribute(BK,1));
  const bodyPts=new THREE.Points(partGeo,partMat); body.add(bodyPts);

  // warm energy vessels: glowing tubes from the throat down into the chest
  const veinMat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:bendGLSL+`attribute float aD; varying float vY,vD; varying vec2 vUv;
      void main(){ vec3 p=bend(position); vUv=uv; vY=position.y; vD=aD; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader:`uniform float uTime,uLevel,uBuild,uMood,uBeat; uniform vec3 uVeinCol; varying float vY,vD; varying vec2 vUv;
      void main(){ float lim=mix(${Y0.toFixed(3)}-0.05,${Y1.toFixed(3)}+0.1,uBuild); if(vY>lim) discard;
        // a packet of light leaves the heart on every beat and runs down the vessel (later branches a little later)
        float d=fract(vUv.x - uBeat + vD*0.12 + 0.05); float pk=exp(-pow(d/0.16,2.0)) + 0.5*exp(-pow((d-0.25)/0.10,2.0));
        float a=(0.03 + 0.9*pk)*(0.8+uLevel*1.2)*smoothstep(${Y0.toFixed(3)},${Y0.toFixed(3)}+0.6,vY)*smoothstep(0.0,0.08,vUv.x)*(1.0-vD*0.15);
        vec3 col=mix(uVeinCol,vec3(1.0,0.1,0.05),uMood);
        gl_FragColor=vec4(col*(0.6+1.4*pk)*a, a); }`});
  const veinGeos=[];
  function tube(pts,r,d){ const v=pts.map(([x,y])=>new THREE.Vector3(x,y,frontZ(x,y)+0.012));
    const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v),Math.max(8,pts.length*4),r,4,false);
    g.setAttribute('aD',new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(d),1)); veinGeos.push(g); }
  // grow: from a point, walk in a direction along the front of the body, branching as it goes
  function grow(x,y,ang,len,depth,r){ const pts=[[x,y]]; let a=ang;
    for(let k=0;k<len;k++){ a+=(Math.random()-0.5)*0.32; a=a*0.85+(-Math.PI/2)*0.15*(depth>0?0.4:1);   // drift downward
      const st=0.09; x+=Math.cos(a)*st; y+=Math.sin(a)*st; if(y<Y0+0.15||Math.abs(x)>halfW(y)*0.92) break; pts.push([x,y]);
      if(depth<3&&k>1&&Math.random()<0.26) grow(x,y,a+(Math.random()<0.5?-1:1)*(0.5+Math.random()*0.8),Math.round(len*0.6),depth+1,r*0.65); }
    if(pts.length>2) tube(pts,r,depth); }
  grow(0,0.02,-Math.PI/2,22,0,0.0032);
  grow(-0.05,-0.05,-Math.PI/2-0.9,12,1,0.0022); grow(0.05,-0.05,-Math.PI/2+0.9,12,1,0.0022);
  grow(-0.05,-0.35,-Math.PI/2-0.5,16,1,0.0022); grow(0.05,-0.35,-Math.PI/2+0.5,16,1,0.0022);
  grow(-0.1,-0.6,-Math.PI/2-1.3,14,1,0.002); grow(0.1,-0.6,-Math.PI/2+1.3,14,1,0.002);
  grow(-0.5,-0.55,-Math.PI/2-0.3,14,1,0.0018); grow(0.5,-0.55,-Math.PI/2+0.3,14,1,0.0018);   // shoulders
  grow(-0.85,-0.9,-Math.PI/2,12,2,0.0015); grow(0.85,-0.9,-Math.PI/2,12,2,0.0015);           // upper arms
  grow(-0.12,0.18,-Math.PI/2-0.2,6,2,0.0015); grow(0.12,0.18,-Math.PI/2+0.2,6,2,0.0015);
  for(const g of veinGeos) body.add(new THREE.Mesh(g,veinMat));

  // glow sprites
  const gc=document.createElement('canvas');gc.width=gc.height=256;const gx=gc.getContext('2d');
  const gr=gx.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.2,'rgba(255,255,255,.5)');gr.addColorStop(.55,'rgba(255,255,255,.1)');gr.addColorStop(1,'rgba(255,255,255,0)');gx.fillStyle=gr;gx.fillRect(0,0,256,256);
  const glowTex=new THREE.CanvasTexture(gc);
  const sprite=(color,op)=>new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,opacity:op}));
  const core=sprite(0xff7a10,.4); core.scale.set(0.9,0.8,1); body.add(core);
  const coreHot=sprite(0xffd080,.5); coreHot.scale.set(0.3,0.25,1); body.add(coreHot);
  const eyeL=sprite(0xfff0e8,0), eyeR=sprite(0xfff0e8,0); eyeL.scale.set(0.11,0.08,1); eyeR.scale.set(0.11,0.08,1); body.add(eyeL,eyeR);
