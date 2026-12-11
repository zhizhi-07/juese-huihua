const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=process.env.PALETTE_TEST_OUTPUT||path.join(root,'output/palette-strict-20261207');
async function main(){
  const server=http.createServer(async(req,res)=>{
    if(req.method!=='GET')return res.writeHead(405).end();
    const url=new URL(req.url,'http://localhost');if(url.pathname.startsWith('/api/'))return res.writeHead(404,{'Content-Type':'application/json'}).end('{}');
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
    try{const data=await fs.readFile(file);res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html'})[path.extname(file)]||'application/octet-stream');res.end(data);}catch{res.writeHead(404).end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
  try{
    browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?project=isolated-smooth-test`);
    await page.waitForFunction(()=>window.PE?.app?.toolManager&&document.querySelector('.studio-loading')?.hidden);
    await page.getByRole('button',{name:'上传图片',exact:true}).evaluate(b=>b.click());
    await page.getByLabel('上传源图片').setInputFiles('C:/Users/Administrator/Desktop/unnamed (2).jpg');
    await page.waitForFunction(()=>document.querySelector('[data-size-badge]').textContent.includes('真像素'));
    await page.locator('.pixel-import-dialog details>summary').click();
    await page.locator('[data-grid-clean]').selectOption('0');
    await page.evaluate(()=>{
      const c=document.querySelector('[data-preview]'),i=c.getContext('2d').getImageData(0,0,c.width,c.height);
      window.originalPreview={width:c.width,height:c.height,data:[...i.data]};
    });
    await page.locator('[data-adapt]').click();
    assert.match(await page.locator('[data-palette] option:checked').textContent(),/严格限色.*护结构/);
    assert.match(await page.locator('.pixel-import-dialog [data-status]').textContent(),/严格限色/);
    const smooth=await page.evaluate(()=>{
      const c=document.querySelector('[data-preview]'),actual=c.getContext('2d').getImageData(0,0,c.width,c.height);
      const expected=new ImageData(originalPreview.width,originalPreview.height);expected.data.set(originalPreview.data);PE.adaptOtterisk96Cozy(expected);
      window.smoothExpected={width:actual.width,height:actual.height,data:[...actual.data]};
      const colors=new Set();for(let i=0;i<actual.data.length;i+=4)colors.add([...actual.data.slice(i,i+3)].join(','));
      const valid=new Set(PE.otterisk96.map(c=>c.join(',')));const allValid=[...colors].every(k=>valid.has(k));
      return {allValid,exact:actual.data.every((v,i)=>v===expected.data[i]),colors:colors.size,width:actual.width,height:actual.height,alpha:actual.data.every((v,i)=>i%4!==3||v===originalPreview.data[i])};
    });
    assert(smooth.exact&&smooth.alpha);assert(smooth.colors<=96&&smooth.allValid,'every visible preview RGB must belong to fixed96');
    await page.screenshot({path:path.join(out,'actual-import-dialog.png')});
    await page.locator('[data-palette]').selectOption('otterisk-96');
    assert.match(await page.locator('[data-palette] option:checked').textContent(),/直接匹配/);
    assert.equal(await page.locator('[data-preview]').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,valid=new Set(PE.otterisk96.map(c=>c.join(',')));for(let i=0;i<d.length;i+=4)if(d[i+3]&&!valid.has([...d.slice(i,i+3)].join(',')))return false;return true;}),true);
    await page.locator('[data-palette]').selectOption('original');
    assert.equal(await page.locator('[data-preview]').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.every((v,i)=>v===originalPreview.data[i])),true,'original path remains byte-exact');
    await page.locator('[data-palette]').selectOption('otterisk-96-cozy');await page.locator('[data-colors]').selectOption('8');
    assert.equal(await page.locator('[data-preview]').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=new Set();for(let i=0;i<d.length;i+=4)if(d[i+3])s.add([...d.slice(i,i+3)].join(','));return s.size;}),8);
    await page.evaluate(()=>{const a=PE.app,p=a.project;p.getCurrentAction().frames=[new PE.Frame(0,0,0,256,256)];p.currentFrameIndex=0;p.layers=[new PE.Layer('独立测试')];p.currentLayerIndex=0;a.persistence.ready=true;a.history.clear();a.updateAll();});
    await page.locator('[data-colors]').selectOption('0');
    await page.locator('button[data-place]').click();
    const placed=await page.evaluate(()=>{const p=PE.app.project,f=p.getCurrentFrame(),d=p.getCurrentLayer().frameData.get(p.getFrameKey()).data,e=smoothExpected,x=Math.floor((f.width-e.width)/2),y=Math.floor((f.height-e.height)/2);for(let yy=0;yy<e.height;yy++)for(let xx=0;xx<e.width;xx++)for(let k=0;k<4;k++)if(d[((yy+y)*f.width+xx+x)*4+k]!==e.data[(yy*e.width+xx)*4+k])return false;return true;});
    assert(placed,'actual imported layer equals the verified preview pixel-for-pixel');
    assert.deepEqual(errors,[]);
    console.log('PASS: actual user JPG upload; original preview byte-exact; strict structure preview equals algorithm and all RGB belong to96, alpha and dimensions retained; strict96 membership; explicit8 colors; placed layer pixel-exact; no page errors or live API writes.',smooth);
  }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
