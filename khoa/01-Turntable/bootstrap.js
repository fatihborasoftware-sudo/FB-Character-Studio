/* Renderer initialization. The original model and shaders are loaded separately. */
const $=id=>document.getElementById(id);
let LITE=matchMedia('(max-width:700px)').matches;
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
renderer.setClearColor(0x000000,1);
renderer.autoClear=false;
$('stage').appendChild(renderer.domElement);
