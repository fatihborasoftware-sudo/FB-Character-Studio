const fs=require('fs'),p=require('path');
let checked=0;
for(const file of ['index.html','female/index.html','khoa/03A-Idle-V5/index.html','khoa/10-Premium-Render-V10/index.html']){
 const s=fs.readFileSync(file,'utf8');if(/<script\s+[^>]*src=/i.test(s))throw Error('external script '+file);
 for(const m of s.matchAll(/<a\b[^>]*href="([^"]+)"/gi)){const h=m[1];if(/^(https?:|mailto:|#)/i.test(h))continue;const dst=p.resolve(p.dirname(file),h.split(/[?#]/)[0]);if(!fs.existsSync(dst))throw Error('missing link '+file+' '+h);checked++;}
}
console.log('PASS '+checked+' relative links, zero external script dependencies');
