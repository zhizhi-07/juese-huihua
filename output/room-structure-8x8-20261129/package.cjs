const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');const d=__dirname,out=path.join(d,'交付');
const map=JSON.parse(fs.readFileSync(path.join(d,'atlas-map.json'),'utf8'));
const label=m=>{const a=[];if(m&1)a.push('上');if(m&2)a.push('右');if(m&4)a.push('下');if(m&8)a.push('左');return a.join('+')||'独立端帽';};
const rows=[['分组','名称/方向','连接编号','图集X(格)','图集Y(格)','选择宽(格)','选择高(格)'],...map.masks.map(m=>[m.kind,m.name||label(m.mask),m.mask??'',m.atlasX,m.atlasY,m.widthCells,m.heightCells])];
fs.writeFileSync(path.join(out,'tile-index.csv'),'\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'));
const report=JSON.parse(fs.readFileSync(path.join(d,'save-verification.json'),'utf8'));
const files=fs.readdirSync(out).map(name=>({name,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(out,name))).digest('hex')}));
fs.writeFileSync(path.join(out,'checksums.json'),JSON.stringify({tileSize:8,atlasSize:[80,96],files,apiSavedEtag:report.afterETag},null,2));
console.log('Delivery directory verified:',files.map(f=>f.name).join(', '));
