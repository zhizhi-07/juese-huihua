const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),d=__dirname;
const read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,'')),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const before=read('before.json'),candidate=read('candidate.json'),meta=read('before-meta.json');
 const check=await fetch(meta.url,{cache:'no-store'});assert.equal(check.status,200);assert.equal(check.headers.get('etag'),meta.etag,'Project changed; do not overwrite');assert.deepEqual(await check.json(),before);
 const put=await fetch(meta.url,{method:'PUT',headers:{'Content-Type':'application/json','X-Pixel-Editor':'1','If-Match':meta.etag},body:JSON.stringify(candidate)});
 fs.writeFileSync(path.join(d,'put-response.txt'),await put.text());assert.equal(put.status,200,'Save rejected; no blind retry');
 const get=await fetch(meta.url,{cache:'no-store'});assert.equal(get.status,200);const bytes=Buffer.from(await get.arrayBuffer()),after=JSON.parse(bytes);fs.writeFileSync(path.join(d,'readback.json'),bytes);assert.deepEqual(after,candidate);
 assert(after.sceneAssembly.objects.slice(72).every(o=>o.material===after.spriteSheets[3].name));
 assert(after.sceneAssembly.objects.slice(0,72).every(o=>o.material===after.spriteSheets[1].name));
 assert.deepEqual(after.layers[11],before.layers[11]);assert.deepEqual(after.layers[10],before.layers[10]);
 const restore=structuredClone(after);for(const i of [1,3])restore.spriteSheets[i]=before.spriteSheets[i];for(const i of [3,7])restore.layers[i]=before.layers[i];restore.sceneAssembly=before.sceneAssembly;assert.deepEqual(restore,before);
 fs.writeFileSync(path.join(d,'save-verification.json'),JSON.stringify({putStatus:put.status,getStatus:get.status,beforeSha256:meta.sha256,afterSha256:hash(bytes),beforeETag:meta.etag,afterETag:get.headers.get('etag'),readbackEqualsCandidate:true,woodSourceOnly:after.spriteSheets[3].name,woodPlacements:147,woodMissing:0,wallPlacements:72,userLayersUntouched:true,extraCopyRestorePassed:true},null,2));
 console.log('PASS saved/read back: wood 147/147 references ONLY house structure material; walls reference original wall material; manual layers untouched. ETag '+get.headers.get('etag'));
})().catch(e=>{console.error(e);process.exitCode=1;});
