const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const output = path.resolve(process.env.PALETTE_TEST_OUTPUT || path.join(root, 'output/palette-detail-fix-20261206'));
async function main() {
  await fs.mkdir(output, {recursive:true});
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'GET') return res.writeHead(405).end();
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return res.writeHead(404, {'Content-Type':'application/json'}).end('{}');
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    try {
      const data = await fs.readFile(file);
      res.setHeader('Content-Type', ({'.js':'text/javascript', '.css':'text/css', '.html':'text/html'})[path.extname(file)] || 'application/octet-stream');
      res.end(data);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({channel:'msedge', headless:true});
    const page = await browser.newPage({viewport:{width:1440, height:1100}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?project=palette-isolated-test`);
    await page.waitForFunction(() => window.PE?.app?.toolManager && document.querySelector('.studio-loading')?.hidden);
    const png = await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width=12; c.height=8;
      const ctx=c.getContext('2d'), data=ctx.createImageData(12,8);
      PE.otterisk96.forEach((rgb,i)=>data.data.set([...rgb,255],i*4));
      ctx.putImageData(data,0,0); return c.toDataURL().split(',')[1];
    });
    await page.getByRole('button', {name:'上传图片', exact:true}).evaluate(b=>b.click());
    await page.getByLabel('上传源图片').setInputFiles({name:'96-color-detail-fixture.png', mimeType:'image/png', buffer:Buffer.from(png,'base64')});
    await page.locator('.pixel-import-dialog details > summary').click();
    await page.locator('[data-grid-clean]').selectOption('0');
    await page.locator('[data-cell-w]').fill('1');
    await page.locator('[data-off-x]').fill('0');
    await page.locator('[data-off-y]').fill('0');
    await page.locator('[data-adapt]').click();
    assert.equal(await page.locator('[data-colors]').inputValue(),'0');
    assert.match(await page.locator('[data-colors] option:checked').textContent(),/不额外减色/);
    async function checkExact(label) {
      const result = await page.locator('[data-preview]').evaluate(c => {
        const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        const valid=c.width===12&&c.height===8&&PE.otterisk96.every((rgb,i)=>rgb.every((v,k)=>data[i*4+k]===v)&&data[i*4+3]===255);
        return {valid,width:c.width,height:c.height,colors:new Set(Array.from({length:data.length/4},(_,i)=>[...data.slice(i*4,i*4+3)].join(','))).size};
      });
      assert(result.valid, label+': '+JSON.stringify(result));
      assert.equal(result.colors,96);
      console.log('PASS:',label,JSON.stringify(result));
    }
    await checkExact('one-click grid preview preserves all 96 colors');
    await page.screenshot({path:path.join(output,'fixed-dialog.png')});
    await page.locator('[data-palette]').selectOption('otterisk-96');
    await checkExact('standard grid preview');
    await page.locator('[data-colors]').selectOption('8');
    const reduced=await page.locator('[data-preview]').evaluate(c=>{
      const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return new Set(Array.from({length:d.length/4},(_,i)=>[...d.slice(i*4,i*4+3)].join(','))).size;
    });
    assert.equal(reduced,8);
    await page.locator('[data-colors]').selectOption('0');
    await page.locator('[data-mode="scale"]').click();
    await page.getByLabel('像素宽度',{exact:true}).fill('12');
    await page.locator('[data-palette]').selectOption('otterisk-96-cozy');
    await checkExact('legacy mode scale preview');
    await page.locator('[data-palette]').selectOption('original');
    await checkExact('original mode untouched');
    await page.locator('[data-palette]').selectOption('otterisk-96-cozy');
    await page.evaluate(()=>{const a=PE.app;a.project.layers=[new PE.Layer('空白测试')];a.project.currentLayerIndex=0;a.persistence.ready=true;a.history.clear();a.updateAll();});
    await page.locator('button[data-place]').click();
    const placed=await page.evaluate(()=>{
      const p=PE.app.project,d=p.layers[p.currentLayerIndex].frameData.get(p.getFrameKey()).data;
      const actual=new Set();for(let i=0;i<d.length;i+=4)if(d[i+3])actual.add([...d.slice(i,i+3)].join(','));
      return {colors:actual.size,all:PE.otterisk96.every(c=>actual.has(c.join(',')))};
    });
    assert.deepEqual(placed,{colors:96,all:true});
    assert.deepEqual(errors,[]);
    console.log('PASS: explicit 8-color opt-in, actual placed layer has all 96 colors; no page errors; no live API writes.');
  } finally {
    await browser?.close();
    await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
