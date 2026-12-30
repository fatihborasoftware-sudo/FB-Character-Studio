/* Local-only, dependency-free static viewer. No internet or account needed. */
const http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname,port=Number(process.argv[2]||8000);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Use an unprivileged TCP port (1024–65535)');
const mime={'.html':'text/html; charset=utf-8','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.stl':'application/octet-stream'};
http.createServer((req,res)=>{
 let rel;try{rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return;}
 if(!['GET','HEAD'].includes(req.method)||rel.split('/').some(x=>x.startsWith('.'))||rel.includes('\\')){res.writeHead(404).end();return;}
 let file=path.resolve(root,'.'+rel);if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(404).end();return;}
 try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');const st=fs.statSync(file);if(!st.isFile())throw Error('not file');res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':st.size,'X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);}catch{res.writeHead(404).end();}
}).listen(port,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+port+'/'));
