const assert=require('node:assert/strict'),fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright'),{createCanvas}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'..');
async function main(){
  const output=path.join(root,'test/output/image-tools');await fs.mkdir(output,{recursive:true});
  const server=http.createServer(async(req,res)=>{
    if(req.method!=='GET'){res.writeHead(405).end();return;}
    const url=new URL(req.url,'http://localhost');
    if(url.pathname.startsWith('/api/')){res.writeHead(404,{'Content-Type':'application/json'}).end('{}');return;}
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    try{const data=await fs.readFile(file);res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);}catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch({channel:'msedge',headless:true});
    const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));page.on('dialog',dialog=>dialog.dismiss());
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?project=image-ui-test`);
    await page.waitForFunction(()=>window.PE?.app?.toolManager&&document.querySelector('.studio-loading')?.hidden);
    await page.evaluate(()=>{const a=PE.app;a.project.layers=[new PE.Layer('空白底图')];a.project.currentLayerIndex=0;a.persistence.ready=true;a.history.clear();a.updateAll();a.canvasManager.showGrid=false;a.canvasManager.centerView();});

    await page.getByRole('button',{name:'上传图片',exact:true}).evaluate(b=>b.click());
    await page.getByLabel('上传源图片').setInputFiles('C:/Users/Administrator/Desktop/Hana Caraka - FantasyInterior/Hana Caraka - Fantasy Interior/Color palette/color palette.png');
    await page.locator('[data-adapt]').click();
    assert.equal(await page.locator('[data-exact]').isChecked(),false);
    assert.equal(await page.locator('[data-palette]').inputValue(),'otterisk-96');
    assert.match(await page.locator('.pixel-import-dialog [data-status]').textContent(),/已自适应 Otterisk 96/);
    const result=await page.evaluate(()=>{const c=document.querySelector('[data-preview]'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,valid=new Set(PE.otterisk96.map(c=>c.join(',')));let count=0;for(let i=0;i<d.length;i+=4)if(d[i+3]){count++;if(!valid.has([...d.slice(i,i+3)].join(',')))return {valid:false};}return {valid:count>0,width:c.width,height:c.height};});
    assert(result.valid,'preview pixel colors must belong to Otterisk 96');
    await page.screenshot({path:path.join(output,'otterisk-96.png')});
    await page.locator('[data-fit]').click();
    await page.locator('.pixel-import-dialog button[data-place]').click();
    const placed=await page.evaluate(()=>{const p=PE.app.project,f=p.getCurrentFrame(),d=p.layers[p.currentLayerIndex].frameData.get(p.getFrameKey()).data,valid=new Set(PE.otterisk96.map(c=>c.join(',')));let count=0;for(let i=0;i<d.length;i+=4)if(d[i+3]){count++;if(!valid.has([...d.slice(i,i+3)].join(',')))return false;}return count>0;});
    assert(placed,'imported layer must use adapted pixels');
    assert.deepEqual(errors,[]);
    console.log('PASS: attached image upload, one-click adaptation, 96-color preview and actual imported layer',result);
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});



