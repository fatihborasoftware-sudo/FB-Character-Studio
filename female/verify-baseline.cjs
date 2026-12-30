const fs=require('fs'),crypto=require('crypto');const dir=process.argv[2];if(!dir)throw Error('Pass previous release female directory');
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^const \w+ = /,'').replace(/;\s*$/,''));
const a=json(dir+'/review-mesh.js'),b=json('review-mesh.js'),ma=JSON.parse(fs.readFileSync(dir+'/geometry-meta.json')),mb=JSON.parse(fs.readFileSync('geometry-meta.json'));
const get=(m,k,start,end)=>Buffer.from(m[k],'base64').subarray(start,end);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
let av=0,bt=0,out={};
for(let i=0;i<4;i++){let x=ma.parts[i],y=mb.parts[i];if(x.name!==y.name||x.vertices!==y.vertices||x.triangles!==y.triangles)throw Error('Topology changed: '+x.name);let fields={};for(const[k,w,m]of [['positions',6,'v'],['normals',3,'v'],['materials',1,'v'],['indices',12,'t']]){let start=(m==='v'?av:bt)*w,end=start+(m==='v'?x.vertices:x.triangles)*w,aa=get(a,k,start,end),bb=get(b,k,start,end);if(x.name!=='briefs'&&sha(aa)!==sha(bb))throw Error('Unexpected geometry change: '+x.name+' '+k);fields[k]={before:sha(aa),after:sha(bb),unchanged:sha(aa)===sha(bb)};}out[x.name]=fields;av+=x.vertices;bt+=x.triangles;}
if(JSON.stringify(ma.landmarks)!==JSON.stringify(mb.landmarks))throw Error('Landmarks changed');
fs.writeFileSync('baseline-qa.json',JSON.stringify({sameLandmarks:true,bodyHeight:mb.bodyHeight,parts:out},null,2));console.log('PASS original body, face, eyes, top, landmarks unchanged. Briefs only refitted.');
