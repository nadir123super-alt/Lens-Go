// Verify actual exported semantic values without importing React Native.
const fs = require('node:fs');
const ts = require('typescript');
const assert = require('node:assert/strict');
const source = fs.readFileSync('services/AppearanceContext.tsx', 'utf8');
const ast = ts.createSourceFile('appearance.tsx', source, 99, true, 4);
let colors;
function visit(n) {
 if (ts.isVariableDeclaration(n) && n.name.getText(ast) === 'HERITAGE') colors = Object.fromEntries(n.initializer.expression.properties.map(p => [p.name.getText(ast), p.initializer.text]));
 ts.forEachChild(n, visit);
}
visit(ast);
function luminance(hex) {
 const rgb = hex.slice(1).match(/../g).map(x => parseInt(x,16)/255).map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
 return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
}
const pairs = [
 ['onOlive','olive'], ['ink','practice'], ['ink','option'], ['muted','option'], ['onAction','action'],
 ['onSurface','background'], ['onSurface','surface'], ['onSurfaceMuted','surface'], ['onSurfaceMuted','raised'],
 ['onPaper','primaryContainer'], ['paperMuted','primaryContainer'], ['onPrimary','primaryContainer'],
 ['onSecondary','secondaryContainer'], ['secondary','secondaryContainer'],
 ['onTertiary','tertiaryContainer'], ['tertiary','tertiaryContainer'],
 ['success','successContainer'], ['error','errorContainer'], ['primary','navigation'],
 ['onSurface','secondaryContainer'], ['onSurfaceMuted','background'],
 ['primary','primaryContainer'], ['ink','raised'], ['onAction','actionEdge'],
 ['onPaper','tertiaryContainer'], ['paperMuted','secondaryContainer'],
 // Achievement names, locked labels, earned icons and dialog progress.
 ['ink','surface'], ['muted','raised'], ['olive','surface'], ['muted','paperOutline'],
];
for (const [fg,bg] of pairs) {
 const a=luminance(colors[fg]),b=luminance(colors[bg]),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
 console.log(`${fg} / ${bg}: ${ratio.toFixed(2)}:1`);
 assert.ok(ratio>=4.5, `${fg}/${bg}: text contrast below WCAG AA`);
}
// Catch misspelled override keys (TS structurally accepts extra keys in inferred objects).
const files = require('node:child_process').execFileSync('git',['diff','--name-only'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(f=>f.endsWith('.tsx'));
for (const f of files) {
 const text=fs.readFileSync(f,'utf8'),tree=ts.createSourceFile(f,text,99,true,4),decls=new Map(),calls=[];
 function walk(n) { if(ts.isVariableDeclaration(n))decls.set(n.name.getText(tree),n.initializer); if(ts.isCallExpression(n)&&n.expression.getText(tree)==='useAppearanceStyles'&&n.arguments[1])calls.push(n); ts.forEachChild(n,walk); } walk(tree);
 for(const call of calls){
  const sheet=decls.get(call.arguments[0].getText(tree)),raw=decls.get(call.arguments[1].getText(tree));
  if(!sheet||!raw)continue;
  const keys=new Set(sheet.arguments[0].properties.map(p=>p.name.getText(tree)));
  const overrides=ts.isAsExpression(raw)?raw.expression:raw;
  for(const p of overrides.properties)assert.ok(keys.has(p.name.getText(tree)),`${f}: nonexistent style ${p.name.getText(tree)}`);
 }
}
console.log('PASS: semantic foreground pairs meet 4.5:1; all override keys exist. Not a full screenshot or accessibility audit.');

// Sixth-round semantic pairs from the real isolated primitive palette.
const v6Text = fs.readFileSync('components/macaron/MacaronPrimitives.tsx', 'utf8');
const v6Tree = ts.createSourceFile('v6.tsx', v6Text, 99, true, 4);
let v6Colors;
function v6Visit(n) { if (ts.isVariableDeclaration(n) && n.name.getText(v6Tree) === 'MACARON') v6Colors = Object.fromEntries(n.initializer.expression.properties.map(p => [p.name.getText(v6Tree), p.initializer.text])); ts.forEachChild(n, v6Visit); }
v6Visit(v6Tree);
for (const fg of ['ink', 'muted', 'primary']) for (const bg of ['background', 'surface', 'lavender', 'mint', 'peach', 'yellow', 'blue']) { const a=luminance(v6Colors[fg]), b=luminance(v6Colors[bg]); const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05); assert.ok(ratio>=4.5, `v6 ${fg}/${bg} contrast below 4.5`); }
for (const bg of ['primary', 'primaryEdge']) { const a=luminance(v6Colors.white),b=luminance(v6Colors[bg]); assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5); }
console.log('PASS: v6 ink/muted/purple on seven real pastel surfaces and white on both action purples >=4.5:1. Not a pixel audit.');
