pal({k:'#2f3b3d',l:'#ba9273',m:'#9e7565',d:'#5e4452',s:'#80575b',j:'#84685d'});
// Original reference: 4px light + 3px shadow + 1px dark; 2px wallpaper gap; 5px lower rail.
for(const w of [43,48,32,16]) {
 const caps=w===43?[px(42,0,'k'),rect(42,1,1,2,'s'),rect(42,3,1,3,'d'),rect(42,6,1,2,'k'),px(41,7,'k'),px(0,7,'k'),px(0,10,'k'),rect(41,10,2,1,'k'),rect(42,11,1,4,'k'),px(41,14,'k'),px(0,14,'k')]:[];
 sprite('horizontal_'+w,{w,h:15},rect(0,0,w,4,'l'),rect(0,4,w,3,'m'),rect(0,7,w,1,'d'),rect(0,10,w,1,'d'),rect(0,11,w,1,'l'),rect(0,12,w,2,'m'),rect(0,14,w,1,'d'),...caps);
}
sprite('horizontal_main_16',{w:16,h:8},rect(0,0,16,4,'l'),rect(0,4,16,3,'m'),rect(0,7,16,1,'d'));
sprite('horizontal_thin_16',{w:16,h:5},rect(0,0,16,1,'d'),rect(0,1,16,1,'l'),rect(0,2,16,2,'m'),rect(0,4,16,1,'d'));
for(const h of [48,32,16]) {
 sprite('vertical_'+h,{w:6,h},rect(0,0,6,h,'k'),rect(1,0,4,h,'m'));
}
sprite('vertical_light_16',{w:6,h:16},rect(0,0,6,16,'k'),rect(1,0,4,16,'l'));
// Reference post at native coordinates x96..105, y20..107, isolated from wall/floor.
sprite('vertical_original_88',{w:10,h:88},
 rect(2,0,6,84,'k'),rect(3,0,4,38,'l'),rect(3,38,4,46,'m'),
 rect(2,2,1,2,'s'),rect(2,4,1,3,'d'),
 rect(7,34,1,2,'s'),rect(7,36,1,2,'d'),
 rect(3,41,4,1,'k'),rect(3,42,4,1,'j'),
 rect(0,80,1,7,'k'),rect(1,80,1,4,'l'),rect(8,81,2,1,'k'),rect(8,82,1,2,'l'),rect(9,82,1,6,'k'),
 px(2,83,'s'),px(7,83,'s'),rect(1,84,8,1,'l'),rect(1,85,8,2,'m'),rect(1,87,8,1,'d'));
scene('parts_preview',{w:160,h:116,bg:'k'},stamp('horizontal_43',14,8),stamp('horizontal_32',72,8),stamp('horizontal_16',120,8),stamp('vertical_original_88',12,24),stamp('vertical_48',40,44),stamp('vertical_32',60,60),stamp('vertical_16',80,76),stamp('horizontal_main_16',106,52),stamp('horizontal_thin_16',130,52));
