const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const delay=require('node:timers/promises').setTimeout;

const appState={currentState:'active'};
const sounds=new Map();
const Audio={Sound:{createAsync:async source=>{
  const sound={playing:false,looping:false,
    setOnPlaybackStatusUpdate(){},
    async setVolumeAsync(){},
    async setIsLoopingAsync(value){this.looping=value;},
    async stopAsync(){await Promise.resolve();this.playing=false;},
    async replayAsync(){await Promise.resolve();this.playing=true;},
  };
  sounds.set(source,sound);
  return {sound};
}}};
const file=path.resolve(__dirname,'../services/catSoundService.ts');
const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod={exports:{}};
vm.runInNewContext(source,{module:mod,exports:mod.exports,require:id=>id==='expo-av'?{Audio}:id==='react-native'?{AppState:appState}:id});
const {playCatSound,setCatAmbience,stopCatSound}=mod.exports;
const sound=id=>sounds.get(`../assets/sounds/cat/${id}.mp3`);

(async()=>{
  await Promise.all([setCatAmbience('sleep-purr'),setCatAmbience('lie-purr'),setCatAmbience(null)]);
  assert.equal([...sounds.values()].some(item=>item.playing),false,'cancelled ambience must stay silent');
  await setCatAmbience('sleep-purr');
  assert.equal(sound('sleep-purr').playing,true);
  await setCatAmbience('lie-purr');
  assert.equal(sound('sleep-purr').playing,false,'previous purr must stop');
  assert.equal(sound('lie-purr').playing,true);
  await Promise.all([playCatSound('meow'),playCatSound('fur-ball')]);
  assert.equal(sound('meow').playing,false,'superseded effect must stay silent');
  assert.equal(sound('fur-ball').playing,true);
  appState.currentState='background';
  stopCatSound();
  await delay(20);
  assert.equal([...sounds.values()].some(item=>item.playing),false,'background stops all cat audio');
  appState.currentState='active';
  await playCatSound('brush');
  assert.equal(sound('brush').playing,true,'audio can resume after foregrounding');
  stopCatSound();
  await delay(20);
  console.log('PASS: cat audio switching and background cancellation');
})().catch(error=>{console.error(error);process.exitCode=1;});
