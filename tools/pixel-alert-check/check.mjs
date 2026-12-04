import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
const require=createRequire(import.meta.url),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {build}=require('../shengwang-trial/node_modules/esbuild');
const out=path.join(root,'node_modules/.cache/pixel-alert-check.cjs');
await build({entryPoints:[path.join(root,'services/pixelAlert.ts')],bundle:true,platform:'node',format:'cjs',outfile:out});
const {PixelAlert,getPixelAlert,pressPixelAlert,dismissPixelAlert,subscribePixelAlert}=require(out);
let confirmed=0,cancelled=0,dismissed=0,notifications=0;
const unsubscribe=subscribePixelAlert(()=>notifications++);
PixelAlert.alert('删除生词','确定删除？',[{text:'取消',style:'cancel',onPress:()=>cancelled++},{text:'删除',style:'destructive',onPress:()=>confirmed++}]);
let id=getPixelAlert().id;dismissPixelAlert(id);assert.equal(getPixelAlert().id,id);assert.equal(confirmed,0);
pressPixelAlert(id,0);assert.equal(cancelled,1);assert.equal(confirmed,0);assert.equal(getPixelAlert(),null);
PixelAlert.alert('注销','不可恢复',[{text:'取消',style:'cancel'},{text:'确认注销',style:'destructive',onPress:()=>confirmed++}]);id=getPixelAlert().id;pressPixelAlert(id,1);pressPixelAlert(id,1);assert.equal(confirmed,1);
PixelAlert.alert('清空','内容',[{text:'继续',onPress:()=>PixelAlert.alert('已清空','完成')}]);id=getPixelAlert().id;PixelAlert.alert('排队提示','后一条');pressPixelAlert(id,0);assert.equal(getPixelAlert().title,'排队提示');pressPixelAlert(getPixelAlert().id,0);assert.equal(getPixelAlert().title,'已清空');assert.equal(getPixelAlert().buttons[0].text,'确定');pressPixelAlert(getPixelAlert().id,0);
PixelAlert.alert('可关闭','内容',[],{cancelable:true,onDismiss:()=>dismissed++});id=getPixelAlert().id;dismissPixelAlert(id);dismissPixelAlert(id);assert.equal(dismissed,1);assert.equal(getPixelAlert(),null);assert.ok(notifications>=10);unsubscribe();
// Audit all production sources; archival macaron screens are deliberately not routed.
const ts=require('typescript');let sites=0;
for(const file of fs.readdirSync(path.join(root,'components/pixel/screens')).filter(f=>f.endsWith('.tsx'))){const source=fs.readFileSync(path.join(root,'components/pixel/screens',file),'utf8');if(source.includes('Alert.alert(')){assert.ok(source.includes("import { PixelAlert as Alert } from '@/services/pixelAlert';"),file+' still uses a native alert');sites+=(source.match(/Alert\.alert\(/g)||[]).length;}
const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);function visit(n){if(ts.isImportDeclaration(n)&&n.moduleSpecifier.text==='react-native'&&n.importClause?.namedBindings&&ts.isNamedImports(n.importClause.namedBindings))assert.ok(!n.importClause.namedBindings.elements.some(x=>(x.propertyName||x.name).text==='Alert'),file+' imports native Alert');ts.forEachChild(n,visit);}visit(ast);}
assert.equal(sites,70);assert.ok(fs.readFileSync(path.join(root,'app/_layout.tsx'),'utf8').includes('<PixelAlertHost />'));
console.log(JSON.stringify({passed:true,sites,checks:['mandatory confirmation cannot dismiss into destructive action','cancel runs only cancel callback','confirm runs exactly once','nested dialogs and FIFO queue survive callbacks','default Chinese confirmation','explicit dismiss callback runs once','all 70 active calls use pixel host']},null,2));
