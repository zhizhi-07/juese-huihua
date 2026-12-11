const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest.json'), 'utf8'));
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
for (const entry of manifest) {
  const target = path.resolve(root, entry.file);
  if (!target.startsWith(root + path.sep)) throw new Error('Target outside root');
  if (sha(path.join(__dirname, 'before', entry.backup)) !== entry.before) throw new Error('Backup mismatch: ' + entry.file);
  if (sha(target) !== entry.after) throw new Error('File changed since fix; refusing to overwrite: ' + entry.file);
}
for (const entry of manifest) {
  fs.copyFileSync(path.join(__dirname, 'before', entry.backup), path.join(root, entry.file));
  if (sha(path.join(root, entry.file)) !== entry.before) throw new Error('Restore verification failed');
}
console.log('PASS: restored original SHA256 for both runtime files in ' + root);
