const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),output=path.resolve(process.env.PALETTE_TEST_OUTPUT||path.join(root,'output/palette-recommend-20261206'));
async function main(){
  await fs.mkdir(output,{recursive:true});
  const server=http.createServer(async(req,res)=>{
    if(req.method!=='GET')return res.writeHead(405).end();
    const url=new URL(req.url,'http://localhost');
    if(url.pathname.startsWith('/api/'))return res.writeHead(404,{'Content-Type':'application/json'}).end('{}');
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
    try{const data=await fs.readFile(file);res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html'})[path.extname(file)]||'application/octet-stream');res.end(data);}catch{res.writeHead(404).end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser;
  try{
    browser=await chromium.launch({channel:'msedge',headless:true});
    const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?project=palette-recommend-test`);
    await page.waitForFunction(()=>window.PE?.app?.toolManager&&document.querySelector('.studio-loading')?.hidden);
    assert.equal(await page.locator('#palette-recommendation').count(),1,'drawing color recommendation must exist');
    await page.evaluate(()=>{
      const a=PE.app,p=a.project,f=p.getCurrentFrame(),layer=new PE.Layer('独立推荐测试');
      p.layers=[layer];p.currentLayerIndex=0;
      const image=new ImageData(f.width,f.height);image.data.set([11,22,33,255,74,169,77,255]);
      layer.frameData.set(p.getFrameKey(),image);a.persistence.ready=true;a.history.clear();a.updateAll();
      window.originalPixels=[...image.data];
    });
    async function assertSynced(label){
      const result=await page.evaluate(()=>{
        const c=PE.app.toolManager.primaryColor,expected=PE.recommendPaletteColor(c),button=document.querySelector('#palette-recommend-apply');
        const hex=PE.app.rgbToHex(expected.r,expected.g,expected.b).toUpperCase();
        const same=c.r===expected.r&&c.g===expected.g&&c.b===expected.b;
        return {label:button.textContent,hex,disabled:button.disabled,same,aria:button.getAttribute('aria-label')};
      });
      assert(result.label.includes(result.hex),label+': displayed recommendation');
      assert.equal(result.disabled,result.same,label+': exact color status');
      console.log('PASS:',label,result.hex);
    }
    await page.locator('#color-primary').fill('#2faf54');
    await assertSynced('native color picker');
    assert.deepEqual(await page.evaluate(()=>PE.app.toolManager.primaryColor),{r:47,g:175,b:84,a:255},'recommendation does not automatically change source color');
    await page.screenshot({path:path.join(output,'green-recommendation.png')});
    await page.getByLabel('颜色十六进制',{exact:true}).fill('#8f72bb');
    await assertSynced('HEX input');
    for(const name of ['明暗','鲜艳','色相']){
      await page.getByLabel('画笔颜色'+name,{exact:true}).fill(name==='色相'?'120':'65');
      await assertSynced(name+' slider');
    }
    await page.locator('#palette-container button[aria-label="取色 #4aa94d"]').click();
    await assertSynced('current-picture palette');
    await page.evaluate(()=>{const t=PE.app.toolManager;t.setTool('eyedropper');t.onMouseDown(1,0,0);t.onMouseUp(1,0);});
    await assertSynced('real eyedropper');
    await page.evaluate(()=>PE.app.setPrimaryColor({r:47,g:175,b:84,a:128}));
    await page.locator('#palette-recommend-apply').click();
    const applied=await page.evaluate(()=>{
      const a=PE.app,c=a.toolManager.primaryColor,p=a.project,d=p.getCurrentLayer().frameData.get(p.getFrameKey()).data;
      return {c,palette:PE.otterisk96.some(rgb=>rgb.every((v,i)=>v===[c.r,c.g,c.b][i])),unchanged:JSON.stringify([...d])===JSON.stringify(originalPixels),hex:document.querySelector('input[aria-label="颜色十六进制"]').value};
    });
    assert(applied.palette);assert(applied.unchanged,'applying recommendation must not recolor existing pixels');assert.equal(applied.c.a,128);
    assert.equal(applied.hex.toLowerCase(),'#'+[applied.c.r,applied.c.g,applied.c.b].map(v=>v.toString(16).padStart(2,'0')).join(''));
    await assertSynced('applied recommendation and exact-color status');
    const drawn=await page.evaluate(()=>{
      const a=PE.app,p=a.project,t=a.toolManager;t.setBrushSize(1);t.setTool('pencil');t.clearSelection();t.onMouseDown(2,2,0);t.onMouseUp(2,2);
      const image=p.getCurrentLayer().frameData.get(p.getFrameKey()),i=(2*image.width+2)*4;
      return {pixel:[...image.data.slice(i,i+4)],before:[...image.data.slice(0,8)],color:t.primaryColor};
    });
    assert.deepEqual(drawn.pixel,[applied.c.r,applied.c.g,applied.c.b,128]);
    assert.deepEqual(drawn.before,[11,22,33,255,74,169,77,255]);
    await page.evaluate(()=>PE.app.history.undo(PE.app.project));
    assert.equal(await page.evaluate(()=>{const p=PE.app.project,d=p.getCurrentLayer().frameData.get(p.getFrameKey()).data;return JSON.stringify([...d])===JSON.stringify(originalPixels);}),true,'drawing remains undoable');
    await page.evaluate(()=>PE.app.setPrimaryColor({r:47,g:175,b:84,a:255}));
    await page.setViewportSize({width:1000,height:800});
    assert(await page.locator('#palette-recommendation').isVisible());
    const bounds=await page.locator('#palette-recommend-apply').boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=1000,'recommendation fits sidebar');
    await page.screenshot({path:path.join(output,'compact-recommendation.png')});
    assert.deepEqual(errors,[]);
    console.log('PASS: click applies palette RGB and preserves alpha; existing pixels untouched; new pencil stroke uses suggested color, undo works; compact layout; no page errors or real API writes.');
  }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
