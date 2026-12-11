const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const before = fs.readFileSync(path.join(__dirname, 'before/pixel-import.js'), 'utf8');
let code = before;
const mapper = `PE.adaptOtterisk96=function(image){
  const d=image.data,labList=PE._otterisk96Lab;
  const mapped=new Map(labList.map(p=>[p.key,p.rgb]));
  // Map each source color independently; frequency must not erase small details.
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];
    let chosen=mapped.get(key);
    if(!chosen){
      const lab=PE._rgbToOklab(d[i],d[i+1],d[i+2]),cSrc=Math.hypot(lab[1],lab[2]);
      let best=Infinity;
      for(const p of labList){
        const dL=p.lab[0]-lab[0],da=p.lab[1]-lab[1],db=p.lab[2]-lab[2];
        let dist=dL*dL+2.2*(da*da+db*db);
        if(cSrc>0.042&&p.c<0.016)dist+=0.012;
        if(cSrc<0.024&&p.c>0.025)dist+=0.015;
        if(dist<best){best=dist;chosen=p.rgb;}
      }
      mapped.set(key,chosen);
    }
    d.set(chosen,i);
  }
  return image;
};
`;
code = code.slice(0, code.indexOf('PE.adaptOtterisk96=function')) + mapper + code.slice(code.indexOf('// Prune rare anti-alias'));
const legacy = `// Keep the legacy mode ID, but never lift, merge or force dark colors by default.
PE.adaptOtterisk96Cozy=function(image,maxColors=0){
  const adapted=PE.adaptOtterisk96(image);
  return maxColors>0?PE.pruneRareColors(adapted,maxColors):adapted;
};
`;
code = code.slice(0, code.indexOf('// Otterisk 96 Cozy Storybook')) + legacy + code.slice(code.indexOf('PE.quantizeImage='));
code = code.replace('Otterisk 96 治愈氛围（#2f3b3d描边）', 'Otterisk 96 逐色适配（保留细节）')
  .replace('>Otterisk 治愈氛围</button>', '>Otterisk 96 逐色适配</button>')
  .replace('>自动精简</option>', '>不额外减色</option>');
const status = "      status.textContent=summaryText+(fits?''";
if (!code.includes(status)) throw new Error('status anchor missing');
code = code.replace(status, "      if(!isExact&&!hd.checked&&palette.value.startsWith('otterisk-96'))summaryText+='；Otterisk 96 逐色适配'+(Number(colors.value)>0?'（主动限制 '+colors.value+' 色）':'（不额外减色）');\n" + status);
const indexBefore = fs.readFileSync(path.join(__dirname, 'before/index.html'), 'utf8');
const indexAfter = indexBefore.replace('js/pixel-import.js?v=grid-snap-20261202-10', 'js/pixel-import.js?v=palette-detail-20261206-1');
if (indexAfter === indexBefore) throw new Error('cache version anchor missing');
fs.mkdirSync(path.join(__dirname, 'candidate'), {recursive:true});
fs.writeFileSync(path.join(__dirname, 'candidate/pixel-import.js'), code);
fs.writeFileSync(path.join(__dirname, 'candidate/index.html'), indexAfter);
for (const [file, old] of [['js/pixel-import.js', before], ['index.html', indexBefore]]) {
  if (fs.readFileSync(path.join(root, file), 'utf8') !== old) throw new Error('Source changed since backup: ' + file);
}
fs.copyFileSync(path.join(__dirname, 'candidate/pixel-import.js'), path.join(root, 'js/pixel-import.js'));
fs.copyFileSync(path.join(__dirname, 'candidate/index.html'), path.join(root, 'index.html'));
console.log('Built on copies; source guard passed; installed pixel-import.js and cache version.');
