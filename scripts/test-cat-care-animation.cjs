const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
function load(file){const module={exports:{}};const target=path.resolve(root,file);vm.runInNewContext(ts.transpileModule(fs.readFileSync(target,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,require(name){if(name.startsWith('.'))return load(path.resolve(path.dirname(target),name+'.ts'));throw Error(name)}});return module.exports}
const {catCareFrame,careFrameCount,CARE_FRAMES,CARE_FRAME_MS}=load('shared/catCareAnimation.ts');
const series=id=>Array.from({length:careFrameCount(id)},(_,phase)=>catCareFrame(id,phase));
for(const id of ['laser-pointer','fur-ball','teaser-wand']){
 const frames=series(id);assert.ok(new Set(frames.map(f=>`${f.propX},${f.propY}`)).size>=5,`${id} prop does not move`);
 assert.ok(new Set(frames.map(f=>`${f.catX},${f.catY},${f.catAction},${f.hideCat}`)).size>=3,`${id} cat does not respond`);
}
assert.ok(new Set(series('cardboard-box').map(f=>`${f.catX},${f.catY}`)).size>=8);
assert.ok(series('laser-pointer').some(f=>f.catAction==='walk'));
assert.ok(series('laser-pointer').some(f=>f.catAction==='stalk'));
assert.ok(series('fur-ball').some(f=>f.catAction==='swat'));
assert.ok(series('fur-ball').every(f=>f.catAction!=='walk'&&f.catAction!=='jump'));
assert.ok(series('teaser-wand').some(f=>f.catY<0));
assert.ok(series('cardboard-box').some(f=>f.catY>=18));
assert.ok(series('cardboard-box').every(f=>!f.hideCat));
const box=series('cardboard-box');
assert.equal(box.length,38);
assert.ok(box[9].catY<0&&box[14].catY>0,'cat jumps up, then descends into box');
assert.ok(box.slice(17,26).every(f=>f.catX===box[18].catX&&f.catY===box[18].catY),'cat pauses inside box');
assert.ok(box[30].catY<0&&box.at(-1).catX===0&&box.at(-1).catY===0,'cat jumps out and returns');
assert.ok(150>box[0].propX+43,'cat starts outside the box');
assert.ok(Math.abs(150+box[18].catX+16-(box[18].propX+24))<=2,'cat lands at the center of the box');
assert.ok(series('laser-pointer').some(f=>f.heading==='left')&&series('laser-pointer').some(f=>f.heading==='right'));
assert.ok(series('fur-ball').every(f=>f.heading==='front'));
assert.ok(Math.max(...series('laser-pointer').map(f=>f.catX))-Math.min(...series('laser-pointer').map(f=>f.catX))>40);
assert.ok(Math.max(...series('fur-ball').map(f=>f.catX))-Math.min(...series('fur-ball').map(f=>f.catX))<=6);
assert.ok(series('teaser-wand').every(f=>f.propX+24>166+f.catX+24),'wand lure stays ahead of the cat face');
assert.ok(CARE_FRAME_MS<100);
assert.ok(series('cat-brush').every(f=>f.catAction==='groom'));
for(const id of ['goat-milk','cat-puree','cat-can','chew-stick','freeze-dried','dried-fish','cat-grass']){
 const frames=series(id);
 assert.equal(frames[0].catAction,'idle');
 assert.ok(frames.slice(9,22).every(f=>f.catAction==='eat'));
 assert.ok(frames[8].propY<frames[0].propY,`${id} should reach the mouth`);
}
const effects=fs.readFileSync(path.join(root,'components/pixel/CatCareEffect.tsx'),'utf8');
assert.match(effects,/progress\*progress\*24/);
assert.match(effects,/pelletCenterX-6\+\(i%4\)\*3/);
assert.match(effects,/Array\.from\(\{length:8\}/);
assert.match(effects,/phase<21/);
assert.match(effects,/<CatAssetSprite itemId="teaser-wand"/,'wand uses the owned asset artwork');
assert.match(effects,/ClipPath id="bowl-interior"/,'kibble is clipped to the bowl opening');
assert.match(effects,/itemId==='cardboard-box'[\s\S]*top:frame\.propY\+24,width:48,height:24,overflow:'hidden'/,'box foreground is cropped from its actual asset');
assert.doesNotMatch(effects,/M\$\{frame\.propX\+5\}/,'box must not draw a rectangular foreground bar');
assert.match(effects,/testID="cat-laser-chase-animation"[\s\S]*<Circle cx=\{4\} cy=\{4\} r=\{3\}/,'laser spot is circular');
const room=fs.readFileSync(path.join(root,'components/pixel/PixelRoomCarousel.tsx'),'utf8');
assert.match(room,/kibble:\{position:'absolute',left:10,top:14\.5\}/,'kibble stays centered in the bowl opening');
assert.match(effects,/BowlKibble\(\)\{return <Svg width=\{18\} height=\{6\}/,'kibble fills more of the bowl opening');
assert.match(effects,/rx="8" ry="1\.85"/,'the filled cluster is clipped inside the inner rim');
const companion=load('shared/catCompanion.ts');
const traits={fur:'#D39E56',marking:'#FAE6B8',facePatch:'muzzle',coat:'solid',hat:'none',hatColor:'#9B7E62',collar:'none',collarColor:'#B66B83'};
assert.notEqual(companion.renderCatSideJump(traits,'right',2).pixels,companion.renderCatSideWalk(traits,'right',2).pixels,'jump pose must differ from grounded walk');
console.log('PASS: toys have distinct moving props and cat reactions; brush strokes and pellet pour exist');
