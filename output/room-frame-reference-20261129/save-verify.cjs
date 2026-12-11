const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const d=__dirname,read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,'')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const before=read('before.json'),candidate=read('candidate.json'),meta=read('before-meta.json'),diff=read('diff.json');
 const priorPath=path.join(d,'save-verification.json');
 const prior=fs.existsSync(priorPath)?read('save-verification.json'):null;
 const expected=prior?read('readback.json'):before,expectedETag=prior?prior.afterETag:meta.etag;
 const r=await fetch(meta.url,{cache:'no-store'});assert.equal(r.status,200);assert.equal(r.headers.get('etag'),expectedETag,'Project changed; no overwrite');assert.deepEqual(await r.json(),expected);
 if(prior){fs.copyFileSync(path.join(d,'readback.json'),path.join(d,'before-return-fix.json'));fs.writeFileSync(path.join(d,'before-return-fix-meta.json'),JSON.stringify(prior,null,2));}
 const put=await fetch(meta.url,{method:'PUT',headers:{'Content-Type':'application/json','X-Pixel-Editor':'1','If-Match':expectedETag},body:JSON.stringify(candidate)});
 fs.writeFileSync(path.join(d,'put-response.txt'),await put.text());assert.equal(put.status,200,'Save conflict or failure; do not retry blindly');
 const get=await fetch(meta.url,{cache:'no-store'});assert.equal(get.status,200);const bytes=Buffer.from(await get.arrayBuffer()),after=JSON.parse(bytes);fs.writeFileSync(path.join(d,'readback.json'),bytes);assert.deepEqual(after,candidate);
 const restored=structuredClone(after);restored.spriteSheets.splice(before.spriteSheets.length);restored.layers.splice(before.layers.length);delete restored.sceneAssembly;
 for(const c of diff.modifiedExisting){restored.spriteSheets[c.index]=before.spriteSheets[c.index];for(let i=0;i<before.layers.length;i++)if(before.layers[i].sheetIndex===c.index)restored.layers[i]=before.layers[i];}
 assert.deepEqual(restored,before);assert.deepEqual(after.spriteSheets[1],before.spriteSheets[1]);assert.deepEqual(after.layers.slice(3,6),before.layers.slice(3,6));
 assert.equal(after.sceneAssembly.objects.length,219);assert(after.sceneAssembly.objects.every(o=>o.x%8===0&&o.y%8===0));
 const report={putStatus:put.status,getStatus:get.status,beforeSha256:meta.sha256,afterSha256:sha(bytes),beforeETag:meta.etag,afterETag:get.headers.get('etag'),readbackEqualsCandidate:true,wallpaperUnchanged:true,correctedExistingSheets:diff.modifiedExisting,assemblyObjects:219,woodObjects:147,wallObjects:72,restorationExtraCopyPassed:true};
 fs.writeFileSync(path.join(d,'save-verification.json'),JSON.stringify(report,null,2));
 console.log('PASS PUT/GET 200: 219 independent 8px objects saved, wallpaper unchanged, corrected skirting materials saved; readback identical; ETag '+report.afterETag);
})().catch(e=>{console.error(e);process.exitCode=1;});
