// Real storage model and read-only service, with injected auth/DB I/O. No network.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),modules=new Map();
function load(file,dependencies){
 file=path.resolve(root,file);if(!path.extname(file))file+='.ts';if(!dependencies&&modules.has(file))return modules.get(file).exports;
 const module={exports:{}};if(!dependencies)modules.set(file,module);
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,require(name){if(dependencies&&name in dependencies)return dependencies[name];if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name));throw Error('Unexpected import: '+name);}});return module.exports;
}
const storage=load('shared/catStorage.ts'),{CAT_ASSETS}=load('shared/catAssets.ts');
const own=(id,user='a')=>({user_id:user,item_id:id,obtained_at:'2026-12-04T10:00:00Z'});
const checks={};async function test(name,run){await run();checks[name]=true;console.log('PASS: '+name);}
(async()=>{
 await test('bowls stay in the room and 24 permanent slots stay fixed',()=>{
  const items=storage.collectedCatAssets([own('food-bowl'),own('water-bowl'),own('water-bowl'),own('cat-brush','b'),own('unknown'),own('cat-food'),null], 'a');
  assert.deepEqual(Array.from(items,i=>i.asset.name),[]);
  const slots=storage.catStorageSlots(items);assert.equal(slots.length,24);assert.equal(slots.filter(Boolean).length,0);assert.equal(slots.filter(i=>i===null).length,24);
  assert.equal(storage.collectedCatAssets([own('first_word')],'').length,0);
 });
 await test('12 stored items fit 24 slots while 8 supply slots stay separate',()=>{
  const permanent=CAT_ASSETS.filter(a=>a.category!=='supply'&&!['food-bowl','water-bowl'].includes(a.itemId));const records=Array.from(CAT_ASSETS,a=>own(a.itemId)).reverse();const items=storage.collectedCatAssets(records,'a');
  assert.equal(items.length,12);assert.deepEqual(Array.from(items,i=>i.asset.itemId),Array.from(permanent,a=>a.itemId));assert.equal(storage.catStorageSlots(items).filter(i=>i===null).length,12);assert.equal(storage.CAT_SUPPLY_CAPACITY,8);
 });
 await test('loading and depleted supplies render eight empty slots, available supplies sort by quantity',()=>{
  assert.equal(storage.catSupplySlots([]).length,8);
  assert.ok(storage.catSupplySlots([]).every(slot=>slot===null));
  const slots=storage.catSupplySlots([{itemId:'cat-food',remaining:0},{itemId:'goat-milk',remaining:2},{itemId:'cat-puree',remaining:1},{itemId:'cat-grass',remaining:4}]);
  assert.deepEqual(Array.from(slots.slice(0,3),item=>item.itemId),['cat-grass','goat-milk','cat-puree']);assert.ok(slots.slice(3).every(slot=>slot===null));
 });
 await test('signed-out and mismatched accounts never query or show awards',async()=>{
  let reads=0;let user=null;const read=storage.createCatStorageReader({currentUserId:async()=>user,readRecords:async()=>{reads++;return [own('cat-brush')];}});
  assert.equal((await read('a')).status,'signed-out');user='b';assert.equal((await read('a')).status,'account-changed');assert.equal(reads,0);
 });
 await test('an account switch while a read is in flight discards the old inventory',async()=>{
  let user='a';const read=storage.createCatStorageReader({currentUserId:async()=>user,readRecords:async()=>{user='b';return [own('cat-brush')];}});
  assert.equal((await read('a')).status,'account-changed');
 });
 await test('every reopen reads fresh awards and failures are not treated as empty',async()=>{
  let records=[own('cat-brush')],fail=true;const read=storage.createCatStorageReader({currentUserId:async()=> 'a',readRecords:async()=>{if(fail){fail=false;throw Error('offline');}return records;}});
  await assert.rejects(read('a'),/offline/);assert.equal((await read('a')).items.length,1);records.push(own('bib'));assert.equal((await read('a')).items.length,2);
 });
 await test('production service uses only authenticated, user-scoped SELECT queries',async()=>{
  const calls=[];const fake={auth:{getSession:async()=>({data:{session:{user:{id:'a'}}},error:null})},from(table){calls.push(['table',table]);return {select(columns){calls.push(['select',columns]);return {async eq(column,value){calls.push(['eq',column,value]);return {data:[own('cat-brush'),own('bib','b')],error:null};}}}};}};
  const read=load('services/catStorageService.ts',{'./supabaseClient':{supabase:fake},'./catTestAccountService':{isCatTestAccount:async()=>false}}).readCatStorage;const result=await read('a');
  assert.equal(result.items.length,1);assert.deepEqual(calls,[['table','cat_owned_items'],['select','user_id, item_id, obtained_at'],['eq','user_id','a']]);
 });
 await test('test account gets virtual goods without persisting ownership',async()=>{
  const calls=[];const fake={auth:{getSession:async()=>({data:{session:{user:{id:'a'}}},error:null})},from(table){calls.push(table);return {select(){return {async eq(){return {data:[],error:null};}}}}}};
  let enabled=true;
  const read=load('services/catStorageService.ts',{'./supabaseClient':{supabase:fake},'./catTestAccountService':{isCatTestAccount:async()=>enabled}}).readCatStorage;
  assert.equal((await read('a')).items.length,12);
  enabled=false;
  assert.equal((await read('a')).items.length,0);
  assert.deepEqual(calls,['cat_owned_items','cat_owned_items']);
 });
 const report={checks,all_passed:true,network_requests:0};if(process.env.CAT_STORAGE_REPORT)fs.writeFileSync(process.env.CAT_STORAGE_REPORT,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
