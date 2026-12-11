const fs=require('fs'),assert=require('assert/strict'),path=require('path'),vm=require('vm'),png=require('../../scripts/png.cjs');
const {createCanvas,Image,ImageData}=require('C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');
const dir=__dirname,before=JSON.parse(fs.readFileSync(dir+'/before.json')),p=structuredClone(before),design=JSON.parse(fs.readFileSync(dir+'/design.json')),si=p.spriteSheets.length;assert(!p.spriteSheets.some(s=>s.name==='高兴'));
const sheet={name:'高兴',frameWidth:16,frameHeight:16,columns:16,rows:1,fps:1000/120,useFrameDurations:true,imageDataURL:'data:image/png;base64,'+png.encode(256,16,new Uint8Array(256*16*4)).toString('base64'),actions:[{name:'出现 · 高兴上下跳动 · 消失',direction:'none',frames:[]}]};
const layers=['气泡','表情'].map(name=>({name,sheetIndex:si,isGroup:false,visible:true,locked:false,opacity:1,frameData:{}}));
for(let f=0;f<16;f++){
sheet.actions[0].frames.push({sheetIndex:si,sourceX:f*16,sourceY:0,width:16,height:16,duration:120,locked:false,status:'pending'});
for(let li=0;li<2;li++){const file=li?dir+'/pxl/sprites/happy_'+String(f).padStart(2,'0')+'.png':dir+'/bubble-'+String(f).padStart(2,'0')+'.png',bytes=fs.readFileSync(file);layers[li].frameData[`${si}_0_${f}`]={width:16,height:16,dataURL:'data:image/png;base64,'+bytes.toString('base64')};}
}
p.spriteSheets.push(sheet);p.layers.push(...layers);Object.assign(p,{currentSheetIndex:si,currentActionIndex:0,currentFrameIndex:4,currentLayerIndex:before.layers.length+1});
const recovery=structuredClone(p);recovery.spriteSheets.pop();recovery.layers.splice(before.layers.length);for(const k of ['currentSheetIndex','currentActionIndex','currentFrameIndex','currentLayerIndex'])recovery[k]=before[k];assert.deepEqual(recovery,before);fs.writeFileSync(dir+'/recovery-extra-copy.json',JSON.stringify(recovery));fs.writeFileSync(dir+'/candidate.json',JSON.stringify(p));
global.window=global;global.Image=Image;global.ImageData=ImageData;global.document={createElement:()=>Object.assign(createCanvas(1,1),{style:{}})};global.FileReader=class{async readAsText(f){this.result=await f.text();this.onload();}};
for(const f of ['core','canvas','export'])vm.runInThisContext(fs.readFileSync(path.resolve(dir,'../../js/'+f+'.js'),'utf8'));
(async()=>{
const model=(await new PE.ExportManager().importProject(new Blob([JSON.stringify(p)]))).project,cm=new PE.CanvasManager(document.createElement('canvas'),model),ex=new PE.ExportManager();ex.init(model,cm);
const contact=createCanvas(8*144,2*166),ctx=contact.getContext('2d');ctx.fillStyle='#eee';ctx.fillRect(0,0,contact.width,contact.height);ctx.imageSmoothingEnabled=false;
for(let f=0;f<16;f++){
const face=model.layers.at(-1).getFrameData(`${si}_0_${f}`),bubble=model.layers.at(-2).getFrameData(`${si}_0_${f}`);assert(face&&bubble);
const expected=new Uint8Array(bubble.data);for(let i=0;i<256;i++)if(face.data[i*4+3]){assert.equal(Buffer.from(bubble.data.slice(i*4,i*4+4)).toString('hex'),'fdf5f1ff','Face must fit bubble interior');expected.set(face.data.slice(i*4,i*4+4),i*4);}
const comp=cm.getCompositeImageData(si,0,f);assert.deepEqual([...comp.data],[...expected]);assert(comp.data.some((v,i)=>i%4===3&&v),'No blank composites');
if(design.frames[f].featureDy!==null){let count=0;for(const [x,y,c]of design.feature){let at=((y+design.frames[f].featureDy)*16+x)*4;assert.deepEqual([...face.data.slice(at,at+4)],[...Buffer.from(design.colors[c].slice(1),'hex'),255]);count++;}assert.equal(count,28);assert.equal([...face.data].filter((v,i)=>i%4===3&&v).length,28);}
const blob=await ex.exportFrameAsBlob(si,0,f),buf=Buffer.from(await blob.arrayBuffer());fs.writeFileSync(dir+'/composite-'+String(f).padStart(2,'0')+'.png',buf);assert.deepEqual([...png.decode(buf).data],[...expected]);const tile=createCanvas(16,16);tile.getContext('2d').putImageData(comp,0,0);const x=f%8*144+8,y=Math.floor(f/8)*166+8;ctx.fillStyle=p.bgColor;ctx.fillRect(x,y,128,128);ctx.drawImage(tile,x,y,128,128);ctx.fillStyle='#333';ctx.font='12px Arial';ctx.fillText(`${f+1} / 120 ms`,x,y+145);
}
fs.writeFileSync(dir+'/all-frames.png',contact.toBuffer('image/png'));
const atlas=Buffer.from(await(await ex._renderSpriteSheetBlob(si)).arrayBuffer()),im=png.decode(atlas);assert.equal(im.width,256);assert.equal(im.height,16);for(let f=0;f<16;f++){let comp=cm.getCompositeImageData(si,0,f);for(let y=0;y<16;y++)assert.deepEqual([...im.data.slice((y*256+f*16)*4,(y*256+f*16+16)*4)],[...comp.data.slice(y*64,(y+1)*64)]);}fs.writeFileSync(dir+'/高兴-全部16帧.png',atlas);
for(const [name,index]of [['气泡',p.layers.length-2],['表情',p.layers.length-1]]){model.layers.forEach((l,i)=>l.visible=i===index);fs.writeFileSync(dir+'/'+name+'-全部16帧.png',Buffer.from(await(await ex._renderSpriteSheetBlob(si)).arrayBuffer()));}
fs.writeFileSync(dir+'/verification.json',JSON.stringify({newSheet:'高兴',frames:16,canvas:[16,16],duration:120,totalDuration:1920,wholeExpressionPixelCount:28,verticalOffsets:[-1,0],allFeaturesRigidTranslationVerified:true,twoLayers:true,noBlankCompositeFrames:true,oldSheetsAndLayersUnchanged:true,editorCompositeAndPngAndAtlasExact:true,atlasDimensions:[256,16],recoveryExtraCopyVerified:true},null,2));console.log('PASS 16 frames, rigid whole-face bounce, 2 layers, actual editor composites/PNG/atlas, existing content unchanged.');
})().catch(e=>{console.error(e);process.exitCode=1;});
