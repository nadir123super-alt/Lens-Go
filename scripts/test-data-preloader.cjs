const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const assert=require('node:assert/strict');

const source=fs.readFileSync(path.join(__dirname,'../services/dataPreloader.ts'),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
let userId='alice',vocabCalls=0,practiceCalls=0,vocabResolve,practiceResolve;
const supabase={auth:{getSession:async()=>({data:{session:{user:{id:userId}}}})}};
const fakeModules={
  './supabaseClient':{supabase},
  './vocabularyService':{getVocabulary:()=>{vocabCalls++;return new Promise(resolve=>{vocabResolve=resolve;});}},
  './practiceService':{fetchNextPracticeSet:()=>{practiceCalls++;return new Promise(resolve=>{practiceResolve=resolve;});}},
};
const sandboxModule={exports:{}};
vm.runInNewContext(code,{module:sandboxModule,exports:sandboxModule.exports,require:name=>fakeModules[name],console,Date});
const preloader=sandboxModule.exports;
const tick=()=>new Promise(resolve=>setImmediate(resolve));

(async()=>{
  preloader.preloadVocabulary();
  await tick();
  const first=preloader.takePreloadedVocabulary();
  assert.equal(vocabCalls,1,'page must share the pending vocabulary request');
  vocabResolve([{word:'cat'}]);
  assert.equal((await first)[0].word,'cat');
  userId='bob';
  preloader.preloadVocabulary();
  await tick();
  vocabResolve([{word:'dog'}]);
  await tick();
  userId='alice';
  assert.equal(await preloader.takePreloadedVocabulary(),null,'another account cache must not be shown');
  preloader.clearVocabularyCache();

  preloader.preloadPractice();
  await tick();
  const session=preloader.takePreloadedPractice();
  assert.equal(practiceCalls,1,'page must share the pending practice request');
  practiceResolve({words:[{word:'cat'}],completed:false});
  assert.equal((await session).words[0].word,'cat');
  console.log('PASS: pending requests shared; account caches isolated');
})().catch(error=>{console.error(error);process.exitCode=1;});
