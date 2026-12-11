const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'candidate.json'),'utf8'));
 const expected='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'out/sprites/HouseOnly_RoomProof.png')).toString('base64');
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1360,height:980},acceptDownloads:true});let puts=0;
  await context.route('**/api/project?*',r=>{if(r.request().method()==='PUT'){puts++;return r.abort();}return r.fulfill({status:200,contentType:'application/json',headers:{ETag:'"isolated-reference-frame"'},body:JSON.stringify(raw)});});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/scene-assembler.html?project=scene-284b6a89-1371-49ab-a14c-b264a80c0e7c');
  await page.waitForFunction(()=>window.sceneAssembler?.ready);
  const result=await page.evaluate(async expected=>{
   const project=sceneAssembler.project,scene=sceneAssembler.scene,renderer=new PE.CanvasManager(document.createElement('canvas'),project);
   const canvas=document.createElement('canvas');canvas.width=180;canvas.height=180;const c=canvas.getContext('2d');
   const cache=new Map();
   for(const o of scene.objects){
    const si=project.spriteSheets.findIndex(s=>s.name===o.material),ai=project.spriteSheets[si].actions.findIndex(a=>a.name===o.variant);
    const key=si+'_'+ai;if(!cache.has(key)){
     const im=renderer.getCompositeImageData(si,ai,0);if(im.width!==8||im.height!==8)throw Error('Not an 8x8 object');
     const t=document.createElement('canvas');t.width=t.height=8;t.getContext('2d').putImageData(im,0,0);cache.set(key,t);
    }
    if(o.x%8||o.y%8)throw Error('Non-grid object');c.drawImage(cache.get(key),o.x,o.y);
   }
   const image=await createImageBitmap(await(await fetch(expected)).blob());
   const e=document.createElement('canvas');e.width=e.height=180;e.getContext('2d').drawImage(image,0,0);
   const actual=c.getImageData(0,0,180,180),want=e.getContext('2d').getImageData(0,0,180,180);
   if(!actual.data.every((v,i)=>v===want.data[i]))throw Error('Actual independent object assembly differs from native target');
   const full=renderer.getCompositeImageData(project.spriteSheets.length-1,0,0);
   if(!full.data.every((v,i)=>v===want.data[i]))throw Error('Wall/frame layers differ from actual assembly');
   return {objects:scene.objects.length,uniqueTiles:cache.size,width:180,height:180,pixelEqual:true};
  },expected);
  assert.equal(result.objects,219);assert.deepEqual(errors,[]);assert.equal(puts,0);
  await page.locator('#play').click();
  const downloaded=page.waitForEvent('download');await page.locator('#png').click();await(await downloaded).saveAs(path.join(__dirname,'assembled-editor-export.png'));
  await page.screenshot({path:path.join(__dirname,'assembly-ui.png')});
  fs.writeFileSync(path.join(__dirname,'browser-verification.json'),JSON.stringify({...result,puts,errors,passed:true},null,2));
  console.log('PASS: 219 separate 8px objects render exactly to target; 180x180 layered material matches; actual assembler PNG exported; no PUT.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
