const fs=require('fs'),crypto=require('crypto'),png=require('../../scripts/png.cjs');
(async()=>{
const dir='output/ellipsis-border-20261206';fs.mkdirSync(dir,{recursive:true});
const projects=await (await fetch('http://127.0.0.1:8765/api/projects')).json();if(!projects.some(p=>p.id==='scene-1a780be8-8eaf-458c-a512-e461907c5db0'))throw Error('Project absent');
const r=await fetch('http://127.0.0.1:8765/api/project?id=scene-1a780be8-8eaf-458c-a512-e461907c5db0'),raw=await r.text();if(!r.ok)throw Error(raw);fs.writeFileSync(dir+'/before.json',raw);fs.writeFileSync(dir+'/before-meta.json',JSON.stringify({etag:r.headers.get('etag'),sha256:crypto.createHash('sha256').update(raw).digest('hex')}));
const p=JSON.parse(raw);console.log('SHEETS',p.spriteSheets.map((s,i)=>({i,name:s.name,actions:s.actions.map(a=>({name:a.name,frames:a.frames.length,durations:a.frames.map(f=>f.duration)}))})));console.log('LAYERS',p.layers.map((l,i)=>({i,name:l.name,si:l.sheetIndex,frames:Object.keys(l.frameData||{}).length})));
const source='C:/Users/Administrator/Desktop/Mini FX, Items & UI/Mini FX, Items & UI/Mini UI/Speech_Emotes (16 x 16).png',bytes=fs.readFileSync(source),im=png.decode(bytes);fs.writeFileSync(dir+'/reference.png',bytes);fs.writeFileSync(dir+'/source-sha256.txt',crypto.createHash('sha256').update(bytes).digest('hex'));
const colors=new Map();for(let y=0;y<16;y++){let row='';for(let x=0;x<16;x++){const c=Buffer.from(im.data.slice((y*im.width+x)*4,(y*im.width+x)*4+4)).toString('hex');if(c.endsWith('00')){row+='.';continue;}if(!colors.has(c))colors.set(c,String.fromCharCode(65+colors.size));row+=colors.get(c);}console.log(row);}console.log([...colors]);
})();

