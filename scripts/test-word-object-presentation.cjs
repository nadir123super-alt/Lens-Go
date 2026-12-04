// Offline checks for the actual fixed-size pixel object presentation.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),cache=new Map();
function load(file){file=path.resolve(root,file);if(!path.extname(file))file+='.ts';if(cache.has(file))return cache.get(file).exports;const module={exports:{}};cache.set(file,module);vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,require(name){if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name));throw Error(name);}});return module.exports;}
const model=load('shared/wordObjectPresentation.ts'),core=load('shared/wordIllustration.ts');
function sprite(x,y,w,h){const pixels=Array(2304).fill('0');for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)pixels[yy*48+xx]='1';return {size:48,palette:['transparent','#6CADCA'],pixels:pixels.join(''),label:'测试物品'};}
function bounds(s){const list=[...s.pixels].flatMap((c,i)=>c==='0'?[]:[i]);const xs=list.map(i=>i%48),ys=list.map(i=>Math.floor(i/48));return {left:Math.min(...xs),top:Math.min(...ys),right:Math.max(...xs),bottom:Math.max(...ys)};}
const checks={};function test(name,fn){fn();checks[name]=true;console.log('PASS: '+name);}
test('all object shapes fit the unchanged 104px region with an 80px maximum edge',()=>{
 assert.equal(model.WORD_OBJECT_FRAME,104);assert.equal(model.WORD_OBJECT_CANVAS,96);
 for(const input of [sprite(1,4,46,40),sprite(10,2,11,44),sprite(2,15,44,9),sprite(17,18,9,8)]){
  const prepared=model.prepareWordObject(input);assert(prepared);assert(core.isPixelSprite(prepared));const b=bounds(prepared);assert.equal(Math.max(b.right-b.left+1,b.bottom-b.top+1),40);assert(b.left>=4&&b.top>=4&&b.right<=43&&b.bottom<=43);assert.equal(Math.max(b.right-b.left+1,b.bottom-b.top+1)*2,80);assert.equal(model.prepareWordObject(prepared).pixels,prepared.pixels);
 }
});
test('only discrete palette cells and transparent margins can reach the view',()=>{
 const prepared=model.prepareWordObject(sprite(5,5,38,38));assert(prepared);assert.equal(prepared.palette[0],'transparent');assert([...prepared.pixels].every(c=>['0','1'].includes(c)));assert.equal(prepared.pixels.slice(0,4*48),'0'.repeat(4*48));for(const p of core.spritePaths(prepared))assert(!/[.,]/.test(p.d));
});
test('photo URLs, malformed sprites, blank output and full-background images stay hidden',()=>{
 for(const input of ['https://example.invalid/photo.jpg',{uri:'photo.png'},null,{},sprite(0,0,48,48),sprite(1,1,2,2),{...sprite(5,5,20,20),size:1024}])assert.equal(model.prepareWordObject(input),null);
});
test('fitting keeps the source data intact and preserves shape proportions',()=>{
 const input=sprite(8,6,16,32),before=JSON.stringify(input),prepared=model.prepareWordObject(input),b=bounds(prepared);assert.equal(JSON.stringify(input),before);assert.equal(b.right-b.left+1,20);assert.equal(b.bottom-b.top+1,40);
});
console.log(JSON.stringify({checks,all_passed:true,network_requests:0},null,2));
