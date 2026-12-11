const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const dir=__dirname,magick='C:/Users/Administrator/AppData/Local/Temp/imagemagick/magick.exe';
const source='C:/Users/Administrator/Desktop/WCGMOM.gif';
const raw=cp.execFileSync(magick,[source+'[0-20]','-coalesce','-crop','64x64+288+180','+repage','-depth','8','rgba:-'],{maxBuffer:2*1024*1024});
assert.equal(raw.length,21*64*64*4);
const palette={O:'#73627a',S:'#9097a3',D:'#3e3642',F:'#cfc4ae'},keys=Object.fromEntries(Object.entries(palette).map(([k,v])=>[v.slice(1),k]));
let art='// Exact native-pixel transcription of the ellipsis segment; exterior alone is transparent.\n'+`pal(${JSON.stringify(palette)});\n`;
const frames=[];
for(let fi=0;fi<21;fi++){
 const full=raw.subarray(fi*64*64*4,(fi+1)*64*64*4),grid=[];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const p=(y*4*64+x*4)*4,c=full.subarray(p,p+4);
  for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++)assert.deepEqual(full.subarray(((y*4+dy)*64+x*4+dx)*4,((y*4+dy)*64+x*4+dx)*4+4),c,'Not exact 4x source pixels');
  const key=keys[c.subarray(0,3).toString('hex')];assert(key);grid.push(key);
 }
 const external=new Set(),q=[];
 function visit(x,y){if(x<0||x>=16||y<0||y>=16)return;const i=y*16+x;if(grid[i]==='F'&&!external.has(i)){external.add(i);q.push([x,y]);}}
 for(let i=0;i<16;i++){visit(i,0);visit(i,15);visit(0,i);visit(15,i);}
 for(let at=0;at<q.length;at++){const [x,y]=q[at];visit(x-1,y);visit(x+1,y);visit(x,y-1);visit(x,y+1);}
 const rows=Array.from({length:16},(_,y)=>Array.from({length:16},(_,x)=>external.has(y*16+x)?'.':grid[y*16+x]).join(''));
 const name='ellipsis_'+String(fi).padStart(2,'0');
 art+=`sprite('${name}', {w:16,h:16}, ${JSON.stringify(rows.join('\n'))});\n`;
 frames.push({sourceFrame:fi,name,duration:120,opaquePixels:256-external.size,rows});
}
art+="sheet('ellipsis_all_frames', ['ellipsis_*'], {cols:21,pad:0});\n";
fs.writeFileSync(dir+'/ellipsis.px.js',art);fs.writeFileSync(dir+'/extraction.json',JSON.stringify({source,sourceCrop:[288,180,64,64],nativeCrop:[72,45,16,16],palette,frames},null,2));
console.log('Prepared 21 exact 16x16 frame grids; all 4x source blocks verified.');
