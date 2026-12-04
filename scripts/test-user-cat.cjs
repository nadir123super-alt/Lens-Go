// No real sessions, credentials, remote database or network requests.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const ts=require('typescript');
const {decode}=require('fast-png');
const {PNG}=require('pngjs');
const root=path.resolve(__dirname,'..');
const modules=new Map();
function load(file){
  file=path.resolve(root,file);if(!path.extname(file))file+='.ts';
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{module,exports:module.exports,require(name){if(name==='pako')return require('pako');if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name));throw Error('Unexpected import '+name);},console,setTimeout,clearTimeout,AbortController,Uint8Array,DataView,Date},{filename:file});
  return module.exports;
}
const core=load('shared/userCat.ts');
const {createUserCatClient}=load('services/userCatClient.ts');
const {decodeCatPng}=load('shared/catPng.ts');
const companion=load('shared/catCompanion.ts');
const fixtures=['reading','sunshine','study'].map(name=>{
  const bytes=fs.readFileSync(path.join(__dirname,'fixtures/user-cats',name+'.png'));
  const png=decode(bytes);assert.equal(png.channels,4);assert.equal(png.depth,8);
  return {name,avatarUri:'data:image/png;base64,'+bytes.toString('base64'),image:{width:png.width,height:png.height,data:png.data}};
});
const memory=()=>{const data=new Map();return {getItem:async key=>data.get(key)||null,setItem:async(key,value)=>{data.set(key,value);},data};};
let count=0;
async function test(name,fn){await fn();count++;console.log('PASS: '+name);}
(async()=>{
  await test('Android-safe decoder exactly matches fixture RGBA without TextDecoder or Buffer',()=>{
    for(const f of fixtures){
      const bytes=Buffer.from(f.avatarUri.split(',')[1],'base64');
      const actual=decodeCatPng(new Uint8Array(bytes));
      assert.equal(actual.width,f.image.width);assert.equal(actual.height,f.image.height);
      assert.equal(Buffer.compare(Buffer.from(actual.data),Buffer.from(f.image.data)),0);
    }
  });
  await test('all PNG filters and RGB/RGBA preserve pixels; invalid dimensions are rejected',()=>{
    const png=new PNG({width:20,height:19});
    for(let i=0;i<20*19;i++)png.data.set([i%251,(i*17)%251,(i*31)%251,i%3?255:120],i*4);
    for(const filterType of [0,1,2,3,4])for(const colorType of [2,6]){
      const bytes=PNG.sync.write(png,{filterType,colorType});
      const expected=PNG.sync.read(bytes),actual=decodeCatPng(new Uint8Array(bytes));
      assert.equal(Buffer.compare(Buffer.from(actual.data),expected.data),0);
    }
    const bytes=PNG.sync.write(png);const huge=Buffer.from(bytes);huge.writeUInt32BE(9999,16);
    assert.throws(()=>decodeCatPng(new Uint8Array(huge)),/Unsupported/);
    assert.throws(()=>decodeCatPng(new Uint8Array(bytes.subarray(0,40))));
  });
  await test('canonical source always uses cats, is stable, and encodes identity',()=>{
    assert.equal(core.catAvatarUri('demo-a'),'https://robohash.org/demo-a.png?set=set4');
    assert.equal(core.catAvatarUri('demo/a?b'),'https://robohash.org/demo%2Fa%3Fb.png?set=set4');
    assert.throws(()=>core.catAvatarUri(''));
  });
  await test('real avatars retain distinct colours, transparent edges and deterministic pixels',()=>{
    const sprites=fixtures.map(f=>core.pixelizeCat(f.image));
    for(let i=0;i<sprites.length;i++){
      const sprite=sprites[i];assert.equal(sprite.size,32);assert.equal(sprite.pixels.length,1024);
      assert.ok(sprite.palette.length<=24);assert.equal(sprite.palette[0],'transparent');
      assert.ok([...sprite.pixels.slice(0,32)].every(c=>c==='0'));
      assert.equal(JSON.stringify(core.pixelizeCat(fixtures[i].image)),JSON.stringify(sprite));
      assert.ok(core.catPaths(sprite).every(p=>/^#[0-9a-f]{6}$/i.test(p.color)&&p.d.length>0));
    }
    assert.equal(new Set(sprites.map(s=>s.pixels+JSON.stringify(s.palette))).size,3);
    assert.ok(sprites[0].palette.some(c=>/^#/.test(c)&&parseInt(c.slice(1,3),16)>parseInt(c.slice(3,5),16)*1.35));
    assert.ok(sprites[1].palette.some(c=>/^#/.test(c)&&parseInt(c.slice(1,3),16)>180&&parseInt(c.slice(3,5),16)>120&&parseInt(c.slice(5,7),16)<120));
  });
  await test('avatar identity becomes shared front-facing anatomy, not portrait pixels',()=>{
    const traits=fixtures.map(f=>companion.extractCatTraits(f.image));
    assert.equal(traits[0].hat,'hat');assert.equal(traits[1].hat,'hat');assert.equal(traits[2].hat,'none');
    assert.equal(traits[2].collar,'collar');assert.equal(traits[0].collar,'none');
    assert.notEqual(traits[0].fur,traits[1].fur);
    const sprites=traits.map(t=>companion.renderCatFrame(t));
    // Same eyes, nose and mouth geometry for every fur colour and accessory.
    const expression=s=>[...s.pixels].flatMap((p,i)=>['8','9'].includes(p)&&Math.floor(i/32)>=12&&Math.floor(i/32)<=19&&i%32>=10&&i%32<=23?[i+':'+p]:[]).join(',');
    assert.equal(new Set(sprites.map(expression)).size,1);
    for(const sprite of sprites)assert.ok([...sprite.pixels.slice(31*32)].every(p=>p==='0'),'no pixels or shadow below paws');
  });
  await test('each clip has real pose frames, bounded motion and returns to its anchor',()=>{
    const traits=companion.extractCatTraits(fixtures[1].image);
    for(const action of Object.keys(companion.CAT_CLIPS)){
      const clip=companion.CAT_CLIPS[action];
      const poses=clip.frames.map((_,i)=>companion.renderCatFrame(traits,action,i).pixels);
      assert.ok(new Set(poses).size>=2,action+' must animate anatomy, not just translate one still');
      assert.ok(clip.frames.every(ms=>ms>=80&&ms<=1600));
      for(let i=0;i<poses.length;i++){
        const offset=companion.catFrameOffset(action,i);assert.ok(Math.abs(offset.x)<=4&&offset.y>=-9&&offset.y<=1);
      }
      const first=companion.catFrameOffset(action,0),last=companion.catFrameOffset(action,poses.length-1);
      assert.equal(first.x,0);assert.equal(first.y,0);assert.equal(last.x,0);assert.equal(last.y,0);
      if(action!=='idle'){
        const next=companion.nextCatAnimation({action,frame:clip.frames.length-1,loopsLeft:1},()=>.99);
        assert.equal(next.action,'jump');assert.equal(next.frame,0);
      }
    }
  });
  await test('white and black fur remain identity colours, not eye/nose colours or hats',()=>{
    for(const [r,g,b] of [[238,235,226],[24,26,29]]){
      const data=new Uint8Array(64*64*4);
      for(let y=7;y<60;y++)for(let x=8;x<58;x++)data.set([r,g,b,255],(y*64+x)*4);
      const traits=companion.extractCatTraits({width:64,height:64,data});
      assert.equal(traits.fur,'#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join(''));
      assert.equal(traits.hat,'none');
      const sprite=companion.renderCatFrame(traits);
      const luma=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)).reduce((s,c)=>s+c,0);
      assert.ok(luma(sprite.palette[1])<luma(sprite.palette[3]));
      assert.ok(luma(sprite.palette[2])<luma(sprite.palette[3]));
    }
  });
  await test('weighted action selections match 30 percent idle, 30 percent sleep and 10 percent each other action',()=>{
    const counts={};
    for(let i=0;i<1000;i++){
      const state=companion.nextCatAnimation({action:'idle',frame:3,loopsLeft:1},()=>i/1000);
      counts[state.action]=(counts[state.action]||0)+1;
    }
    assert.deepEqual(counts,{idle:300,lie:100,sleep:300,groom:100,walk:100,jump:100});
    for(const [action,clip] of Object.entries(companion.CAT_CLIPS)){assert.equal(companion.nextCatAnimation({action,frame:clip.frames.length-1,loopsLeft:1},()=>.5).action,'sleep');}
  });
  await test('concurrent avatar and room loads share exactly one source and result',async()=>{
    let calls=0;const client=createUserCatClient({storage:memory(),load:async()=>{calls++;await new Promise(r=>setTimeout(r,5));return fixtures[0];}});
    const [avatar,room]=await Promise.all([client.get('demo-a'),client.get('demo-a')]);
    assert.equal(calls,1);assert.equal(avatar,room);assert.equal(avatar.avatarUri,fixtures[0].avatarUri);
    assert.equal(JSON.stringify(avatar.sprite),JSON.stringify(core.pixelizeCat(fixtures[0].image)));
  });
  await test('different accounts are isolated, even when requests complete out of order',async()=>{
    const client=createUserCatClient({storage:memory(),load:async uri=>{const first=uri.includes('demo-a');await new Promise(r=>setTimeout(r,first?8:1));return fixtures[first?0:1];}});
    const [a,b]=await Promise.all([client.get('demo-a'),client.get('demo-b')]);
    assert.notEqual(a.avatarUri,b.avatarUri);assert.equal(client.peek('demo-b'),b);assert.equal(client.peek('demo-a'),a);assert.equal(client.peek('unknown'),null);
  });
  await test('restart uses stored matching avatar and sprite without network',async()=>{
    const storage=memory();const first=createUserCatClient({storage,load:async()=>fixtures[1]});
    const saved=await first.get('demo-a');
    const restarted=createUserCatClient({storage,load:async()=>{throw Error('network must not run');}});
    assert.equal(JSON.stringify(await restarted.get('demo-a')),JSON.stringify(saved));
  });
  await test('legacy portrait cache migrates from its original PNG while offline',async()=>{
    const storage=memory(),uri=core.catAvatarUri('demo-a');
    storage.data.set('@lensgo/user-cat/avatar-cat-32-v1/demo-a',JSON.stringify({version:'avatar-cat-32-v1',sourceUri:uri,avatarUri:fixtures[2].avatarUri,sprite:{old:true}}));
    let requests=0;
    const client=createUserCatClient({storage,decodeAvatar:avatar=>{assert.equal(avatar,fixtures[2].avatarUri);return fixtures[2].image;},load:async()=>{requests++;throw Error('offline');}});
    const cat=await client.get('demo-a');assert.equal(requests,0);assert.equal(cat.version,core.USER_CAT_VERSION);
    assert.equal(cat.traits.collar,'collar');assert.equal(cat.traits.hat,'none');
    assert.equal(cat.sprite.pixels,companion.renderCatFrame(cat.traits).pixels);
  });
  await test('wrong-account, old-version and corrupted cached cats are discarded',async()=>{
    const storage=memory();const client=createUserCatClient({storage,load:async()=>fixtures[0]});
    const a=await client.get('demo-a');const key=[...storage.data.keys()][0];
    for(const mutation of [{...a,sourceUri:core.catAvatarUri('demo-b')},{...a,version:'old'},{...a,sprite:{...a.sprite,pixels:'x'}}]){
      storage.data.set(key,JSON.stringify(mutation));let called=0;
      const second=createUserCatClient({storage,load:async()=>{called++;return fixtures[2];}});
      const result=await second.get('demo-a');assert.equal(called,1);assert.equal(result.avatarUri,fixtures[2].avatarUri);
    }
  });
  await test('failed load never substitutes another cat and repeated failures back off',async()=>{
    let calls=0;const client=createUserCatClient({storage:memory(),load:async()=>{calls++;throw Error('offline');}});
    await assert.rejects(client.get('demo-a'));await assert.rejects(client.get('demo-a'));
    assert.equal(calls,1);assert.equal(client.peek('demo-a'),null);
  });
  await test('storage failure still derives and keeps the same cat in memory',async()=>{
    const client=createUserCatClient({storage:{getItem:async()=>{throw Error('disk');},setItem:async()=>{throw Error('disk');}},load:async()=>fixtures[0]});
    const cat=await client.get('demo-a');assert.equal(client.peek('demo-a'),cat);
  });
  await test('slow network is bounded and blank images are rejected',async()=>{
    const client=createUserCatClient({storage:memory(),timeoutMs:15,load:async()=>new Promise(()=>{})});
    await assert.rejects(client.get('demo-a'),/timed out/);
    assert.throws(()=>core.pixelizeCat({width:32,height:32,data:new Uint8Array(4096)}));
  });
  const report={test_count:count,all_passed:true,real_fixture_names:fixtures.map(f=>f.name),network_requests:0};
  if(process.env.USER_CAT_REPORT)fs.writeFileSync(process.env.USER_CAT_REPORT,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
