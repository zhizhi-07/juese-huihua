const colors = ["#d1b696","#d1b696","#d1ba98","#dbc7a4","#d0ba98","#dcc9a6","#dcc9a6","#dbcaa6","#dbcaa6","#dcc9a6","#dcc9a6","#d0ba98","#dbc7a4","#d1ba98","#d1b696","#d1b696"];
sprite('wall',{w:48,h:48,layers:true},
layer('01-wallpaper',(c)=>{for(let x=0;x<32;x++) c.rect(8+x,11,1,28,colors[x%16]);}),
layer('02-original-edge',rect(8,39,32,1,'#5e4452')),
layer('03-original-shadow',rect(8,40,32,2,'#464b4f30')));
