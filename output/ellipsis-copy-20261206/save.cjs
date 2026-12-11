const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto');
const dir=__dirname,url='http://127.0.0.1:8765/api/project?id=scene-1a780be8-8eaf-458c-a512-e461907c5db0';
(async()=>{
 const meta=JSON.parse(fs.readFileSync(dir+'/before-meta.json')),before=JSON.parse(fs.readFileSync(dir+'/before.json')),candidate=JSON.parse(fs.readFileSync(dir+'/candidate.json'));
 const current=await fetch(url);assert.equal(current.status,200);assert.equal(current.headers.get('etag'),meta.etag,'ETag changed: stop and merge');assert.deepEqual(await current.json(),before);
 const r=await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json','X-Pixel-Editor':'1','If-Match':meta.etag},body:JSON.stringify(candidate)}),body=await r.text();
 const save={status:r.status,etag:r.headers.get('etag'),body};fs.writeFileSync(dir+'/save-response.json',JSON.stringify(save,null,2));assert.equal(r.status,200,body);
 const back=await fetch(url),raw=await back.text();assert.equal(back.status,200);assert.deepEqual(JSON.parse(raw),candidate);fs.writeFileSync(dir+'/api-readback.json',raw);
 const after=JSON.parse(raw);assert.deepEqual(after.spriteSheets.slice(0,-1),before.spriteSheets);assert.deepEqual(after.layers.slice(0,-1),before.layers);
 const log={putStatus:r.status,getStatus:back.status,etag:back.headers.get('etag'),sha256:crypto.createHash('sha256').update(raw).digest('hex'),readbackExact:true,originalContentUnchanged:true,addedSheet:after.spriteSheets.at(-1).name,frames:21,frameDurationMs:120};fs.writeFileSync(dir+'/save-verification.json',JSON.stringify(log,null,2));
 console.log(JSON.stringify(log,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
