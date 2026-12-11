pal({w:'#decdaa',s:'#d2bc94',l:'#eadbb4',m:'#ddc8a1',h:'#e3d1a9',k:'#5e4452',q:'#464b4f30'});
sprite('wall', {w:48,h:48,layers:true},
 layer('01-wallpaper',(c)=>{
  c.rect(8,11,32,28,'w');
  for(let x=8;x<40;x+=8){
   c.rect(x,11,1,28,'s');c.rect(x+1,11,2,28,'m');
   c.rect(x+3,11,1,28,'h');c.rect(x+4,11,1,28,'l');
  }
 }),
 layer('02-original-edge',rect(8,39,32,1,'k')),
 layer('03-original-shadow',rect(8,40,32,2,'q'))
);
