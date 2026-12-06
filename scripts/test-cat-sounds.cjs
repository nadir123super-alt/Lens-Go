const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const file=path.join(root,'shared/catCareAnimation.ts');
const mod={exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,require:()=>({CAT_ROOM_ANCHOR:{x:166,y:278}})});
const {careFrameInterval,catCareSoundCue,CARE_FRAME_MS}=mod.exports;
for(const id of ['laser-pointer','fur-ball','teaser-wand','cardboard-box','cat-brush'])assert.ok(careFrameInterval(id)>CARE_FRAME_MS,`${id} should play more slowly`);
assert.equal(careFrameInterval('cat-food'),CARE_FRAME_MS,'food pouring keeps its original pace');
const cases=[
  ['cat-food',0,'food-pour'],['cat-brush',2,'brush'],['laser-pointer',0,'laser-steps'],
  ['fur-ball',4,'fur-ball'],['fur-ball',18,'fur-ball'],
  ['teaser-wand',3,'teaser-wand'],['cardboard-box',9,'cardboard-box'],
  ['cat-puree',5,'eat'],['cat-can',5,'eat'],
];
for(const [action,phase,cue] of cases)assert.equal(catCareSoundCue(action,phase),cue);
assert.equal(catCareSoundCue('laser-pointer',1),null);
const names=['sleep-purr','lie-purr','meow','laser-steps','fur-ball','teaser-wand','cardboard-box','eat','room-turn','food-pour','storage-chest','brush'];
for(const name of names)assert.ok(fs.statSync(path.join(root,'assets/sounds/cat',`${name}.mp3`)).size>1000,`${name} asset missing`);
const credits=fs.readFileSync(path.join(root,'assets/sounds/cat/CREDITS.md'),'utf8');
for(const id of [837145,562394,721760])assert.ok(credits.includes(String(id))&&credits.includes('CC BY'));
for(const [name,id] of [['room-turn',1106],['storage-chest',195]])assert.ok(credits.includes(`**${name}.mp3**`)&&credits.includes(`ID ${id}`)&&credits.includes('Mixkit 音效许可'));
console.log('PASS: chosen cat audio assets, attribution and action cues');
