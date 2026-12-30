const fs=require('fs'),p=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^const \w+ = /,'').replace(/;\s*$/,''));
const uv=Buffer.from(p('styles.js').variants.long.mesh.uvs,'base64'),alpha=fs.readFileSync('hair-alpha.bin'),mask=Buffer.alloc(uv.length/4);
for(let i=0;i<mask.length;i++){const x=Math.min(1023,Math.floor(uv.readUInt16LE(i*4)/65535*1024)),y=Math.min(1023,Math.floor((1-uv.readUInt16LE(i*4+2)/65535)*1024));mask[i]=alpha[y*1024+x]>=110?1:0}
console.log('Opaque root candidates',mask.reduce((a,b)=>a+b,0),'/',mask.length);
fs.writeFileSync('strand-root-data.js','const LONG_STRAND_ROOT_MASK = '+JSON.stringify(Array.from(mask))+';\n');
