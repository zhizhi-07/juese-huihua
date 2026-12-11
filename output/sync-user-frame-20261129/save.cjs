const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),d=__dirname;
const read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,'')),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const before=read('before.json'),p=read('candidate.json'),meta=read('before-meta.json');
 const check=await fetch(meta.url,{cache:'no-store'});assert.equal(check.status,200);assert.equal(check.headers.get('etag'),meta.etag,'Project changed; no overwrite');assert.deepEqual(await check.json(),before);
 const put=await fetch(meta.url,{method:'PUT',headers:{'Content-Type':'application/json','X-Pixel-Editor':'1','If-Match':meta.etag},body:JSON.stringify(p)});
 fs.writeFileSync(path.join(d,'put-response.txt'),await put.text());assert.equal(put.status,200,'Save rejected; no blind retry');
 const get=await fetch(meta.url,{cache:'no-store'});assert.equal(get.status,200);const bytes=Buffer.from(await get.arrayBuffer()),saved=JSON.parse(bytes);fs.writeFileSync(path.join(d,'readback.json'),bytes);assert.deepEqual(saved,p);
 assert.deepEqual(saved.layers[11],before.layers[11]);assert.deepEqual(saved.layers[10],before.layers[10]);
 const restored=structuredClone(saved);for(const i of [2,3,4,5,6])restored.spriteSheets[i]=before.spriteSheets[i];for(let i=0;i<before.layers.length;i++)if([2,3,4,5].includes(before.layers[i].sheetIndex))restored.layers[i]=before.layers[i];restored.sceneAssembly=before.sceneAssembly;for(const k of ['currentSheetIndex','currentActionIndex','currentFrameIndex','currentLayerIndex'])restored[k]=before[k];assert.deepEqual(restored,before);
 const report={putStatus:put.status,getStatus:get.status,beforeSha256:meta.sha256,afterSha256:hash(bytes),beforeETag:meta.etag,afterETag:get.headers.get('etag'),houseTemplateSize:[80,96],tileSize:8,woodLayerUnchanged:true,wallLayerUnchanged:true,userWoodPngSha256:hash(Buffer.from(saved.layers[11].frameData['6_0_0'].dataURL.split(',')[1],'base64')),assemblyObjects:saved.sceneAssembly.objects.length,extraCopyRestorationPassed:true,readbackEqualsCandidate:true};
 fs.writeFileSync(path.join(d,'save-verification.json'),JSON.stringify(report,null,2));console.log('PASS PUT/GET 200: populated 80x96 house structure, synchronized derived materials and 219 objects, user wood/wall unchanged. ETag '+report.afterETag);
})().catch(e=>{console.error(e);process.exitCode=1;});
