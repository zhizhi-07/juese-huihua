// Native editable pixel asset: the template coordinates and alpha never move.
pal({w:'#decdaa',s:'#d2bc94',l:'#eadbb4',m:'#ddc8a1',h:'#e3d1a9',t:'#b58e73',T:'#c09b7c',d:'#8e6d62',k:'#5e4452',f:'#a5826d',q:'#464b4f30'});
sprite('wall', {w:48,h:48,layers:true},
  layer('01-wallpaper', (c)=>{
    c.rect(8,11,32,28,'w');
    for(let x=8;x<40;x+=8){
      c.rect(x,16,1,22,'s');
      c.rect(x+1,16,2,22,'m');
      c.rect(x+3,16,1,22,'h');
      c.rect(x+4,16,1,22,'l');
    }
  }),
  layer('02-timber-mouldings',
    rect(8,11,32,1,'T'), rect(8,12,32,1,'t'),rect(8,13,32,1,'d'),
    rect(8,14,32,1,'k'),rect(8,15,32,1,'l'),
    rect(8,38,32,1,'f'),rect(8,39,32,1,'k')),
  layer('03-original-shadow',rect(8,40,32,2,'q'))
);
