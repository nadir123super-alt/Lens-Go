const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const file=path.resolve(__dirname,'../services/catCareService.ts');
const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
let testAccount=true;
const recent=new Date().toISOString();
const query={select(){return this},eq(){return this},order(){return this},limit(){return Promise.resolve({data:[{created_at:recent}],error:null})}};
const supabase={auth:{getSession:async()=>({data:{session:{user:{id:'test-user'}}},error:null})},from:()=>query};
const mock={
  '@/shared/catAssets':{CAT_ASSETS:[]},
  './catAssetService':{getCatAssetsWithProgress:async()=>[]},
  './catTestAccountService':{isCatTestAccount:async()=>testAccount},
  './supabaseClient':{supabase},
};
const sandbox={exports:{}};
vm.runInNewContext(code,{module:sandbox,exports:sandbox.exports,require:name=>mock[name],Date,console});
(async()=>{
  const unlimited=await sandbox.exports.getFeedingStatus();
  assert.equal(unlimited.unlimited,true);
  assert.equal(unlimited.fullUntil,null);
  assert.ok(unlimited.foodVisibleUntil>Date.now(),'test bowl should retain food even without cooldown');
  testAccount=false;
  const ordinary=await sandbox.exports.getFeedingStatus();
  assert.ok(ordinary.fullUntil>Date.now(),'ordinary cooldown stays intact');
  assert.ok(ordinary.foodVisibleUntil>Date.now());
  const room=fs.readFileSync(path.resolve(__dirname,'../components/pixel/CatStorageChest.tsx'),'utf8');
  assert.match(room,/foodFull=\{!!feeding\.foodVisibleUntil/);
  console.log('PASS: food remains visible after feeding for test and ordinary accounts');
})().catch(error=>{console.error(error);process.exitCode=1});
