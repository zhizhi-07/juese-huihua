const fs=require('node:fs'),path=require('node:path');const d=__dirname;
const source=JSON.parse(fs.readFileSync(path.join(d,'reference-pixels.json'),'utf8').replace(/^\uFEFF/,''));
const palette={k:'#2f3b3d',l:'#ba9273',m:'#9e7565',d:'#5e4452',s:'#80575b',j:'#84685d'};
const keys=Object.fromEntries(Object.entries(palette).map(([k,v])=>['ff'+v.slice(1),k]));
const pixels=Array.from({length:180},()=>Array(180).fill('.')),known=new Set(),inferred=[];
function rect(x,y,w,h,c){for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)pixels[y+dy][x+dx]=c;}
// Only lines occluded by furniture are continued; the original does not show their hidden pixels.
['d','l','m','m','d'].forEach((c,i)=>rect(34,53+i,64,1,c));
pixels[53][34]=pixels[53][97]=pixels[57][34]=pixels[57][97]='k';
rect(96,58,3,46,'k');rect(97,58,1,46,'l');
['l','l','l','l','m','m','d'].forEach((c,i)=>rect(106,101+i,41,1,c));
inferred.push({name:'左侧墙底细压条家具遮挡处连续延伸',rect:[34,53,64,5]},{name:'内柱背面竖踢脚线遮挡处延伸',rect:[96,58,3,46]},{name:'右墙底踢脚线与转角同高7px，家具遮挡处延伸',rect:[106,101,41,7]});
const regions=[
 ['左侧外立柱',28,20,6,125],['左上横梁',33,21,66,8],
 ['内转角立柱',98,20,6,84],['右上横梁',103,53,44,8],
 ['右侧外立柱',146,52,6,93],['右墙上细横梁',104,63,43,5],
 ['左侧下沿横梁',33,136,28,9],['右侧下沿横梁',103,136,44,9],
 ['入口左柱',60,136,6,25],['入口右柱',98,136,6,25],
 ['入口左柱顶帽',61,135,4,1],['入口右柱顶帽',99,135,4,1],
 ['入口下横梁',65,152,34,9],['内柱底脚上缘',96,100,8,1],['内柱底脚',96,101,10,6],['内柱底脚下沿',97,107,9,1]
];
for(const [name,x,y,w,h]of regions){
 for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
  const color=source[y+dy][x+dx],k=keys[color];if(!k)throw Error(`Non-structure color ${name} ${x+dx},${y+dy}: ${color}`);
  pixels[y+dy][x+dx]=k;known.add((y+dy)*180+x+dx);
 }
}
// Keep the toe's upward return above the now taller horizontal skirting, not buried inside it.
rect(104,98,1,6,'l');rect(105,97,1,7,'k');pixels[97][104]='k';
const corrections=[{name:'用户要求的转角上返：横段同高后仍向上伸出3px',rect:[104,97,2,7],referenceOverrides:[[104,101]]}];
const wallpaper=JSON.parse(fs.readFileSync(path.join(d,'wallpaper-pixels.json'),'utf8').replace(/^\uFEFF/,''));
const wall=Array.from({length:180},()=>Array(180).fill('.')),wallRects=[[34,29,64,24],[104,61,43,43]];
const colorKeys=Object.fromEntries(Object.entries(palette).map(([k,v])=>['ff'+v.slice(1),k]));let letter=65;
for(const row of wallpaper)for(const c of row){if(!colorKeys[c]){const k=String.fromCharCode(letter++);colorKeys[c]=k;palette[k]='#'+c.slice(2);}}
for(const [x,y,w,h] of wallRects)for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)wall[y+dy][x+dx]=colorKeys[wallpaper[dy%28][dx%32]];
const tiles=[],cells=[],wallCells=[],index=new Map();
function split(canvas,output){
 for(let ty=0;ty<23;ty++)for(let tx=0;tx<23;tx++){
  const tile=Array.from({length:8},(_,dy)=>Array.from({length:8},(_,dx)=>canvas[ty*8+dy]?.[tx*8+dx]||'.').join('')).join('\n');
  if(!tile.replaceAll('.','').replaceAll('\n','').length)continue;
  if(!index.has(tile)){index.set(tile,tiles.length);tiles.push(tile);}
  output.push({x:tx,y:ty,tile:index.get(tile)});
 }
}
split(pixels,cells);split(wall,wallCells);
if(tiles.length>120)throw Error('More than 120 tile slots needed: '+tiles.length);
let art=`pal(${JSON.stringify(palette)});\n`;
tiles.forEach((t,i)=>art+=`sprite('_tile_${i}',{w:8,h:8},grid(0,0,${JSON.stringify(t)}));\n`);
art+=`sprite('ReferenceFrame_Tiles',{w:80,h:96},${tiles.map((_,i)=>`stamp('_tile_${i}',${i%10*8},${Math.floor(i/10)*8})`).join(',')});\n`;
art+=`sprite('ReferenceRoomFrame',{w:180,h:180},${cells.map(c=>`stamp('_tile_${c.tile}',${c.x*8},${c.y*8})`).join(',')});\n`;
art+=`sprite('ReferenceWallOnly',{w:180,h:180},${wallCells.map(c=>`stamp('_tile_${c.tile}',${c.x*8},${c.y*8})`).join(',')});\n`;
art+=`sprite('ReferenceRoomWithWall',{w:180,h:180},${wallCells.concat(cells).map(c=>`stamp('_tile_${c.tile}',${c.x*8},${c.y*8})`).join(',')});\n`;
art+=`scene('ReferenceRoomFrame_preview',{w:180,h:180,bg:'k'},stamp('ReferenceRoomWithWall',0,0));\n`;
fs.writeFileSync(path.join(d,'frame.px.js'),art);
fs.writeFileSync(path.join(d,'frame-layout.json'),JSON.stringify({width:180,height:180,paddedWidth:184,paddedHeight:184,tileSize:8,palette,tiles,cells,wallCells,wallRects,wallSource:{sheet:'墙面 · 参考纹样无缝拼接',layer:'墙纸 · 奶油竖纹',crop:[8,11,32,28]},regions,inferred,corrections,knownVisiblePixelCount:known.size-1,notes:'家具遮挡处延伸和用户要求的上返修正单独列出；其余指定可见结构按原生像素取位。'},null,2));
console.log(`Reference frame: ${cells.length} wood + ${wallCells.length} wallpaper cells, ${tiles.length} unique tile images; ${known.size} specified visible structure pixels.`);
