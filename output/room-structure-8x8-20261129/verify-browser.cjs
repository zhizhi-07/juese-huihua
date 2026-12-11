const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const p=JSON.parse(fs.readFileSync(path.join(__dirname,'candidate.json'),'utf8'));
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  let puts=0;
  await context.route('**/api/project?*',r=>{
   if(r.request().method()==='PUT'){puts++;return r.abort();}
   return r.fulfill({status:200,contentType:'application/json',headers:{ETag:'"isolated-art-validation"'},body:JSON.stringify(p)});
  });
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/scene-assembler.html?project=scene-284b6a89-1371-49ab-a14c-b264a80c0e7c');
  await page.waitForFunction(()=>window.sceneAssembler?.ready);
  const checked=await page.evaluate(async raw=>{
   const project=sceneAssembler.project,renderer=new PE.CanvasManager(document.createElement('canvas'),project),out=[];
   for(let si=2;si<raw.spriteSheets.length;si++){
    const rendered=renderer.getCompositeImageData(si,0,0);
    const blob=await (await fetch(raw.layers[si+4].frameData[`${si}_0_0`].dataURL)).blob();
    const image=await createImageBitmap(blob),canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const c=canvas.getContext('2d');c.drawImage(image,0,0);const expected=c.getImageData(0,0,image.width,image.height);
    if(rendered.width!==image.width||rendered.height!==image.height)throw Error('Frame dimensions');
    if(!rendered.data.every((v,i)=>v===expected.data[i]))throw Error('Composite PNG mismatch '+si);
    out.push({sheet:project.spriteSheets[si].name,width:rendered.width,height:rendered.height});
   }
   return out;
  },p);
  assert.equal(checked.length,3);assert.deepEqual(errors,[]);assert.equal(puts,0);
  await page.getByRole('button',{name:'放置房屋结构 · 8×8完整拼接图集',exact:true}).click();
  assert.equal(await page.locator('.material.active').count(),1);
  await page.screenshot({path:path.join(__dirname,'editor-import-check.png')});
  fs.writeFileSync(path.join(__dirname,'browser-verification.json'),JSON.stringify({checked,errors,puts,passed:true},null,2));
  console.log('PASS isolated editor importer/renderer: all 3 materials pixel-identical to native PNG, selectable; no PUT and no errors.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
