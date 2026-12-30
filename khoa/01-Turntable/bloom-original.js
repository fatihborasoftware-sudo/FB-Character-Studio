  // ---------- post-processing: bloom (5 blurred mip levels) + filmic tone mapping + vignette
  const post={}; const quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1), quadScene=new THREE.Scene();
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null); quadScene.add(quad);
  const vs=`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`;
  const brightMat=new THREE.ShaderMaterial({uniforms:{tex:{value:null}},vertexShader:vs,fragmentShader:`uniform sampler2D tex; varying vec2 vUv;
    void main(){ vec3 c=texture2D(tex,vUv).rgb; float l=dot(c,vec3(0.3,0.5,0.2)); gl_FragColor=vec4(c*smoothstep(0.08,0.45,l),1.0); }`});
  const blurMat=new THREE.ShaderMaterial({uniforms:{tex:{value:null},dir:{value:new THREE.Vector2()}},vertexShader:vs,fragmentShader:`uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 s=texture2D(tex,vUv).rgb*0.227; float w[4]; w[0]=0.194;w[1]=0.121;w[2]=0.054;w[3]=0.016;
      for(int i=1;i<5;i++){ vec2 o=dir*float(i)*1.5; s+=(texture2D(tex,vUv+o).rgb+texture2D(tex,vUv-o).rgb)*w[i-1]; } gl_FragColor=vec4(s,1.0); }`});
  const compMat=new THREE.ShaderMaterial({uniforms:{tex:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},b3:{value:null},b4:{value:null},uTime:U.uTime,uMood:U.uMood},vertexShader:vs,fragmentShader:`
    uniform sampler2D tex,b0,b1,b2,b3,b4; uniform float uTime,uMood; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
    float hash(float n){ return fract(sin(n)*43758.5453); }
    void main(){
      // glitch: now and then a few horizontal slices slip sideways
      float gt=floor(uTime*7.0); float gOn=step(0.55,hash(gt))*step(0.5,uMood);
      float row=floor(vUv.y*36.0); float slip=gOn*step(0.72,hash(row+gt*3.1))*(hash(row*2.7+gt)-0.5)*0.03*(1.0+3.0*uMood);
      float tear=uMood*step(0.9,hash(gt+7.0))*step(0.5,hash(floor(vUv.y*9.0)+gt))*0.08;
      slip+=tear;
      vec2 uv=vUv+vec2(slip,0.0);
      vec2 ca=vec2(gOn*0.003,0.0);            // colour fringe, stronger at the edges
      vec3 c=vec3(texture2D(tex,uv+ca).r,texture2D(tex,uv).g,texture2D(tex,uv-ca).b);
      vec3 bloom=texture2D(b0,vUv).rgb*0.5+texture2D(b1,vUv).rgb*0.6+texture2D(b2,vUv).rgb*0.7+texture2D(b3,vUv).rgb*0.8+texture2D(b4,vUv).rgb*0.9;
      vec2 q=vUv-0.5; float vig=1.0-dot(q,q)*(1.2+1.4*uMood);
      vec3 bg=vec3(0.0,0.015,0.035)*smoothstep(1.0,0.0,length(q*vec2(1.3,1.0))*1.6);
      vec3 col=bg+(c+bloom*1.4)*vig;
      float scan=1.0;                    // fine interlace lines
      float band=0.0;   // rolling band
      float flick=1.0;
      col=col*scan*flick+col*band;
            col=mix(col,col*vec3(1.25,0.55,0.5)+vec3(0.03,0.0,0.0)*vig,uMood);   // blood cast
      /* negative flash removed */
      col*=mix(1.0,0.7+0.3*hash(floor(uTime*13.0)),uMood);   // strobe
      float grain=(fract(sin(dot(vUv*vec2(1237.0,977.0)+uTime,vec2(12.9898,78.233)))*43758.5453)-0.5)*0.015;
      gl_FragColor=vec4(aces(col*1.2)+grain,1.0); }`});
  function makeTargets(w,h){
    const opts={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:THREE.HalfFloatType,depthBuffer:true};
    post.rt=renderer.capabilities.isWebGL2?new THREE.WebGLMultisampleRenderTarget(w,h,opts):new THREE.WebGLRenderTarget(w,h,opts);
    if(post.rt.samples!==undefined) post.rt.samples=4;
    post.mips=[]; for(let i=0;i<5;i++){ const s=Math.pow(2,i+1), mw=Math.max(2,Math.floor(w/s)), mh=Math.max(2,Math.floor(h/s));
      post.mips.push({a:new THREE.WebGLRenderTarget(mw,mh,{...opts,depthBuffer:false}),b:new THREE.WebGLRenderTarget(mw,mh,{...opts,depthBuffer:false}),w:mw,h:mh}); }
  }
  function pass(mat,target){ quad.material=mat; renderer.setRenderTarget(target); renderer.clear(); renderer.render(quadScene,quadCam); }
  function composite(){
    renderer.setRenderTarget(post.rt); renderer.clear(); renderer.render(scene,camera);
    let src=post.rt.texture;
    for(let i=0;i<5;i++){ const m=post.mips[i];
      if(i===0){ brightMat.uniforms.tex.value=src; pass(brightMat,m.a); } else { blurMat.uniforms.tex.value=src; blurMat.uniforms.dir.value.set(0,0); pass(blurMat,m.a); }
      blurMat.uniforms.tex.value=m.a.texture; blurMat.uniforms.dir.value.set(1/m.w,0); pass(blurMat,m.b);
      blurMat.uniforms.tex.value=m.b.texture; blurMat.uniforms.dir.value.set(0,1/m.h); pass(blurMat,m.a);
      src=m.a.texture; }
    compMat.uniforms.tex.value=post.rt.texture; for(let i=0;i<5;i++) compMat.uniforms['b'+i].value=post.mips[i].a.texture;
    pass(compMat,null);
  }

