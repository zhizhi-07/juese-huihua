const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const d=__dirname,read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,''));
const png=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64');
const local=n=>path.join(d,'out/sprites',n+'.png');
const before=read('before.json'),p=structuredClone(before),map=read('frame-layout.json');assert(!before.sceneAssembly,'Existing assembly must not be overwritten');
const changed=[];
for(const [name,file,w,h] of [['房屋结构 · 8×8完整拼接图集','Structure_8x8',80,96],['踢脚线 · 8×8横竖转角','Skirting_8x8',64,64]]){
 const si=p.spriteSheets.findIndex(s=>s.name===name);assert(si>=0);const sheet=p.spriteSheets[si],dataURL=png(path.join(d,'../room-structure-8x8-20261129/out/sprites',file+'.png'));
 fs.writeFileSync(path.join(d,'before-'+file+'.png'),Buffer.from(sheet.imageDataURL.split(',')[1],'base64'));
 sheet.imageDataURL=dataURL;sheet.frameWidth=w;sheet.frameHeight=h;sheet.actions[0].frames[0].width=w;sheet.actions[0].frames[0].height=h;
 const layer=p.layers.find(l=>l.sheetIndex===si&&l.frameData[`${si}_0_0`]);assert(layer);layer.frameData[`${si}_0_0`]={...layer.frameData[`${si}_0_0`],width:w,height:h,dataURL};
 changed.push({sheet:name,index:si,width:w,height:h});
}
const libName='参考房间 · 8×8逐块拼接库',si=p.spriteSheets.length;
const actions=[{name:'完整拼块图集',direction:'none',frames:[{sheetIndex:si,sourceX:0,sourceY:0,width:80,height:96,duration:0}]}];
const data={};data[`${si}_0_0`]={width:80,height:96,dataURL:png(local('ReferenceFrame_Tiles'))};
map.tiles.forEach((_,i)=>{
 const name='拼块'+String(i+1).padStart(3,'0');actions.push({name,direction:'none',frames:[{sheetIndex:si,sourceX:i%10*8,sourceY:Math.floor(i/10)*8,width:8,height:8,duration:0}]});
 data[`${si}_${i+1}_0`]={width:8,height:8,dataURL:png(path.join(d,'tiles','tile-'+String(i).padStart(3,'0')+'.png'))};
});
p.spriteSheets.push({name:libName,frameWidth:80,frameHeight:96,columns:1,rows:1,fps:8,imageDataURL:png(local('ReferenceFrame_Tiles')),actions});
p.layers.push({name:'逐块拼接库 · 原像素',sheetIndex:si,parent:null,visible:true,locked:false,opacity:1,frameData:data});
const fi=p.spriteSheets.length,combined=png(local('ReferenceRoomWithWall'));
p.spriteSheets.push({name:'参考房间 · 框架与现有墙面',frameWidth:180,frameHeight:180,columns:1,rows:1,fps:8,imageDataURL:combined,actions:[{name:'原图布局 · 180×180',direction:'none',frames:[{sheetIndex:fi,sourceX:0,sourceY:0,width:180,height:180,duration:0}]}]});
for(const [name,file]of [['现有墙面 · 原像素铺贴','ReferenceWallOnly'],['原图木框 · 含同高踢脚线','ReferenceRoomFrame']])p.layers.push({name,sheetIndex:fi,parent:null,visible:true,locked:false,opacity:1,frameData:{[`${fi}_0_0`]:{width:180,height:180,dataURL:png(local(file))}}});
const objects=map.wallCells.concat(map.cells).map(c=>({id:crypto.randomUUID(),material:libName,variant:'拼块'+String(c.tile+1).padStart(3,'0'),x:c.x*8,y:c.y*8,flip:false}));
p.sceneAssembly={version:1,width:180,height:180,objects};
const restored=structuredClone(p);restored.spriteSheets.splice(before.spriteSheets.length);restored.layers.splice(before.layers.length);delete restored.sceneAssembly;
for(const c of changed){restored.spriteSheets[c.index]=structuredClone(before.spriteSheets[c.index]);for(let i=0;i<before.layers.length;i++)if(before.layers[i].sheetIndex===c.index)restored.layers[i]=structuredClone(before.layers[i]);}
assert.deepEqual(restored,before);fs.writeFileSync(path.join(d,'restored-test-copy.json'),JSON.stringify(restored));
fs.writeFileSync(path.join(d,'candidate.json'),JSON.stringify(p));
fs.writeFileSync(path.join(d,'diff.json'),JSON.stringify({modifiedExisting:changed,unchangedExistingWall:true,addedSheets:p.spriteSheets.slice(before.spriteSheets.length).map(s=>s.name),addedLayers:p.layers.slice(before.layers.length).map(l=>l.name),addedAssemblyObjects:objects.length,wallObjects:map.wallCells.length,woodObjects:map.cells.length,restorationOnExtraCopyPassed:true},null,2));
console.log(`Candidate: ${objects.length} separate 8x8 objects; old wallpaper unchanged; 7px skirting corrected in 2 existing sheets; 2 sheets and 3 layers added; reverse test passed.`);
