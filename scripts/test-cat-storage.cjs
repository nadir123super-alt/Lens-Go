// Real storage model and read-only service, with injected auth/DB I/O. No network.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),modules=new Map();
function load(file,dependencies){
 file=path.resolve(root,file);if(!path.extname(file))file+='.ts';if(!dependencies&&modules.has(file))return modules.get(file).exports;
 const module={exports:{}};if(!dependencies)modules.set(file,module);
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,require(name){if(dependencies&&name in dependencies)return dependencies[name];if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name));throw Error('Unexpected import: '+name);}});return module.exports;
}
const storage=load('shared/catStorage.ts'),{CAT_ASSETS}=load('shared/catAssets.ts');
const own=(id,user='a')=>({user_id:user,badge_id:id,unlocked_at:'2026-12-04T10:00:00Z'});
const checks={};async function test(name,run){await run();checks[name]=true;console.log('PASS: '+name);}
(async()=>{
 await test('only saved awards belonging to this user can occupy the 24 slots',()=>{
  const items=storage.collectedCatAssets([own('voice_on'),own('first_word'),own('first_word'),own('unforgettable','b'),own('unknown'),{...own('cat-food'),unlocked:false},null], 'a');
  assert.deepEqual(Array.from(items,i=>i.asset.name),['饭碗','水碗']);
  const slots=storage.catStorageSlots(items);assert.equal(slots.length,24);assert.equal(slots.filter(Boolean).length,2);assert.equal(slots.filter(i=>i===null).length,22);
  assert.equal(storage.collectedCatAssets([own('first_word')],'').length,0);
 });
 await test('all 22 existing assets fit with 2 empty slots, in the original order',()=>{
  const records=Array.from(CAT_ASSETS,a=>own(a.badgeId)).reverse();const items=storage.collectedCatAssets(records,'a');
  assert.equal(items.length,22);assert.deepEqual(Array.from(items,i=>i.asset.itemId),Array.from(CAT_ASSETS,a=>a.itemId));assert.equal(storage.catStorageSlots(items).filter(i=>i===null).length,2);
 });
 await test('signed-out and mismatched accounts never query or show awards',async()=>{
  let reads=0;let user=null;const read=storage.createCatStorageReader({currentUserId:async()=>user,readRecords:async()=>{reads++;return [own('first_word')];}});
  assert.equal((await read('a')).status,'signed-out');user='b';assert.equal((await read('a')).status,'account-changed');assert.equal(reads,0);
 });
 await test('an account switch while a read is in flight discards the old inventory',async()=>{
  let user='a';const read=storage.createCatStorageReader({currentUserId:async()=>user,readRecords:async()=>{user='b';return [own('first_word')];}});
  assert.equal((await read('a')).status,'account-changed');
 });
 await test('every reopen reads fresh awards and failures are not treated as empty',async()=>{
  let records=[own('first_word')],fail=true;const read=storage.createCatStorageReader({currentUserId:async()=> 'a',readRecords:async()=>{if(fail){fail=false;throw Error('offline');}return records;}});
  await assert.rejects(read('a'),/offline/);assert.equal((await read('a')).items.length,1);records.push(own('voice_on'));assert.equal((await read('a')).items.length,2);
 });
 await test('production service uses only authenticated, user-scoped SELECT queries',async()=>{
  const calls=[];const fake={auth:{getSession:async()=>({data:{session:{user:{id:'a'}}},error:null})},from(table){calls.push(['table',table]);return {select(columns){calls.push(['select',columns]);return {async eq(column,value){calls.push(['eq',column,value]);return {data:[own('first_word'),own('unforgettable','b')],error:null};}}}};}};
  const read=load('services/catStorageService.ts',{'./supabaseClient':{supabase:fake}}).readCatStorage;const result=await read('a');
  assert.equal(result.items.length,1);assert.deepEqual(calls,[['table','user_achievements'],['select','user_id, badge_id, unlocked_at'],['eq','user_id','a']]);
 });
 await test('asset mapping and achievement service stay unchanged',()=>{
  const baseline=JSON.parse(fs.readFileSync(path.join(root,'scripts/fixtures/cat-storage-baseline.json'),'utf8'));
  // Screen spacing and copy are intentionally editable; data contracts remain fixed.
  for(const name of ['shared/catAssets.ts','services/achievementService.ts'])assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex'),baseline[name]);
 });
 const report={checks,all_passed:true,network_requests:0};if(process.env.CAT_STORAGE_REPORT)fs.writeFileSync(process.env.CAT_STORAGE_REPORT,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
