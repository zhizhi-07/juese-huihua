/* Native image resizing and a small median-cut palette, entirely local. */
window.PE=window.PE||{};
// Otterisk 96 by Otterisk: https://lospec.com/palette-list/otterisk-96
PE.otterisk96=["2f3b3d","464b4f","5c6163","7b7d77","999991","b5b2ac","d4d0cd","ebf0ee","57483b","6e5f4d","8a7b63","a3987a","bdb395","d6d0b0","614257","7a586a","997482","b39196","c9adab","decbbf","444a66","566178","6c8091","839ea6","99bab5","bed4c8","5e4452","80575b","9e7565","ba9273","d1ae8a","5c4644","785a55","9c756a","b89184","ccad9b","8f3648","b04a58","cc6764","e38674","e8a68e","ebcbbc","8a3c24","9e5333","bd6f42","d48d57","e0ac6c","e8cd97","855c22","9e7a36","ba9745","ccb45c","e3d176","e6dfa1","32571d","4b6c2e","6d8740","8aa355","aabd68","cfd496","255461","346c70","4d8a7e","68a88e","8ac290","b7d9a9","255269","336c7a","438c91","5ba9a4","80c2ac","abdbb8","364996","4761ad","5782ba","709fcf","8cbade","add6e0","46449c","5d59b3","7c75c9","a08fdb","c0aae3","d6caeb","683b8a","864ea6","a46abd","c385d6","d8a3e3","e8c5e6","85347a","a8487f","c4668c","db84a1","e6a3af","ebc7ca"].map(hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)));
PE._rgbToOklab=function(r,g,b){
  const lin=v=>{v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;};
  const R=lin(r),G=lin(g),B=lin(b);
  const l=Math.cbrt(0.4122214708*R+0.5363325363*G+0.0514459929*B);
  const m=Math.cbrt(0.2119034982*R+0.6806995451*G+0.1073969566*B);
  const s=Math.cbrt(0.0883024619*R+0.2817188376*G+0.6299787005*B);
  return [0.2104542553*l+0.7936177850*m-0.0040720468*s,1.9779984951*l-2.4285922050*m+0.4505937099*s,0.0259040371*l+0.7827717662*m-0.8086757660*s];
};
PE._otterisk96Lab=PE.otterisk96.map(rgb=>{const lab=PE._rgbToOklab(rgb[0],rgb[1],rgb[2]);return {rgb,lab,c:Math.hypot(lab[1],lab[2]),key:(rgb[0]<<16)|(rgb[1]<<8)|rgb[2]};});
PE.adaptOtterisk96=function(image){
  const d=image.data,labList=PE._otterisk96Lab,exactMap=new Map(labList.map(p=>[p.key,p.rgb]));
  // 1. Collect histogram of non-exact colors
  const hist=new Map();
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];
    if(exactMap.has(key))continue;
    const rec=hist.get(key);
    if(rec)rec.count++;
    else{const lab=PE._rgbToOklab(d[i],d[i+1],d[i+2]);hist.set(key,{key,lab,c:Math.hypot(lab[1],lab[2]),count:1});}
  }
  // 2. Greedy OKLAB clustering: keep neutral grays strictly separate from chromatic colors
  // so neutral gray details (e.g. can tops) never get pulled into a nearby blue/colored cluster.
  const sorted=[...hist.values()].sort((a,b)=>b.count-a.count);
  const clusters=[],maxD2=0.052*0.052;
  for(const item of sorted){
    const isNeutral=item.c<0.024;
    let bestC=null,bestD2=maxD2;
    for(const c of clusters){
      if(c.isNeutral!==isNeutral)continue;
      const dL=item.lab[0]-c.lab[0],da=item.lab[1]-c.lab[1],db=item.lab[2]-c.lab[2];
      const dist2=1.4*dL*dL+3.2*(da*da+db*db);
      if(dist2<=bestD2){bestD2=dist2;bestC=c;}
    }
    if(bestC){
      const w0=bestC.count,w1=item.count,wt=w0+w1;
      for(let k=0;k<3;k++)bestC.lab[k]=(bestC.lab[k]*w0+item.lab[k]*w1)/wt;
      bestC.count=wt;bestC.keys.push(item.key);
    }else clusters.push({lab:item.lab.slice(),isNeutral,count:item.count,keys:[item.key]});
  }
  // 3. Map each cluster center once in OKLAB with hue & neutral-gray protection
  const mapped=new Map(exactMap);
  for(const c of clusters){
    const cSrc=Math.hypot(c.lab[1],c.lab[2]);
    let best=Infinity,chosen=labList[0].rgb;
    for(const p of labList){
      const dL=p.lab[0]-c.lab[0],da=p.lab[1]-c.lab[1],db=p.lab[2]-c.lab[2];
      let dist=dL*dL+2.2*(da*da+db*db);
      if(cSrc>0.042&&p.c<0.016)dist+=0.012;
      if(c.isNeutral&&p.c>0.025)dist+=0.015;
      if(dist<best){best=dist;chosen=p.rgb;}
    }
    for(const key of c.keys)mapped.set(key,chosen);
  }
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const col=mapped.get((d[i]<<16)|(d[i+1]<<8)|d[i+2]);
    if(col)d.set(col,i);
  }
  return image;
};
// Prune rare anti-alias fringe colors into the closest major color already present in the image (in OKLAB).
PE.pruneRareColors=function(image,maxColors=0){
  const d=image.data,counts=new Map();let totalOpaque=0;
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    totalOpaque++;
    const k=(d[i]<<16)|(d[i+1]<<8)|d[i+2];
    counts.set(k,(counts.get(k)||0)+1);
  }
  if(counts.size<=2)return image;
  const entries=[...counts.entries()].sort((a,b)=>b[1]-a[1]).map(([k,count])=>{
    const rgb=[k>>>16,(k>>>8)&255,k&255];
    return {k,count,rgb,lab:PE._rgbToOklab(rgb[0],rgb[1],rgb[2])};
  });
  const targetMax=maxColors>0?maxColors:18;
  const minMajorCount=maxColors>0?1:Math.max(4,Math.round(totalOpaque*0.0045));
  const majors=[];
  for(const e of entries){
    if(majors.length<targetMax&&(e.count>=minMajorCount||majors.length<Math.min(8,targetMax)))majors.push(e);
  }
  if(!majors.length||majors.length>=entries.length)return image;
  const remap=new Map();
  for(const m of majors)remap.set(m.k,m.rgb);
  for(const e of entries){
    if(remap.has(e.k))continue;
    let best=Infinity,chosen=majors[0].rgb;
    for(const m of majors){
      const dL=m.lab[0]-e.lab[0],da=m.lab[1]-e.lab[1],db=m.lab[2]-e.lab[2];
      const dist=dL*dL+1.8*(da*da+db*db);
      if(dist<best){best=dist;chosen=m.rgb;}
    }
    // In auto mode (maxColors===0), ONLY absorb nearby anti-alias fringe noise; NEVER erase distinct small accents (e.g. a red rose or purple flower on a brown shelf)!
    if(maxColors===0&&best>=0.016){remap.set(e.k,e.rgb);continue;}
    remap.set(e.k,chosen);
  }
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const col=remap.get((d[i]<<16)|(d[i+1]<<8)|d[i+2]);
    if(col)d.set(col,i);
  }
  return image;
};
// Otterisk 96 Cozy Storybook mode: lifts muted midtones into pastel ramps, preserves warm cream highlights, unifies dark outlines to #2f3b3d, and prunes rare anti-alias fringe colors.
PE.adaptOtterisk96Cozy=function(image,maxColors=0){
  const w=image.width||0,h=image.height||0,d=image.data,labList=PE._otterisk96Lab,outlineRGB=[0x2f,0x3b,0x3d];
  const isEdge=(x,y)=>!w||!h?false:x===0||y===0||x===w-1||y===h-1||d[((y-1)*w+x)*4+3]<128||d[((y+1)*w+x)*4+3]<128||d[(y*w+x-1)*4+3]<128||d[(y*w+x+1)*4+3]<128;
  const outlineMask=new Uint8Array(d.length/4),hist=new Map();
  for(let i=0,px=0;i<d.length;i+=4,px++){
    if(!d[i+3])continue;
    const lab=PE._rgbToOklab(d[i],d[i+1],d[i+2]),c=Math.hypot(lab[1],lab[2]);
    const x=w?px%w:0,y=w?Math.floor(px/w):0;
    // Lock all dark outlines (interior very dark OR dark outer-contour pixels) cleanly to #2f3b3d
    if(lab[0]<0.39||(isEdge(x,y)&&lab[0]<0.56)){outlineMask[px]=1;continue;}
    const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2],rec=hist.get(key);
    if(rec)rec.count++;
    else{
      // Midtone-only gentle lift so warm cream highlights (>0.80) stay warm instead of bleaching to cold white
      const midWeight=Math.max(0,1-Math.abs(lab[0]-0.58)/0.28);
      const L=Math.min(0.96,lab[0]+0.055*midWeight),boost=c>=0.024?1.08:1.0;
      const lifted=[L,lab[1]*boost,lab[2]*boost];
      hist.set(key,{key,lab:lifted,origC:c,count:1});
    }
  }
  const sorted=[...hist.values()].sort((a,b)=>b.count-a.count);
  const clusters=[],maxD2=0.068*0.068;
  for(const item of sorted){
    const isNeutral=item.origC<0.026;
    let bestC=null,bestD2=maxD2;
    for(const c of clusters){
      if(c.isNeutral!==isNeutral)continue;
      // Never merge opposite/orthogonal hue families (e.g. green stripes into blue-gray shelves)
      if(!isNeutral&&(item.lab[1]*c.lab[1]+item.lab[2]*c.lab[2])<0.0004)continue;
      const dL=item.lab[0]-c.lab[0],da=item.lab[1]-c.lab[1],db=item.lab[2]-c.lab[2];
      const dist2=1.6*dL*dL+2.6*(da*da+db*db);
      if(dist2<=bestD2){bestD2=dist2;bestC=c;}
    }
    if(bestC){
      const w0=bestC.count,w1=item.count,wt=w0+w1;
      for(let k=0;k<3;k++)bestC.lab[k]=(bestC.lab[k]*w0+item.lab[k]*w1)/wt;
      bestC.count=wt;bestC.keys.push(item.key);
    }else clusters.push({lab:item.lab.slice(),isNeutral,count:item.count,keys:[item.key]});
  }
  const mapped=new Map();
  for(const c of clusters){
    const cSrc=Math.hypot(c.lab[1],c.lab[2]);
    let best=Infinity,chosen=labList[0].rgb;
    for(const p of labList){
      if(p.key===0x2f3b3d)continue;
      const dL=p.lab[0]-c.lab[0],da=p.lab[1]-c.lab[1],db=p.lab[2]-c.lab[2];
      let dist=dL*dL+2.2*(da*da+db*db);
      if(cSrc>0.042&&p.c<0.016)dist+=0.014;
      if(c.isNeutral&&p.c>0.025)dist+=0.018;
      if(dist<best){best=dist;chosen=p.rgb;}
    }
    for(const key of c.keys)mapped.set(key,chosen);
  }
  for(let i=0,px=0;i<d.length;i+=4,px++){
    if(!d[i+3])continue;
    if(outlineMask[px]){d.set(outlineRGB,i);continue;}
    const col=mapped.get((d[i]<<16)|(d[i+1]<<8)|d[i+2]);
    if(col)d.set(col,i);
  }
  return PE.pruneRareColors(image,maxColors);
};
PE.quantizeImage=function(image,maxColors){
  if(!Number.isInteger(maxColors)||(maxColors!==0&&(maxColors<2||maxColors>64)))throw new Error('颜色数量需为 0（保留原色）或 2–64');
  const histogram=new Map(),d=image.data;
  for(let i=0;i<d.length;i+=4){if(d[i+3]<128){d.fill(0,i,i+4);continue;}d[i+3]=255;if(!maxColors)continue;const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];const c=histogram.get(key)||{rgb:[d[i],d[i+1],d[i+2]],count:0};c.count++;histogram.set(key,c);}
  if(!histogram.size)return image;
  const boxes=[[...histogram.values()]];
  function range(box){const spans=[0,1,2].map(c=>{let min=255,max=0;for(const p of box){min=Math.min(min,p.rgb[c]);max=Math.max(max,p.rgb[c]);}return max-min;});return {value:Math.max(...spans),axis:spans.indexOf(Math.max(...spans))};}
  while(boxes.length<maxColors){
    let index=-1,best=-1;
    boxes.forEach((b,i)=>{const score=range(b).value*b.reduce((n,p)=>n+p.count,0);if(b.length>1&&score>best){index=i;best=score;}});
    if(index<0)break;
    const box=boxes[index],axis=range(box).axis;box.sort((a,b)=>a.rgb[axis]-b.rgb[axis]);
    const total=box.reduce((n,p)=>n+p.count,0);let n=0,cut=1;
    for(;cut<box.length;cut++){n+=box[cut-1].count;if(n>=total/2)break;}
    cut=Math.min(cut,box.length-1);boxes.splice(index,1,box.slice(0,cut),box.slice(cut));
  }
  const palette=boxes.map(box=>{const total=box.reduce((n,p)=>n+p.count,0);return [0,1,2].map(c=>Math.round(box.reduce((n,p)=>n+p.rgb[c]*p.count,0)/total));});
  const mapped=new Map();
  for(const [key,c]of histogram){let best=Infinity,color;for(const rgb of palette){const distance=rgb.reduce((n,v,i)=>n+(v-c.rgb[i])**2,0);if(distance<best){best=distance;color=rgb;}}mapped.set(key,color);}
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;d.set(mapped.get((d[i]<<16)|(d[i+1]<<8)|d[i+2]),i);d[i+3]=255;}
  return image;
};
PE.removeImageColor=function(image,{rgb,tolerance=0,neutralOnly=false}){
  if(!Array.isArray(rgb)||rgb.length!==3||!rgb.every(v=>Number.isInteger(v)&&v>=0&&v<=255)||!Number.isInteger(tolerance)||tolerance<0||tolerance>255)throw new Error('抠图颜色或容差无效');
  const d=image.data;
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    if(neutralOnly&&Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])>20)continue;
    if(rgb.every((v,c)=>Math.abs(d[i+c]-v)<=tolerance))d.fill(0,i,i+4);
  }
  return image;
};
PE.flipImagePixels=function(image,vertical=false){
  const {width:w,height:h,data}=image,source=data.slice();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=((vertical?h-1-y:y)*w+(vertical?x:w-1-x))*4;
    data.set(source.subarray(i,i+4),(y*w+x)*4);
  }
  return image;
};
PE.hairGrayImage=function(image){
  const d=image.data;
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const v=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
    d[i]=d[i+1]=d[i+2]=v;
  }
  return image;
};
PE.hairThreeGrayImage=function(image){
  const d=image.data,w=image.width,h=image.height;
  for(let i=0;i<d.length;i+=4){
    if(d[i+3]<128){d.fill(0,i,i+4);continue;}
    const x=i/4%w,y=Math.floor(i/4/w),edge=x===0||y===0||x===w-1||y===h-1||[i-4,i+4,i-w*4,i+w*4].some(j=>d[j+3]<128);
    // Dark filled regions are shadows, not thick outlines; retain dark ink only beside transparency.
    const light=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],v=light<145&&edge?119:light<195?178:209;
    d.set([v,v,v,255],i);
  }
  return image;
};
// Existing pixel art defaults to nearest-neighbor; photos can explicitly select smooth reduction.
PE.cleanAIImage=function(source,width,height){
  const d=source.data,histogram=new Map();
  for(let i=0;i<d.length;i+=4)if(d[i+3]>=128){const k=(d[i]<<16)|(d[i+1]<<8)|d[i+2];histogram.set(k,(histogram.get(k)||0)+1);}
  const bins=new Map(),mapped=new Map();
  for(const [k] of [...histogram].sort((a,b)=>b[1]-a[1])){
    const rgb=[k>>>16,(k>>>8)&255,k&255],cell=rgb.map(v=>Math.floor(v/32));let best=24*24,color=null;
    for(let r=-1;r<=1;r++)for(let g=-1;g<=1;g++)for(let b=-1;b<=1;b++)for(const c of bins.get([cell[0]+r,cell[1]+g,cell[2]+b].join(','))||[]){const distance=rgb.reduce((n,v,i)=>n+(v-c[i])**2,0);if(distance<=best){best=distance;color=c;}}
    if(!color){color=rgb;const bin=cell.join(',');if(!bins.has(bin))bins.set(bin,[]);bins.get(bin).push(color);}mapped.set(k,color);
  }
  const result=new ImageData(width,height),sw=source.width,sh=source.height;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const votes=new Map();let total=0,opaque=0;
    const left=x*sw/width,right=(x+1)*sw/width,top=y*sh/height,bottom=(y+1)*sh/height;
    for(let sy=Math.floor(top);sy<Math.ceil(bottom);sy++)for(let sx=Math.floor(left);sx<Math.ceil(right);sx++){
      const weight=(Math.min(sx+1,right)-Math.max(sx,left))*(Math.min(sy+1,bottom)-Math.max(sy,top));total+=weight;
      const i=(sy*sw+sx)*4;if(d[i+3]<128)continue;opaque+=weight;const c=mapped.get((d[i]<<16)|(d[i+1]<<8)|d[i+2]);votes.set(c,(votes.get(c)||0)+weight);
    }
    if(opaque<total/2)continue;let color=null,best=-1;for(const [c,weight] of votes)if(weight>best){best=weight;color=c;}if(color)result.data.set([...color,255],(y*width+x)*4);
  }return result;
};
PE.resizeAIShape=function(source,width,height){
 const out=new ImageData(width,height),d=source.data,sw=source.width,sh=source.height;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const cx=(x+.5)*sw/width,cy=(y+.5)*sh/height,radius=Math.max(0,Math.floor(Math.min(sw/width,sh/height)*.18)),channels=[[],[],[],[]];
  for(let sy=Math.max(0,Math.floor(cy)-radius);sy<=Math.min(sh-1,Math.floor(cy)+radius);sy++)for(let sx=Math.max(0,Math.floor(cx)-radius);sx<=Math.min(sw-1,Math.floor(cx)+radius);sx++){const i=(sy*sw+sx)*4;channels[3].push(d[i+3]);if(d[i+3]>=128)for(let c=0;c<3;c++)channels[c].push(d[i+c]);}
  const median=a=>{a.sort((a,b)=>a-b);return a[Math.floor(a.length/2)]||0},i=(y*width+x)*4;if(median(channels[3])<128)continue;for(let c=0;c<3;c++)out.data[i+c]=median(channels[c]);out.data[i+3]=255;
 }return PE.cleanAIImage(out,width,height);
};

PE.imageToPixels=function(image,crop,width,{pixelize=true,colors=0,sampling='nearest',keyColor=null,palette='original',flipX=false,flipY=false,preserveThin=false,keepSource=false}={}){
  if(!crop||![crop.x,crop.y,crop.w,crop.h,width].every(Number.isSafeInteger)||crop.w<1||crop.h<1||crop.w>16384||crop.h>16384||crop.w*crop.h>16*1024*1024||crop.x>=image.width||crop.y>=image.height||crop.x+crop.w<=0||crop.y+crop.h<=0)throw new Error('裁选范围无效或与原图没有交集（最大1600万像素）');
  if(keepSource){width=crop.w;pixelize=false;sampling='nearest';palette='original';preserveThin=false;}
  const height=Math.max(1,Math.round(crop.h*width/crop.w)),limit=keepSource?16384:512;
  if(width<1||width>limit||height>limit)throw new Error('输出宽高需要在 1–'+limit+' 像素之间');
  if(!['nearest','smooth','ai-clean'].includes(sampling)||!['original','otterisk-96','otterisk-96-cozy','hair-gray','hair-gray-three'].includes(palette))throw new Error('采样方式或色板无效');
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=(sampling==='smooth'||sampling==='ai-clean')&&(width!==crop.w||height!==crop.h);ctx.imageSmoothingQuality='high';
  const source=document.createElement('canvas');source.width=crop.w;source.height=crop.h;
  const cropped=source.getContext('2d');cropped.imageSmoothingEnabled=false;
  cropped.translate(flipX?crop.w:0,flipY?crop.h:0);cropped.scale(flipX?-1:1,flipY?-1:1);cropped.drawImage(image,-crop.x,-crop.y);cropped.resetTransform();
  // Crop overflow stays transparent; key before resampling to avoid black fringes.
  if(keyColor)cropped.putImageData(PE.removeImageColor(cropped.getImageData(0,0,crop.w,crop.h),keyColor),0,0);
  ctx.drawImage(source,0,0,crop.w,crop.h,0,0,width,height);
  const pixels=sampling==='ai-clean'?PE.resizeAIShape(cropped.getImageData(0,0,crop.w,crop.h),width,height):ctx.getImageData(0,0,width,height);
  if(preserveThin&&sampling==='nearest'&&pixelize&&(width<crop.w||height<crop.h)){
    const original=cropped.getImageData(0,0,crop.w,crop.h).data;
    // Retain thin opaque strokes that nearest-neighbor misses inside each destination pixel's footprint.
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=(y*width+x)*4;if(pixels.data[i+3]>=128)continue;let best=-1,distance=Infinity;
      const cx=(x+.5)*crop.w/width,cy=(y+.5)*crop.h/height;
      for(let sy=Math.floor(y*crop.h/height);sy<Math.ceil((y+1)*crop.h/height);sy++)for(let sx=Math.floor(x*crop.w/width);sx<Math.ceil((x+1)*crop.w/width);sx++){
        const j=(sy*crop.w+sx)*4,d=(sx+.5-cx)**2+(sy+.5-cy)**2;
        if(original[j+3]>=128&&d<distance){distance=d;best=j;}
      }
      if(best>=0)pixels.data.set(original.subarray(best,best+4),i);
    }
  }
  if(palette==='otterisk-96')return colors>0?PE.pruneRareColors(PE.adaptOtterisk96(pixels),colors):PE.adaptOtterisk96(pixels);
  if(palette==='otterisk-96-cozy')return PE.adaptOtterisk96Cozy(pixels,colors);
  if(palette==='hair-gray')return PE.hairGrayImage(pixels);
  if(palette==='hair-gray-three')return PE.hairThreeGrayImage(pixels);
  return pixelize?PE.quantizeImage(pixels,colors):pixels;
};
PE.cropImageToData=function(image,crop,{flipX=false,flipY=false,keyColor=null}={}){
  if(!crop||![crop.x,crop.y,crop.w,crop.h].every(Number.isSafeInteger)||crop.w<1||crop.h<1||crop.w>16384||crop.h>16384||crop.w*crop.h>16*1024*1024||crop.x>=image.width||crop.y>=image.height||crop.x+crop.w<=0||crop.y+crop.h<=0)throw new Error('裁选范围无效或与原图没有交集（最大1600万像素）');
  const source=document.createElement('canvas');source.width=crop.w;source.height=crop.h;
  const ctx=source.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.translate(flipX?crop.w:0,flipY?crop.h:0);ctx.scale(flipX?-1:1,flipY?-1:1);ctx.drawImage(image,-crop.x,-crop.y);ctx.resetTransform();
  const data=ctx.getImageData(0,0,crop.w,crop.h);
  return keyColor?PE.removeImageColor(data,keyColor):data;
};
PE.gridSnapImage=function(image,crop,grid,{mode='medoid',elastic=false,cleanupDelta=14,colors=0,palette='original',keyColor=null,flipX=false,flipY=false}={}){
  if(typeof PE.snapPixelGrid!=='function')throw new Error('未加载网格转真像素模块');
  const cropped=PE.cropImageToData(image,crop,{flipX,flipY,keyColor});
  const snapped=PE.snapPixelGrid(cropped,grid,{mode,elastic,cleanupDelta});
  let pixels=snapped.imageData;
  if(pixels.width>512||pixels.height>512)throw new Error('网格还原后尺寸为 '+pixels.width+' × '+pixels.height+'，超过 512 上限；请增大格子宽度或先裁选局部');
  if(palette==='otterisk-96')pixels=colors>0?PE.pruneRareColors(PE.adaptOtterisk96(pixels),colors):PE.adaptOtterisk96(pixels);
  else if(palette==='otterisk-96-cozy')pixels=PE.adaptOtterisk96Cozy(pixels,colors);
  else if(palette==='hair-gray')pixels=PE.hairGrayImage(pixels);
  else if(palette==='hair-gray-three')pixels=PE.hairThreeGrayImage(pixels);
  else if(colors>0)pixels=PE.quantizeImage(pixels,colors);
  return {...snapped,imageData:pixels};
};
PE.addImageLayer=function(app,pixels,name,position){
  const p=app.project,frame=p.getCurrentFrame();
  if(!frame||frame.locked)throw new Error('当前帧不可编辑');
  const w=pixels?.placement?.w||pixels?.width,h=pixels?.placement?.h||pixels?.height;
  if(!pixels?.data||w>frame.width||h>frame.height)throw new Error('图片比当前画布大，请减小像素宽度或点击“适合当前画布”');
  const x=position?.x??Math.floor((frame.width-w)/2),y=position?.y??Math.floor((frame.height-h)/2);
  const data=pixels.placement?PE.utils.cloneImageData(pixels):new ImageData(frame.width,frame.height);
  if(pixels.placement){data.placement=PE.utils.validateImagePlacement({x,y,w,h},frame);for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++)if(frame.isPixelLocked(col,row))throw new Error('图片会覆盖当前帧的保护区域，请先调整锁定区域');}
  else for(let row=0;row<pixels.height;row++)for(let col=0;col<pixels.width;col++){
    const i=(row*pixels.width+col)*4;if(!pixels.data[i+3])continue;
    if(frame.isPixelLocked(x+col,y+row))throw new Error('图片会覆盖当前帧的保护区域，请先调整锁定区域');
    data.data.set(pixels.data.subarray(i,i+4),((y+row)*frame.width+x+col)*4);
  }
  const previousTool=app.toolManager.currentTool;app.animationPlayer.pause();app.toolManager.clearSelection();
  const before=p.layers.slice(),selected=p.currentLayerIndex,layer=new PE.Layer((pixels.placement?'高清 · ':'导入 · ')+name);layer.sheetIndex=p.currentSheetIndex;layer.frameData.set(p.getFrameKey(),data);p.layers.push(layer);p.currentLayerIndex=p.layers.length-1;
  const after=p.layers.slice(),index=p.currentLayerIndex;
  app.history.undoStack.push({description:'放入裁选图片',changes:[],undo:()=>{p.layers=before.slice();p.currentLayerIndex=selected;app.toolManager.clearSelection();app.toolManager.setTool(previousTool);app.updateToolbar();},redo:()=>{p.layers=after.slice();p.currentLayerIndex=index;app.toolManager.setSelection(x,y,w,h);app.toolManager.setTool('move');app.updateToolbar();}});
  app.history.redoStack=[];app.toolManager.setSelection(x,y,w,h);app.toolManager.setTool('move');app.updateToolbar();app.history._notifyChange();app.persistence?.markDirty();
  return layer;
};
document.addEventListener('DOMContentLoaded',()=>{
  const app=PE.app,original=document.getElementById('import-btn');
  const menu=document.createElement('details');menu.className='import-menu';
  const summary=document.createElement('summary');summary.textContent='文件 ▾';
  const actions=document.createElement('div');actions.className='import-actions';original.before(menu);menu.append(summary,actions);actions.append(original);original.textContent='原样导入素材 / Aseprite';
  const projectImport=document.getElementById('import-project-btn');projectImport.textContent='导入工程文件（JSON）';actions.append(projectImport);
  const trigger=document.createElement('button');trigger.className='studio-button';trigger.textContent='上传图片';menu.before(trigger);
  const imageTools=document.createElement('section');imageTools.className='image-edit-toolbar';imageTools.setAttribute('aria-label','画布图片工具');
  imageTools.innerHTML=`<strong>图片工具</strong><button type="button" data-edit-flip-x class="studio-button">水平翻转</button><button type="button" data-edit-flip-y class="studio-button">上下翻转</button><label>抠除颜色 <input type="color" value="#303030" aria-label="画布抠除颜色"></label><label>容差 <input type="number" value="32" min="0" max="255" aria-label="画布抠图容差"></label><label><input type="checkbox" data-edit-neutral>只抠灰黑</label><button type="button" data-edit-key class="studio-button">按颜色抠图</button><button type="button" data-edit-black class="studio-button">去黑色人形</button><span data-edit-status role="status">作用于当前图层的选区；未框选时作用于当前图层整帧，可撤销。</span>`;
  document.querySelector('.canvas-viewbar').after(imageTools);
  for(const button of imageTools.querySelectorAll('button'))button.setAttribute('aria-label',button.textContent+'当前图层或选区');
  const editStatus=imageTools.querySelector('[data-edit-status]'),editColor=imageTools.querySelector('input[type=color]'),editTolerance=imageTools.querySelector('input[type=number]'),editNeutral=imageTools.querySelector('[data-edit-neutral]');
  const imageSize=document.createElement('label'),placedWidth=document.createElement('input'),imageInfo=document.createElement('span');
  imageInfo.style.cssText='width:190px;flex:0 0 190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  imageSize.textContent='图层宽度 ';placedWidth.type='number';placedWidth.min='1';placedWidth.max='4096';placedWidth.setAttribute('aria-label','图层缩放宽度');imageSize.append(placedWidth);editStatus.before(imageSize,imageInfo);
  // 两种缩放方式常驻工具栏表面，不塞进折叠菜单，随时看得到、点得到。
  const resizeMode=document.createElement('div'),resizeModeButtons=[];
  resizeMode.className='image-resize-mode';resizeMode.setAttribute('role','group');resizeMode.setAttribute('aria-label','图层缩放方式');
  resizeMode.innerHTML='<span class="image-resize-mode-title">缩放方式</span>';
  for(const [value,label,hint]of [['pixel','普通像素缩放','按最近邻真实改变像素数量，不混色；缩小会丢失细节，可撤销'],['hd','高清像素缩放','只改变放置大小，保留源像素，拖拽 / 宽度输入都不重采样']]){
    const button=document.createElement('button');button.type='button';button.className='image-resize-mode-option';button.dataset.resizeMode=value;button.textContent=label;button.title=hint;button.setAttribute('aria-pressed','false');resizeMode.append(button);resizeModeButtons.push(button);
  }
  imageSize.before(resizeMode);
  let resizeModeValue=app.toolManager.imageResizeMode||'pixel',resizeModeLocked=false;
  function paintResizeMode(){
    for(const button of resizeModeButtons){
      const on=button.dataset.resizeMode===resizeModeValue;
      button.classList.toggle('active',on);button.setAttribute('aria-pressed',String(on));button.disabled=resizeModeLocked;
    }
  }
  const freeLabel=document.createElement('label'),freePlacement=document.createElement('input'),positionFields=document.createElement('span');
  freePlacement.type='checkbox';freePlacement.setAttribute('aria-label','无视像素格放置');freeLabel.append(freePlacement,'无视像素格放置（普通 / 高清图层）');
  positionFields.className='pixel-import-controls image-position-fields';positionFields.innerHTML='<label>X <input type="number" step="1" aria-label="图层位置 X"></label><label>Y <input type="number" step="1" aria-label="图层位置 Y"></label>';
  const positionX=positionFields.querySelector('[aria-label="图层位置 X"]'),positionY=positionFields.querySelector('[aria-label="图层位置 Y"]');editStatus.before(freeLabel,positionFields);
  function imageDetails(){
    const p=app.project,data=p.getCurrentLayer()?.getFrameData(p.getFrameKey()),r=data?.placement,bounds=app.toolManager.getLayerPlacement();
    imageSize.style.display='flex';placedWidth.disabled=!bounds||app.toolManager.isDrawing;
    imageInfo.textContent=r?'源像素 '+data.width+'×'+data.height+' → 放置 '+r.w+'×'+r.h:bounds?'普通像素图层':'当前帧无图层内容';imageInfo.title=imageInfo.textContent;
    resizeModeValue=app.toolManager.imageResizeMode||(r?'hd':'pixel');resizeModeLocked=app.toolManager.isDrawing;paintResizeMode();
    if(document.activeElement!==placedWidth)placedWidth.value=bounds?bounds.w:'';
    const position=r||(freePlacement.checked?app.toolManager.getLayerPlacement():null);
    positionFields.style.display='flex';
    for(const [input,axis]of [[positionX,'x'],[positionY,'y']]){input.disabled=!position||app.toolManager.isDrawing;input.step=freePlacement.checked?'0.1':'1';if(document.activeElement!==input)input.value=position?Math.round(position[axis]*1e6)/1e6:'';}
  }
  for(const button of resizeModeButtons)button.onclick=()=>{
    if(button.disabled)return;
    if(app.toolManager.isDrawing){resizeModeValue=app.toolManager.imageResizeMode||'pixel';paintResizeMode();imageDetails();return;}
    const value=button.dataset.resizeMode;
    resizeModeValue=value;paintResizeMode();app.toolManager.imageResizeMode=value;
    editStatus.textContent=value==='pixel'?'普通像素缩放：按最近邻实际改变像素数量，不混色；缩小会丢失细节，可撤销。':'高清像素缩放：只改变放置大小，保留本次缩放前的源像素。拖拽、宽度输入与放大 / 缩小按钮均生效。';
  };
  paintResizeMode();
  freePlacement.onchange=()=>{
    if(app.toolManager.isDrawing){freePlacement.checked=app.toolManager.freeImagePlacement;editStatus.textContent='请先结束当前拖动';return;}
    app.toolManager.freeImagePlacement=freePlacement.checked;imageDetails();
    editStatus.textContent=freePlacement.checked?'普通 / 高清图层均可整层自由放置，方向键微调 0.1 格；高清局部可框选移动，不重采样。画笔、橡皮与框选自动使用当前图层的源像素。':'按像素格放置；已有位置不会因取消勾选而改变，下次移动时吸附到格子。';
  };
  for(const [input,axis]of [[positionX,'x'],[positionY,'y']])input.onchange=()=>{
    try{
      const p=app.project,tm=app.toolManager,r=tm.getLayerPlacement(),value=Number(input.value);
      if(!r||tm.isDrawing||input.value.trim()===''||!Number.isFinite(value)||!freePlacement.checked&&!Number.isSafeInteger(value))throw new Error('自由小数坐标需先勾选“无视像素格放置”，否则请输入整数');
      app.animationPlayer.pause();
      if(!tm.transformSelection(p.currentLayerIndex,p.getFrameKey(),r,{...r,[axis]:value}))throw new Error('位置无效、图层锁定或包含保护区域，未修改');
      app.persistence?.markDirty();app.updateAll();editStatus.textContent='已调整当前帧图层位置，源像素未重采样，可撤销';
    }catch(e){editStatus.textContent=e.message;}
    finally{imageDetails();}
  };
  const updateStatus=app.updateStatusBar.bind(app);app.updateStatusBar=()=>{updateStatus();imageDetails();};imageDetails();
  placedWidth.onchange=()=>{
    const p=app.project,tm=app.toolManager,data=p.getCurrentLayer()?.getFrameData(p.getFrameKey()),r=tm.getLayerPlacement(),w=Number(placedWidth.value);
    try{
      if(!r||tm.isDrawing||!Number.isSafeInteger(w)||w<1||w>4096)throw new Error('请输入有效的放置宽度，并先结束拖动');
      const target={...r,w,h:Math.max(1,Math.round(w*(data.placement?data.height/data.width:r.h/r.w)))},mode=resizeModeValue;
      if(!tm.transformSelection(p.currentLayerIndex,p.getFrameKey(),r,target))throw new Error('图片范围无效、图层锁定或包含保护区域，未修改原图');
      app.persistence?.markDirty();app.updateAll();editStatus.textContent=mode==='hd'?'只改变图片摆放尺寸，源像素未重采样，可撤销':'已按普通像素缩放改变像素数量，可撤销；工程仍需保存';
    }catch(error){editStatus.textContent=error.message;imageDetails();if(r)placedWidth.value=r.w;}
  };
  app.toolManager.onImageEditBlocked=message=>editStatus.textContent=message;
  function editCurrent(edit,description){
    const tm=app.toolManager,p=app.project,frame=p.getCurrentFrame();
    if(!frame||tm.isDrawing){editStatus.textContent='请先结束当前操作并选择可编辑图层';return;}
    const hadSelection=!!tm.selection;
    try{
      app.animationPlayer.pause();
      if(!hadSelection){const r=p.getCurrentLayer()?.getFrameData(p.getFrameKey())?.placement||{x:0,y:0,w:frame.width,h:frame.height};tm.setSelection(r.x,r.y,r.w,r.h);}
      const r=p.getCurrentLayer()?.getFrameData(p.getFrameKey())?.placement;
      if(!tm.editSelection(edit,description))throw new Error('当前图层、帧或选区被保护，未修改图片');
      app.persistence?.markDirty();app.updateAll();editStatus.textContent=description+'完成 · 仅修改当前图层 / 当前帧，可撤销';
    }catch(error){editStatus.textContent=error.message;}
    finally{if(!hadSelection)tm.clearSelection();}
  }
  imageTools.querySelector('[data-edit-flip-x]').onclick=()=>editCurrent(p=>PE.flipImagePixels(p),'水平翻转');
  imageTools.querySelector('[data-edit-flip-y]').onclick=()=>editCurrent(p=>PE.flipImagePixels(p,true),'上下翻转');
  imageTools.querySelector('[data-edit-key]').onclick=()=>editCurrent(p=>PE.removeImageColor(p,{rgb:editColor.value.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16)),tolerance:Number(editTolerance.value),neutralOnly:editNeutral.checked}),'按颜色抠图');
  imageTools.querySelector('[data-edit-black]').onclick=()=>editCurrent(p=>PE.removeImageColor(p,{rgb:[48,48,48],tolerance:66,neutralOnly:true}),'去黑色人形');
  menu.addEventListener('click',e=>{if(e.target.closest('button'))menu.open=false;});
  const dialog=document.createElement('dialog');dialog.className='advanced-dialog pixel-import-dialog';dialog.setAttribute('aria-label','上传图片与裁选');
  dialog.innerHTML=`<div class="dialog-title"><h2>上传图片 · 网格转真像素 / 裁选</h2><button type="button" data-close class="studio-button">关闭</button></div>
    <label>选择图片（也可直接把图片拖进窗口） <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="上传源图片"></label>
    <div class="import-mode-tabs" role="tablist" aria-label="导入模式">
      <button type="button" class="import-mode-tab active" data-mode="grid" role="tab" aria-selected="true"><strong>① 网格转真像素</strong><span>截图 / AI像素图 · 自动还原 1:1</span></button>
      <button type="button" class="import-mode-tab" data-mode="exact" role="tab" aria-selected="false"><strong>② 原样 1:1</strong><span>纯像素素材 · 不缩放不改色</span></button>
      <button type="button" class="import-mode-tab" data-mode="scale" role="tab" aria-selected="false"><strong>③ 普通缩放 / 高清</strong><span>照片 / 大图 · 手动设宽度</span></button>
    </div>
    <div class="image-crop-area"><section><h3>原图：拖动框选 · 框内移动 · 右下角缩放</h3><canvas data-source aria-label="原图裁选"></canvas>
    <div class="import-source-actions"><button type="button" data-all class="studio-button">选整张图</button><button type="button" data-reselect class="studio-button" aria-pressed="false">重新框选</button><label data-grid-overlay-wrap><input type="checkbox" data-grid-overlay checked>显示识别网格线</label></div>
    </section><section><div class="import-preview-head"><h3>真像素预览</h3><span class="import-size-badge" data-size-badge>等待选图</span></div><canvas data-preview aria-label="裁选结果预览"></canvas></section></div>
    <section class="import-mode-panel" data-panel="grid">
      <div class="pixel-import-controls">
        <button type="button" data-auto-grid class="studio-button">重新自动识别网格</button>
        <label>格子宽 <input type="number" data-cell-w min="1" max="64" step="0.05" value="4" aria-label="网格格子宽度"></label>
        <button type="button" data-cell-dec class="studio-button import-step-btn" title="格子宽 -0.05">−</button>
        <button type="button" data-cell-inc class="studio-button import-step-btn" title="格子宽 +0.05">+</button>
        <label><input type="checkbox" data-cell-square checked>正方形格</label>
        <label data-cell-h-wrap hidden>格子高 <input type="number" data-cell-h min="1" max="64" step="0.05" value="4" aria-label="网格格子高度"></label>
      </div>
      <div class="pixel-import-controls">
        <label>X偏移 <input type="number" data-off-x min="0" max="64" step="0.1" value="0" aria-label="网格X偏移"></label>
        <label>Y偏移 <input type="number" data-off-y min="0" max="64" step="0.1" value="0" aria-label="网格Y偏移"></label>
        <label>取色 <select data-grid-mode aria-label="格子取色方式"><option value="medoid" selected>智能保真（推荐）</option><option value="mode">纯净硬边（众数）</option><option value="center">格子中心点</option></select></label>
        <label>噪点清理 <select data-grid-clean aria-label="近似噪点色合并"><option value="18" selected>轻度去噪（推荐）</option><option value="0">关闭（保留原色）</option><option value="28">强力合并</option><option value="40">极致精简</option></select></label>
        <label title="适合像素略有歪斜的 AI 生成图"><input type="checkbox" data-grid-elastic>边缘微调</label>
      </div>
    </section>
    <section class="import-mode-panel" data-panel="exact" hidden>
      <p style="margin:2px 0">原样 1:1：裁框内的每个像素原封不动导入，不缩放、不减色、不改色板。适合自己画的或 Aseprite 导出的原生像素图。</p>
    </section>
    <section class="import-mode-panel" data-panel="scale" hidden>
      <div class="pixel-import-controls">
        <label><span data-width-label>像素宽度</span> <input type="number" min="1" max="512" value="32" aria-label="像素宽度"></label>
        <button type="button" data-fit class="studio-button">适合当前画布</button>
        <label>缩小方式 <select data-sampling aria-label="缩小方式"><option value="nearest">最近邻（保留像素形状）</option><option value="smooth">平滑缩小（照片 / 大图）</option><option value="ai-clean">AI 清理（近似色合并）</option></select></label>
        <label><input type="checkbox" data-pixel checked>转成像素图</label>
        <label><input type="checkbox" data-hd>高清图片图层（保留原图，无损缩放）</label>
      </div>
      <div class="pixel-import-controls">
        <label><input type="checkbox" data-thin aria-label="保细线轮廓">保细线轮廓</label>
        <button type="button" data-ai-clean class="studio-button">AI 图清理缩小</button>
        <button type="button" data-photo class="studio-button">原图缩放（不做像素化）</button>
      </div>
    </section>
    <details class="import-more"><summary>更多选项（抠图 / 色卡 / 翻转 / 裁选坐标 / 3×4 精灵格）</summary>
      <div class="pixel-import-controls">
        <label>色板 <select data-palette aria-label="输出色板"><option value="original">原色</option><option value="otterisk-96-cozy">Otterisk 96 治愈氛围（#2f3b3d描边）</option><option value="otterisk-96">Otterisk 96 标准适配</option><option value="hair-gray">灰色去色（保留阴影）</option><option value="hair-gray-three">头发规则灰色（三色）</option></select></label>
        <button type="button" data-adapt class="studio-button">Otterisk 治愈氛围</button>
        <label>颜色数 <select data-colors aria-label="颜色数量"><option value="0" selected>自动精简</option><option>8</option><option>12</option><option>16</option><option>24</option><option>32</option><option>64</option></select></label>
        <button type="button" data-flip-x class="studio-button" aria-pressed="false">水平翻转</button>
        <button type="button" data-flip-y class="studio-button" aria-pressed="false">上下翻转</button>
      </div>
      <div class="pixel-import-controls">
        <label><input type="checkbox" data-key>按颜色抠图</label><input type="color" data-key-color value="#303030" aria-label="抠除颜色"><button type="button" data-pick class="studio-button" aria-pressed="false">从原图取色</button><label>容差 <input type="number" data-tolerance value="32" min="0" max="255" aria-label="抠图容差"></label><label><input type="checkbox" data-neutral>只抠灰黑</label><button type="button" data-black class="studio-button">去黑色人形</button>
      </div>
      <div class="crop-fields"><label>X <input type="number" min="-16384" value="0" aria-label="裁选 X"></label><label>Y <input type="number" min="-16384" value="0" aria-label="裁选 Y"></label><label>宽 <input type="number" min="1" value="1" aria-label="裁选宽度"></label><label>高 <input type="number" min="1" value="1" aria-label="裁选高度"></label></div>
      <div class="pixel-import-controls"><select data-row aria-label="精灵方向"><option value="0">正面</option><option value="1">左侧</option><option value="2">右侧</option><option value="3">背面</option></select><select data-column aria-label="精灵帧"><option value="0">第1帧</option><option value="1" selected>第2帧</option><option value="2">第3帧</option></select><button type="button" data-cell class="studio-button">按3×4精灵格裁选</button></div>
    </details>
    <p data-status aria-live="polite">拖入或选择一张截图/像素图，自动识别像素网格并还原为 1:1 真像素。</p>
    <div class="image-import-actions"><button type="button" data-place class="studio-button save-primary" disabled>放到当前画布</button><button type="button" data-import class="studio-button" disabled>新建独立素材</button></div>`;
  document.body.append(dialog);
  const file=dialog.querySelector('input[type=file]'),width=dialog.querySelector('[aria-label="像素宽度"]'),colors=dialog.querySelector('[data-colors]'),sampling=dialog.querySelector('[data-sampling]'),pixelize=dialog.querySelector('[data-pixel]'),sourceCanvas=dialog.querySelector('[data-source]'),preview=dialog.querySelector('[data-preview]'),status=dialog.querySelector('[data-status]'),place=dialog.querySelector('[data-place]'),submit=dialog.querySelector('[data-import]'),fields=[...dialog.querySelectorAll('.crop-fields input')];
  const palette=dialog.querySelector('[data-palette]'),key=dialog.querySelector('[data-key]'),keyColor=dialog.querySelector('[data-key-color]'),tolerance=dialog.querySelector('[data-tolerance]'),neutral=dialog.querySelector('[data-neutral]'),pick=dialog.querySelector('[data-pick]');
  const flipX=dialog.querySelector('[data-flip-x]'),flipY=dialog.querySelector('[data-flip-y]'),thin=dialog.querySelector('[data-thin]'),reselect=dialog.querySelector('[data-reselect]');
  const hd=dialog.querySelector('[data-hd]'),sizeBadge=dialog.querySelector('[data-size-badge]');
  const modeTabs=[...dialog.querySelectorAll('.import-mode-tab')],modePanels=[...dialog.querySelectorAll('.import-mode-panel')];
  const gridOverlayToggle=dialog.querySelector('[data-grid-overlay]'),gridOverlayWrap=dialog.querySelector('[data-grid-overlay-wrap]');
  const cellWInput=dialog.querySelector('[data-cell-w]'),cellHInput=dialog.querySelector('[data-cell-h]'),cellHWrap=dialog.querySelector('[data-cell-h-wrap]'),cellSquare=dialog.querySelector('[data-cell-square]');
  const offXInput=dialog.querySelector('[data-off-x]'),offYInput=dialog.querySelector('[data-off-y]'),gridModeSelect=dialog.querySelector('[data-grid-mode]'),gridCleanSelect=dialog.querySelector('[data-grid-clean]'),gridElastic=dialog.querySelector('[data-grid-elastic]');
  let image=null,filename='',loading=false,crop=null,pixels=null,start=null,picking=false,selectAgain=false;
  let activeMode='grid',lastGridResult=null,lastDetectedConfidence=1;
  function setMode(mode){
    if(!['grid','exact','scale'].includes(mode))return;
    activeMode=mode;
    for(const tab of modeTabs){const on=tab.dataset.mode===mode;tab.classList.toggle('active',on);tab.setAttribute('aria-selected',String(on));}
    for(const panel of modePanels)panel.hidden=panel.dataset.panel!==mode;
    gridOverlayWrap.style.display=mode==='grid'?'flex':'none';
    if(mode!=='scale')hd.checked=false;
    try{localStorage.setItem('pe.importMode',mode);}catch(error){}
    drawSource();render();
  }
  try{const savedMode=localStorage.getItem('pe.importMode');if(['grid','exact','scale'].includes(savedMode))activeMode=savedMode;}catch(error){}
  for(const tab of modeTabs)tab.onclick=()=>setMode(tab.dataset.mode);
  setMode(activeMode);
  trigger.onclick=()=>dialog.showModal();dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  function drawSource(){
    if(!image)return;const scale=Math.min(360/image.width,240/image.height);sourceCanvas.width=Math.max(1,Math.round(image.width*scale));sourceCanvas.height=Math.max(1,Math.round(image.height*scale));
    const ctx=sourceCanvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,sourceCanvas.width,sourceCanvas.height);
    const sx=sourceCanvas.width/image.width,sy=sourceCanvas.height/image.height;
    if(activeMode==='grid'&&gridOverlayToggle.checked&&lastGridResult&&!start){
      ctx.save();
      ctx.beginPath();ctx.rect(crop.x*sx,crop.y*sy,crop.w*sx,crop.h*sy);ctx.clip();
      ctx.strokeStyle='rgba(0,220,110,0.55)';ctx.lineWidth=1;
      for(const x of lastGridResult.xCuts){const px=Math.round((crop.x+x)*sx)+0.5;ctx.beginPath();ctx.moveTo(px,crop.y*sy);ctx.lineTo(px,(crop.y+crop.h)*sy);ctx.stroke();}
      for(const y of lastGridResult.yCuts){const py=Math.round((crop.y+y)*sy)+0.5;ctx.beginPath();ctx.moveTo(crop.x*sx,py);ctx.lineTo((crop.x+crop.w)*sx,py);ctx.stroke();}
      ctx.restore();
    }
    ctx.strokeStyle='#227865';ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.strokeRect(crop.x*sx,crop.y*sy,crop.w*sx,crop.h*sy);
    ctx.setLineDash([]);ctx.fillStyle='#fff';const x=(crop.x+crop.w)*sx,y=(crop.y+crop.h)*sy;ctx.fillRect(x-4,y-4,8,8);ctx.strokeRect(x-4,y-4,8,8);
    fields.forEach((input,i)=>input.value=[crop.x,crop.y,crop.w,crop.h][i]);
  }
  function fit(){if(!crop)return;const f=app.project.getCurrentFrame();width.value=Math.max(1,Math.min(512,crop.w,f?.width||512,Math.floor((f?.height||512)*crop.w/crop.h)));}
  function autoDetectGrid(){
    if(!image||!crop||typeof PE.detectPixelGrid!=='function')return;
    try{
      const rgb=keyColor.value.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16));
      const cropped=PE.cropImageToData(image,crop,{flipX:flipX.getAttribute('aria-pressed')==='true',flipY:flipY.getAttribute('aria-pressed')==='true',keyColor:key.checked?{rgb,tolerance:Number(tolerance.value),neutralOnly:neutral.checked}:null});
      const detected=PE.detectPixelGrid(cropped,{preferSquare:cellSquare.checked});
      lastDetectedConfidence=detected.confidence;
      cellWInput.value=detected.cellW;
      cellHInput.value=detected.cellH;
      offXInput.value=detected.offsetX;
      offYInput.value=detected.offsetY;
    }catch(error){}
  }
  function render(){
    submit.disabled=place.disabled=true;pixels=null;lastGridResult=null;
    const isGrid=activeMode==='grid',isExact=activeMode==='exact',isScale=activeMode==='scale';
    colors.disabled=isExact||hd.checked||(isScale&&!pixelize.checked)||palette.value==='hair-gray'||palette.value==='hair-gray-three';
    thin.disabled=!isScale||hd.checked||!pixelize.checked||sampling.value!=='nearest';
    pixelize.disabled=sampling.disabled=hd.checked;
    palette.disabled=isExact||hd.checked;
    dialog.querySelector('[data-photo]').disabled=hd.checked;
    cellHWrap.hidden=cellSquare.checked;
    const widthLabel=hd.checked?'放置宽度':'像素宽度';
    dialog.querySelector('[data-width-label]').textContent=widthLabel;width.setAttribute('aria-label',widthLabel);
    if(!image||loading){sizeBadge.textContent='等待选图';return;}
    try{
      const rgb=keyColor.value.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16));
      const keyOpt=key.checked?{rgb,tolerance:Number(tolerance.value),neutralOnly:neutral.checked}:null;
      const fx=flipX.getAttribute('aria-pressed')==='true',fy=flipY.getAttribute('aria-pressed')==='true';
      let w,h,summaryText;
      if(isGrid){
        const cw=Math.max(1,Number(cellWInput.value)||1),ch=cellSquare.checked?cw:Math.max(1,Number(cellHInput.value)||cw);
        const ox=Number(offXInput.value)||0,oy=Number(offYInput.value)||0;
        const snapped=PE.gridSnapImage(image,crop,{cellW:cw,cellH:ch,offsetX:ox,offsetY:oy},{mode:gridModeSelect.value,elastic:gridElastic.checked,cleanupDelta:Number(gridCleanSelect.value),colors:Number(colors.value),palette:palette.value,keyColor:keyOpt,flipX:fx,flipY:fy});
        lastGridResult=snapped;pixels=snapped.imageData;w=pixels.width;h=pixels.height;
        sizeBadge.textContent=crop.w+'×'+crop.h+' → '+w+'×'+h+' 真像素（格 '+cw+(cellSquare.checked?'':'×'+ch)+' px）';
        const lowHint=lastDetectedConfidence<0.30?'（原图可能已是原生像素或非网格图，可切换「原样 1:1」或手动调格子宽）':'';
        summaryText='网格还原 '+crop.w+' × '+crop.h+' → '+w+' × '+h+' 真像素（每格 '+cw+' px）'+lowHint;
      }else if(isExact){
        w=crop.w;h=crop.h;
        if(w>512||h>512)throw new Error('原样 1:1 单边上限 512 像素，这张是 '+w+' × '+h+'；请切到「网格转真像素」或「普通缩放」');
        pixels=PE.imageToPixels(image,crop,w,{keepSource:false,pixelize:false,colors:0,sampling:'nearest',palette:'original',keyColor:keyOpt,flipX:fx,flipY:fy,preserveThin:false});
        sizeBadge.textContent=w+'×'+h+' 原样 1:1';
        summaryText='原样 1:1：'+w+' × '+h+' 像素原封不动导入，不缩放、不改色';
      }else{
        w=Number(width.value);h=Math.max(1,Math.round(crop.h*w/crop.w));
        if(!Number.isSafeInteger(w)||w<1||w>512||h>512)throw new Error('放置或输出宽高需要在 1–512 之间');
        pixels=PE.imageToPixels(image,crop,w,{keepSource:hd.checked,pixelize:pixelize.checked,colors:Number(colors.value),sampling:sampling.value,palette:palette.value,keyColor:keyOpt,flipX:fx,flipY:fy,preserveThin:thin.checked});
        if(hd.checked)pixels.placement={x:0,y:0,w,h};
        sizeBadge.textContent=hd.checked?'高清 '+pixels.width+'×'+pixels.height+' → 放 '+w+'×'+h:crop.w+'×'+crop.h+' → '+pixels.width+'×'+pixels.height;
        summaryText=hd.checked?'高清原图 '+pixels.width+' × '+pixels.height+' 像素保持不变 · 放置 '+w+' × '+h+' 画布单位':'普通缩放 '+crop.w+' × '+crop.h+' → '+pixels.width+' × '+pixels.height+' 像素';
      }
      preview.width=pixels.width;preview.height=pixels.height;preview.getContext('2d').putImageData(pixels,0,0);
      drawSource();
      submit.textContent='新建独立素材（'+pixels.width+' × '+pixels.height+'）';
      const f=app.project.getCurrentFrame(),fits=f&&!f.locked&&w<=f.width&&h<=f.height;
      status.textContent=summaryText+(fits?'':'；比当前画布 '+(f?f.width+' × '+f.height:'')+' 大，可直接点「新建独立素材」保存为独立画布');
      submit.disabled=false;place.disabled=!fits;
    }catch(error){sizeBadge.textContent='参数需调整';status.textContent=error.message;}
  }
  function point(event){const r=sourceCanvas.getBoundingClientRect();return {x:Math.max(-16384,Math.min(image.width+16384,Math.floor((event.clientX-r.left)*image.width/r.width))),y:Math.max(-16384,Math.min(image.height+16384,Math.floor((event.clientY-r.top)*image.height/r.height)))};}
  function cropMode(p){
    if(selectAgain)return 'select';
    const r=sourceCanvas.getBoundingClientRect();
    if(Math.abs(p.x-crop.x-crop.w)<=6*image.width/r.width&&Math.abs(p.y-crop.y-crop.h)<=6*image.height/r.height)return 'resize';
    return (crop.w<image.width||crop.h<image.height)&&p.x>=crop.x&&p.x<crop.x+crop.w&&p.y>=crop.y&&p.y<crop.y+crop.h?'move':'select';
  }
  sourceCanvas.onpointerdown=event=>{
    if(!image||loading||event.button!==0)return;const p=point(event);
    if(picking){
      const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d');ctx.drawImage(image,Math.max(0,Math.min(image.width-1,p.x)),Math.max(0,Math.min(image.height-1,p.y)),1,1,0,0,1,1);const rgb=ctx.getImageData(0,0,1,1).data;
      if(!rgb[3]){status.textContent='这里已透明，请选择有颜色的像素';return;}
      keyColor.value='#'+[...rgb.slice(0,3)].map(v=>v.toString(16).padStart(2,'0')).join('');key.checked=true;neutral.checked=false;picking=false;pick.setAttribute('aria-pressed','false');render();return;
    }
    start={...p,crop:{...crop},mode:cropMode(p)};sourceCanvas.setPointerCapture(event.pointerId);
  };
  sourceCanvas.onpointermove=event=>{
    if(!image||loading)return;const end=point(event);sourceCanvas.style.cursor=picking?'copy':({resize:'nwse-resize',move:'move',select:'crosshair'})[start?.mode||cropMode(end)];if(!start)return;
    const s=start.crop;
    if(start.mode==='move')crop={...s,x:s.x+end.x-start.x,y:s.y+end.y-start.y};
    else if(start.mode==='resize')crop={...s,w:Math.max(1,end.x-s.x),h:Math.max(1,end.y-s.y)};
    else crop={x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),w:Math.max(1,Math.abs(end.x-start.x)),h:Math.max(1,Math.abs(end.y-start.y))};
    drawSource();
  };
  sourceCanvas.onpointerup=()=>{if(!start)return;const mode=start.mode;start=null;selectAgain=false;reselect.setAttribute('aria-pressed','false');if(mode!=='move')fit();if(activeMode==='grid')autoDetectGrid();render();};
  sourceCanvas.onpointercancel=()=>{if(!start)return;crop=start.crop;start=null;drawSource();render();};
  fields.forEach(input=>input.oninput=()=>{const [x,y,w,h]=fields.map(f=>Number(f.value));crop={x,y,w,h};fit();if(activeMode==='grid')autoDetectGrid();render();});
  dialog.querySelector('[data-all]').onclick=()=>{if(!image)return;crop={x:0,y:0,w:image.width,h:image.height};fit();if(activeMode==='grid')autoDetectGrid();render();};
  dialog.querySelector('[data-fit]').onclick=()=>{setMode('scale');fit();render();};
  dialog.querySelector('[data-auto-grid]').onclick=()=>{autoDetectGrid();render();};
  dialog.querySelector('[data-cell-dec]').onclick=()=>{const v=Math.max(1,Math.round((Number(cellWInput.value)-0.05)*100)/100);cellWInput.value=v;if(cellSquare.checked)cellHInput.value=v;render();};
  dialog.querySelector('[data-cell-inc]').onclick=()=>{const v=Math.min(64,Math.round((Number(cellWInput.value)+0.05)*100)/100);cellWInput.value=v;if(cellSquare.checked)cellHInput.value=v;render();};
  cellWInput.oninput=()=>{if(cellSquare.checked)cellHInput.value=cellWInput.value;render();};
  cellHInput.oninput=offXInput.oninput=offYInput.oninput=gridModeSelect.onchange=gridCleanSelect.onchange=gridElastic.onchange=render;
  cellSquare.onchange=()=>{if(cellSquare.checked)cellHInput.value=cellWInput.value;render();};
  gridOverlayToggle.onchange=drawSource;
  reselect.onclick=()=>{selectAgain=true;reselect.setAttribute('aria-pressed','true');status.textContent='从原图任意位置重新拖框；可拖出图像边界留透明边';};
  for(const button of [flipX,flipY])button.onclick=()=>{button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));render();};
  thin.onchange=render;
  dialog.querySelector('[data-ai-clean]').onclick=()=>{setMode('scale');hd.checked=false;pixelize.checked=true;sampling.value='ai-clean';palette.value='original';colors.value='0';thin.checked=false;fit();render();};
  dialog.querySelector('[data-photo]').onclick=()=>{setMode('scale');pixelize.checked=false;sampling.value='smooth';palette.value='original';colors.value='0';key.checked=false;render();};
  dialog.querySelector('[data-cell]').onclick=()=>{
    if(!image||loading)return;
    if(image.width%3||image.height%4){status.textContent='此图不能均分为3列×4行，请手动裁选';return;}
    crop={x:Number(dialog.querySelector('[data-column]').value)*image.width/3,y:Number(dialog.querySelector('[data-row]').value)*image.height/4,w:image.width/3,h:image.height/4};fit();if(activeMode==='grid')autoDetectGrid();render();
  };
  pick.onclick=()=>{picking=!picking;pick.setAttribute('aria-pressed',String(picking));if(picking)status.textContent='点击原图选择要抠除的颜色；再次点取色按钮可取消';};
  dialog.querySelector('[data-black]').onclick=()=>{key.checked=true;keyColor.value='#303030';tolerance.value=66;neutral.checked=true;render();};
  function isImageFile(candidate){return ['image/png','image/jpeg','image/webp'].includes(candidate?.type)||/\.(png|jpe?g|webp)$/i.test(candidate?.name||'');}
  async function loadImageFile(selected){
    image?.close();image=null;pixels=null;lastGridResult=null;picking=selectAgain=false;for(const button of [pick,reselect,flipX,flipY])button.setAttribute('aria-pressed','false');submit.disabled=place.disabled=true;if(!selected)return;
    if(!isImageFile(selected)||selected.size>64*1024*1024){status.textContent='请选择 64 MB 以内的 PNG、JPEG 或 WebP 图片';return;}
    loading=true;file.disabled=true;status.textContent='读取图片并识别像素网格…';
    try{const decoded=await createImageBitmap(selected);if(decoded.width*decoded.height>16*1024*1024){decoded.close();throw new Error('图片超过 1600 万像素，请先缩小原图');}image=decoded;filename=selected.name.replace(/\.[^/.]+$/,'').trim()||'拖入图片';crop={x:0,y:0,w:image.width,h:image.height};fit();autoDetectGrid();}
    catch(error){status.textContent='图片读取失败：'+error.message;}
    finally{loading=false;file.disabled=false;render();}
  }
  file.onchange=()=>{loadImageFile(file.files[0]);file.value='';};
  width.oninput=colors.onchange=sampling.onchange=pixelize.onchange=render;
  hd.onchange=()=>{if(hd.checked){pixelize.checked=false;colors.value='0';palette.value='original';sampling.value='nearest';thin.checked=false;}render();};
  dialog.querySelector('[data-adapt]').onclick=()=>{if(activeMode==='exact')setMode('grid');hd.checked=false;palette.value='otterisk-96-cozy';render();};
  palette.onchange=key.onchange=keyColor.oninput=tolerance.oninput=neutral.onchange=render;
  place.onclick=()=>{try{if(!pixels)return;PE.addImageLayer(app,pixels,filename);dialog.close();}catch(error){status.textContent=error.message;}};
  submit.onclick=async()=>{
    submit.disabled=place.disabled=true;
    try{
      const prepared=PE.utils.cloneImageData(pixels),r=prepared.placement;
      const importCanvas=r?document.createElement('canvas'):preview;if(r){importCanvas.width=r.w;importCanvas.height=r.h;}
      const blob=await new Promise(resolve=>importCanvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('图片转换失败');
      const p=app.project,si=p.spriteSheets.length;await app.handleImport([new File([blob],filename+'-裁选.png',{type:'image/png'})]);
      if(app.project!==p||p.spriteSheets.length!==si+1)throw new Error('工程已变化，请重新导入');
      const sheet=p.spriteSheets[si];sheet.frameWidth=importCanvas.width;sheet.frameHeight=importCanvas.height;sheet.columns=1;sheet.rows=1;
      for(const l of p.layers)if(l.sheetIndex===si)l.frameData.clear();app.sheetManager.cutFrames(p,si);
      const blank=p.layers.findIndex(l=>l.sheetIndex===si&&!l.isOriginal&&!l.frameData.size);if(blank>=0)p.removeLayer(blank);
      const base=p.layers.find(l=>l.sheetIndex===si&&l.isOriginal);base.locked=false;base.name='导入 · '+filename;p.currentLayerIndex=p.layers.indexOf(base);
      if(r){base.frameData.set(p.getFrameKey(),prepared);base.name='高清 · '+filename;}
      app.updateAll();app.canvasManager.centerView();app.toolManager.setSelection(0,0,importCanvas.width,importCanvas.height);app.toolManager.setTool('move');app.updateToolbar();app.canvasManager.render();app.persistence.markDirty();dialog.close();
    }catch(error){status.textContent=error.message;}
    finally{render();}
  };
  const dropOverlay=document.createElement('div');
  dropOverlay.className='image-drop-overlay';
  dropOverlay.setAttribute('aria-hidden','true');
  dropOverlay.innerHTML='<div class="image-drop-card"><strong data-drop-title>松手即导入图片</strong><span data-drop-note>PNG / JPEG / WebP · 自动打开「上传图片」对话框</span></div>';
  document.body.append(dropOverlay);
  const dropTitle=dropOverlay.querySelector('[data-drop-title]'),dropNote=dropOverlay.querySelector('[data-drop-note]');
  let dragDepth=0,hintTimer=0,watchTimer=0,lastDragAt=0;
  const dragTypes=event=>[...(event.dataTransfer?.types||[])];
  // 从资源管理器 / 其他网页拖进来的东西都要算外部拖放；页面内部拖文字仍交给输入框。
  const isImageDrag=event=>{
    const dt=event.dataTransfer,types=dragTypes(event);
    return !!dt&&(types.includes('Files')||types.includes('text/uri-list')||(dt.files?.length||0)>0||[...(dt.items||[])].some(item=>item.kind==='file'));
  };
  const isTextDrag=event=>{
    const types=dragTypes(event);
    return !isImageDrag(event)&&types.length>0&&types.every(type=>type==='text/plain'||type==='text/html'||type==='text/rtf');
  };
  function dropHint(visible,title,note){
    clearTimeout(hintTimer);
    dropOverlay.classList.toggle('active',visible);
    if(title)dropTitle.textContent=title;
    if(note)dropNote.textContent=note;
  }
  // 拖放一结束（松手、取消、离开、窗口失焦）就彻底收起提示层，绝不留着挡画面。
  function endDrag(){
    dragDepth=0;lastDragAt=0;
    if(watchTimer){clearInterval(watchTimer);watchTimer=0;}
    dropHint(false);
  }
  // 兜底：拖的过程中 dragover 会连续触发；一旦超过 0.7 秒没有新的拖拽事件，就认为已经松手，自己收掉提示层。
  function startDragWatch(){
    lastDragAt=Date.now();
    if(watchTimer)return;
    watchTimer=setInterval(()=>{
      if(!dropOverlay.classList.contains('active')){clearInterval(watchTimer);watchTimer=0;return;}
      if(Date.now()-lastDragAt>700){clearInterval(watchTimer);watchTimer=0;endDrag();}
    },140);
  }
  // 浏览器默认会把拖进来的图片当成网址打开（“拖进去就变成一页图片”），所以 dragover / drop 必须在捕获阶段先拦掉。
  document.addEventListener('dragover',event=>{
    if(event.dataTransfer&&!isTextDrag(event))event.preventDefault();
    if(!isImageDrag(event))return;
    event.dataTransfer.dropEffect='copy';
    lastDragAt=Date.now();
    if(dialog.open)endDrag();
  },true);
  document.addEventListener('dragenter',event=>{
    if(!isImageDrag(event))return;
    event.preventDefault();
    if(dialog.open||loading){endDrag();return;}
    startDragWatch();
    if(dragDepth++)return;
    dropHint(true,'松手即导入图片','PNG / JPEG / WebP · 自动打开「上传图片」对话框');
  },true);
  document.addEventListener('dragleave',event=>{
    if(!isImageDrag(event))return;
    if(--dragDepth>0)return;
    endDrag();
  },true);
  window.addEventListener('dragend',endDrag);
  window.addEventListener('blur',endDrag);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)endDrag();});
  function finishDrop(title,note){
    endDrag();
    if(!title)return;
    dropHint(true,title,note);
    hintTimer=setTimeout(()=>dropHint(false),2600);
  }
  async function loadDroppedUrl(url){
    if(!dialog.open)dialog.showModal();
    if(!/^(https?:|data:)/i.test(url)){
      finishDrop('这个地址读不到','浏览器不允许网页读取本地路径；请从资源管理器把图片文件直接拖进窗口，或点「上传图片」选文件');
      return;
    }
    status.textContent='正在读取拖入的图片…';
    try{
      const response=await fetch(url);
      if(!response.ok)throw new Error('HTTP '+response.status);
      const blob=await response.blob();
      const name=decodeURIComponent((url.split(/[?#]/)[0].split('/').pop()||'拖入图片')).replace(/\.[^/.]+$/,'')||'拖入图片';
      const type=blob.type.split(';')[0];
      await loadImageFile(new File([blob],name+'.'+({ 'image/png':'png','image/jpeg':'jpg','image/webp':'webp' }[type]||'png'),{type:type||'image/png'}));
    }catch(error){
      finishDrop('这张图读不进来','对方网站不允许跨站读取：请先把图片存到本地，再从资源管理器拖进来');
    }
  }
  // 拖入图片时即使对话框未打开也要先把对话框显出来，再走同一套读取 / 裁选流程。
  document.addEventListener('drop',event=>{
    if(!event.dataTransfer)return;
    if(isTextDrag(event))return;          // 页面内拖文字进输入框，放行
    event.preventDefault();
    event.stopPropagation();
    endDrag();                            // 松手后立刻收起提示层，不留着挡画面
    const dropped=[...(event.dataTransfer.files||[])],picked=dropped.find(isImageFile);
    if(picked){
      if(!dialog.open)dialog.showModal();
      loadImageFile(picked);
      if(dropped.length>1)status.textContent='检测到 '+dropped.length+' 个文件，先导入'+picked.name+'，其他可用「选择图片」逐个上传';
      return;
    }
    const uri=(event.dataTransfer.getData('text/uri-list')||event.dataTransfer.getData('text/plain')||'').split(/\r?\n/).map(line=>line.trim()).find(line=>line&&!line.startsWith('#'));
    if(uri){loadDroppedUrl(uri);return;}
    finishDrop('没读到图片文件','请从资源管理器直接拖 PNG / JPEG / WebP 进来，或点「上传图片」选文件');
  },true);
});

