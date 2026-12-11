const colors = ["#d7bf9e","#d4bc9b","#dbcaa6","#dbcaa6","#dcc9a6","#dcc8a5","#cfb997","#ddc9a6","#cfb795","#d0b794","#d2b797","#d0b696","#cfb696","#d9c3a1","#d5bf9e","#d4c09e","#dbcaa6","#dcc9a6","#dcc9a6","#dcc9a6","#dcc8a5","#cfb995","#d9c9a5","#d0b997","#d1b998","#d1b998","#d0b897","#cfb796","#d7bf9c","#d7c09c","#d4bd9c","#dbc9a4"];
sprite('wall',{w:48,h:48,layers:true},
layer('01-wallpaper',(c)=>{for(let x=0;x<32;x++) c.rect(8+x,11,1,28,colors[x]);}),
layer('02-original-edge',rect(8,39,32,1,'#5e4452')),
layer('03-original-shadow',rect(8,40,32,2,'#464b4f30')));
