const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),cp=require('child_process'),png=require('../../scripts/png.cjs'),dir=__dirname;
const before=JSON.parse(fs.readFileSync(dir+'/before.json')),p=structuredClone(before),li=p.layers.findIndex(l=>l.name==='无语气泡'),bubble=p.layers[li],si=bubble.sheetIndex;
const face={name:'表情',sheetIndex:si,visible:true,locked:false,opacity:1,isGroup:false,frameData:{}};bubble.name='气泡';let counts=[];
for(let f=0;f<21;f++){
const key=`${si}_0_${f}`,fd=bubble.frameData[key],old=png.decode(Buffer.from(fd.dataURL.split(',')[1],'base64')),bd=new Uint8Array(old.data),ed=new Uint8Array(old.data.length);let count=0;
if(f>=6&&f<=15)for(let y=4;y<=10;y++)for(let x=3;x<=12;x++){let i=(y*16+x)*4,c=Buffer.from(old.data.slice(i,i+4)).toString('hex');if(c==='2f3b3dff'){ed.set(old.data.slice(i,i+4),i);bd.set([253,245,241,255],i);count++;}}
if(f>=6&&f<=15)assert.equal(count,12);
for(let i=0;i<256;i++)assert.deepEqual([...((ed[i*4+3]?ed:bd).slice(i*4,i*4+4))],[...old.data.slice(i*4,i*4+4)]);
fd.dataURL='data:image/png;base64,'+png.encode(16,16,bd).toString('base64');face.frameData[key]={width:16,height:16,dataURL:'data:image/png;base64,'+png.encode(16,16,ed).toString('base64')};counts.push(count);
if(f===7){fs.writeFileSync(dir+'/bubble.png',png.encode(16,16,bd));fs.writeFileSync(dir+'/expression.png',png.encode(16,16,ed));}
}
p.layers.splice(li+1,0,face);const restore=structuredClone(p);restore.layers.splice(li+1,1);restore.layers[li]=before.layers[li];assert.deepEqual(restore,before);fs.writeFileSync(dir+'/recovery-extra-copy.json',JSON.stringify(restore));fs.writeFileSync(dir+'/candidate.json',JSON.stringify(p));
let headers=fs.readFileSync(dir+'/headers.txt','utf8'),etag=headers.match(/^ETag:\s*(.+)$/im)[1].trim();fs.writeFileSync(dir+'/meta.json',JSON.stringify({etag,sha256:crypto.createHash('sha256').update(fs.readFileSync(dir+'/before.json')).digest('hex')}));
cp.execFileSync('curl.exe',['--noproxy','*','--max-time','15','-s','-D',dir+'/save-headers.txt','-o',dir+'/save-response.json','-X','PUT','-H','Content-Type: application/json','-H','X-Pixel-Editor: 1','-H','If-Match: '+etag,'--data-binary','@'+dir+'/candidate.json','http://localhost:8765/api/project?id=scene-1a780be8-8eaf-458c-a512-e461907c5db0']);assert(/HTTP\/1.1 200/.test(fs.readFileSync(dir+'/save-headers.txt','utf8')));
cp.execFileSync('curl.exe',['--noproxy','*','--max-time','15','-s','-o',dir+'/api-readback.json','http://localhost:8765/api/project?id=scene-1a780be8-8eaf-458c-a512-e461907c5db0']);assert.deepEqual(JSON.parse(fs.readFileSync(dir+'/api-readback.json')),p);fs.writeFileSync(dir+'/verification.json',JSON.stringify({layers:['气泡','表情'],frames:21,expressionPixels:counts,compositeExactAllFrames:true,metadataUnchanged:true,recoveryExtraCopyVerified:true,readbackExact:true},null,2));console.log('Saved and verified two layers; all 21 composites unchanged.');
