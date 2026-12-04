const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const {PNG}=require('pngjs');
const root=path.resolve(__dirname,'..'),modules=new Map();
function load(file){
 file=path.resolve(root,file);if(!path.extname(file))file+='.ts';if(modules.has(file))return modules.get(file).exports;
 const module={exports:{}};modules.set(file,module);
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module,exports:module.exports,require(name){if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name));throw Error('Unexpected import '+name);}},{filename:file});return module.exports;
}
const turn=load('shared/roomTurn.ts'),cat=load('shared/catCompanion.ts');
const image=file=>PNG.sync.read(fs.readFileSync(path.join(root,file)));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/images/room-turns/manifest.json'),'utf8'));
let count=0;const test=(name,fn)=>{fn();count++;console.log('PASS: '+name);};
test('both arrows wrap over the same five rooms with opposite cat headings',()=>{
 for(let i=0;i<5;i++){
  const next=turn.planRoomTurn(i,1),prev=turn.planRoomTurn(i,-1);
  assert.equal(next.to,(i+1)%5);assert.equal(prev.to,(i+4)%5);
  assert.equal(next.catHeading,'right');assert.equal(prev.catHeading,'left');
  assert.equal(next.atlas,i);assert.equal(prev.atlas,(i+4)%5);
 }
});
test('reverse playback reuses exactly the forward frames and crops stay integer',()=>{
 const forward=turn.planRoomTurn(0,1),reverse=turn.planRoomTurn(1,-1);
 for(let n=0;n<24;n++){
  assert.equal(turn.roomTurnAtlasFrame(forward,n),turn.roomTurnAtlasFrame(reverse,23-n));
  const crop=turn.roomTurnCrop(n);assert.ok(crop.left%320===0);assert.ok(crop.top%352===0);
  assert.ok(crop.left<=0&&crop.left>=-1600&&crop.top<=0&&crop.top>=-1056);
 }
});
test('all atlas endpoints equal the approved static room pixels and aperture never grows',()=>{
 assert.equal(manifest.atlases.length,5);
 const aperture=new Uint8Array(320*352);
 for(const id of turn.ROOM_IDS){const room=image('assets/images/personal-rooms/'+id+'.png');for(let n=0;n<aperture.length;n++)aperture[n]=Math.max(aperture[n],room.data[n*4+3]);}
 for(const item of manifest.atlases){
  const atlas=image('assets/images/room-turns/'+item.file);
  const from=image('assets/images/personal-rooms/'+item.from+'.png'),to=image('assets/images/personal-rooms/'+item.to+'.png');
  assert.equal(atlas.width,1920);assert.equal(atlas.height,1408);
  for(let n=0;n<24;n++)for(let y=0;y<352;y++)for(let x=0;x<320;x++){
   const target=(y*320+x)*4,source=(((Math.floor(n/6)*352+y)*1920)+(n%6)*320+x)*4;
   if(!aperture[y*320+x])assert.equal(atlas.data[source+3],0,'frame extends beyond one-room aperture');
   if(n===0||n===23){const expected=n===0?from:to;for(let c=0;c<4;c++)assert.equal(atlas.data[source+c],expected.data[target+c]);}
  }
 }
});
test('the cat returns front at both ends and all turning steps have real side gait frames',()=>{
 const plan=turn.planRoomTurn(0,1);
 assert.equal(turn.roomTurnCatPose(plan,0).orientation,'front');assert.equal(turn.roomTurnCatPose(plan,23).orientation,'front');
 assert.equal(turn.roomTurnCatPose(plan,1).orientation,'quarter');assert.equal(turn.roomTurnCatPose(plan,12).orientation,'side');
 const traits={fur:'#e1b55d',marking:'#fae6b8',facePatch:'mask',coat:'solid',hat:'hat',hatColor:'#222222',collar:'none',collarColor:'#ac4b39'};
 const phases=[];
 for(let frame=0;frame<6;frame++){
  const right=cat.renderCatSideWalk(traits,'right',frame),left=cat.renderCatSideWalk(traits,'left',frame);
  for(let y=0;y<32;y++)for(let x=0;x<32;x++)assert.equal(right.pixels[y*32+x],left.pixels[y*32+31-x]);
  phases.push(right.pixels);
 }
 assert.ok(new Set(phases).size>=4,'paws must animate, not freeze while room rotates');
});
const report={test_count:count,all_passed:true,atlases:manifest.atlases.length};
if(process.env.ROOM_TURN_REPORT)fs.writeFileSync(process.env.ROOM_TURN_REPORT,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
