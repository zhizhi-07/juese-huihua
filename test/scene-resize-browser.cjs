const {chromium}=require('C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    if(process.argv.includes('--before'))for(const file of ['scene-materials.js','studio.js'])await page.route('**/js/'+file+'?*',r=>r.fulfill({contentType:'text/javascript',body:require('node:fs').readFileSync('output/scene-resize-20261209/before/'+file,'utf8')}));
    let saved={version:'1.0',name:'尺寸隔离测试',palette:[],spriteSheets:[{name:'场景画布',frameWidth:4,frameHeight:4,actions:[{name:'场景',frames:[{sheetIndex:0,width:4,height:4}]}]}],layers:[{name:'场景',sheetIndex:0,visible:true,opacity:1,frameData:{}}]};
    let puts=0;
    await page.route('**/api/**',r=>{
      if(!r.request().url().includes('/api/project?'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
      if(r.request().method()==='PUT'){saved=r.request().postDataJSON();puts++;}
      return r.fulfill({status:200,contentType:'application/json',headers:{ETag:'"resize-test"'},body:JSON.stringify(saved)});
    });
    await page.goto('http://localhost:8765/index.html?project=scene-resize-isolated-test');
    await page.waitForFunction(()=>PE.app?.persistence?.ready);
    if(process.argv.includes('--before')){
      assert.equal(await page.locator('#resize-scene-canvas-btn').count(),0);
      assert.equal(await page.evaluate(()=>typeof PE.resizeSceneMaterial),'undefined');
      console.log('BEFORE: original scene editor has no resize entry or resize API');return;
    }
    const answers=[];let confirmCount=0;
    page.on('dialog',async d=>{if(d.type()==='confirm'){confirmCount++;const v=answers.shift();return v===false?d.dismiss():d.accept();}const v=answers.shift();if(v===null)return d.dismiss();await d.accept(v);});
    const resize=page.locator('#resize-scene-canvas-btn');assert(await resize.isVisible());
    await page.evaluate(()=>{
      const app=PE.app,p=app.project;
      PE.addSceneMaterial(p,'建筑',4,4);PE.addSceneMaterial(p,'不改的树',3,3);p.currentSheetIndex=1;
      const sheet=p.getCurrentSheet(),a=sheet.actions[0];a.frames.push(new PE.Frame(1,0,0,4,4));a.frames[0].duration=120;
      const layer=p.layers.find(l=>l.sheetIndex===1),im=PE.utils.createTransparentImageData(4,4);
      im.data.set([254,237,225,255],(1*4+1)*4);im.data.set([70,70,94,128],(3*4+3)*4);
      layer.frameData.set('1_0_0',im);layer.frameData.set('1_0_1',PE.utils.cloneImageData(im));
      const hd=p.addLayer('高清');hd.sheetIndex=1;hd.visible=false;
      const pixels=PE.utils.createTransparentImageData(8,8);pixels.data.fill(127);pixels.placement={x:0,y:0,w:4,h:4};hd.frameData.set('1_0_0',pixels);
      p.currentSheetIndex=1;app.history.clear();app.updateAll();
    });
    const snapshot=()=>page.evaluate(async()=>JSON.parse(await PE.app.exportManager.exportProject(false).text()));
    const before=await snapshot();
    assert(await page.evaluate(()=>[0,-1,1025,1.5,NaN].every(n=>{try{PE.resizeSceneMaterial(PE.app,n,4);return false;}catch{return true;}})));
    assert.deepEqual(await snapshot(),before);
    answers.push('6x7');await resize.click();
    assert.deepEqual(await page.evaluate(()=>{
      const p=PE.app.project,l=p.layers.find(l=>l.sheetIndex===1),im=l.frameData.get('1_0_0');
      return [p.getCurrentFrame().width,p.getCurrentFrame().height,im.width,im.height,...im.data.slice((1*6+1)*4,(1*6+1)*4+4),im.data[(6*6+5)*4+3],p.getCurrentAction().frames[1].width];
    }),[6,7,6,7,254,237,225,255,0,6]);
    assert.equal(confirmCount,0);
    const expanded=await snapshot();assert.deepEqual(expanded.spriteSheets[2],before.spriteSheets[2]);
    await page.locator('#undo-btn').click();assert.deepEqual(await snapshot(),before);
    await page.locator('#redo-btn').click();assert.deepEqual(await snapshot(),expanded);
    answers.push('2x2',false);await resize.click();assert.deepEqual(await snapshot(),expanded);
    answers.push('2x2',true);await resize.click();
    assert.deepEqual(await page.evaluate(()=>{const p=PE.app.project,hd=p.layers.find(l=>l.name==='高清').frameData.get('1_0_0');return [p.getCurrentFrame().width,hd.width,hd.height,hd.placement.w,hd.data[0],p.getCurrentFrame().duration];}),[2,4,4,2,127,120]);
    const cropped=await snapshot();
    await page.locator('#undo-btn').click();assert.deepEqual(await snapshot(),expanded);
    await page.locator('#redo-btn').click();assert.deepEqual(await snapshot(),cropped);
    assert.equal(puts,0);
    await page.getByRole('button',{name:'保存工程',exact:true}).click();
    await page.waitForFunction(()=>!PE.app.persistence.dirty);assert.equal(puts,1);assert.deepEqual(saved,cropped);
    await page.reload();await page.waitForFunction(()=>PE.app?.persistence?.ready);assert.deepEqual(await snapshot(),cropped);
    await page.evaluate(()=>{const p=PE.app.project;p.spriteSheets[0].name='original16_idle';PE.app.updateAll();});
    assert.equal(await resize.isVisible(),false);
    assert(await page.evaluate(()=>{try{PE.resizeSceneMaterial(PE.app,8,8);return false;}catch{return true;}}));
    assert.deepEqual(errors,[]);
    console.log('PASS: real Edge UI, scene-only, expansion pixel/alpha preservation, all frames and hidden HD layers, crop warning/cancel, undo/redo, duration/other material unchanged, mocked ETag save/reload; no real project writes');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
