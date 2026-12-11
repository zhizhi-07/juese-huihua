const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto');
const dir=__dirname,url='http://127.0.0.1:8765/api/project?id=scene-1a780be8-8eaf-458c-a512-e461907c5db0';
(async()=>{
const before=JSON.parse(fs.readFileSync(dir+'/before.json')),candidate=JSON.parse(fs.readFileSync(dir+'/candidate.json')),meta=JSON.parse(fs.readFileSync(dir+'/before-meta.json'));
const current=await fetch(url);assert.equal(current.status,200);assert.equal(current.headers.get('etag'),meta.etag,'Concurrent edit: stop and merge');assert.deepEqual(await current.json(),before);
const r=await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json','X-Pixel-Editor':'1','If-Match':meta.etag},body:JSON.stringify(candidate)}),body=await r.text();fs.writeFileSync(dir+'/save-response.json',JSON.stringify({status:r.status,body},null,2));assert.equal(r.status,200,body);
const back=await fetch(url),raw=await back.text();assert.equal(back.status,200);assert.deepEqual(JSON.parse(raw),candidate);fs.writeFileSync(dir+'/api-readback.json',raw);
const result={putStatus:r.status,getStatus:back.status,etag:back.headers.get('etag'),sha256:crypto.createHash('sha256').update(raw).digest('hex'),readbackExact:true,modifiedOnly:'existing bubble frame pixels',frames:21,durationMs:120};fs.writeFileSync(dir+'/save-verification.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
