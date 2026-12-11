const fs=require('fs'),cp=require('child_process');
const magick='C:/Users/Administrator/AppData/Local/Temp/imagemagick/magick.exe';
const raw=cp.execFileSync(magick,['C:/Users/Administrator/Desktop/WCGMOM.gif','-coalesce','-sample','25%','-depth','8','rgba:-'],{maxBuffer:8*1024*1024});
fs.writeFileSync('output/ellipsis-copy-20261206/reference-native.rgba',raw);
const W=160,H=128,stride=W*H*4;
for(let i=0;i<=20;i++){
const f=raw.subarray(i*stride,(i+1)*stride); let x0=160,y0=128,x1=-1,y1=-1;const colors=new Set();
for(let y=35;y<63;y++)for(let x=68;x<93;x++){const p=(y*W+x)*4;const c=f.subarray(p,p+3).toString('hex');if(c!==f.subarray(0,3).toString('hex')){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);colors.add(c);}}
console.log(i,{bbox:[x0,y0,x1,y1],bg:f.subarray(0,3).toString('hex'),colors:[...colors]});
}
