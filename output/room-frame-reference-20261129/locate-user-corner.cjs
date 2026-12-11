const fs=require('node:fs'),path=require('node:path'),d=__dirname;
const read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,''));
function rgb(rows){return rows.map(row=>row.map(c=>{const n=parseInt(c.slice(2),16);return [n>>16&255,n>>8&255,n&255]}));}
const ref=rgb(read('reference-pixels.json')),tiny=rgb(read('tiny-user-pixels.json')),th=tiny.length,tw=tiny[0].length;
const samples=[];for(let y=1;y<th;y+=4)for(let x=1;x<tw;x+=4)samples.push([x,y,...tiny[y][x]]);
let best=[];
for(let w=6;w<=20;w+=.25){const h=w*th/tw;
 for(let sy=0;sy+h<180;sy++)for(let sx=0;sx+w<180;sx++){
  let score=0;
  for(const [tx,ty,tr,tg,tb]of samples){
   const fx=sx+(tx+.5)*w/tw,fy=sy+(ty+.5)*h/th;
   const p=ref[Math.min(179,Math.floor(fy))][Math.min(179,Math.floor(fx))];
   score+=(p[0]-tr)**2+(p[1]-tg)**2+(p[2]-tb)**2;
  }
  if(best.length<12||score<best[best.length-1].score){best.push({sx,sy,w,h,score});best.sort((a,b)=>a.score-b.score);best.length=Math.min(12,best.length);}
 }
}
fs.writeFileSync(path.join(d,'tiny-corner-locations.json'),JSON.stringify(best,null,2));console.log(best.slice(0,6));
