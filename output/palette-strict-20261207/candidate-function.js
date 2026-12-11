// Strict palette assignment with edge-aware local label consistency, never RGB blending.
PE.adaptOtterisk96Cozy=function(image,maxColors=0){
  const d=image.data,w=image.width,h=image.height,n=d.length/4,palette=PE._otterisk96Lab;
  if(!Number.isInteger(w)||!Number.isInteger(h)||w*h!==n){
    const mapped=PE.adaptOtterisk96(image);
    return maxColors>0?PE.pruneRareColors(mapped,maxColors):mapped;
  }
  const exact=new Map(palette.map((p,i)=>[p.key,i])),cache=new Map(),source=new Array(n),labels=new Uint8Array(n);
  function cost(rec,label){
    const p=palette[label],dL=p.lab[0]-rec.lab[0],da=p.lab[1]-rec.lab[1],db=p.lab[2]-rec.lab[2];
    let value=dL*dL+2.2*(da*da+db*db);
    if(rec.c>0.042&&p.c<0.016)value+=0.012;
    if(rec.c<0.024&&p.c>0.025)value+=0.015;
    return value;
  }
  for(let i=0;i<n;i++){
    const at=i*4;if(!d[at+3])continue;
    const key=(d[at]<<16)|(d[at+1]<<8)|d[at+2];let rec=cache.get(key);
    if(!rec){
      const lab=PE._rgbToOklab(d[at],d[at+1],d[at+2]);
      rec={lab,c:Math.hypot(lab[1],lab[2]),locked:exact.has(key),options:[]};
      if(rec.locked)rec.options=[exact.get(key)];
      else{
        const ranked=[];
        for(let label=0;label<96;label++){
          const value=cost(rec,label);let j=0;while(j<ranked.length&&ranked[j].value<=value)j++;
          if(j<4){ranked.splice(j,0,{label,value});if(ranked.length>4)ranked.pop();}
        }
        rec.options=ranked.map(p=>p.label);
      }
      cache.set(key,rec);
    }
    source[i]=rec;labels[i]=rec.options[0];
  }
  const horizontal=new Float32Array(n),vertical=new Float32Array(n),scale=0.012*0.012;
  function similarity(a,b){
    if(!a||!b)return 0;
    const dl=a.lab[0]-b.lab[0],da=a.lab[1]-b.lab[1],db=a.lab[2]-b.lab[2];
    return Math.exp(-(dl*dl+2.2*(da*da+db*db))/scale);
  }
  for(let i=0;i<n;i++)if(source[i]){
    if(i%w<w-1)horizontal[i]=similarity(source[i],source[i+1]);
    if(i+w<n)vertical[i]=similarity(source[i],source[i+w]);
  }
  // Only similar SOURCE neighbors constrain labels; outlines and distinct single-pixel accents stay separate.
  for(let pass=0;pass<6;pass++){
    let changed=0;
    for(let step=0;step<n;step++){
      const i=pass%2?n-1-step:step,rec=source[i];if(!rec||rec.locked)continue;
      const neighbors=[];
      if(i%w)neighbors.push([i-1,horizontal[i-1]]);
      if(i%w<w-1)neighbors.push([i+1,horizontal[i]]);
      if(i>=w)neighbors.push([i-w,vertical[i-w]]);
      if(i+w<n)neighbors.push([i+w,vertical[i]]);
      const options=new Set(rec.options);
      for(const [j,weight]of neighbors)if(weight>0.01)options.add(labels[j]);
      let best=Infinity,chosen=labels[i];
      for(const label of options){
        let energy=cost(rec,label);
        for(const [j,weight]of neighbors)if(label!==labels[j])energy+=0.0032*weight;
        if(energy<best){best=energy;chosen=label;}
      }
      if(chosen!==labels[i]){labels[i]=chosen;changed++;}
    }
    if(!changed)break;
  }
  for(let i=0;i<n;i++)if(source[i])d.set(palette[labels[i]].rgb,i*4);
  return maxColors>0?PE.pruneRareColors(image,maxColors):image;
};
