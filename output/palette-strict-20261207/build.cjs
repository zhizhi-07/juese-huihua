const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'../..');
const before=fs.readFileSync(path.join(__dirname,'before/pixel-import.js'),'utf8'),nl=before.includes('\r\n')?'\r\n':'\n';
let code=before.replace(/\r\n/g,'\n');
const start=code.indexOf('// Palette-inspired continuous grading'),end=code.indexOf('PE.quantizeImage=');if(start<0||end<=start)throw new Error('Previous mode changed');
code=code.slice(0,start)+fs.readFileSync(path.join(__dirname,'candidate-function.js'),'utf8').replace(/\r\n/g,'\n').trim()+'\n'+code.slice(end);
code=code.replace('Otterisk 氛围（柔和保层次·不限96色）','Otterisk 96 氛围（严格限色·护结构）').replace('Otterisk 96（严格限色）','Otterisk 96（直接匹配）').replace('>柔和氛围（保层次）</button>','>96色氛围（护结构）</button>');
const old="      if(!isExact&&!hd.checked&&palette.value.startsWith('otterisk-96'))summaryText+='；'+(palette.value==='otterisk-96-cozy'?'柔和氛围 · 保留原色阶':'Otterisk 96 · 严格限色')+(Number(colors.value)>0?'（主动限制 '+colors.value+' 色）':palette.value==='otterisk-96-cozy'?'（不限96色）':'（不额外减色）');";
const updated="      if(!isExact&&!hd.checked&&palette.value.startsWith('otterisk-96'))summaryText+='；Otterisk 96 · 严格限色'+(palette.value==='otterisk-96-cozy'?' · 局部护结构':' · 直接匹配')+(Number(colors.value)>0?'（主动限制 '+colors.value+' 色）':'（不额外减色）');";
if(!code.includes(old))throw new Error('Status changed');code=code.replace(old,updated).replace(/\n/g,nl);
if(code.includes('不限96色')||code.includes('0.65+v/weights'))throw new Error('Unlimited-color mode still present');
const ib=fs.readFileSync(path.join(__dirname,'before/index.html'),'utf8'),ia=ib.replace('js/pixel-import.js?v=palette-smooth-20261207-1','js/pixel-import.js?v=palette-strict-20261207-1');if(ib===ia)throw new Error('Cache anchor changed');
fs.mkdirSync(path.join(__dirname,'candidate'),{recursive:true});fs.writeFileSync(path.join(__dirname,'candidate/pixel-import.js'),code);fs.writeFileSync(path.join(__dirname,'candidate/index.html'),ia);
if(process.argv.includes('--install')){
  if(fs.readFileSync(path.join(root,'js/pixel-import.js'),'utf8')!==before||fs.readFileSync(path.join(root,'index.html'),'utf8')!==ib)throw new Error('Source changed since backup');
  fs.copyFileSync(path.join(__dirname,'candidate/pixel-import.js'),path.join(root,'js/pixel-import.js'));fs.copyFileSync(path.join(__dirname,'candidate/index.html'),path.join(root,'index.html'));console.log('Installed guarded strict96 candidate.');
}else console.log('Built strict96 candidate only; runtime unchanged.');
