const fs = require('fs');
const crypto = require('crypto');
(async () => {
const d = 'output/wall-template-20261129';
const r = await fetch('http://127.0.0.1:8765/api/project?id=scene-284b6a89-1371-49ab-a14c-b264a80c0e7c');
if (!r.ok) throw Error(r.status);
const b = Buffer.from(await r.arrayBuffer());
fs.writeFileSync(d+'/before.json', b);
fs.writeFileSync(d+'/before.etag', r.headers.get('etag'));
fs.copyFileSync('C:/Users/Administrator/Desktop/Hana Caraka - Fantasy Interior [sample]/Wall/Wall1.png', d+'/Wall1-original.png');
fs.writeFileSync(d+'/original-sha256.json', JSON.stringify({project:crypto.createHash('sha256').update(b).digest('hex'),template:crypto.createHash('sha256').update(fs.readFileSync(d+'/Wall1-original.png')).digest('hex')},null,2));
console.log('Backed up', b.length, 'bytes', r.headers.get('etag'));
})();
