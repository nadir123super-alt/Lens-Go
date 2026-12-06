// Offline preservation checks. No auth, database or remote services are called.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto'),ts=require('typescript');
const {PNG}=require('pngjs');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'services/achievementService.ts'),'utf8');
const ast=ts.createSourceFile('achievementService.ts',source,ts.ScriptTarget.Latest,true);
const constants=ast.statements.filter(st=>ts.isVariableStatement(st)&&st.declarationList.declarations.some(d=>['COLORS','ALL_BADGES'].includes(d.name.getText(ast)))).map(st=>st.getText(ast)).join('\n');
function evaluate(code){const module={exports:{}};vm.runInNewContext(ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports});return module.exports;}
const badges=evaluate(constants).ALL_BADGES;
const model=evaluate(fs.readFileSync(path.join(root,'shared/catAssets.ts'),'utf8'));
const art=JSON.parse(fs.readFileSync(path.join(root,'components/pixel/cat-asset-paths.json'),'utf8'));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/images/achievement-items/v1/manifest.json'),'utf8'));
const expected=['猫粮','羊奶粉','猫条','猫罐头','磨牙棒','冻干小零食','小鱼干','猫草','饭碗','水碗','猫梳子','口水巾','猫砂盆','猫窝','猫咪外出包','激光笔','毛球','逗猫棒','纸箱子','猫抓板','猫爬架','小猫跑步机'];
const baseline=fs.readFileSync(path.join(root,'scripts/fixtures/cat-assets-achievement.sha256'),'utf8').trim();
const checks={};
function test(name,run){run();checks[name]=true;console.log('PASS: '+name);}
test('all 22 items have unique IDs and the requested category order',()=>{
 assert.equal(badges.length,22);assert.equal(model.CAT_ASSETS.length,22);
 assert.deepEqual([...model.CAT_ASSETS].map(a=>a.name),expected);
 assert.deepEqual([...model.CAT_ASSETS].map(a=>a.category),[...Array(8).fill('supply'),...Array(7).fill('home'),...Array(7).fill('surprise')]);
 for(const asset of model.CAT_ASSETS){assert.ok(badges.some(b=>b.id===asset.badgeId));assert.ok(asset.obtainHint);assert.ok(art[asset.itemId]);}
 assert.equal(new Set(model.CAT_ASSETS.map(a=>a.badgeId)).size,22);assert.equal(new Set(model.CAT_ASSETS.map(a=>a.itemId)).size,22);
});
test('saved unlock dates, states, targets and hints survive shuffled input',()=>{
 const old=badges.map((b,i)=>Object.freeze({...b,unlocked:i%3===0,unlockedAt:i%3===0?'2026-12-01T03:04:00Z':null,progress:Object.freeze({current:i,target:100})}));
 const mapped=model.mapCatAssets([...old].reverse());
 for(let i=0;i<22;i++){const asset=model.CAT_ASSETS[i],original=old.find(b=>b.id===asset.badgeId),next=mapped[i];assert.equal(next.id,original.id);assert.equal(next.unlocked,original.unlocked);assert.equal(next.unlockedAt,original.unlockedAt);assert.equal(next.progress,original.progress);assert.equal(next.unlockHint,original.unlockHint);assert.equal(next.asset.itemId,asset.itemId);}
 assert.equal(model.mapCatAssets([]).length,0);assert.equal(model.catAssetForBadge('unknown'),undefined);
});
test('progress rendering clamps invalid values without creating unlocks',()=>{
 assert.equal(model.catAssetProgress({current:4,target:10}),.4);assert.equal(model.catAssetProgress({current:30,target:10}),1);assert.equal(model.catAssetProgress({current:-3,target:10}),0);assert.equal(model.catAssetProgress({current:2,target:0}),0);assert.equal(model.catAssetProgress({current:NaN,target:10}),0);
});
test('all 22 SVG icons reproduce the transparent PNG pixels exactly',()=>{
 for(const item of manifest.items){
  const png=PNG.sync.read(fs.readFileSync(path.join(root,'assets/images/achievement-items/v1',item.file)));assert.equal(png.width,64);assert.equal(png.height,64);
  const rgba=Buffer.alloc(64*64*4);assert.ok(art[item.id]?.length);
  for(const part of art[item.id])for(const match of part.d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+Z/g)){
   const x=Number(match[1]),y=Number(match[2]),width=Number(match[3]),rgb=Buffer.from(part.color.slice(1),'hex');
   for(let xx=x;xx<x+width;xx++){const at=(y*64+xx)*4;rgba.set(rgb,at);rgba[at+3]=255;}
  }
  assert.deepEqual(rgba,png.data,item.id);
 }
});
test('the backend achievement definitions and learning checks are byte-identical',()=>{
 const digest=crypto.createHash('sha256').update(source).digest('hex');assert.equal(digest,baseline);
});
const report={checks,all_passed:true,network_requests:0};
if(process.env.CAT_ASSETS_REPORT)fs.writeFileSync(process.env.CAT_ASSETS_REPORT,JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
