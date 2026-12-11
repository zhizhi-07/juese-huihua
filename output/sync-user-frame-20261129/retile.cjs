const fs=require('node:fs'),path=require('node:path'),d=__dirname;
const read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,''));
const wood=read('wood-pixels.json'),wall=read('wall-pixels.json'),palette={},colorKeys={},chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
for(const grid of [wood,wall])for(const row of grid)for(const c of row)if(c!=='.'&&!colorKeys[c]){const k=chars[Object.keys(palette).length];if(!k)throw Error('Too many colors');palette[k]='#'+c.slice(2);colorKeys[c]=k;}
const tiles=[],index=new Map(),cells=[],wallCells=[];
function split(grid,out){for(let y=0;y<23;y++)for(let x=0;x<23;x++){
 const tile=Array.from({length:8},(_,dy)=>Array.from({length:8},(_,dx)=>{const c=grid[y*8+dy]?.[x*8+dx]||'.';return c==='.'?'.':colorKeys[c];}).join('')).join('\n');
 if(!tile.replace(/[.\n]/g,'').length)continue;
 if(!index.has(tile)){index.set(tile,tiles.length);tiles.push(tile);}
 out.push({x,y,tile:index.get(tile)});
}}
split(wood,cells);split(wall,wallCells);if(tiles.length>120)throw Error('80x96 tile atlas overflow');
let code=`pal(${JSON.stringify(palette)});\n`;
tiles.forEach((t,i)=>code+=`sprite('tile_${String(i).padStart(3,'0')}',{w:8,h:8},grid(0,0,${JSON.stringify(t)}));\n`);
code+=`sprite('UserFrame_Tiles',{w:80,h:96},${tiles.map((_,i)=>`stamp('tile_${String(i).padStart(3,'0')}',${i%10*8},${Math.floor(i/10)*8})`).join(',')});\n`;
code+=`sprite('UserRoomComposite',{w:180,h:180},${wallCells.concat(cells).map(c=>`stamp('tile_${String(c.tile).padStart(3,'0')}',${c.x*8},${c.y*8})`).join(',')});\n`;
code+=`scene('UserRoomPreview',{w:180,h:180,bg:'#2f3b3d'},stamp('UserRoomComposite',0,0));\n`;
fs.writeFileSync(path.join(d,'user-confirmed.px.js'),code);
fs.writeFileSync(path.join(d,'frame-layout.json'),JSON.stringify({width:180,height:180,tileSize:8,tiles,cells,wallCells,palette,authoritative:'User edited layers[11] / 6_0_0; no geometry generated'},null,2));
console.log(`Retiled user drawing unchanged: ${cells.length} wood + ${wallCells.length} wall cells, ${tiles.length} unique tiles.`);
