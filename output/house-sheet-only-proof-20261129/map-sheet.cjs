const fs=require('node:fs'),path=require('node:path'),d=__dirname;
const read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,''));
const atlas=read('atlas-pixels.json'),wood=read('wood-pixels.json'),wall=read('wall-pixels.json');
function tile(grid,x,y){return Array.from({length:8},(_,dy)=>Array.from({length:8},(_,dx)=>grid[y*8+dy]?.[x*8+dx]||'.'));}
const lookup=new Map(),atlasParts=[];
for(let y=0;y<12;y++)for(let x=0;x<10;x++){const t=tile(atlas,x,y),k=JSON.stringify(t);if(!t.flat().some(c=>c!=='.'))continue;const p={x,y,pixels:t};atlasParts.push(p);if(!lookup.has(k))lookup.set(k,p);}
const cells=[];let missing=0;
for(let y=0;y<23;y++)for(let x=0;x<23;x++){const t=tile(wood,x,y);if(!t.flat().some(c=>c!=='.'))continue;const p=lookup.get(JSON.stringify(t));if(!p){missing++;continue;}cells.push({x,y,atlasX:p.x,atlasY:p.y});}
if(missing)throw Error('Still missing '+missing+' wood cells');
const wallTiles=[],wallIndex=new Map(),wallCells=[];
for(let y=0;y<23;y++)for(let x=0;x<23;x++){const t=tile(wall,x,y),k=JSON.stringify(t);if(!t.flat().some(c=>c!=='.'))continue;if(!wallIndex.has(k)){wallIndex.set(k,wallTiles.length);wallTiles.push(t);}wallCells.push({x,y,tile:wallIndex.get(k)});}
const palette={},colorKeys={},chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';for(const grid of [atlas,wood,wall])for(const row of grid)for(const c of row)if(c!=='.'&&!colorKeys[c]){const key=chars[Object.keys(palette).length];if(!key)throw Error('Palette too large');colorKeys[c]=key;palette[key]='#'+c.slice(2);}
const grid=t=>t.map(r=>r.map(c=>c==='.'?'.':colorKeys[c]).join('')).join('\n');
let art=`pal(${JSON.stringify(palette)});\n`;
for(const p of atlasParts)art+=`sprite('H_${p.x}_${p.y}',{w:8,h:8},grid(0,0,${JSON.stringify(grid(p.pixels))}));\n`;
wallTiles.forEach((t,i)=>art+=`sprite('W_${i}',{w:8,h:8},grid(0,0,${JSON.stringify(grid(t))}));\n`);
art+=`sprite('WallTiles',{w:80,h:16},${wallTiles.map((_,i)=>`stamp('W_${i}',${i%10*8},${Math.floor(i/10)*8})`).join(',')});\n`;
art+=`sprite('HouseOnly_WoodProof',{w:180,h:180},${cells.map(c=>`stamp('H_${c.atlasX}_${c.atlasY}',${c.x*8},${c.y*8})`).join(',')});\n`;
art+=`sprite('HouseOnly_RoomProof',{w:180,h:180},${wallCells.map(c=>`stamp('W_${c.tile}',${c.x*8},${c.y*8})`).concat(cells.map(c=>`stamp('H_${c.atlasX}_${c.atlasY}',${c.x*8},${c.y*8})`)).join(',')});\n`;
art+=`scene('HouseOnly_Preview',{w:180,h:180,bg:'#2f3b3d'},stamp('HouseOnly_RoomProof',0,0));\n`;
fs.writeFileSync(path.join(d,'proof.px.js'),art);
fs.writeFileSync(path.join(d,'proof-layout.json'),JSON.stringify({tileSize:8,width:180,height:180,houseTexture:'HouseStructure.png',woodCells:cells,wallCells,wallTiles:wallTiles.length,houseParts:atlasParts.map(p=>({x:p.x,y:p.y})),houseOccupiedCells:atlasParts.length,coverage:{woodCells:cells.length,matched:cells.length,missing:0},authoritativeWood:'UserWood.png'},null,2));
const rows=[['房间格X','房间格Y','房屋表列','房屋表行','图集X','图集Y'],...cells.map(c=>[c.x,c.y,String.fromCharCode(65+c.atlasX),c.atlasY+1,c.atlasX,c.atlasY])];fs.writeFileSync(path.join(d,'木框用格对照.csv'),'\ufeff'+rows.map(r=>r.join(',')).join('\r\n'));
console.log(`PASS sheet-only coverage: ${cells.length}/${cells.length} wood placements, 0 missing; ${atlasParts.length} occupied atlas slots; walls use ${wallTiles.length} separate wallpaper tiles.`);
