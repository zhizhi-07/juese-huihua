const fs=require('node:fs'),path=require('node:path');const d=__dirname;
const source=JSON.parse(fs.readFileSync(path.join(d,'source-pixels.json'),'utf8').replace(/^\uFEFF/,''));
const key={'ffba9273':'l','ff9e7565':'m','ff5e4452':'d','ff80575b':'s'};
const wood=(x,y)=>key[source[y]?.[x]];
const template=source.map((row,y)=>row.map((v,x)=>{
 if(key[v])return key[v];if(v!=='ff2f3b3d')return '.';
 // Keep a one-pixel outline, not the template's opaque room void or black padding.
 if(![[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(([a,b])=>wood(a,b)))return '.';
 if(source[y-1]?.[x]==='ff9e7565'&&!wood(x-1,y)&&!wood(x+1,y))return 'd';
 return 'k';
}));
function header(xl,xr,y){
 const hp=['l','l','l','l','m','m','m','d'];
 const left=['k','s','s','d','d','k','k','k'],right=['k','s','s','d','d','d','k','k'];
 for(let dy=0;dy<8;dy++){
  for(let x=xl+1;x<xr;x++)template[y+dy][x]=hp[dy];
  template[y+dy][xl]=left[dy];template[y+dy][xr]=right[dy];
 }
 template[y+7][xl+1]='k';template[y+7][xr-1]='k';
}
header(13,34,7);header(55,72,3);header(13,34,35);header(61,66,35);
const cleaned=template.map(r=>r.join('')).join('\n');
const capSource=fs.readFileSync(path.join(d,'endcaps.px.js'),'utf8').match(/grid\(0,0,("(?:[^"\\]|\\.)*")\)/);
const reference=JSON.parse(capSource[1]).split('\n');
const caps=reference.slice(0,8).map(r=>r.slice(0,8)+r.slice(46)).concat(reference.slice(8).map(r=>r.slice(0,8)+r.slice(46)),['................']).join('\n');
let code=`pal({k:'#2f3b3d',l:'#ba9273',m:'#9e7565',d:'#5e4452',s:'#80575b',j:'#84685d'});\nsprite('Structure_template_redrawn',{w:80,h:96},grid(0,0,${JSON.stringify(cleaned)}));\nsprite('_reference_endcaps',{w:16,h:16},grid(0,0,${JSON.stringify(caps)}));\n`;
code+=String.raw`
const NONE='.';const N=1,E=2,S=4,W=8;
function joint(mask,shade='l'){
 const a=Array.from({length:16},()=>Array(16).fill(NONE));
 const put=(x,y,c)=>{a[y][x]=c};
 const hp=['l','l','l','l','m','m','m','d'];
 if(mask&(E|W)){
  const x0=mask&W?0:5,x1=mask&E?15:10;
  for(let y=4;y<12;y++)for(let x=x0;x<=x1;x++)put(x,y,hp[y-4]);
  if(!(mask&W))for(let y=4;y<12;y++)put(x0,y,'k');
  if(!(mask&E))for(let y=4;y<12;y++)put(x1,y,'k');
 }
 if(mask&(N|S)){
  const y0=mask&N?0:8,y1=mask&S?15:7;
  for(let y=y0;y<=y1;y++)for(let x=5;x<=10;x++)put(x,y,x===5||x===10?'k':shade);
  if(!(mask&(E|W))){
   if(!(mask&N))for(let x=6;x<=9;x++)put(x,y0,'k');
   if(!(mask&S))for(let x=6;x<=9;x++)put(x,y1,'d');
  }
 }
 if(!mask)for(let y=4;y<12;y++)for(let x=5;x<=10;x++)put(x,y,x===5||x===10||y===4?'k':y===11?'d':shade);
 // Both ends are authored separately: the artist's stepped seam is not a mirrored black line.
 if((mask&(N|S))&&(mask&E)){
  ['k','s','s','d','d','k','k','k'].forEach((c,i)=>put(10,4+i,c));put(11,11,'k');
 }
 if((mask&(N|S))&&(mask&W)){
  ['k','s','s','d','d','d','k','k'].forEach((c,i)=>put(5,4+i,c));put(4,11,'k');
 }
 return a.map(r=>r.join('')).join(String.fromCharCode(10));
}
const macros=[];
for(let mask=0;mask<16;mask++){
 const name='_joint_'+mask;sprite(name,{w:16,h:16},grid(0,0,joint(mask)));
 macros.push({name,x:mask%4*16,y:Math.floor(mask/4)*16,mask,kind:'main'});
}
// Eight-pixel straight pieces can be picked individually in the TileMap atlas.
sprite('_helper_beams',{w:16,h:16},rect(0,0,16,4,'l'),rect(0,4,16,3,'m'),rect(0,7,16,1,'d'),rect(0,8,16,1,'d'),rect(0,9,16,1,'l'),rect(0,10,16,2,'m'),rect(0,12,16,1,'d'));
sprite('_helper_posts',{w:16,h:16},rect(1,0,6,16,'k'),rect(2,0,4,16,'l'),rect(9,0,6,16,'k'),rect(10,0,4,16,'m'));
sprite('_helper_feet',{w:16,h:16},rect(1,0,6,12,'k'),rect(2,0,4,12,'l'),rect(9,0,6,12,'k'),rect(10,0,4,12,'m'),rect(0,12,8,1,'l'),rect(8,12,8,1,'l'),rect(0,13,16,2,'m'),rect(0,15,16,1,'d'));
sprite('_helper_double',{w:16,h:16},rect(0,0,16,4,'l'),rect(0,4,16,3,'m'),rect(0,7,16,1,'d'),rect(0,10,16,1,'d'),rect(0,11,16,1,'l'),rect(0,12,16,2,'m'),rect(0,14,16,1,'d'));
['_helper_beams','_helper_posts','_helper_feet','_helper_double'].forEach((name,i)=>macros.push({name,x:64,y:i*16,kind:'helper'}));
[3,6,12,9].forEach((mask,i)=>{const name='_shadow_'+mask;sprite(name,{w:16,h:16},grid(0,0,joint(mask,'m')));macros.push({name,x:32+i%2*16,y:64+Math.floor(i/2)*16,mask,kind:'shadow'});});
function skirting(mask){
 const a=Array.from({length:16},()=>Array(16).fill('.')), hp=['l','l','l','l','m','m','d'];
 const set=(x,y,c)=>a[y][x]=c;
 if(mask&(E|W)){
  for(let y=5;y<=11;y++)for(let x=mask&W?0:5;x<=(mask&E?15:7);x++)set(x,y,hp[y-5]);
 }
 if(mask&(N|S)){
  for(let y=mask&N?0:8;y<=(mask&S?15:8);y++)for(let x=5;x<=7;x++)set(x,y,x===6?'l':'k');
  if(mask&E){set(8,11,'k');}
  if(mask&W){set(4,11,'k');}
 }
 if(!mask)for(let y=5;y<=11;y++)for(let x=5;x<=7;x++)set(x,y,x===6?'l':'k');
 return a.map(r=>r.join('')).join(String.fromCharCode(10));
}
for(let mask=0;mask<16;mask++){
 const name='_skirting_'+mask;sprite(name,{w:16,h:16},grid(0,0,skirting(mask)));
}
for(const [i,mask] of [3,6,12,9].entries())macros.push({name:'_skirting_'+mask,x:i%2*16,y:64+Math.floor(i/2)*16,mask,kind:'skirting'});
sprite('Skirting_8x8',{w:64,h:64},...Array.from({length:16},(_,mask)=>stamp('_skirting_'+mask,mask%4*16,Math.floor(mask/4)*16)));
sprite('_skirting_straights',{w:16,h:16},rect(0,0,16,4,'l'),rect(0,4,16,2,'m'),rect(0,6,16,1,'d'),rect(1,8,3,8,'k'),rect(2,8,1,8,'l'),rect(9,8,3,8,'k'),rect(10,8,1,8,'m'));
macros.push({name:'_skirting_straights',x:64,y:64,kind:'helper'});
macros.push({name:'_reference_endcaps',x:64,y:80,kind:'helper'});
sprite('Structure_8x8',{w:80,h:96},...macros.map(m=>stamp(m.name,m.x,m.y)));
// The same connected wall pieces, rearranged to prove the inner corner is present.
const edges=new Map();const add=(x,y,d)=>{const key=x+','+y;edges.set(key,(edges.get(key)||0)|d)};
function segment(x1,y1,x2,y2){while(x1!==x2||y1!==y2){const dx=Math.sign(x2-x1),dy=dx?0:Math.sign(y2-y1),nx=x1+dx,ny=y1+dy;add(x1,y1,dx>0?E:dx<0?W:dy>0?S:N);add(nx,ny,dx>0?W:dx<0?E:dy>0?N:S);x1=nx;y1=ny;}}
[[1,1,5,1],[5,1,5,3],[5,3,12,3],[12,3,12,10],[12,10,8,10],[8,10,8,13],[8,13,5,13],[5,13,5,10],[5,10,1,10],[1,10,1,1]].forEach(a=>segment(...a));
scene('room_join_demo',{w:224,h:240,bg:'k'},poly([24,24,88,24,88,56,200,56,200,168,136,168,136,216,88,216,88,168,24,168],'#c19a7a'),
 rect(29,28,50,24,'#decdaa'),rect(91,60,102,24,'#decdaa'),
 ...Array.from(edges,([key,mask])=>{const [x,y]=key.split(',').map(Number);return stamp('_joint_'+mask,x*16,y*16);}),
 ...Array.from({length:6},(_,i)=>stamp('_skirting_10',32+i*8,48)),
 ...Array.from({length:12},(_,i)=>stamp('_skirting_10',96+i*8,80)),
 stamp('_skirting_6',88,80),stamp('_skirting_5',88,88),stamp('_skirting_3',88,96),stamp('_skirting_10',96,96));
scene('atlas_preview',{w:80,h:96,bg:'k'},stamp('Structure_8x8',0,0));
`;
fs.writeFileSync(path.join(d,'structure.px.js'),code);
const masks=Array.from({length:16},(_,mask)=>({kind:'main',mask,atlasX:(mask%4)*2,atlasY:Math.floor(mask/4)*2,widthCells:2,heightCells:2}));
const helpers=['主梁/细梁单格','亮柱/暗柱单格','亮柱脚/暗柱脚','双层横梁'];helpers.forEach((name,i)=>masks.push({kind:'helper',name,atlasX:8,atlasY:i*2,widthCells:2,heightCells:2}));
[3,6,12,9].forEach((mask,i)=>masks.push({kind:'shadow',mask,atlasX:4+(i%2)*2,atlasY:8+Math.floor(i/2)*2,widthCells:2,heightCells:2}));
[3,6,12,9].forEach((mask,i)=>masks.push({kind:'skirting',mask,atlasX:i%2*2,atlasY:8+Math.floor(i/2)*2,widthCells:2,heightCells:2}));
masks.push({kind:'helper',name:'踢脚线横竖延长段',atlasX:8,atlasY:8,widthCells:2,heightCells:2},{kind:'helper',name:'原画左右错层端头及下横梁收口',atlasX:8,atlasY:10,widthCells:2,heightCells:2});
fs.writeFileSync(path.join(d,'atlas-map.json'),JSON.stringify({tileSize:8,width:80,height:96,columns:10,rows:12,masks},null,2));
console.log('Prepared 80x96 native structure atlas and corrected 64x64 skirting atlas, 7px uniform height and explicit upward returns.');
