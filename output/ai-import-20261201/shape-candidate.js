PE.resizeAIShape=function(source,width,height){
 const out=new ImageData(width,height),d=source.data,sw=source.width,sh=source.height;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const cx=(x+.5)*sw/width,cy=(y+.5)*sh/height,radius=Math.max(0,Math.floor(Math.min(sw/width,sh/height)*.18)),channels=[[],[],[],[]];
  for(let sy=Math.max(0,Math.floor(cy)-radius);sy<=Math.min(sh-1,Math.floor(cy)+radius);sy++)for(let sx=Math.max(0,Math.floor(cx)-radius);sx<=Math.min(sw-1,Math.floor(cx)+radius);sx++){const i=(sy*sw+sx)*4;channels[3].push(d[i+3]);if(d[i+3]>=128)for(let c=0;c<3;c++)channels[c].push(d[i+c]);}
  const median=a=>{a.sort((a,b)=>a-b);return a[Math.floor(a.length/2)]||0},i=(y*width+x)*4;if(median(channels[3])<128)continue;for(let c=0;c<3;c++)out.data[i+c]=median(channels[c]);out.data[i+3]=255;
 }return PE.cleanAIImage(out,width,height);
};
