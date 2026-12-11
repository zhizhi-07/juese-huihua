const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const before=fs.readFileSync(path.join(__dirname,'before/pixel-import.js'),'utf8');
const old=`// Keep the legacy mode ID, but never lift, merge or force dark colors by default.
PE.adaptOtterisk96Cozy=function(image,maxColors=0){
  const adapted=PE.adaptOtterisk96(image);
  return maxColors>0?PE.pruneRareColors(adapted,maxColors):adapted;
};`;
const replacement=`// Palette-inspired continuous grading, NOT strict 96-color quantization.
// Keep source detail and interpolate nearby palette colors instead of crossing hard color boundaries.
PE.adaptOtterisk96Cozy=function(image,maxColors=0){
  const d=image.data,labList=PE._otterisk96Lab;
  const mapped=new Map(labList.map(p=>[p.key,p.rgb]));
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];
    let color=mapped.get(key);
    if(!color){
      const lab=PE._rgbToOklab(d[i],d[i+1],d[i+2]);
      const sum=[0,0,0];let weights=0;
      for(const p of labList){
        const dL=p.lab[0]-lab[0],da=p.lab[1]-lab[1],db=p.lab[2]-lab[2];
        const distance=Math.max(1e-12,dL*dL+2.2*(da*da+db*db));
        const weight=1/(distance*distance);
        weights+=weight;
        for(let k=0;k<3;k++)sum[k]+=p.rgb[k]*weight;
      }
      // A restrained 35% palette influence retains the original material's tonal variations.
      color=sum.map((v,k)=>Math.round(d[i+k]*0.65+v/weights*0.35));
      mapped.set(key,color);
    }
    d.set(color,i);
  }
  return maxColors>0?PE.pruneRareColors(image,maxColors):image;
};`;
const nl=before.includes('\r\n')?'\r\n':'\n';
const normalize=s=>s.replace(/\r\n/g,'\n');
let code=normalize(before);
if(!code.includes(old))throw new Error('Old function changed');
code=code.replace(old,replacement)
  .replace('Otterisk 96 逐色适配（保留细节）','Otterisk 氛围（柔和保层次·不限96色）')
  .replace('Otterisk 96 标准适配','Otterisk 96（严格限色）')
  .replace('>Otterisk 96 逐色适配</button>','>柔和氛围（保层次）</button>');
const oldStatus="      if(!isExact&&!hd.checked&&palette.value.startsWith('otterisk-96'))summaryText+='；Otterisk 96 逐色适配'+(Number(colors.value)>0?'（主动限制 '+colors.value+' 色）':'（不额外减色）');";
const newStatus="      if(!isExact&&!hd.checked&&palette.value.startsWith('otterisk-96'))summaryText+='；'+(palette.value==='otterisk-96-cozy'?'柔和氛围 · 保留原色阶':'Otterisk 96 · 严格限色')+(Number(colors.value)>0?'（主动限制 '+colors.value+' 色）':palette.value==='otterisk-96-cozy'?'（不限96色）':'（不额外减色）');";
if(!code.includes(oldStatus))throw new Error('Status anchor changed');
code=code.replace(oldStatus,newStatus).replace(/\n/g,nl);
const indexBefore=fs.readFileSync(path.join(__dirname,'before/index.html'),'utf8');
const indexAfter=indexBefore.replace('js/pixel-import.js?v=palette-detail-20261206-1','js/pixel-import.js?v=palette-smooth-20261207-1');
if(indexBefore===indexAfter)throw new Error('Cache anchor changed');
fs.mkdirSync(path.join(__dirname,'candidate'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'candidate/pixel-import.js'),code);
fs.writeFileSync(path.join(__dirname,'candidate/index.html'),indexAfter);
if(process.argv.includes('--install')){
  if(fs.readFileSync(path.join(root,'js/pixel-import.js'),'utf8')!==before||fs.readFileSync(path.join(root,'index.html'),'utf8')!==indexBefore)throw new Error('Source changed since backup');
  fs.copyFileSync(path.join(__dirname,'candidate/pixel-import.js'),path.join(root,'js/pixel-import.js'));
  fs.copyFileSync(path.join(__dirname,'candidate/index.html'),path.join(root,'index.html'));
  console.log('Installed verified candidate; source guards passed.');
}else console.log('Candidate built only; runtime unchanged.');
