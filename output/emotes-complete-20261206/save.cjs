const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict'),dir=__dirname,url='http://localhost:8765/api/project?id=scene-1a780be8-8eaf-458c-a512-e461907c5db0',meta=JSON.parse(fs.readFileSync(dir+'/meta.json'));
const curl=args=>cp.execFileSync('curl.exe',['--noproxy','*','--max-time','15','-s',...args]);
curl(['-D',dir+'/current-headers.txt','-o',dir+'/current.json',url]);assert.equal(fs.readFileSync(dir+'/current-headers.txt','utf8').match(/^ETag:\s*(.+)$/im)[1].trim(),meta.etag,'Concurrent edit: stop');assert.deepEqual(JSON.parse(fs.readFileSync(dir+'/current.json')),JSON.parse(fs.readFileSync(dir+'/before.json')));
curl(['-D',dir+'/save-headers.txt','-o',dir+'/save-response.json','-X','PUT','-H','Content-Type: application/json','-H','X-Pixel-Editor: 1','-H','If-Match: '+meta.etag,'--data-binary','@'+dir+'/candidate.json',url]);assert(/HTTP\/1.1 200/.test(fs.readFileSync(dir+'/save-headers.txt','utf8')));curl(['-o',dir+'/api-readback.json',url]);assert.deepEqual(JSON.parse(fs.readFileSync(dir+'/api-readback.json')),JSON.parse(fs.readFileSync(dir+'/candidate.json')));console.log('PUT200; full API readback equals verified candidate.');


