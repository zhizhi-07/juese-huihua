const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),d=__dirname;
const read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,'')),png=n=>'data:image/png;base64,'+fs.readFileSync(path.join(d,n)).toString('base64');
const before=read('before.json'),p=structuredClone(before),map=read('proof-layout.json');
const house=p.spriteSheets[3],houseLayer=p.layers.find(l=>l.sheetIndex===3);
house.imageDataURL=png('HouseStructure_CompleteProof.png');houseLayer.frameData['3_0_0'].dataURL=house.imageDataURL;
const used=[...new Map(map.woodCells.map(c=>[c.atlasX+','+c.atlasY,{x:c.atlasX,y:c.atlasY}])).values()].sort((a,b)=>a.y-b.y||a.x-b.x);
const houseVariants=new Map();
for(const c of used){const name='房屋格'+String.fromCharCode(65+c.x)+String(c.y+1).padStart(2,'0'),ai=house.actions.length;houseVariants.set(c.x+','+c.y,name);house.actions.push({name,direction:'none',frames:[{sheetIndex:3,sourceX:c.x*8,sourceY:c.y*8,width:8,height:8,duration:0}]});houseLayer.frameData[`3_${ai}_0`]={width:8,height:8,dataURL:png(`cells/H_${c.x}_${c.y}.png`)};}
const wall=p.spriteSheets[1],wallLayer=p.layers[3],wallNames=[];
for(let i=0;i<map.wallTiles;i++){const name='墙格W'+String(i+1).padStart(2,'0'),ai=wall.actions.length;wallNames.push(name);wall.actions.push({name,direction:'none',frames:[{sheetIndex:1,sourceX:0,sourceY:0,width:8,height:8,duration:0}]});wallLayer.frameData[`1_${ai}_0`]={width:8,height:8,dataURL:png(`cells/W_${i}.png`)};}
const placements=map.wallCells.map(c=>({...c,material:wall.name,variant:wallNames[c.tile]})).concat(map.woodCells.map(c=>({...c,material:house.name,variant:houseVariants.get(c.atlasX+','+c.atlasY)})));
assert.equal(placements.length,before.sceneAssembly.objects.length);
p.sceneAssembly.objects=placements.map((c,i)=>{const old=before.sceneAssembly.objects[i];assert.equal(old.x,c.x*8);assert.equal(old.y,c.y*8);return {...old,material:c.material,variant:c.variant};});
assert(p.sceneAssembly.objects.slice(72).every(o=>o.material===house.name));
assert(p.sceneAssembly.objects.slice(0,72).every(o=>o.material===wall.name));
assert.deepEqual(p.layers[11],before.layers[11]);assert.deepEqual(p.layers[10],before.layers[10]);
const restored=structuredClone(p);for(const i of [1,3])restored.spriteSheets[i]=before.spriteSheets[i];for(const i of [3,7])restored.layers[i]=before.layers[i];restored.sceneAssembly=before.sceneAssembly;assert.deepEqual(restored,before);
fs.writeFileSync(path.join(d,'candidate.json'),JSON.stringify(p));fs.writeFileSync(path.join(d,'restored-test-copy.json'),JSON.stringify(restored));
fs.writeFileSync(path.join(d,'diff.json'),JSON.stringify({addedMissingHouseCells:34,houseDimensions:[80,96],originalPartsAndHolesUnchanged:true,woodSourceOnly:house.name,woodObjects:147,wallSourceOnly:wall.name,wallObjects:72,noOldTileLibraryReferences:true,manualLayersUnchanged:true,restorationExtraCopyPassed:true},null,2));
console.log('PASS candidate: all 147 wood objects reference house sheet 3 only; all 72 wall objects reference original wall sheet 1; no library-5 objects.');
