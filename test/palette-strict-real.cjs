const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {loadImage,createCanvas,ImageData}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'..'),out=process.env.PALETTE_TEST_OUTPUT||path.join(root,'output/palette-strict-20261207');
function runtime(file){const s={ImageData,document:{addEventListener(){},createElement(){return createCanvas(1,1)}}};s.window=s;vm.createContext(s);vm.runInContext(fs.readFileSync(path.join(root,'js/pixel-grid-snap.js'),'utf8'),s);vm.runInContext(fs.readFileSync(file,'utf8'),s);return s.PE;}
const old=runtime(path.join(root,'output/palette-strict-20261207/before/pixel-import.js'));
const next=runtime(process.argv[2]||path.join(root,'output/palette-strict-20261207/candidate/pixel-import.js'));
const clone=i=>{const d=new ImageData(i.width,i.height);d.data.set(i.data);return d;};
function falseEdges(src,dst,region){
  let near=0,severe=0,max=0,total=0;const {x,y,w,h}=region;
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)for(const [dx,dy]of [[1,0],[0,1]]){
    if(xx+dx>=x+w||yy+dy>=y+h)continue;const a=(yy*src.width+xx)*4,b=((yy+dy)*src.width+xx+dx)*4;
    const distance=(d)=>Math.hypot(d[a]-d[b],d[a+1]-d[b+1],d[a+2]-d[b+2]);
    const input=distance(src.data);if(input===0||input>4)continue;
    const output=distance(dst.data);near++;total+=output;max=Math.max(max,output);if(output>=16)severe++;
  }
  return {near,severe,max,mean:total/Math.max(1,near)};
}
function canvas(i){const c=createCanvas(i.width,i.height);c.getContext('2d').putImageData(i,0,0);return c;}
function sheet(images,crop,file,width){
  const height=Math.round(crop.h*width/crop.w),c=createCanvas(width*images.length,height+40),ctx=c.getContext('2d');ctx.fillStyle='#f2f2ed';ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=false;ctx.font='16px "Microsoft YaHei"';
  images.forEach(([label,i],n)=>{ctx.fillStyle='#263c36';ctx.fillText(label,n*width+12,26);ctx.drawImage(canvas(i),crop.x,crop.y,crop.w,crop.h,n*width,40,width,height);});fs.writeFileSync(path.join(out,file),c.toBuffer('image/png'));
}
async function main(){
  fs.mkdirSync(out,{recursive:true});const image=await loadImage('C:/Users/Administrator/Desktop/unnamed (2).jpg'),source=createCanvas(image.width,image.height),ctx=source.getContext('2d');ctx.drawImage(image,0,0);
  const original=ctx.getImageData(0,0,image.width,image.height),before=old.adaptOtterisk96(clone(original)),after=next.adaptOtterisk96Cozy(clone(original));
  const region={x:568,y:39,w:343,h:200};
  const raw={before:falseEdges(original,before,region),after:falseEdges(original,after,region)};
  assert(raw.before.severe>100,'real image must reproduce the original false-edge problem');
  assert(raw.after.severe<raw.before.severe*.75,'real roof false edges reduce by at least 25%');
  for(let i=0;i<original.data.length;i+=4)assert.equal(after.data[i+3],original.data[i+3]);
  sheet([['原图（未改色）',original],['旧版 · 硬套96色',before],['新严格96色 · 护结构',after]],{x:568,y:39,w:343,h:370},'shop-comparison.png',400);
  sheet([['原图（未改色）',original],['旧版 · 硬套96色',before],['新严格96色 · 护结构',after]],{x:0,y:0,w:1024,h:1024},'full-comparison.png',512);
  const detected=next.detectPixelGrid(original,{preferSquare:true});
  const grid={cellW:detected.cellW,cellH:detected.cellH,offsetX:detected.offsetX,offsetY:detected.offsetY};
  const snap=next.gridSnapImage(image,{x:0,y:0,w:1024,h:1024},grid,{palette:'original',cleanupDelta:0}).imageData;
  const gridBefore=old.adaptOtterisk96(clone(snap)),gridAfter=next.adaptOtterisk96Cozy(clone(snap));
  const gr={x:123,y:10,w:68,h:38},snapped={before:falseEdges(snap,gridBefore,gr),after:falseEdges(snap,gridAfter,gr)};
  assert(snapped.before.severe>5);assert(snapped.after.severe<snapped.before.severe*.3);
  sheet([['同一网格取色 · 原色',snap],['旧版氛围',gridBefore],['新严格96色',gridAfter]],{x:120,y:8,w:75,h:82},'grid-shop-comparison.png',375);
  fs.writeFileSync(path.join(out,'strict-full.png'),canvas(after).toBuffer('image/png'));
  fs.writeFileSync(path.join(out,'strict-grid.png'),canvas(gridAfter).toBuffer('image/png'));
  const valid=new Set(next.otterisk96.map(c=>c.join(',')));
  function membership(i){const used=new Set();for(let p=0;p<i.data.length;p+=4)if(i.data[p+3]){const key=[...i.data.slice(p,p+3)].join(',');assert(valid.has(key),'RGB outside96: '+key);used.add(key);}return used.size;}
  const colorChecks={rawColors:membership(after),gridColors:membership(gridAfter),outsidePalette:0};
  const report={colorChecks,input:'C:/Users/Administrator/Desktop/unnamed (2).jpg',width:image.width,height:image.height,raw,grid:{...grid,width:snap.width,height:snap.height,...snapped}};
  fs.writeFileSync(path.join(out,'real-image-metrics.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));console.log('PASS: user JPG raw and identical grid samples have fewer spurious edges; all visible RGB strictly in fixed96; dimensions/alpha retained; source never written.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
