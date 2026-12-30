const fs=require('fs'),path=require('path'),root=__dirname;
for(const stage of ['03A-Idle-V5','10-Premium-Render-V10']){
 const dir=path.join(root,'khoa',stage);
 const h=fs.readFileSync(path.join(dir,'template.html'),'utf8').replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>{
  const input=path.resolve(dir,src);if(!input.startsWith(path.join(root,'khoa')+path.sep))throw Error('outside source tree');const js=fs.readFileSync(input,'utf8');if(/<\/script/i.test(js))throw Error('script terminator in source');return '<script>\n'+js+'\n</script>';
 });fs.writeFileSync(path.join(dir,'index.html'),h);
}
const dir=path.join(root,'female');require('child_process').execFileSync(process.execPath,['build-strand-roots.cjs'],{cwd:dir,stdio:'inherit'});let t=fs.readFileSync(path.join(dir,'template.html'),'utf8');
for(const [k,file] of [['THREE','three.min.js'],['MESH','review-mesh.js'],['LANDMARK','landmarks.js'],['DATA','particles.js'],['HAIR_TEXTURE','hair-texture.js'],['STYLES','styles.js'],['MOTION','motion-data.js'],['WALK_DATA','walk-data.js'],['WALK_ENGINE','walk-engine.js'],['STAIR','stair-engine.js'],['BLINK','blink-data.js'],['HAND','hand-data.js'],['HAIR_MOTION','hair-motion-data.js'],['STRAND_ROOT','strand-root-data.js'],['GYM_MATERIAL','gym-material.js'],['APP','viewer.js']]){
 const marker='/* '+k+'_INLINE */';if(!t.includes(marker))throw Error('missing marker '+k);const js=fs.readFileSync(path.join(dir,file),'utf8');if(/<\/script/i.test(js))throw Error('script terminator');t=t.replace(marker,()=>js);
}fs.writeFileSync(path.join(dir,'index.html'),t);
console.log('Built three standalone offline HTML demos.');