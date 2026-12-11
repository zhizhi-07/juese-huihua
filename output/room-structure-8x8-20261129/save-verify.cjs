const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const d=__dirname,read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,''));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const before=read('before.json'),candidate=read('candidate.json'),meta=read('before-meta.json');
 const preflight=await fetch(meta.url,{cache:'no-store'});assert.equal(preflight.status,200);
 assert.equal(preflight.headers.get('etag'),meta.etag,'Project changed: candidate retained, no PUT');
 assert.deepEqual(await preflight.json(),before,'Project changed: no overwrite');
 const put=await fetch(meta.url,{method:'PUT',headers:{'Content-Type':'application/json','X-Pixel-Editor':'1','If-Match':meta.etag},body:JSON.stringify(candidate)});
 const message=await put.text();fs.writeFileSync(path.join(d,'put-response.txt'),message);
 assert.equal(put.status,200,'Save rejected; do not retry with a new ETag');
 const get=await fetch(meta.url,{cache:'no-store'});assert.equal(get.status,200);
 const bytes=Buffer.from(await get.arrayBuffer()),after=JSON.parse(bytes);
 fs.writeFileSync(path.join(d,'readback.json'),bytes);assert.deepEqual(after,candidate);
 const reverse=structuredClone(after);reverse.spriteSheets.splice(before.spriteSheets.length);reverse.layers.splice(before.layers.length);assert.deepEqual(reverse,before);
 const files=['Structure_8x8','Structure_template_redrawn','Skirting_8x8'];
 for(let i=0;i<files.length;i++){
  const si=before.spriteSheets.length+i,layer=after.layers[before.layers.length+i],image=layer.frameData[`${si}_0_0`];
  assert.deepEqual(Buffer.from(image.dataURL.split(',')[1],'base64'),fs.readFileSync(path.join(d,'out/sprites',files[i]+'.png')));
 }
 const report={putStatus:put.status,getStatus:get.status,beforeSha256:meta.sha256,afterSha256:hash(bytes),beforeETag:meta.etag,afterETag:get.headers.get('etag'),addedSheets:files.length,addedLayers:files.length,existingDataUnchanged:true,readbackEqualsCandidate:true,embeddedPngBytesEqualNative:true,extraCopyRestorationPassed:true};
 fs.writeFileSync(path.join(d,'save-verification.json'),JSON.stringify(report,null,2));
 console.log('PASS PUT/GET 200. Three complete material sheets saved; all existing data unchanged; PNG bytes verified; ETag '+report.afterETag);
})().catch(e=>{console.error(e);process.exitCode=1;});
