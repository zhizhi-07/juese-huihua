const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../js/pixel-import.js'));
const s={document:{addEventListener(){}}};s.window=s;vm.createContext(s);vm.runInContext(fs.readFileSync(file,'utf8'),s);const PE=s.PE;
const convert=rgb=>{const image={data:new Uint8ClampedArray([...rgb,255])};PE.adaptOtterisk96Cozy(image);return [...image.data.slice(0,3)];};
const dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
const a=[141,104,96],b=[138,103,97],delta=dist(convert(a),convert(b));
console.log(JSON.stringify({file,sourceA:a,sourceB:b,outputA:convert(a),outputB:convert(b),sourceDistance:dist(a,b),outputDistance:delta},null,2));
assert(delta<=8,'tiny JPG variations must not become large palette jumps');
const exact={data:new Uint8ClampedArray(96*4)};PE.otterisk96.forEach((c,i)=>exact.data.set([...c,73],i*4));const before=exact.data.slice();PE.adaptOtterisk96Cozy(exact);assert.deepEqual(exact.data,before,'palette colors and alpha stay exact');
let maxNeighborJump=0;
for(let r=30;r<240;r+=17)for(let g=30;g<240;g+=23)for(let b=30;b<240;b+=29){
  const rgb=[r,g,b],other=[r+1,g+1,b+1],out=convert(rgb);
  maxNeighborJump=Math.max(maxNeighborJump,dist(out,convert(other)));
  assert(out.every((v,k)=>Math.abs(v-rgb[k])<=90),'restrained influence');
}
assert(maxNeighborJump<=8,'smooth mapping across sampled palette boundaries');
const transparent={data:new Uint8ClampedArray([23,45,67,0,141,104,96,128])};PE.adaptOtterisk96Cozy(transparent);assert.deepEqual([...transparent.data.slice(0,4)],[23,45,67,0]);assert.equal(transparent.data[7],128);
console.log('PASS: JPG witness jump <=8, exact 96 anchors, alpha and transparency, local continuity; max sampled neighbor jump',maxNeighborJump);
