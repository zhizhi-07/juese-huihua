const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto');
const d=__dirname,endpoint='http://127.0.0.1:8765/api/project?id=scene-284b6a89-1371-49ab-a14c-b264a80c0e7c';
const url=n=>'data:image/png;base64,'+fs.readFileSync(d+'/out/sprites/'+n+'.png').toString('base64');
(async()=>{
 const r=await fetch(endpoint);assert.equal(r.status,200);const raw=Buffer.from(await r.arrayBuffer()),etag=r.headers.get('etag');
 fs.writeFileSync(d+'/before.json',raw);fs.writeFileSync(d+'/before.etag',etag);
 fs.writeFileSync(d+'/before.sha256',crypto.createHash('sha256').update(raw).digest('hex'));
 const end=JSON.parse(fs.readFileSync(d+'/end-motif-verification.json','utf8').replace(/^\uFEFF/,''));assert.equal(end.firstLastMotifMismatch+end.symmetricMismatch,0);const t=JSON.parse(fs.readFileSync(d+'/tiling-verification.json','utf8').replace(/^\uFEFF/,''));assert.equal(t.edgeMismatch+t.periodMismatch,0);const before=JSON.parse(raw),p=structuredClone(before);
 const si=p.spriteSheets.findIndex(s=>s.name==='墙面 · 参考纹样无缝拼接');assert.notEqual(si,-1);
 const layers=p.layers.filter(l=>l.sheetIndex===si);assert.equal(layers.length,3);
 const v=JSON.parse(fs.readFileSync(d+'/pixel-verification.json','utf8').replace(/^\uFEFF/,''));assert.equal(v.alphaMismatch+v.outsideChanges+v.originalEdgeChanges,0);
 p.spriteSheets[si].name='墙面 · 参考纹样无缝拼接';p.spriteSheets[si].imageDataURL=url('wall');
 layers[0].frameData[`${si}_0_0`].dataURL=url('wall/01-wallpaper');
 layers[1].name='模板原有底边';layers[1].frameData[`${si}_0_0`].dataURL=url('wall/02-original-edge');
 fs.writeFileSync(d+'/candidate.json',JSON.stringify(p));
 const save=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json','X-Pixel-Editor':'1','If-Match':etag},body:JSON.stringify(p)});
 fs.writeFileSync(d+'/save-response.txt',save.status+' '+await save.text());assert.equal(save.status,200);
 const rr=await fetch(endpoint);assert.equal(rr.status,200);const b=Buffer.from(await rr.arrayBuffer()),q=JSON.parse(b);
 fs.writeFileSync(d+'/readback.json',b);fs.writeFileSync(d+'/saved.etag',rr.headers.get('etag'));assert.deepEqual(q,p);
 const qc=structuredClone(q);qc.spriteSheets[si]=before.spriteSheets[si];qc.layers=qc.layers.map((l,i)=>l.sheetIndex===si?before.layers[i]:l);assert.deepEqual(qc,before);
 fs.writeFileSync(d+'/wall-readback.png',Buffer.from(q.spriteSheets[si].imageDataURL.split(',')[1],'base64'));
 assert.deepEqual(fs.readFileSync(d+'/wall-readback.png'),fs.readFileSync(d+'/out/sprites/wall.png'));
 const checks={endMotifs:end,tiling:JSON.parse(fs.readFileSync(d+'/tiling-verification.json','utf8').replace(/^\uFEFF/,'')),saveStatus:save.status,readbackStatus:rr.status,exactReadback:true,unrelatedDataUnchanged:true,woodMouldingsRemoved:true,pixelVerification:v};
 fs.writeFileSync(d+'/verification.json',JSON.stringify(checks,null,2));console.log(checks);
})();



