// Additional current-round protection and real palette checks. No services imported.
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto'), ts = require('typescript');
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const backup = '.local-ui-backups/pixel-cat-2026-12-03T05-19-38Z';
const manifest = JSON.parse(fs.readFileSync(backup + '/manifest.json', 'utf8'));
for (const f of manifest.files) assert.equal(hash(backup + '/tree/' + f.path), f.sha256);
const text = fs.readFileSync('components/pixel/PixelPrimitives.tsx', 'utf8');
const colors = JSON.parse(fs.readFileSync('design/pixel-v7/theme-sunlit.json', 'utf8')).ui;
assert.ok(text.includes("import { PIXEL, PIXEL_TONES } from './PixelTheme'"));
assert.ok(fs.readFileSync('components/pixel/PixelTheme.ts', 'utf8').includes("import theme from '@/design/pixel-v7/theme-sunlit.json'"));
assert.equal(colors.background, '#FFF7E4'); assert.equal(colors.primary, '#247569');
function lum(hex) { return hex.slice(1).match(/../g).map(x => parseInt(x,16)/255).map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4).reduce((a,v,i) => a+v*[.2126,.7152,.0722][i],0); }
const ratios=[];
for (const [fg,bg] of [...['ink','muted','primaryInk'].flatMap(f => ['background','surface','leaf','sky','peach','gold','rose'].map(b => [f,b])), ...['primary','primaryEdge','error','green'].map(b => ['white',b]), ...[['green','leaf'],['skyInk','sky'],['peachInk','peach'],['goldInk','gold'],['roseInk','rose']]]) { const a=lum(colors[fg]), b=lum(colors[bg]), ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05); assert.ok(ratio>=4.5, `${fg}/${bg}: ${ratio}`); ratios.push({fg,bg,foreground:colors[fg],background:colors[bg],ratio}); }
require('node:child_process').execFileSync('python', ['scripts/verify-pixel-quality.py'], { stdio: 'inherit' });
for (const name of ['mascot','cottage']) { const s=fs.readFileSync(`design/pixel-v7/assets/${name}.svg`,'utf8'); assert.ok(!/gradient|filter/.test(s)); assert.ok(fs.readFileSync('components/pixel/PixelAssets.tsx','utf8').includes(JSON.stringify(s))); }
const home=fs.readFileSync('components/pixel/screens/tabs-index.tsx','utf8');
assert.ok(home.includes('<UserAvatar userId={userId} avatarType={avatarType} size={48} />'));
const homeTree=ts.createSourceFile('home.tsx',home,99,true,4);
const elements=[];
function collect(n) { if(ts.isJsxElement(n)) elements.push(n); ts.forEachChild(n,collect); } collect(homeTree);
const styled=(n,name)=>n.openingElement.attributes.properties.some(p=>{
  if(!ts.isJsxAttribute(p)||p.name.getText(homeTree)!=='style'||!p.initializer||!ts.isJsxExpression(p.initializer)) return false;
  const expression=p.initializer.expression;
  return expression && (ts.isArrayLiteralExpression(expression)?expression.elements:[expression]).some(e=>e.getText(homeTree)===`s.${name}`);
});
const profiles=elements.filter(n=>styled(n,'profileSection')); assert.equal(profiles.length,1);
const children=n=>n.children.filter(ts.isJsxElement);
const profileChildren=children(profiles[0]); assert.equal(profileChildren.length,2,'Only avatar and text group belong in the profile row');
assert.ok(styled(profileChildren[0],'avatarWrap'),'Avatar stays on the left');
const group=profileChildren[1]; assert.equal(group.openingElement.tagName.getText(homeTree),'View');
assert.equal(group.openingElement.attributes.getText(homeTree),"style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}");
const copy=children(group); assert.equal(copy.length,2);
assert.ok(styled(copy[0],'userName')&&styled(copy[1],'userBio'),'Nickname above hint within the same text group');
assert.equal(copy[0].getText(homeTree),'<Text style={s.userName}>{nickname}</Text>');
assert.equal(copy[1].getText(homeTree),'<Text style={s.userBio}>每天坚持学习 5 分钟</Text>');
for(const name of ['userName','userBio']) assert.equal(elements.filter(n=>styled(n,name)).length,1,'No external duplicate '+name);
for(const name of ['userName','userBio']) {
  const line=text.split('\n').find(s=>s.includes(`if (name === '${name}')`));
  assert.ok(line.includes("textAlign: 'left'")&&line.includes("alignSelf: 'stretch'")&&line.includes('flexShrink: 1'),'Left aligned, wrapping '+name);
  assert.ok(!/marginHorizontal|marginLeft|marginRight|textAlign: 'center'/.test(line),'No external hint margins or centering');
}
console.log('PASS: home avatar + flex:1/minWidth:0 text group; real nickname and hint unchanged, left-aligned wrapping, no external hint (shared 360/390 layout)');
fs.mkdirSync('design/pixel-v7/cat-verification',{recursive:true}); fs.writeFileSync('design/pixel-v7/cat-verification/contrast.json',JSON.stringify({colors,ratios},null,2));
console.log('PASS: backup integrity, selected 34x28 cat exact pixels, source/native asset equality, true PIXEL palette: '+ratios.length+' pairs >=4.5; min '+Math.min(...ratios.map(r=>r.ratio)).toFixed(2));
module.exports = { colors, ratios };
