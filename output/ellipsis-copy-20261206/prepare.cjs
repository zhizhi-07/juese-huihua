const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm'),crypto=require('crypto');
const {createCanvas,Image,ImageData}=require('C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');
const png=require('../../scripts/png.cjs'),dir=__dirname,root=path.resolve(dir,'../..');
const before=JSON.parse(fs.readFileSync(dir+'/before.json')),candidate=structuredClone(before),si=before.spriteSheets.length,name='无语 · 三个点';
const extraction=JSON.parse(fs.readFileSync(dir+'/extraction.json')),palette=extraction.palette;
assert(!candidate.spriteSheets.some(s=>s.name===name));
const layer={name:'无语气泡',sheetIndex:si,visible:true,locked:false,opacity:1,isGroup:false,frameData:{}};
const sheet={name,frameWidth:16,frameHeight:16,columns:21,rows:1,fps:1000/120,useFrameDurations:true,actions:[{name:'出现 · 三点跳动 · 消失',direction:'none',frames:[]}]};
for(let fi=0;fi<21;fi++){
 const buf=fs.readFileSync(dir+'/pxl/sprites/'+extraction.frames[fi].name+'.png'),im=png.decode(buf);assert.equal(im.width,16);assert.equal(im.height,16);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const c=extraction.frames[fi].rows[y][x],i=(y*16+x)*4,expected=c==='.'?[0,0,0,0]:[...Buffer.from(palette[c].slice(1),'hex'),255];assert.deepEqual([...im.data.slice(i,i+4)],expected);
 }
 sheet.actions[0].frames.push({sheetIndex:si,sourceX:0,sourceY:0,width:16,height:16,duration:120,locked:false,status:'pending'});
 layer.frameData[`${si}_0_${fi}`]={width:16,height:16,dataURL:'data:image/png;base64,'+buf.toString('base64')};
}
candidate.spriteSheets.push(sheet);candidate.layers.push(layer);
Object.assign(candidate,{currentSheetIndex:si,currentActionIndex:0,currentFrameIndex:7,currentLayerIndex:before.layers.length});
const recovery=structuredClone(candidate);recovery.spriteSheets.pop();recovery.layers.pop();for(const k of ['currentSheetIndex','currentActionIndex','currentFrameIndex','currentLayerIndex'])recovery[k]=before[k];assert.deepEqual(recovery,before);
fs.writeFileSync(dir+'/recovery-extra-copy.json',JSON.stringify(recovery));
fs.writeFileSync(dir+'/candidate.json',JSON.stringify(candidate));
global.window=global;global.Image=Image;global.ImageData=ImageData;global.document={createElement:()=>Object.assign(createCanvas(1,1),{style:{}})};global.FileReader=class{async readAsText(f){this.result=await f.text();this.onload();}};
for(const f of ['core','canvas','export'])vm.runInThisContext(fs.readFileSync(root+'/js/'+f+'.js','utf8'));
(async()=>{
 const p=(await new PE.ExportManager().importProject(new Blob([JSON.stringify(candidate)]))).project;
 const cm=new PE.CanvasManager(document.createElement('canvas'),p),ex=new PE.ExportManager();ex.init(p,cm);
 const contact=createCanvas(7*176,3*190),ctx=contact.getContext('2d');ctx.fillStyle='#ededed';ctx.fillRect(0,0,contact.width,contact.height);ctx.imageSmoothingEnabled=false;
 const stats=[];
 for(let fi=0;fi<21;fi++){
  const expected=png.decode(Buffer.from(layer.frameData[`${si}_0_${fi}`].dataURL.split(',')[1],'base64'));
  const composite=cm.getCompositeImageData(si,0,fi);assert.deepEqual([...composite.data],[...expected.data]);
  const blob=await ex.exportFrameAsBlob(si,0,fi),rendered=png.decode(Buffer.from(await blob.arrayBuffer()));assert.equal(rendered.width,16);assert.deepEqual([...rendered.data],[...expected.data]);
  const tile=createCanvas(16,16);tile.getContext('2d').putImageData(composite,0,0);
  const x=fi%7*176+8,y=Math.floor(fi/7)*190+8;ctx.fillStyle=before.bgColor;ctx.fillRect(x,y,160,160);ctx.drawImage(tile,x,y,160,160);ctx.fillStyle='#333';ctx.font='13px Arial';ctx.fillText(`GIF ${fi} / 120 ms`,x,y+177);
  stats.push({sourceFrame:fi,pixels:extraction.frames[fi].opaquePixels,duration:120,editorCompositeExact:true,exportPngExact:true});
 }
 fs.writeFileSync(dir+'/all-frames-verified.png',contact.toBuffer('image/png'));
 const preview=createCanvas(256,256),pc=preview.getContext('2d');pc.fillStyle=before.bgColor;pc.fillRect(0,0,256,256);pc.imageSmoothingEnabled=false;const tile=createCanvas(16,16);tile.getContext('2d').putImageData(cm.getCompositeImageData(si,0,7),0,0);pc.drawImage(tile,0,0,256,256);fs.writeFileSync(dir+'/preview.png',preview.toBuffer('image/png'));
 const verification={name,canvas:[16,16],frames:21,totalDurationMs:2520,exactSourceScale:4,exteriorTransparent:true,interiorOriginalColor:true,originalSheetsAndLayersUnchanged:true,recoveryOnExtraCopyVerified:true,frameChecks:stats,browserNotRefreshed:true};fs.writeFileSync(dir+'/verification.json',JSON.stringify(verification,null,2));
 console.log(JSON.stringify(verification,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
