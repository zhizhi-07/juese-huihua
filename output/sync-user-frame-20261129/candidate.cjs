const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),d=__dirname;
const read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,''));
const png=n=>'data:image/png;base64,'+fs.readFileSync(path.join(d,n)).toString('base64');
const before=read('before.json'),p=structuredClone(before),map=read('frame-layout.json');
const changed=[];
for(const [si,file,w,h]of [[2,'HouseStructure_Complete.png',80,96],[3,'HouseStructure.png',80,96],[4,'Skirting_FromUser.png',32,48]]){
 const sheet=p.spriteSheets[si],layer=p.layers.find(l=>l.sheetIndex===si&&l.frameData[`${si}_0_0`]);assert(layer);
 const dataURL=png(file);sheet.imageDataURL=dataURL;sheet.frameWidth=w;sheet.frameHeight=h;sheet.actions[0].frames[0].width=w;sheet.actions[0].frames[0].height=h;
 layer.frameData[`${si}_0_0`]={...layer.frameData[`${si}_0_0`],width:w,height:h,dataURL};changed.push({sheet:si,name:sheet.name,width:w,height:h});
}
const si=5,sheet=p.spriteSheets[si],layer=p.layers.find(l=>l.sheetIndex===si),atlas=png('out/sprites/UserFrame_Tiles.png');
const actions=[structuredClone(sheet.actions[0])];const frameData={};sheet.imageDataURL=atlas;
frameData[`${si}_0_0`]={width:80,height:96,dataURL:atlas};
map.tiles.forEach((_,i)=>{
 const action=structuredClone(sheet.actions[i+1]||{direction:'none',frames:[{sheetIndex:si,sourceX:0,sourceY:0,width:8,height:8,duration:0}]});
 action.name='拼块'+String(i+1).padStart(3,'0');Object.assign(action.frames[0],{sheetIndex:si,sourceX:i%10*8,sourceY:Math.floor(i/10)*8,width:8,height:8});actions.push(action);
 frameData[`${si}_${i+1}_0`]={width:8,height:8,dataURL:png('out/sprites/tile_'+String(i).padStart(3,'0')+'.png')};
});
sheet.actions=actions;layer.frameData=frameData;
p.spriteSheets[6].imageDataURL=png('out/sprites/UserRoomComposite.png');
const placements=map.wallCells.concat(map.cells),oldObjects=before.sceneAssembly.objects;assert.equal(oldObjects.length,placements.length);
p.sceneAssembly.objects=placements.map((c,i)=>{
 const old=oldObjects[i];assert.equal(old.material,sheet.name);assert.equal(old.x,c.x*8,'Moved scene objects require merge');assert.equal(old.y,c.y*8,'Moved scene objects require merge');
 return {...old,variant:'拼块'+String(c.tile+1).padStart(3,'0')};
});
p.currentSheetIndex=3;p.currentActionIndex=0;p.currentFrameIndex=0;p.currentLayerIndex=p.layers.findIndex(l=>l.sheetIndex===3);
assert.deepEqual(p.layers[11],before.layers[11]);assert.deepEqual(p.layers[10],before.layers[10]);
const restored=structuredClone(p);for(const i of [2,3,4,5,6])restored.spriteSheets[i]=structuredClone(before.spriteSheets[i]);
for(let i=0;i<before.layers.length;i++)if([2,3,4,5].includes(before.layers[i].sheetIndex))restored.layers[i]=structuredClone(before.layers[i]);restored.sceneAssembly=structuredClone(before.sceneAssembly);
for(const k of ['currentSheetIndex','currentActionIndex','currentFrameIndex','currentLayerIndex'])restored[k]=before[k];assert.deepEqual(restored,before);
fs.writeFileSync(path.join(d,'candidate.json'),JSON.stringify(p));fs.writeFileSync(path.join(d,'restored-test-copy.json'),JSON.stringify(restored));
fs.writeFileSync(path.join(d,'diff.json'),JSON.stringify({modifiedHouseSheets:changed,retiledLibrarySheet:5,updatedCompositeFallbackSheet:6,assemblyObjects:placements.length,preservedObjectIdsAndPositions:true,woodAndWallLayerBytesUnchanged:true,restorationExtraCopyPassed:true},null,2));
console.log('PASS candidate: house template populated, library/scene synchronized; manual wood and wall layers byte-for-byte unchanged; reverse-copy test passed.');
