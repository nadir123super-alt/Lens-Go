// Offline behavior tests. No real accounts, API keys, model calls, or remote database.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const qa = process.env.ILLUSTRATION_QA_MODULES;
if (!qa) throw new Error('Set ILLUSTRATION_QA_MODULES to an isolated node_modules containing pngjs, jpeg-js and @electric-sql/pglite');
const { PNG } = require(path.join(qa, 'pngjs'));
const jpeg = require(path.join(qa, 'jpeg-js'));
const { PGlite } = require(path.join(qa, '@electric-sql/pglite'));
let count = 0;
const io = { fetch: () => { throw new Error('Network forbidden in offline tests'); } };
const modules = new Map();
function load(file) {
  file = path.resolve(root, file);
  if (!path.extname(file)) file += '.ts';
  if (modules.has(file)) return modules.get(file).exports;
  const module = { exports: {} }; modules.set(file, module);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  vm.runInNewContext(code, {
    module, exports: module.exports, require(name) {
      if (name === 'npm:pngjs@7.0.0') return { PNG };
      if (name === 'npm:jpeg-js@0.4.4') return jpeg;
      if (name.startsWith('node:')) return require(name);
      if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name));
      throw new Error('Unexpected import: ' + name);
    }, Request, Response, Headers, URL, TextEncoder, TextDecoder, Uint8Array, Uint8ClampedArray, DataView,
    AbortController, AbortSignal, TransformStream, Promise, setTimeout, clearTimeout, console,
    crypto: webcrypto, fetch: (...args) => io.fetch(...args),
  }, { filename: file });
  return module.exports;
}
const core = load('shared/wordIllustration.ts');
const { createIllustrationClient } = load('services/wordIllustrationClient.ts');
const { pixelize } = load('supabase/functions/word-illustration/pixelize.ts');
const { createIllustrationHandler } = load('supabase/functions/word-illustration/handler.ts');
const { createImageProvider } = load('supabase/functions/word-illustration/provider.ts');
const input = { word: 'bottle cap', translation: '瓶盖' };
const other = { word: 'bottle cap', translation: '瓶盖（另一词义测试）' };
const invalid = (status = 'unavailable') => ({ status, retryAfterMs: 60000 });
const test = async (name, fn) => { await fn(); count++; console.log('PASS: ' + name); };
const storage = () => { let disk = null; return { getItem: async () => disk, setItem: async (key, value) => { disk = value; }, data: () => disk }; };
function mockImage() {
  const png = new PNG({ width: 96, height: 96 });
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
    const inside = x >= 20 && x < 76 && y >= 22 && y < 74;
    const color = inside ? [69, 138, 117] : [255, 254, 248];
    const i = (y * 96 + x) * 4;
    png.data.set([...color, 255], i);
  }
  return png;
}
const sampleImage = mockImage();
const sprite = pixelize(sampleImage, '瓶盖');
const ready = { status: 'ready', sprite };

(async () => {
  await test('canonical spelling/space; full phrase and different meanings preserved', () => {
    const a = core.normalizeIllustrationInput({ word: ' Bottle  CAP ', translation: ' 瓶盖 ' });
    assert.equal(core.illustrationIdentity(a), core.illustrationIdentity(input));
    assert.notEqual(core.illustrationIdentity(input), core.illustrationIdentity(other));
    assert.equal(core.normalizeIllustrationInput({ word: '3D printer', translation: '3D打印机' }).word, '3d printer');
    for (const value of [null, {}, { word: 'cap' }, { word: '<script>', translation: '帽子' }, { word: 'a'.repeat(101), translation: '帽子' }]) assert.equal(core.normalizeIllustrationInput(value), null);
  });
  await test('long dictionary definitions retain screening instead of silently skipping',()=>{const value=core.normalizeIllustrationInput({...input,definition:'long dictionary context '.repeat(200)});assert.ok(value);assert.equal(value.definition.length,1600);assert.equal(core.illustrationIdentity(value),core.illustrationIdentity(input));});
  await test('48-cell grid, strict palette and integer SVG paths', () => {
    assert.equal(core.isPixelSprite(sprite), true);
    assert.ok(core.spritePaths(sprite).length > 0);
    for (const bad of [{ ...sprite, pixels: 'x' }, { ...sprite, palette: ['transparent', 'url(javascript:bad)'] }, { ...sprite, pixels: 'z'.repeat(2304) }]) assert.equal(core.isPixelSprite(bad), false);
    assert.throws(() => pixelize({ width: 96, height: 96, data: new Uint8Array(96 * 96 * 4) }, '空白'));
  });
  await test('each object keeps its own red, blue, yellow, orange and purple source colors', () => {
    const source=new PNG({width:96,height:96});
    const hues=['#ed3650','#297ee9','#f5c72e','#ef7d28','#9149db','#32a968'];
    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      const inside=x>=12&&x<84&&y>=12&&y<84;
      const color=inside?hues[Math.floor((x-12)/12)]:'#fffef8';
      source.data.set([1,3,5].map(i=>parseInt(color.slice(i,i+2),16)).concat(255),(y*96+x)*4);
    }
    const result=pixelize(source,'彩色物品');
    assert.equal(core.isPixelSprite(result),true);
    for(const hue of hues)assert.ok(result.palette.includes(hue),'preserve '+hue);
    assert.equal(result.pixels[0],'0');
    assert.equal(JSON.stringify(pixelize(source,'彩色物品')),JSON.stringify(result),'stable palette without random tint changes');
  });
  await test('rich source shading is reduced to 31 object colors without losing distinct hues', () => {
    const source=new PNG({width:96,height:96});
    const hues=[[237,54,80],[41,126,233],[245,199,46],[239,125,40],[145,73,219],[50,169,104]];
    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      const inside=x>=12&&x<84&&y>=12&&y<84;
      const color=inside?hues[Math.floor((x-12)/12)].map(c=>Math.round(c*(.6+.4*(y-12)/71))):[255,254,248];
      source.data.set([...color,255],(y*96+x)*4);
    }
    const result=pixelize(source,'彩色明暗');
    assert.equal(core.isPixelSprite(result),true);assert.ok(result.palette.length<=32);
    const colors=result.palette.slice(1).map(color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)));
    for(const hue of hues)assert.ok(Math.min(...colors.map(color=>Math.hypot(...color.map((v,i)=>v-hue[i]))))<40,'retain saturated hue '+hue);
  });
  await test('transparent holes and partially transparent edges do not gain black or tinted fills', () => {
    const source=new PNG({width:96,height:96});
    for(let y=20;y<76;y++)for(let x=20;x<76;x++){
      if(x>=40&&x<56&&y>=40&&y<56)continue;
      source.data.set([237,54,80,x===20?128:255],(y*96+x)*4);
    }
    const result=pixelize(source,'透明物品');
    assert.equal(result.pixels[24*48+24],'0');assert.equal(result.pixels[0],'0');
    assert.ok(result.palette.includes('#ed3650'));assert.equal(result.palette.includes('#000000'),false);
  });
  await test('detached tiny labels are removed while the centered object is preserved', () => {
    const cells = Array(2304).fill('0');
    for (let y = 8; y < 30; y++) for (let x = 10; x < 38; x++) cells[y * 48 + x] = '1';
    for (let x = 15; x < 33; x += 4) for (let y = 41; y < 44; y++) cells[y * 48 + x] = '1';
    const clean = core.tidyObjectSprite({ ...sprite, pixels: cells.join('') });
    assert.equal([...clean.pixels].filter(x => x !== '0').length, 28 * 22);
    assert.equal(core.tidyObjectSprite(clean).pixels, clean.pixels, 'cleanup must be idempotent');
    assert.equal(clean.pixels.slice(40 * 48), '0'.repeat(8 * 48));
  });
  await test('same sense concurrent requests merge and persist across client reloads', async () => {
    let calls = 0;
    const disk = storage();
    const client = createIllustrationClient({ storage: disk, request: async () => { calls++; return ready; } });
    const result = await Promise.all([client.get(input), client.get(input), client.get({ ...input, word: 'BOTTLE CAP' })]);
    assert.equal(calls, 1); assert.ok(result.every(x => x.status === 'ready'));
    await new Promise(resolve => setImmediate(resolve));
    const next = createIllustrationClient({ storage: disk, request: async () => { throw new Error('must use disk cache'); } });
    assert.equal((await next.get(input)).status, 'ready');
  });
  await test('new color style bypasses old mint local entries and still shares one request', async()=>{
    const oldKey=JSON.stringify(['mint-object-48-v1',input.word,input.translation]);
    assert.notEqual(core.illustrationIdentity(input),oldKey);
    let calls=0;
    const disk={getItem:async()=>JSON.stringify([{key:oldKey,expires:Date.now()+86400000,result:ready}]),setItem:async()=>{}};
    const client=createIllustrationClient({storage:disk,request:async()=>{calls++;return ready;}});
    await Promise.all([client.get(input),client.get(input)]);assert.equal(calls,1);
  });
  await test('different senses are independent and invalid payloads never become images', async () => {
    let calls = 0;
    const client = createIllustrationClient({ storage: storage(), request: async () => { calls++; return calls === 1 ? ready : { status: 'ready', sprite: { ...sprite, pixels: 'bad' } }; } });
    assert.equal((await client.get(input)).status, 'ready');
    assert.equal((await client.get(other)).status, 'unavailable'); assert.equal(calls, 2);
  });
  await test('pending lease is polled and abstraction cached without regeneration', async () => {
    let calls = 0, pauses = 0;
    const client = createIllustrationClient({ storage: storage(), pause: async () => { pauses++; }, request: async () => ++calls === 1 ? invalid('pending') : { status: 'skipped' } });
    assert.equal((await client.get(input)).status, 'skipped'); await client.get(input);
    assert.equal(calls, 2); assert.equal(pauses, 1);
  });
  await test('corrected server classifications are not masked by old local skipped entries',async()=>{
    const old={key:core.illustrationIdentity(input),expires:Date.now()+7*86400_000,result:{status:'skipped'}};
    const disk={getItem:async()=>JSON.stringify([old]),setItem:async()=>{}};
    let calls=0;
    const client=createIllustrationClient({storage:disk,request:async()=>{calls++;return ready;}});
    assert.equal((await client.get(input)).status,'ready');assert.equal(calls,1);
    const saved=storage();
    const skipped=createIllustrationClient({storage:saved,request:async()=>({status:'skipped'})});
    assert.equal((await skipped.get(other)).status,'skipped');
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(JSON.parse(saved.data()).length,0,'negative classifications are memory-only');
  });
  await test('failure cooldown expires; absent service backs off across words', async () => {
    let now = 100000, calls = 0;
    const client = createIllustrationClient({ storage: storage(), now: () => now, request: async () => { calls++; throw new Error('offline'); } });
    await client.get(input); await client.get(input); assert.equal(calls, 1);
    now += 61000; await client.get(input); assert.equal(calls, 2);
    calls = 0;
    const missing = createIllustrationClient({ storage: storage(), request: async () => { calls++; throw Object.assign(new Error('404'), { serviceUnavailable: true }); } });
    await missing.get(input); await missing.get(other); assert.equal(calls, 1);
  });
  await test('storage corruption and write errors do not block generation', async () => {
    const client = createIllustrationClient({ storage: { getItem: async () => 'bad json', setItem: async () => { throw new Error('disk full'); } }, request: async () => ready });
    assert.equal((await client.get(input)).status, 'ready');
  });
  await test('local artwork cache is bounded at 128 entries', async () => {
    const disk = storage();
    const client = createIllustrationClient({ storage: disk, request: async () => ready });
    for (let n = 0; n < 140; n++) await client.get({ word: 'cap', translation: '帽子' + n });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(JSON.parse(disk.data()).length, 128);
  });
  await test('actual Supabase client preserves Tokyo region query without a CORS header', async () => {
    const { FunctionsClient } = require('@supabase/functions-js');
    let observed;
    const functions = new FunctionsClient('https://proxy.invalid/functions/v1', { customFetch: async (url, init) => {
      observed = { url: new URL(url), headers: new Headers(init.headers) };
      return Response.json({ status: 'skipped' });
    } });
    const response = await functions.invoke('word-illustration?forceFunctionRegion=ap-northeast-1', { body: input });
    assert.equal(response.error, null);
    assert.equal(observed.url.pathname, '/functions/v1/word-illustration');
    assert.equal(observed.url.searchParams.get('forceFunctionRegion'), 'ap-northeast-1');
    assert.equal(observed.headers.has('x-region'), false);
  });

  function backend(overrides = {}) {
    const seen = { claims: 0, generated: 0, saved: [] };
    const deps = {
      enabled: true, authenticate: async token => token === 'valid' ? 'user' : null,
      hash: async value => require('node:crypto').createHash('sha256').update(value).digest('hex'),
      claim: async () => { seen.claims++; return { status: 'claimed', token: 'lease' }; },
      complete: async (...args) => { seen.saved.push(args); return true; },
      generate: async () => { seen.generated++; return ready; }, ...overrides,
    };
    return { seen, handle: createIllustrationHandler(deps) };
  }
  const request = (body = input, token = 'valid') => new Request('https://local.invalid/function', { method: 'POST', headers: token ? { authorization: 'Bearer ' + token } : {}, body: JSON.stringify(body) });
  await test('handler authentication, methods and preflight reject before model/database', async () => {
    const { handle, seen } = backend();
    assert.equal((await handle(request(input, null))).status, 401);
    assert.equal((await handle(request(input, 'invalid'))).status, 401);
    assert.equal((await handle(new Request('https://local.invalid', { method: 'GET' }))).status, 405);
    assert.equal((await handle(new Request('https://local.invalid', { method: 'OPTIONS' }))).status, 204);
    assert.equal(seen.claims, 0); assert.equal(seen.generated, 0);
  });
  await test('unconfigured function and malformed/oversized input do not create jobs', async () => {
    const disabled = backend({ enabled: false });
    assert.equal((await (await disabled.handle(request())).json()).reason, 'disabled');
    assert.equal(disabled.seen.claims, 0);
    const { handle, seen } = backend();
    assert.equal((await handle(request({ word: 'cap', translation: 'x'.repeat(20000) }))).status, 400);
    assert.equal((await handle(request({ word: 'cap', translation: '' }))).status, 400);
    assert.equal(seen.claims, 0);
  });
  await test('server cache hit and pending lease never call image model', async () => {
    for (const value of [ready, { status: 'skipped' }, invalid('pending')]) {
      const { handle, seen } = backend({ claim: async () => value });
      assert.equal((await (await handle(request())).json()).status, value.status);
      assert.equal(seen.generated, 0); assert.equal(seen.saved.length, 0);
    }
  });
  await test('handler saves only validated art; failures release lease with cooldown', async () => {
    const happy = backend();
    assert.equal((await (await happy.handle(request())).json()).status, 'ready');
    assert.equal(happy.seen.saved[0][1], 'lease');
    const broken = backend({ generate: async () => { throw new Error('secret should never leak'); } });
    const response = await broken.handle(request());
    assert.equal((await response.json()).status, 'unavailable');
    assert.equal(broken.seen.saved[0][2].status, 'unavailable');
    const stale = backend({ complete: async () => false });
    assert.equal((await (await stale.handle(request())).json()).status, 'unavailable');
  });

  const provider = createImageProvider({ key: 'test-key-not-real', classifierModel: 'test-text-model', imageModel: 'test-image-model' });
  await test('classifier timeout gets one bounded retry before image submission',async()=>{
    let classifications=0,submissions=0;
    io.fetch=async(url)=>{
      if(String(url).endsWith('/chat/completions')){
        classifications++;
        if(classifications===1)throw Object.assign(new Error('timed out'),{name:'TimeoutError'});
        return Response.json({choices:[{message:{content:JSON.stringify({drawable:true,subject:'a flowerpot',label:'花盆'})}}]});
      }
      submissions++;
      return Response.json({task_id:'retry-task'});
    };
    const result=await provider({word:'flowerpot',translation:'花盆'},'fixture-user');
    assert.equal(result.status,'pending');assert.equal(classifications,2);assert.equal(submissions,1);
  });
  async function providerScenario({ drawable = true, source = 'https://modelscope-aigc.oss-cn-hangzhou.aliyuncs.com/mock.png', format = 'png', fail = false, taskStatus = 'SUCCEED', pollStatus = 200 } = {}) {
    const calls = [];
    io.fetch = async (url, init) => {
      const value = String(url); calls.push({ url: value, body: init?.body ? JSON.parse(init.body) : null, headers: init?.headers });
      if (value.endsWith('/chat/completions')) return Response.json({ choices: [{ message: { content: JSON.stringify(drawable ? { drawable: true, subject: 'a single bottle cap, without a bottle', label: '瓶盖' } : { drawable: false }) } }] });
      if (value.endsWith('/images/generations')) return fail ? new Response('provider failure', { status: 500 }) : Response.json({ task_id: 'fixture-task' });
      if (value.includes('/tasks/')) return new Response(JSON.stringify({ task_status: taskStatus, output_images: [source] }), { status: pollStatus, headers: { 'content-type': 'application/json' } });
      if (!value.startsWith('https://modelscope-aigc.oss-cn-hangzhou.aliyuncs.com/')) throw new Error('unexpected image download');
      return new Response(format === 'png' ? PNG.sync.write(sampleImage) : jpeg.encode(sampleImage, 90).data);
    };
    const submitted = await provider(input, 'fixture-user');
    if (submitted.status !== 'pending') return { calls, result: submitted };
    assert.equal(calls[1].headers['X-ModelScope-Async-Mode'], 'true');
    const result = await provider(input, 'fixture-user', submitted.task);
    return { calls, result, submitted };
  }
  await test('provider handles real PNG and JPEG bytes, complete phrase and fixed pixel grid', async () => {
    for (const format of ['png', 'jpeg']) {
      const { result, calls } = await providerScenario({ format });
      assert.equal(result.status, 'ready'); assert.equal(core.isPixelSprite(result.sprite), true);
      assert.equal(calls.length, 4);
      assert.equal(calls[2].headers['X-ModelScope-Task-Type'], 'image_generation');
      assert.equal(calls[3].headers?.Authorization, undefined, 'never forward token to object storage');
      assert.ok(calls[1].body.prompt.includes('bottle cap'));
      assert.ok(calls[1].body.prompt.includes('without a bottle'));
    }
  });
  await test('abstract words skip generation and failed provider/unsafe URLs are rejected', async () => {
    const abstract = await providerScenario({ drawable: false });
    assert.equal(abstract.result.status, 'skipped'); assert.equal(abstract.calls.length, 1);
    await assert.rejects(() => providerScenario({ fail: true }));
    for (const source of ['http://modelscope.cn/a', 'https://127.0.0.1/a', 'https://modelscope.cn.evil.invalid/a', 'https://user:pass@modelscope.cn/a']) await assert.rejects(() => providerScenario({ source }));
    io.fetch = () => { throw new Error('Network forbidden'); };
  });
  await test('ModelScope task waits and recovers from 429 without a second submission', async () => {
    for (const options of [{ taskStatus: 'RUNNING' }, { taskStatus: 'PENDING' }, { pollStatus: 429 }]) {
      const { result, calls } = await providerScenario(options);
      assert.equal(result.status, 'pending'); assert.equal(result.task.id, 'fixture-task');
      assert.equal(calls.filter(x => x.url.endsWith('/images/generations')).length, 1);
    }
    assert.equal((await providerScenario({ taskStatus: 'FAILED' })).result.status, 'unavailable');
    assert.equal((await providerScenario({ pollStatus: 404 })).result.status,'unavailable','expired provider tasks are not polled forever');
  });
  await test('handler persists task, resumes it and never exposes its identifier', async () => {
    const task = { id: 'private-task-id', label: '瓶盖' };
    let resumed;
    const pending = backend({ generate: async () => ({ status: 'pending', task, retryAfterMs: 5000 }) });
    const response = await (await pending.handle(request())).json();
    assert.equal(response.status, 'pending'); assert.equal(response.task, undefined);
    assert.equal(pending.seen.saved[0][2].task.id, task.id);
    const next = backend({ claim: async () => ({ status: 'claimed', token: 'next-lease', task }), generate: async (input, user, old) => { resumed = old; throw new Error('temporarily offline'); } });
    assert.equal((await (await next.handle(request())).json()).status, 'pending');
    assert.equal(resumed.id, task.id); assert.equal(next.seen.saved[0][2].task.id, task.id);
  });

  await test('empty sprites are not successful results; failures never persist to disk and restart retries',async()=>{
    assert.equal(core.isPixelSprite({...sprite,pixels:'0'.repeat(2304)}),false);
    assert.equal(core.parseIllustrationResult({status:'ready',sprite:{...sprite,pixels:'0'.repeat(2304)}}),null);
    const disk=storage();let calls=0;
    const first=createIllustrationClient({storage:disk,request:async()=>{calls++;return invalid();}});
    assert.equal((await first.get(input)).status,'unavailable');await new Promise(r=>setTimeout(r,0));
    assert.ok(!JSON.stringify(disk.data()).includes('unavailable'));
    const restart=createIllustrationClient({storage:disk,request:async()=>{calls++;return ready;}});
    assert.equal((await restart.get(input)).status,'ready');assert.equal(calls,2);
  });
  await test('detail hook silently retries failure, stops at success and cancels timers on leave',async()=>{
    let effect,updates=[],timers=[],calls=0;
    const exports={};const code=ts.transpileModule(fs.readFileSync(path.join(root,'hooks/useWordIllustration.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
    vm.runInNewContext(code,{exports,require(name){if(name==='react')return {useEffect:fn=>effect=fn,useState:()=>[{key:'',result:null},update=>updates.push(update)]};if(name.includes('wordIllustrationService'))return {wordIllustrations:{get:async()=>++calls===1?invalid():ready}};if(name.includes('wordIllustration'))return core;throw new Error(name);},setTimeout(fn,delay){const item={fn,delay};timers.push(item);return item;},clearTimeout(item){timers=timers.filter(x=>x!==item);}});
    exports.useWordIllustration(input);const cleanup=effect();await new Promise(r=>setTimeout(r,0));assert.equal(calls,1);assert.equal(timers[0].delay,60000);assert.equal(updates[0].result.status,'unavailable');
    const retry=timers.shift();retry.fn();await new Promise(r=>setTimeout(r,0));assert.equal(calls,2);assert.equal(updates[1].result.status,'ready');assert.equal(timers.length,0);cleanup();
    calls=0;exports.useWordIllustration(other);const leave=effect();await new Promise(r=>setTimeout(r,0));assert.equal(timers.length,1);leave();assert.equal(timers.length,0);
  });
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key);');
    await db.exec(fs.readFileSync(path.join(root, 'supabase/migrations/20261203080000_word_illustrations.sql'), 'utf8'));
    await db.exec(fs.readFileSync(path.join(root, 'supabase/migrations/20261204080000_word_illustration_natural_colors.sql'), 'utf8'));
    const user = '00000000-0000-4000-8000-000000000001';
    const secondUser = '00000000-0000-4000-8000-000000000002';
    await db.query('insert into auth.users values ($1),($2)', [user, secondUser]);
    const key = 'a'.repeat(64), key2 = 'b'.repeat(64);
    const claim = async (id = key, uid = user) => (await db.query('select public.claim_word_illustration($1,$2,$3,$4,$5) as result', [id, core.ILLUSTRATION_STYLE, 'bottle cap', '瓶盖', uid])).rows[0].result;
    const reset = () => db.exec('truncate word_illustration_requests, word_illustrations;');
    await test('forward migration preserves legacy cache while accepting new color style',async()=>{
      const legacy='c'.repeat(64);
      await db.query("insert into word_illustrations(cache_key,style_version,word,translation,status,sprite) values($1,'mint-object-48-v1','bottle cap','瓶盖','ready',$2)",[legacy,JSON.stringify(sprite)]);
      const old=(await db.query("select claim_word_illustration($1,'mint-object-48-v1','bottle cap','瓶盖',$2) as result",[legacy,user])).rows[0].result;
      assert.equal(old.status,'ready');
      await assert.rejects(()=>db.query("select claim_word_illustration($1,'unsupported-style','bottle cap','瓶盖',$2)",['d'.repeat(64),user]));
      assert.equal((await db.query('select count(*)::int as n from word_illustration_requests')).rows[0].n,0);
      await reset();
    });
    await test('actual PostgreSQL migration, single lease and ready-cache reuse', async () => {
      const first = await claim(); assert.equal(first.status, 'claimed');
      assert.equal((await claim()).status, 'pending'); assert.equal((await claim(key, secondUser)).status, 'pending');
      assert.equal((await db.query('select count(*)::int as n from word_illustration_requests')).rows[0].n, 1);
      await db.query("update word_illustrations set status='ready', sprite=$1, lease_token=null, lease_until=null where cache_key=$2", [JSON.stringify(sprite), key]);
      assert.equal((await claim()).status, 'ready');
      const otherUserResult = await claim(key, secondUser);
      assert.equal(otherUserResult.status, 'ready');
      assert.deepEqual(JSON.parse(JSON.stringify(otherUserResult.sprite)), JSON.parse(JSON.stringify(sprite)));
      assert.equal((await db.query('select count(*)::int as n from word_illustration_requests')).rows[0].n, 1, 'cross-user cache hits consume no extra generation quota');
    });
    await test('expired leases recover; failed jobs respect server cooldown', async () => {
      await reset(); const first = await claim();
      await db.exec("update word_illustrations set lease_until=now()-interval '1 minute'");
      const recovered = await claim(); assert.equal(recovered.status, 'claimed'); assert.notEqual(recovered.token, first.token);
      await db.exec("update word_illustrations set status='unavailable', retry_at=now()+interval '10 minutes'");
      assert.equal((await claim()).status, 'unavailable');
    });
    await test('persisted ModelScope tasks resume without extra quota, and expire after 15 minutes', async () => {
      await reset(); await claim();
      await db.query("update word_illustrations set provider_task_id='fixture-task', provider_label='瓶盖', task_created_at=now(), lease_token=null, lease_until=null, retry_at=now()+interval '5 seconds'");
      assert.equal((await claim()).status, 'pending');
      await db.exec("update word_illustrations set retry_at=now()-interval '1 second'");
      const resumed = await claim(); assert.equal(resumed.status, 'claimed'); assert.equal(resumed.task.id, 'fixture-task');
      assert.equal((await db.query('select count(*)::int as n from word_illustration_requests')).rows[0].n, 1);
      await db.exec("update word_illustrations set lease_until=null, task_created_at=now()-interval '16 minutes'");
      assert.equal((await claim()).status, 'unavailable');
      assert.equal((await db.query('select provider_task_id from word_illustrations')).rows[0].provider_task_id, null);
    });
    await test('per-user, global and per-sense quotas enforced in database', async () => {
      await reset();
      await db.query('insert into word_illustration_requests(user_id,cache_key) select $1,$2 from generate_series(1,20)', [user, key]);
      assert.equal((await claim(key2)).status, 'unavailable');
      assert.equal((await claim(key2, secondUser)).status, 'claimed');
      await reset();
      await db.query('insert into word_illustration_requests(user_id,cache_key) select $1,$2 from generate_series(1,300)', [user, key]);
      assert.equal((await claim(key2, secondUser)).status, 'unavailable');
      await reset();
      await db.query('insert into word_illustration_requests(user_id,cache_key) select $1,$2 from generate_series(1,3)', [user, key]);
      assert.equal((await claim(key, secondUser)).status, 'unavailable');
    });
    await test('anon/authenticated roles cannot write cache, read ledger or call privileged RPC', async () => {
      for (const role of ['anon', 'authenticated']) {
        await db.exec('set role ' + role);
        await assert.rejects(() => db.query('select * from public.word_illustrations'));
        await assert.rejects(() => db.query('select * from public.word_illustration_requests'));
        await assert.rejects(() => claim());
        await db.exec('reset role');
      }
    });
    await test('final-only cache migration preserves artwork and moves unfinished work out',async()=>{
      await reset();
      await db.query("insert into word_illustrations(cache_key,style_version,word,translation,status,sprite) values($1,$2,'cap','瓶盖','ready',$3)",[key,core.ILLUSTRATION_STYLE,JSON.stringify(sprite)]);
      await db.query("insert into word_illustrations(cache_key,style_version,word,translation,status) values($1,$2,'love','爱','skipped'),($3,$2,'cup','杯子','unavailable')",[key2,core.ILLUSTRATION_STYLE,'e'.repeat(64)]);
      await db.exec(fs.readFileSync(path.join(root,'supabase/migrations/20261205030000_word_illustration_final_cache.sql'),'utf8'));
      assert.equal((await claim()).status,'ready');assert.equal((await claim(key2)).status,'skipped');
      assert.equal((await db.query('select count(*)::int n from word_illustrations')).rows[0].n,2);
      assert.equal((await db.query('select count(*)::int n from word_illustration_jobs')).rows[0].n,1);
      await assert.rejects(()=>db.query("insert into word_illustrations(cache_key,style_version,word,translation,status) values($1,$2,'cup','杯','pending')",['f'.repeat(64),core.ILLUSTRATION_STYLE]));
    });
    await test('transient provider failures release daily quota but retain hourly retry caps',async()=>{
      await db.exec('truncate word_illustration_requests,word_illustrations,word_illustration_jobs');
      let lease=await claim();assert.equal(lease.status,'claimed');
      const failed=async()=>{
        const done=await db.query('select complete_word_illustration($1,$2,$3) done',[key,lease.token,JSON.stringify({status:'unavailable',retryAfterMs:1000})]);
        assert.equal(done.rows[0].done,true);
        await db.exec("update word_illustration_jobs set retry_at=now()-interval '1 second'");
      };
      await db.exec(fs.readFileSync(path.join(root,'supabase/migrations/20261207090000_word_illustration_failure_quota.sql'),'utf8'));
      await failed();
      assert.equal((await db.query("select outcome from word_illustration_requests where cache_key=$1",[key])).rows[0].outcome,'failed');
      for(let n=0;n<2;n++){lease=await claim();assert.equal(lease.status,'claimed');await failed();}
      assert.equal((await claim()).status,'unavailable','three failures in an hour stop hot-looping');
      await db.exec("update word_illustration_requests set created_at=now()-interval '2 hours' where outcome='failed'");
      lease=await claim();assert.equal(lease.status,'claimed','failed attempts no longer block the whole next day');
      const readyDone=await db.query('select complete_word_illustration($1,$2,$3) done',[key,lease.token,JSON.stringify(ready)]);
      assert.equal(readyDone.rows[0].done,true);
      assert.equal((await db.query("select count(*)::int n from word_illustration_requests where outcome='accepted' and cache_key=$1",[key])).rows[0].n,1);
      assert.equal((await claim(key,secondUser)).status,'ready');
    });
    await test('provider task remains resumable after the app is closed overnight',async()=>{
      await db.exec('truncate word_illustration_requests,word_illustrations,word_illustration_jobs');
      await db.exec(fs.readFileSync(path.join(root,'supabase/migrations/20261207110000_word_illustration_task_recovery.sql'),'utf8'));
      let lease=await claim();assert.equal(lease.status,'claimed');
      await db.query('select complete_word_illustration($1,$2,$3)',[key,lease.token,JSON.stringify({status:'pending',retryAfterMs:1000,task:{id:'overnight-task',label:'瓶盖'}})]);
      await db.exec("update word_illustration_jobs set task_created_at=now()-interval '16 minutes',retry_at=now()-interval '1 second'");
      lease=await claim();assert.equal(lease.status,'claimed');assert.equal(lease.task.id,'overnight-task');
      await db.exec("update word_illustration_jobs set task_created_at=now()-interval '49 hours',lease_token=null,lease_until=null,retry_at=now()-interval '1 second'");
      assert.equal((await claim()).status,'unavailable');
      assert.equal((await db.query('select provider_task_id from word_illustration_jobs where cache_key=$1',[key])).rows[0].provider_task_id,null);
    });
    await test('failed generation never becomes final cache, retries can succeed and reuse across users',async()=>{
      await db.exec('truncate word_illustration_requests,word_illustrations,word_illustration_jobs');
      const complete=async(token,result)=>(await db.query('select complete_word_illustration($1,$2,$3) done',[key,token,JSON.stringify(result)])).rows[0].done;
      let lease=await claim();assert.equal(lease.status,'claimed');
      assert.equal(await complete(lease.token,{status:'unavailable',retryAfterMs:1000}),true);
      assert.equal((await db.query('select count(*)::int n from word_illustrations')).rows[0].n,0);
      await db.exec("update word_illustration_jobs set retry_at=now()-interval '1 second'");
      lease=await claim();assert.equal(lease.status,'claimed');
      await assert.rejects(()=>complete(lease.token,{status:'ready',sprite:{...sprite,pixels:'0'.repeat(2304)}}));
      assert.equal(await complete(lease.token,ready),true);
      assert.equal((await claim(key,secondUser)).status,'ready');
      assert.equal((await db.query('select count(*)::int n from word_illustration_jobs')).rows[0].n,0);
      assert.equal(await complete(lease.token,ready),false,'stale completion cannot overwrite success');
    });
    await test('confirmed non-drawable is final; transient tasks stay isolated and RLS protects them',async()=>{
      await db.exec('truncate word_illustration_requests,word_illustrations,word_illustration_jobs');
      let lease=await claim();
      await db.query('select complete_word_illustration($1,$2,$3)',[key,lease.token,JSON.stringify({status:'skipped'})]);
      assert.equal((await claim(key,secondUser)).status,'skipped');
      lease=await claim(key2);
      await db.query('select complete_word_illustration($1,$2,$3)',[key2,lease.token,JSON.stringify({status:'pending',retryAfterMs:5000,task:{id:'task-demo',label:'瓶盖'}})]);
      assert.equal((await db.query('select count(*)::int n from word_illustrations')).rows[0].n,1);
      await db.exec("update word_illustration_jobs set retry_at=now()-interval '1 second'");
      assert.equal((await claim(key2)).task.id,'task-demo');
      for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(()=>db.query('select * from word_illustration_jobs'));await assert.rejects(()=>db.query('select complete_word_illustration($1,$2,$3)',[key,lease.token,'{}']));await db.exec('reset role');}
    });
  } finally { await db.close(); }
  console.log(`PASS: ${count} offline behavior suites; no live model/account/database requests.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
