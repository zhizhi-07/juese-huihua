const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../js/pixel-import.js'));
const s={document:{addEventListener(){}}};s.window=s;vm.createContext(s);vm.runInContext(fs.readFileSync(file,'utf8'),s);const PE=s.PE;
const palette=PE.otterisk96.map(c=>[...c]),valid=new Set(palette.map(c=>c.join(',')));
function image(w,h,fn){const i={width:w,height:h,data:new Uint8ClampedArray(w*h*4)};for(let y=0;y<h;y++)for(let x=0;x<w;x++)i.data.set(fn(x,y),(y*w+x)*4);return i;}
function membership(i){const used=new Set();for(let p=0;p<i.data.length;p+=4)if(i.data[p+3]){const key=[...i.data.slice(p,p+3)].join(',');assert(valid.has(key),'color outside fixed96: '+key);used.add(key);}return used.size;}
const noise=image(12,12,(x,y)=>[...(x%2===y%2?[141,104,96]:[138,103,97]),255]);
PE.adaptOtterisk96Cozy(noise);const noiseColors=membership(noise);assert.equal(noiseColors,1,'near-color checker noise stabilizes to one palette label');
const all=image(12,8,(x,y)=>[...palette[y*12+x],73]),exact=all.data.slice();PE.adaptOtterisk96Cozy(all);assert.deepEqual(all.data,exact,'all 96 palette anchors and alpha remain exact');
const accent=[222,40,40],test=image(9,9,(x,y)=>x===4&&y===4?[...accent,128]:[141,104,96,255]);
const expected={data:new Uint8ClampedArray([...accent,128])};PE.adaptOtterisk96(expected);PE.adaptOtterisk96Cozy(test);assert.deepEqual([...test.data.slice((4*9+4)*4,(4*9+4)*4+4)],[...expected.data],'distinct single-pixel accent is not swallowed by majority');membership(test);
const holes=image(4,4,(x,y)=>x===1&&y===1?[11,22,33,0]:[141,104,96,128]);PE.adaptOtterisk96Cozy(holes);assert.deepEqual([...holes.data.slice(20,24)],[11,22,33,0]);for(let p=3;p<holes.data.length;p+=4)assert.equal(holes.data[p],p===23?0:128);
const random=image(16,16,(x,y)=>[(x*31+y*13)%256,(x*17+y*29)%256,(x*7+y*61)%256,(x+y)%255+1]);PE.adaptOtterisk96Cozy(random);membership(random);
const limited=image(12,8,(x,y)=>[...palette[y*12+x],255]);PE.adaptOtterisk96Cozy(limited,8);assert.equal(membership(limited),8);
console.log('PASS: every visible RGB belongs to exact96; JPG-like checker noise stabilized; all96 anchors/alpha preserved; distinct single-pixel accent/transparent pixels preserved; explicit8 colors.');
