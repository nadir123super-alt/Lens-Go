const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const file=path.resolve(__dirname,'../shared/catRoom.ts'),loaded={exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:loaded,exports:loaded.exports});
const {roomBowlLeft,roomBowlTop,foodBowlPelletGeometry}=loaded.exports;
for(const width of [272,320,390,580])for(const count of [1,2]){
 const scale=Math.min(1.15,width/272),edge=Math.max(0,Math.floor((width-320*scale)/2));
 const actualVisualLeft=roomBowlLeft(width,scale,count)-38*count*(scale-1)/2;
 assert.ok(Math.abs(actualVisualLeft-edge)<0.001,`misaligned at ${width}px with ${count} bowl(s)`);
 const bowlCenter=roomBowlTop(scale,32)+19;
 const chestCenter=(270-32)*scale+24*scale;
 assert.ok(Math.abs(bowlCenter-chestCenter)<0.001,`vertical center mismatch at ${width}px`);
 const pellet=foodBowlPelletGeometry(width,scale,32,count);
 const bowlSpriteTop=32+(roomBowlTop(scale,32)+19*(1-scale))/scale;
 assert.ok(pellet.stopY+4<=bowlSpriteTop+20/64*36,`pellet passes through the bowl rim at ${width}px`);
 const bowlVisualLeft=edge,sceneLeft=(width-320*scale)/2;
 const pelletVisualLeft=sceneLeft+(pellet.centerX-6)*scale;
 const pelletVisualRight=sceneLeft+(pellet.centerX+7)*scale;
 assert.ok(pelletVisualLeft>=bowlVisualLeft&&pelletVisualRight<=bowlVisualLeft+38*scale,`pellet stream exceeds bowl width at ${width}px`);
}
console.log('PASS: bowl outer edge mirrors chest outer edge across phone and tablet widths');
