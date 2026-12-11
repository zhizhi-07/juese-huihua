const fs=require('fs'),png=require('../../scripts/png.cjs'),assert=require('assert/strict'),crypto=require('crypto'),dir=__dirname;
const p=JSON.parse(fs.readFileSync(dir+'/before.json')),before=structuredClone(p),l=p.layers.find(l=>l.name==='无语气泡'),si=l.sheetIndex;
let changed=[];
for(let fi=0;fi<21;fi++){
let key=`${si}_0_${fi}`,fd=l.frameData[key],d=png.decode(Buffer.from(fd.dataURL.split(',')[1],'base64')),dots=[];
for(let i=0;i<256;i++)if(Buffer.from(d.data.slice(i*4,i*4+4)).toString('hex')==='73627aff')dots.push(i);
if(fi>=8&&fi<=15){assert.equal(dots.length,12);for(const i of dots)d.data.set([253,245,241,255],i*4);for(const i of dots){assert(i+16<256);d.data.set([115,98,122,255],(i+16)*4);}}
for(let i=0;i<256;i++){let c=Buffer.from(d.data.slice(i*4,i*4+4)).toString('hex');if(c==='73627aff'||c==='1b141eff')d.data.set([47,59,61,255],i*4);}
let b=png.encode(16,16,d.data);fd.dataURL='data:image/png;base64,'+b.toString('base64');fs.writeFileSync(dir+`/frame-${String(fi).padStart(2,'0')}.png`,b);if(fd.dataURL!==before.layers[0].frameData[key].dataURL)changed.push(fi+1);
}
const recovery=structuredClone(p);recovery.layers=before.layers;assert.deepEqual(recovery,before);fs.writeFileSync(dir+'/recovery-extra-copy.json',JSON.stringify(recovery));assert.deepEqual(p.spriteSheets,before.spriteSheets);fs.writeFileSync(dir+'/candidate.json',JSON.stringify(p));fs.writeFileSync(dir+'/before-sha256.txt',crypto.createHash('sha256').update(fs.readFileSync(dir+'/before.json')).digest('hex'));console.log({changed,outline:'#2f3b3d',shiftedFrames:'9–16',timingsUnchanged:true});
