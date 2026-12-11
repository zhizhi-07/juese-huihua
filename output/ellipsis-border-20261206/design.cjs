const fs=require('fs'),assert=require('assert/strict'),png=require('../../scripts/png.cjs');
const dir=__dirname,before=JSON.parse(fs.readFileSync(dir+'/before.json')),p=structuredClone(before);
const si=p.spriteSheets.findIndex(s=>s.name==='无语 · 三个点'),li=p.layers.findIndex(l=>l.sheetIndex===si&&l.name==='无语气泡');assert(si>=0&&li>=0);assert.equal(p.spriteSheets[si].actions[0].frames.length,21);
const ref=png.decode(fs.readFileSync(dir+'/reference.png')),colors={K:'#1b141e',F:'#fdf5f1',S:'#ccc1be',P:'#73627a'};
const template=Array.from({length:256},(_,i)=>{const x=i%16,y=Math.floor(i/16),c=Buffer.from(ref.data.slice((y*ref.width+x)*4,(y*ref.width+x)*4+4)).toString('hex');return c==='ffffffff'?'.':c==='fdf5f1ff'?'F':c==='1b141eff'?'K':c==='ccc1beff'?'S':(()=>{throw Error(c)})();});
// The reference's three static dots are replaced only by the existing animated dot pixels.
for(let y=6;y<=7;y++)for(const start of [4,7,10])for(let x=start;x<=start+1;x++){assert.equal(template[y*16+x],'K');template[y*16+x]='F';}
let art='// Reference-style bubble; existing dot pixels and all timing retained.\n'+`pal(${JSON.stringify(colors)});\n`;const grids=[],stats=[];
for(let fi=0;fi<21;fi++){
 const key=`${si}_0_${fi}`,old=png.decode(Buffer.from(before.layers[li].frameData[key].dataURL.split(',')[1],'base64'));assert.equal(old.width,16);assert.equal(old.height,16);
 const full=fi>=6&&fi<=15,grid=full?[...template]:Array(256).fill('.');let dots=0;
 for(let i=0;i<256;i++){
  const x=i%16,y=Math.floor(i/16),c=Buffer.from(old.data.slice(i*4,i*4+4)).toString('hex');
  if(full){if(x>=4&&x<=11&&y>=5&&y<=7&&c==='73627aff'){assert.equal(grid[i],'F');grid[i]='P';dots++;}}
  else if(c.slice(-2)!=='00')grid[i]=({'73627aff':'K','3e3642ff':'K','9097a3ff':'S','cfc4aeff':'F'})[c]||(()=>{throw Error('Unexpected source color '+c)})();
 }
 if(full)assert.equal(dots,12);
 const rows=Array.from({length:16},(_,y)=>grid.slice(y*16,(y+1)*16).join(''));grids.push(rows);
 art+=`sprite('border_${String(fi).padStart(2,'0')}', {w:16,h:16}, ${JSON.stringify(rows.join('\n'))});\n`;
 stats.push({frame:fi,duration:p.spriteSheets[si].actions[0].frames[fi].duration,dotPixels:dots,mode:full?'exact-reference-border':'existing-transition-shape-new-colors'});
}
art+="sheet('all_frames', ['border_*'], {cols:21,pad:0});\n";
fs.writeFileSync(dir+'/border.px.js',art);fs.writeFileSync(dir+'/grids.json',JSON.stringify({si,li,colors,grids,stats},null,2));console.log({si,li,frames:grids.length,referenceTemplate:'first 16x16 tile, white exterior removed',dots:'original pixels and color retained'});
