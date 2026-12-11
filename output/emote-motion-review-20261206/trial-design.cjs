const fs=require('fs'),assert=require('assert/strict'),png=require('../../scripts/png.cjs'),crypto=require('crypto'),dir=__dirname;
const before=JSON.parse(fs.readFileSync(dir+'/before.json')),si=before.spriteSheets.findIndex(s=>s.name==='高兴'),layers=before.layers.filter(l=>l.sheetIndex===si),bubble=layers.find(l=>l.name==='气泡'),face=layers.find(l=>l.name==='表情');assert(bubble&&face);
const colors={K:'#2f3b3d',S:'#ccc1be',R:'#b04a58',T:'#cc6764'},featureSource=png.decode(Buffer.from(face.frameData[`${si}_0_4`].dataURL.split(',')[1],'base64'));
let eyes=[];for(let y=4;y<=6;y++)for(let x=3;x<=12;x++){let i=(y*16+x)*4;if(featureSource.data[i+3]){let c=Buffer.from(featureSource.data.slice(i,i+3)).toString('hex'),key=Object.keys(colors).find(k=>colors[k].slice(1)===c);assert(key);eyes.push([x,y,key]);}}assert(eyes.length>0);
let art=`pal(${JSON.stringify(colors)});\n`,frames=[];
for(let fi=0;fi<22;fi++){
const active=fi>=3&&fi<19,phase=fi-3,dy=active?(phase%2===0?-1:0):null,small=active&&[0,8,12,14].includes(phase),grid=Array.from({length:16},()=>Array(16).fill('.'));
if(active){for(const[x,y,k]of eyes)grid[y+dy][x]=k;
if(small){for(const[x,y,k]of [[7,8,'K'],[8,8,'K'],[6,9,'K'],[7,9,'R'],[8,9,'R'],[9,9,'K'],[7,10,'T'],[8,10,'T']])grid[y+dy][x]=k;}
else{for(const[x,y,k]of [[4,8,'K'],[7,8,'K'],[8,8,'K'],[11,8,'K'],[5,9,'K'],[6,9,'K'],[7,9,'K'],[8,9,'K'],[9,9,'K'],[10,9,'K'],[5,10,'S'],[6,10,'R'],[7,10,'T'],[8,10,'T'],[9,10,'R'],[10,10,'S']])grid[y+dy][x]=k;}}
let name='trial_'+String(fi).padStart(2,'0');art+=`sprite('${name}',{w:16,h:16},${JSON.stringify(grid.map(r=>r.join('')).join('\n'))});\n`;
let bf=fi<3?fi:fi<19?4:fi-6;assert(bf>=0&&bf<16);fs.writeFileSync(dir+'/trial-bubble-'+String(fi).padStart(2,'0')+'.png',Buffer.from(bubble.frameData[`${si}_0_${bf}`].dataURL.split(',')[1],'base64'));frames.push({fi,active,dy,mouth:active?(small?'compact':'wide'):'none',duration:active?200:150,asset:name,bubbleSourceFrame:bf});}
fs.writeFileSync(dir+'/trial.px.js',art);fs.writeFileSync(dir+'/trial-design.json',JSON.stringify({colors,eyes,frames,sourceGif:'C:/Users/Administrator/Desktop/iTChrV.gif',savedProjectUnchanged:true},null,2));fs.writeFileSync(dir+'/source-sha256.txt',crypto.createHash('sha256').update(fs.readFileSync('C:/Users/Administrator/Desktop/iTChrV.gif')).digest('hex'));console.log('Created local 22-frame motion study; eye motion plus compact/wide laugh mouth, variable 150/200ms timing.');
