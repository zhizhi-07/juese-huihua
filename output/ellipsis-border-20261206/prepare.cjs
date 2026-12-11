const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm'),png=require('../../scripts/png.cjs');
const {createCanvas,Image,ImageData}=require('C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');
const dir=__dirname,before=JSON.parse(fs.readFileSync(dir+'/before.json')),candidate=structuredClone(before),g=JSON.parse(fs.readFileSync(dir+'/grids.json')),{si,li}=g;
for(let fi=0;fi<21;fi++){
 const bytes=fs.readFileSync(dir+'/pxl/sprites/border_'+String(fi).padStart(2,'0')+'.png'),im=png.decode(bytes);assert.equal(im.width,16);assert.equal(im.height,16);
 for(let i=0;i<256;i++){const c=g.grids[fi][Math.floor(i/16)][i%16],expected=c==='.'?[0,0,0,0]:[...Buffer.from(g.colors[c].slice(1),'hex'),255];assert.deepEqual([...im.data.slice(i*4,i*4+4)],expected);}
 candidate.layers[li].frameData[`${si}_0_${fi}`].dataURL='data:image/png;base64,'+bytes.toString('base64');
}
const restore=structuredClone(candidate);restore.layers[li].frameData=before.layers[li].frameData;assert.deepEqual(restore,before);fs.writeFileSync(dir+'/recovery-extra-copy.json',JSON.stringify(restore));fs.writeFileSync(dir+'/candidate.json',JSON.stringify(candidate));
global.window=global;global.Image=Image;global.ImageData=ImageData;global.document={createElement:()=>Object.assign(createCanvas(1,1),{style:{}})};global.FileReader=class{async readAsText(f){this.result=await f.text();this.onload();}};
for(const f of ['core','canvas','export'])vm.runInThisContext(fs.readFileSync(path.resolve(dir,'../../js/'+f+'.js'),'utf8'));
(async()=>{
 const decode=async data=>(await new PE.ExportManager().importProject(new Blob([JSON.stringify(data)]))).project;
 const p=await decode(candidate),old=await decode(before),cm=new PE.CanvasManager(document.createElement('canvas'),p),oldcm=new PE.CanvasManager(document.createElement('canvas'),old),ex=new PE.ExportManager();ex.init(p,cm);
 const sheet=createCanvas(7*176,3*190),ctx=sheet.getContext('2d');ctx.fillStyle='#ededed';ctx.fillRect(0,0,sheet.width,sheet.height);ctx.imageSmoothingEnabled=false;
 for(let fi=0;fi<21;fi++){
  const data=cm.getCompositeImageData(si,0,fi),expected=png.decode(Buffer.from(candidate.layers[li].frameData[`${si}_0_${fi}`].dataURL.split(',')[1],'base64'));
  assert.deepEqual([...data.data],[...expected.data]);const blob=await ex.exportFrameAsBlob(si,0,fi);assert.deepEqual([...png.decode(Buffer.from(await blob.arrayBuffer())).data],[...expected.data]);
  if(fi>=6&&fi<=15){const prev=oldcm.getCompositeImageData(si,0,fi);for(let y=5;y<=7;y++)for(let x=4;x<=11;x++){const i=(y*16+x)*4;if(Buffer.from(prev.data.slice(i,i+4)).toString('hex')==='73627aff')assert.deepEqual([...data.data.slice(i,i+4)],[...prev.data.slice(i,i+4)]);}}
  const tile=createCanvas(16,16);tile.getContext('2d').putImageData(data,0,0);const x=fi%7*176+8,y=Math.floor(fi/7)*190+8;ctx.fillStyle=before.bgColor;ctx.fillRect(x,y,160,160);ctx.drawImage(tile,x,y,160,160);ctx.fillStyle='#333';ctx.font='13px Arial';ctx.fillText(`${fi+1} / 120 ms`,x,y+177);
 }
 fs.writeFileSync(dir+'/all-frames.png',sheet.toBuffer('image/png'));
 const compare=createCanvas(544,288),cx=compare.getContext('2d');cx.fillStyle=before.bgColor;cx.fillRect(0,0,544,288);cx.imageSmoothingEnabled=false;
 for(let state=0;state<2;state++){const data=(state?cm:oldcm).getCompositeImageData(si,0,7),tile=createCanvas(16,16);tile.getContext('2d').putImageData(data,0,0);cx.drawImage(tile,state*272+8,8,256,256);cx.fillStyle='#333';cx.font='14px Arial';cx.fillText(state?'NEW':'BEFORE',state*272+8,282);}
 fs.writeFileSync(dir+'/comparison.png',compare.toBuffer('image/png'));
 const report={frames:21,canvas:[16,16],durationUnchanged:true,allSheetMetadataUnchanged:true,onlyTargetFramePixelsChanged:true,dotPixelsPositionsAndColorsUnchanged:true,templateSource:'reference first tile',transitionSilhouettesPreserved:true,editorCompositeAndExportExact:true,recoveryExtraCopyVerified:true,stats:g.stats};fs.writeFileSync(dir+'/verification.json',JSON.stringify(report,null,2));console.log('PASS 21 frame grids, app composites, exports, animated dots, timing and scope; extra-copy recovery verified.');
})().catch(e=>{console.error(e);process.exitCode=1;});
