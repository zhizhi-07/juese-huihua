const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),png=require('../../scripts/png.cjs'),dir=__dirname;
const p=JSON.parse(fs.readFileSync(dir+'/before.json')),oldsi=p.layers.find(l=>l.name==='气泡').sheetIndex,bubble=p.layers.find(l=>l.sheetIndex===oldsi&&l.name==='气泡');
const source='C:/Users/Administrator/Desktop/Mini FX, Items & UI/Mini FX, Items & UI/Mini UI/Speech_Emotes (16 x 16).png',bytes=fs.readFileSync(source),ref=png.decode(bytes),colors={K:'#2f3b3d',S:'#ccc1be',R:'#b04a58',T:'#cc6764'},map={'1b141eff':'K','ccc1beff':'S','a82424ff':'R','e25322ff':'T'};
const feature=[];for(let y=5;y<=10;y++)for(let x=4;x<=11;x++){let c=Buffer.from(ref.data.slice((y*ref.width+x+48)*4,(y*ref.width+x+48)*4+4)).toString('hex');if(map[c])feature.push([x,y,map[c]]);else assert.equal(c,'fdf5f1ff');}
assert(feature.length>0);let art=`pal(${JSON.stringify(colors)});\n`,frames=[];
for(let fi=0;fi<16;fi++){
const full=fi>=3&&fi<=12,dy=full?(fi%2===1?-1:0):null,grid=Array.from({length:16},()=>Array(16).fill('.'));
if(full)for(const [x,y,c]of feature)grid[y+dy][x]=c;
const name='happy_'+String(fi).padStart(2,'0');art+=`sprite('${name}', {w:16,h:16}, ${JSON.stringify(grid.map(r=>r.join('')).join('\n'))});\n`;
const frameData=bubble.frameData[`${oldsi}_0_${fi+3}`];assert(frameData);fs.writeFileSync(dir+'/bubble-'+String(fi).padStart(2,'0')+'.png',Buffer.from(frameData.dataURL.split(',')[1],'base64'));
frames.push({frame:fi,sourceGifFrame:fi+22,bubbleSourceFrame:fi+3,featureDy:dy,duration:120});
}
art+="sheet('happy_expressions', ['happy_*'], {cols:16,pad:0});\n";fs.writeFileSync(dir+'/happy.px.js',art);fs.writeFileSync(dir+'/design.json',JSON.stringify({colors,feature,frames,oldsi},null,2));fs.writeFileSync(dir+'/meta.json',JSON.stringify({etag:fs.readFileSync(dir+'/headers.txt','utf8').match(/^ETag:\s*(.+)$/im)[1].trim(),sha256:crypto.createHash('sha256').update(fs.readFileSync(dir+'/before.json')).digest('hex'),referenceSha256:crypto.createHash('sha256').update(bytes).digest('hex')},null,2));console.log({featurePixels:feature.length,frames:16,fullFaceFrames:10,wholeFaceShift:[-1,0],oldsi});
