/**
 * Pixel Art Editor - Lightweight Local Static Server
 * Pure Node.js, zero dependencies.
 * Run: node server.js [port]
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = parseInt(process.argv[2] || process.env.PORT || '8080', 10);
const BASE_DIR = path.resolve(__dirname);
const DATA_DIR=path.join(BASE_DIR,'data'),PROJECT_FILE=path.join(DATA_DIR,'shared-project.json');
fs.mkdirSync(DATA_DIR,{recursive:true});fs.mkdirSync(path.join(BASE_DIR,'js'),{recursive:true});
const tokenFile=path.join(DATA_DIR,'bridge-token');
const token=fs.existsSync(tokenFile)?fs.readFileSync(tokenFile,'utf8'):crypto.randomBytes(32).toString('hex');
if(!fs.existsSync(tokenFile))fs.writeFileSync(tokenFile,token);
// Only a local file page can read this script; HTTP requests never receive its secret.
fs.writeFileSync(path.join(BASE_DIR,'js','local-bridge.js'),'window.PE_LOCAL_BRIDGE='+JSON.stringify({url:'http://127.0.0.1:'+PORT,token})+';');
const revision=bytes=>'"'+crypto.createHash('sha256').update(bytes).digest('hex')+'"';
const bodySync=require('./js/body-sync.cjs');
const characterBase=require('./js/character-base.js');
const CHARACTER_BASE_ID='base-outlined-1794365455561';
const CHARACTER_BASE_FILE=path.join(DATA_DIR,'projects',CHARACTER_BASE_ID+'.json');
const ASSET_EXPORT_ROOTS={
  '头发':'E:\\工作\\0000-游戏\\最后\\游戏资产\\人物\\头发',
  '衣服':'E:\\工作\\0000-游戏\\最后\\游戏资产\\人物\\服装'
};
const RESERVED_ASSET_DIRS=new Set(['npc专属','工作']);
const PNG_MAGIC=Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A]);
function safeSingleSegment(name){
  const s=String(name||'').trim();
  if(!s||s==='.'||s==='..'||s.length>80||/[\\/:*?"<>|\x00-\x1f]/.test(s))return '';
  return s;
}
const hasCharacterBase=()=>fs.existsSync(CHARACTER_BASE_FILE);
function syncCharacter(project){
  const splitBase=hasCharacterBase(),file=splitBase?CHARACTER_BASE_FILE:PROJECT_FILE;
  if(fs.existsSync(file))require('./js/character-sync.js')(project,JSON.parse(fs.readFileSync(file,'utf8')),splitBase);
}
function projectBytes(file,id){
  const bytes=fs.readFileSync(file);
  const base=id===bodySync.BASE_PROJECT_ID;
  if((!base&&!id.startsWith('character-'))||(base&&!fs.existsSync(PROJECT_FILE)))return bytes;
  const project=JSON.parse(bytes.toString('utf8'));
  if(base)bodySync.pull(project,JSON.parse(fs.readFileSync(PROJECT_FILE,'utf8')));else syncCharacter(project);
  return Buffer.from(JSON.stringify(project));
}
function pushBaseBody(project,previous){
  // 素体主保存后写回主工程 body，人物分支读取时再按主工程继承；没改过的帧跟随主工程，旧页面不会把过期的体型写回去。
  if(!fs.existsSync(PROJECT_FILE))return false;
  const main=JSON.parse(fs.readFileSync(PROJECT_FILE,'utf8'));
  const result=bodySync.push(project,main,previous?JSON.parse(previous.toString('utf8')):null);
  if(!result.mainChanged)return false;
  fs.copyFileSync(PROJECT_FILE,PROJECT_FILE+'.bak');
  const temp=PROJECT_FILE+'.tmp';fs.writeFileSync(temp,Buffer.from(JSON.stringify(main)));fs.renameSync(temp,PROJECT_FILE);
  return true;
}
function validProject(project){
  if(project?.sceneAssembly){try{require('./js/scene-assembly-model.js').validate(project.sceneAssembly);}catch{return false;}}
  // 放开原 128 表 / 1024 图层上限，保留宽松安全上限与总像素保护
  if(!project||!Array.isArray(project.layers)||project.layers.length>65536||!Array.isArray(project.spriteSheets)||project.spriteSheets.length>16384)return false;
  let pixels=0;
  for(const sheet of project.spriteSheets){if(!sheet||!Array.isArray(sheet.actions))return false;for(const action of sheet.actions){if(!action||!Array.isArray(action.frames))return false;for(const f of action.frames){if(!f||!Number.isSafeInteger(f.width)||!Number.isSafeInteger(f.height)||f.width<1||f.height<1||f.width>4096||f.height>4096)return false;pixels+=f.width*f.height;}}}
  return pixels<=16*1024*1024;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8'
};

const server = http.createServer((req, res) => {
  let reqPath;
  try { reqPath = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400);res.end('Bad path');return; }
  res.setHeader('X-Content-Type-Options','nosniff');
  if(reqPath.startsWith('/api/')){
    const origin=req.headers.origin,local=['http://localhost:'+PORT,'http://127.0.0.1:'+PORT,'http://'+req.socket.localAddress+':'+PORT].includes(origin);
    const filePage=origin==='null'&&req.headers['x-pixel-token']===token;
    const preflight=origin==='null'&&req.method==='OPTIONS';
    if(origin&&!local&&!filePage&&!preflight){res.writeHead(403);res.end('Origin denied');return;}
    if(req.headers['sec-fetch-site']==='cross-site'&&!filePage&&!preflight){res.writeHead(403);res.end('Cross-site request denied');return;}
    if(origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Expose-Headers','ETag');}
    res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
    if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET, PUT, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, If-Match, If-None-Match, X-Pixel-Editor, X-Pixel-Token');if(preflight)res.setHeader('Access-Control-Allow-Private-Network','true');res.writeHead(204);res.end();return;}
    if(reqPath.startsWith('/api/ai/')){
      require('./ai-service.cjs').handle(req,res,BASE_DIR);return;
    }
    if(reqPath==='/api/status'&&req.method==='GET'){res.end(JSON.stringify({version:2,ai:true,sharedProject:'data/shared-project.json',characterBaseProjectId:hasCharacterBase()?CHARACTER_BASE_ID:'main'}));return;}
    if(reqPath==='/api/projects'&&req.method==='GET'){
      const folder=path.join(DATA_DIR,'projects');
      const projects=fs.existsSync(folder)?fs.readdirSync(folder).filter(n=>/^[a-z0-9-]{1,80}\.json$/.test(n)).map(n=>({id:n.slice(0,-5),name:JSON.parse(fs.readFileSync(path.join(folder,n),'utf8')).name})):[];
      res.end(JSON.stringify([{id:'main',name:'人物主工程'},...projects]));return;
    }
    if(reqPath==='/api/export-asset'){
      if(req.method!=='POST'){res.writeHead(405);res.end('{"error":"Method not allowed"}');return;}
      if(req.headers['x-pixel-editor']!=='1'){res.writeHead(403);res.end('{"error":"Missing editor header"}');return;}
      const chunks=[];let size=0,tooLarge=false;
      req.on('data',chunk=>{size+=chunk.length;if(size>64*1024*1024){if(!tooLarge){tooLarge=true;res.writeHead(413);res.end('{"error":"Export payload too large"}');}return;}chunks.push(chunk);});
      req.on('end',()=>{
        if(tooLarge)return;
        let payload;
        try{payload=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{res.writeHead(400);res.end('{"error":"Invalid JSON"}');return;}
        const rootDir=ASSET_EXPORT_ROOTS[payload?.category];
        if(!rootDir){res.writeHead(400);res.end('{"error":"仅支持导出头发或衣服"}');return;}
        const folderName=safeSingleSegment(payload?.name);
        if(!folderName||RESERVED_ASSET_DIRS.has(folderName)){res.writeHead(400);res.end('{"error":"导出名称无效或为保留目录名"}');return;}
        const files=payload?.files;
        if(!Array.isArray(files)||!files.length||files.length>64){res.writeHead(400);res.end('{"error":"没有可导出的动作文件"}');return;}
        const rootResolved=path.resolve(rootDir),targetDir=path.resolve(rootResolved,folderName);
        if(path.dirname(targetDir)!==rootResolved){res.writeHead(400);res.end('{"error":"目标目录越界"}');return;}
        const prepared=[];
        for(const item of files){
          const fileName=safeSingleSegment(item?.name);
          if(!fileName||!fileName.endsWith('.png')||typeof item?.dataURL!=='string'||!item.dataURL.startsWith('data:image/png;base64,')){
            res.writeHead(400);res.end('{"error":"存在无效的PNG导出项"}');return;
          }
          const targetFile=path.resolve(targetDir,fileName);
          if(path.dirname(targetFile)!==targetDir){res.writeHead(400);res.end('{"error":"文件路径越界"}');return;}
          const buf=Buffer.from(item.dataURL.slice('data:image/png;base64,'.length),'base64');
          if(buf.length<PNG_MAGIC.length||!buf.subarray(0,PNG_MAGIC.length).equals(PNG_MAGIC)){
            res.writeHead(400);res.end('{"error":"PNG数据损坏"}');return;
          }
          prepared.push({fileName,targetFile,buf});
        }
        try{
          fs.mkdirSync(targetDir,{recursive:true});
          for(const {targetFile,buf} of prepared){
            const temp=targetFile+'.tmp';
            fs.writeFileSync(temp,buf);
            fs.renameSync(temp,targetFile);
          }
          res.end(JSON.stringify({exported:true,category:payload.category,name:folderName,dir:targetDir,files:prepared.map(p=>p.fileName)}));
        }catch(error){
          res.writeHead(500);res.end(JSON.stringify({error:'写入游戏资产目录失败：'+error.message}));
        }
      });return;
    }
    if(reqPath!=='/api/project'){res.writeHead(404);res.end('{}');return;}
    const params=new URL(req.url,'http://localhost').searchParams;
    const projectId=params.get('id')||'main';
    if(!/^[a-z0-9-]{1,80}$/.test(projectId)){res.writeHead(400);res.end('{"error":"Invalid project id"}');return;}
    const projectFile=projectId==='main'?PROJECT_FILE:path.join(DATA_DIR,'projects',projectId+'.json');
    if(req.method==='GET'){
      if(!fs.existsSync(projectFile)){res.writeHead(404);res.end('{"exists":false}');return;}
      let bytes;try{bytes=projectBytes(projectFile,projectId);}catch(error){res.writeHead(409);res.end(JSON.stringify({error:error.message}));return;}
      const etag=revision(bytes);res.setHeader('ETag',etag);
      if(req.headers['if-none-match']===etag){res.writeHead(304);res.end();return;}
      res.end(bytes);return;
    }
    if(req.method!=='PUT'){res.writeHead(405);res.end('{}');return;}
    if(req.headers['x-pixel-editor']!=='1'){res.writeHead(403);res.end('{"error":"Missing editor header"}');return;}
    if(!req.headers['if-match']){res.writeHead(428);res.end('{"error":"A project revision is required"}');return;}
    const chunks=[];let size=0,tooLarge=false;
    req.on('data',chunk=>{size+=chunk.length;if(size>128*1024*1024){if(!tooLarge){tooLarge=true;res.writeHead(413);res.end('{"error":"Project too large"}');}return;}chunks.push(chunk);});
    req.on('end',()=>{
      if(tooLarge)return;
      let bytes=Buffer.concat(chunks),project;
      try{project=JSON.parse(bytes.toString('utf8'));}catch{res.writeHead(400);res.end('{"error":"Invalid JSON"}');return;}
      if(!validProject(project)){res.writeHead(400);res.end('{"error":"Invalid project"}');return;}
      try{
        const previous=fs.existsSync(projectFile)?fs.readFileSync(projectFile):null,current=previous?revision(projectBytes(projectFile,projectId)):'none';
        if(req.headers['if-match']!==current){res.writeHead(409);res.end('{"error":"Shared project changed; local draft retained"}');return;}
        // Already-open pages may serialize the new borders without the new origin field.
        if(previous){
          const saved=JSON.parse(projectBytes(projectFile,projectId));
          if(saved.sceneAssembly&&!Object.hasOwn(project,'sceneAssembly'))project.sceneAssembly=saved.sceneAssembly;
          for(const sheet of project.spriteSheets){
            const old=saved.spriteSheets.find(s=>s.name===sheet.name);if(!old?.canvasLayout||sheet.canvasLayout)continue;
            const geometry=s=>JSON.stringify(s.actions.map(a=>[a.name,a.direction,a.frames.map(f=>[f.width,f.height,f.sourceX,f.sourceY])]));
            if(geometry(sheet)!==geometry(old)){res.writeHead(409);res.end('{"error":"Canvas borders changed; local draft retained"}');return;}
            sheet.canvasLayout=old.canvasLayout;
          }
          bytes=Buffer.from(JSON.stringify(project));
        }
        if(!previous&&projectId.startsWith('character-')){
          try{
            const splitBase=hasCharacterBase();
            if(splitBase){
              const source=fs.readFileSync(CHARACTER_BASE_FILE),expected=params.get('baseRevision');
              if(expected&&expected!==revision(source)){res.writeHead(409);res.end(JSON.stringify({error:'人物素体已变化，未创建分支'}));return;}
              const name=project.name;
              project=JSON.parse(source);
              project.name=name;
            }
            characterBase(project,splitBase);
            if(splitBase){
              const keep=project.layers.map((l,i)=>[l,i]).filter(([l])=>l.sheetIndex>=0&&l.sheetIndex<project.spriteSheets.length),map=new Map(keep.map(([,i],j)=>[i,j]));
              project.layers=keep.map(([l])=>{if(l.parent!=null)l.parent=map.get(l.parent);return l;});
              project.currentLayerIndex=map.get(project.currentLayerIndex)??Math.max(0,project.layers.findIndex(l=>!l.isGroup&&l.sheetIndex===project.currentSheetIndex));
            }
            bytes=Buffer.from(JSON.stringify(project));
          }
          catch(error){res.writeHead(400);res.end(JSON.stringify({error:error.message}));return;}
        }
        if(projectId.startsWith('character-')){
          syncCharacter(project);
          bytes=Buffer.from(JSON.stringify(project));
        }
        if(projectId===bodySync.BASE_PROJECT_ID){pushBaseBody(project,previous);bytes=Buffer.from(JSON.stringify(project));}
        fs.mkdirSync(path.dirname(projectFile),{recursive:true});
        if(previous)fs.copyFileSync(projectFile,projectFile+'.bak');
        const temp=projectFile+'.tmp';fs.writeFileSync(temp,bytes);fs.renameSync(temp,projectFile);
        const etag=revision(bytes);res.setHeader('ETag',etag);res.end(JSON.stringify({saved:true,revision:etag}));
      }catch(error){res.writeHead(500);res.end('{"error":"Could not save project"}');console.error(error.message);}
    });return;
  }
  if(reqPath==='/js/local-bridge.js'){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});res.end('/* Local file bridge is intentionally not exposed over HTTP. */');return;}
  if(reqPath.startsWith('/data/')||reqPath==='/data'){res.writeHead(403);res.end('Private project data');return;}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
  if (reqPath === '/' || reqPath === '') {
    reqPath = '/index.html';
  }

  const filePath = path.normalize(path.join(BASE_DIR, reqPath));
  const privateRelative=path.relative(DATA_DIR,filePath);
  if((!privateRelative.startsWith('..')&&!path.isAbsolute(privateRelative))||filePath===path.join(BASE_DIR,'js','local-bridge.js')){res.writeHead(403);res.end('Private editor data');return;}

  // Security: prevent path traversal out of workspace
  if (path.relative(BASE_DIR,filePath).startsWith('..') || path.isAbsolute(path.relative(BASE_DIR,filePath))) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Forbidden: 路径越界访问被拒绝');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`404 Not Found: 找不到文件 ${reqPath}`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': 'no-cache'
    });

    const stream = fs.createReadStream(filePath);
    stream.on('error', err => {
      if (!res.headersSent) {
        res.writeHead(500);
        res.end();
      }
    });
    stream.pipe(res);
  });
});

process.on('uncaughtException', err => {
  console.error('[server error]', err);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`====================================================`);
  console.log(`🚀 像素角色编辑网页 (Pixel Art Character Editor) 已启动`);
  console.log(`📡 本地访问地址: http://localhost:${PORT}`);
  console.log(`🧪 自动化测试套件: http://localhost:${PORT}/test.html`);
  console.log(`📑 Agent 接口文档: http://localhost:${PORT}/API_DOCS.md`);
  console.log(`====================================================`);
});
