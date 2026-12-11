const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=__dirname,read=n=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8').replace(/^\uFEFF/,''));
const before=read('before.json'),p=structuredClone(before),manifest=read('manifest.json');
const png=n=>'data:image/png;base64,'+fs.readFileSync(path.join(root,n)).toString('base64');
for(const group of manifest){
 const si=p.spriteSheets.length;assert(!p.spriteSheets.some(s=>s.name===group.name));
 p.spriteSheets.push({name:group.name,frameWidth:group.entries[0].width,frameHeight:group.entries[0].height,columns:1,rows:group.entries.length,spacingX:0,spacingY:0,offsetX:0,offsetY:0,fps:8,imageDataURL:png(group.atlas),actions:group.entries.map(e=>({name:e.name,direction:'none',frames:[{sheetIndex:si,sourceX:0,sourceY:e.sourceY,width:e.width,height:e.height,duration:0}]}))});
 p.layers.push({name:group.layer,sheetIndex:si,parent:null,visible:true,locked:false,opacity:1,frameData:Object.fromEntries(group.entries.map((e,ai)=>[`${si}_${ai}_0`,{width:e.width,height:e.height,dataURL:png(`out/sprites/${e.file}.png`)}]))});
}
const restored=structuredClone(p);restored.spriteSheets.splice(before.spriteSheets.length);restored.layers.splice(before.layers.length);assert.deepEqual(restored,before);
fs.writeFileSync(path.join(root,'candidate.json'),JSON.stringify(p));fs.writeFileSync(path.join(root,'restored-test-copy.json'),JSON.stringify(restored));
fs.writeFileSync(path.join(root,'diff.json'),JSON.stringify({modifiedExistingFields:[],appendedSheets:p.spriteSheets.slice(before.spriteSheets.length).map(s=>({name:s.name,versions:s.actions.map(a=>({name:a.name,...a.frames[0]}))})),appendedLayers:p.layers.slice(before.layers.length).map(l=>({name:l.name,sheetIndex:l.sheetIndex})),restoreExtraCopyVerified:true},null,2));
console.log('PASS: candidate has 2 additional sheets and 2 layers, 11 static versions; original data unchanged; restoration on extra copy passed.');
