const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const sandbox={document:{addEventListener(){}}};sandbox.window=sandbox;vm.createContext(sandbox);
for(const name of ['pixel-import','palette-recommend'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/'+name+'.js'),'utf8'),sandbox);
const PE=sandbox.PE;
const rgba=o=>[o.r,o.g,o.b,o.a];
for(const rgb of PE.otterisk96){
  const c={r:rgb[0],g:rgb[1],b:rgb[2],a:73};
  assert.deepEqual(rgba(PE.recommendPaletteColor(c)),[...rgb,73],'all palette colors recommend themselves');
}
const valid=new Set(PE.otterisk96.map(c=>c.join(',')));
for(let i=0;i<512;i++){
  const c={r:i%256,g:(i*73)%256,b:(i*137)%256,a:i%256},before=JSON.stringify(c);
  const rec=PE.recommendPaletteColor(c);
  assert(valid.has([rec.r,rec.g,rec.b].join(',')));
  assert.equal(rec.a,c.a);assert.equal(JSON.stringify(c),before,'recommendation is non-mutating');
}
const green=PE.recommendPaletteColor({r:47,g:175,b:84});
assert(green.g>green.r&&green.g>green.b,'green remains a green palette suggestion');
assert.equal(green.a,255);
for(const invalid of [null,{}, {r:-1,g:50,b:60},{r:256,g:0,b:0},{r:1.5,g:0,b:0},{r:NaN,g:1,b:1}])assert.equal(PE.recommendPaletteColor(invalid),null);
console.log('PASS: all 96 exact matches, 512 arbitrary colors remain in palette, source and alpha unchanged, green suggestion, invalid-input guard.');
