const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'manifest.json'),'utf8'));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
for(const e of manifest.files){
  const target=path.resolve(root,e.file);if(!target.startsWith(root+path.sep))throw new Error('Target outside root');
  if(sha(path.join(__dirname,'before',e.backup))!==e.before)throw new Error('Backup hash mismatch');
  if(sha(target)!==e.after)throw new Error('File changed since fix; refusing to overwrite: '+e.file);
}
for(const e of manifest.files){fs.copyFileSync(path.join(__dirname,'before',e.backup),path.join(root,e.file));if(sha(path.join(root,e.file))!==e.before)throw new Error('Restore hash mismatch');}
console.log('PASS: restored both original runtime files with matching SHA256 in '+root);
