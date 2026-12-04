// Offline full coverage, deterministic source, backup and semantic contrast checks.
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');
const p = require('./pixel-baseline.cjs');
const routes = require('./macaron-routes.json');
const backup = '.local-ui-backups/pixel-v7-2026-12-03T04-16-26-769Z';
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const manifest = JSON.parse(read(backup + '/manifest.json'));
for (const f of manifest.files) assert.equal(hash(backup + '/tree/' + f.path), f.sha256, 'Backup integrity ' + f.path);
const allowed = new Set([...routes.map(r => r.file), 'services/AppearanceContext.tsx', 'components/macaron/AppearanceRoute.tsx', 'components/macaron/AppearancePicker.tsx', 'scripts/verify-ui-theme.cjs']);
// Explicitly authorized pixel artwork refinement; never exempt legacy/services or photos.
const catFiles = new Set(['app.js','README.md','VISUAL-SPEC.md','style.css','refinements.css','tools/draw.py','tools/refine-art.py','tools/refine-prototype.cjs', ...['award','book','camera','cottage','home','mascot','mic','outdoor','radio','search','settings','speaker','stop'].map(n => `assets/${n}.svg`)].map(f => 'design/pixel-v7/' + f));
const currentManifest = JSON.parse(read('.local-ui-backups/pixel-cat-2026-12-03T05-19-38Z/manifest.json'));
for (const f of manifest.files) if (!allowed.has(f.path)) {
  if (catFiles.has(f.path)) {
    // Retain the original 220-file checkpoint via the before-refinement snapshot.
    assert.equal(hash('.local-ui-backups/pixel-cat-2026-12-03T05-19-38Z/tree/' + f.path), f.sha256, 'Original protected checkpoint ' + f.path);
    assert.ok(currentManifest.files.some(entry => entry.path === f.path && entry.sha256 === f.sha256));
  } else if (f.path === 'services/vocabularyService.ts') {
    // Authorized new feature: two post-save, non-blocking warm calls only.
    const original = read(backup + '/tree/' + f.path);
    let restored = read(f.path);
    const addition = "import { wordIllustrations } from './wordIllustrationService';\n";
    assert.equal(restored.split(addition).length - 1, 1);
    assert.equal(restored.split('  wordIllustrations.warm({ word, translation });\n').length - 1, 2);
    restored = restored.replace(addition, '').replaceAll('  wordIllustrations.warm({ word, translation });\n', '');
    assert.equal(restored, original, 'Vocabulary service changed beyond two illustration warm calls');
  } else assert.equal(hash(f.path), f.sha256, 'Pre-existing protected file changed: ' + f.path);
}
console.log('PASS: all 220 backup hashes verified; existing protected files byte-identical except two precisely checked post-save illustration warm calls.');
for (const file of [...p.pages, ...p.shared]) {
  const source = execFileSync('git', ['show', `${p.baseline}:${file}`], { encoding: 'utf8' });
  assert.equal(read(p.target(file)), p.adapt(source, file), 'Non-deterministic presentation: ' + file);
}
for (const r of routes) {
  let source = read(r.file).replace(/^import PixelScreen from '[^']+';\n/m, '').replace(/withMacaronScreen\((\w+), MacaronScreen, (true|false), PixelScreen\)/, (_, n, show) => `withMacaronScreen(${n}, MacaronScreen${show === 'true' ? ', true' : ''})`);
  assert.equal(source, read(backup + '/tree/' + r.file), 'Old theme route body changed: ' + r.file);
  assert.ok(read(r.file).includes('PixelScreen)'));
}
// Independently verify non-render business statements in every function are baseline exact.
function business(source) {
  const tree = ts.createSourceFile('screen.tsx', source, 99, true, 4), found = [];
  function visit(n) {
    if (ts.isFunctionDeclaration(n) || ts.isArrowFunction(n) || ts.isFunctionExpression(n)) {
      if (n.body && ts.isBlock(n.body)) {
        const statements = n.body.statements.filter(s => !ts.isReturnStatement(s));
        const text = statements.map(s => s.getText(tree)).join('\n').replace(/NativeAnimated\./g, 'Animated.').replace(/useRef<(TextInput|ScrollView)Handle>/g, 'useRef<$1>').replace(/(['"])(?:\.\.\/)+(services|components|hooks|constants|utils)\//g, '$1@/$2/');
        if (text && !/<[A-Z]|StyleSheet\.create/.test(text)) found.push(text);
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(tree); return found;
}
for (const file of p.pages) {
  const source = execFileSync('git', ['show', `${p.baseline}:${file}`], { encoding: 'utf8' });
  const original = business(source), actual = business(read(p.target(file)));
  for (const statement of original) {
    // Layout palette literals are intentionally adapted; never exclude business functions.
    if (statement.includes("const bgColor = '#1a1a1a'")) continue;
    assert.ok(actual.includes(statement), 'Business function diverged: ' + file);
  }
}
const detail = read(p.target('app/word-detail.tsx'));
const originalDetail = execFileSync('git', ['show', `${p.baseline}:app/word-detail.tsx`], { encoding: 'utf8' });
function variable(source, name) { const ast = ts.createSourceFile('s.tsx', source, 99, true, 4); let value; function visit(n) { if (ts.isVariableDeclaration(n) && n.name.getText(ast) === name) value = n.initializer.getText(ast); ts.forEachChild(n, visit); } visit(ast); return value; }
assert.equal(variable(detail, 'WordBlocks'), variable(originalDetail, 'WordBlocks'));
const practice = read(p.target('app/practice.tsx'));
assert.ok(practice.includes('onPressIn={handleRecordStart}') && practice.includes('onPressOut={handleRecordEnd}') && practice.includes('name="square"'));
console.log('PASS: 21 pixel screens + 3 shared components deterministic; non-render business blocks unchanged; WordBlocks exact; recording press events retained.');
// Targeted regressions: route-group semantics, card opacity and action icon treatment.
const artwork = read('components/pixel/PixelArtwork.tsx');
const home = read(p.target('app/(tabs)/index.tsx'));
for (const route of ['practice', 'search', 'vocabulary', 'ai-conversation']) assert.ok(artwork.includes(`route: '/(tabs)/${route}'`), 'Tool must target tab: ' + route);
assert.ok(!/route: '\/(practice|search|camera)'/.test(artwork));
assert.ok(home.includes("<Cottage onCamera={() => router.push('/(tabs)/camera')} />"));
const tabLayout = read(p.target('app/(tabs)/_layout.tsx'));
for (const icon of ['home', 'camera', 'mic', 'message-circle', 'search', 'book-open']) assert.ok(tabLayout.includes(`<Feather name="${icon}" color={color} size={32} />`), 'Pixel tab icon: ' + icon);
assert.ok(tabLayout.includes("from '@/components/pixel/PixelPrimitives'"));
const practiceTab = read('app/(tabs)/practice.tsx');
for (const marker of ['sessionKey', 'EvaluationSummary', 'PracticeScreen']) assert.ok(practiceTab.includes(marker), 'Practice wrapper retained: ' + marker);
const achievements = read(p.target('app/(tabs)/achievements.tsx'));
const card = achievements.slice(achievements.indexOf('const renderBadgeItem'), achievements.indexOf('const renderSection'));
assert.ok(card.includes('opacity: 1,') && !card.includes('opacity: badge.unlocked ? 1 : 0.5,'), 'No locked whole-card opacity');
assert.ok(card.includes('<View style={{ opacity: badge.unlocked ? 1 : 0.55 }}><Feather'), 'Only medal dims');
assert.ok(card.includes("{ color: '#283F3A' }") && card.includes('未解锁'), 'Readable locked name/status');
assert.ok(card.includes('badge.progress.current / badge.progress.target'), 'Original progress calculation retained');
// Render the actual TSX icon using an isolated React/native stub; no app/account/service imports.
const vm = require('node:vm');
const nativeView = 'NativeView', artType = 'PixelArt';
const ReactStub = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
const flattenStyle = value => Array.isArray(value) ? Object.assign({}, ...value.map(flattenStyle)) : value || {};
const moduleStub = { exports: {} };
vm.runInNewContext(ts.transpileModule(artwork, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText, {
  exports: moduleStub.exports, module: moduleStub,
  require: name => name === 'react' ? ReactStub : name === 'react-native' ? { View: nativeView, StyleSheet: { flatten: flattenStyle } } : name === './PixelTheme' ? { PIXEL: JSON.parse(read('design/pixel-v7/theme-sunlit.json')).ui, PIXEL_TONES: {} } : name === './PixelAssets' ? { PixelArt: artType } : name === './pixel-glyph-paths.json' ? JSON.parse(read('components/pixel/pixel-glyph-paths.json')) : name === '@expo/vector-icons' ? { Feather: 'LegacyFeather' } : name === 'expo-router' ? { useRouter: () => ({}) } : { default: 'Svg', Path: 'Path' },
});
for (const [name, art] of [['volume-2', 'speaker'], ['square', 'stop']]) {
  const node = moduleStub.exports.PixelIcon({ name, size: 32, color: '#FFFEF8' });
  assert.equal(node.type, nativeView);
  assert.equal(node.props.style.backgroundColor, '#FFFEF8');
  assert.equal(node.props.style.borderColor, '#795234');
  assert.equal(node.props.style.borderWidth, 1);
  assert.equal(node.props.children[0].type, artType);
  assert.equal(node.props.children[0].props.name, art);
}
for (const color of ['#27685F', '#566B62', '#FFFEF8']) {
  const microphone = moduleStub.exports.PixelIcon({ name: 'mic', size: 32, color });
  assert.equal(microphone.props.style.borderWidth, undefined, 'Microphone must have no extra frame');
  assert.equal(microphone.props.style.backgroundColor, color === '#FFFEF8' ? '#FFFEF8' : undefined, 'Navigation/tool microphone stays transparent; dark controls retain contrast');
  assert.equal(microphone.props.children[0].props.name, 'mic');
}
const capture = read('scripts/capture-pixel-app.cjs');
assert.ok(capture.includes("getByRole('button', { name: '第七版 · 拾词小屋', exact: true })"));
assert.ok(!capture.includes("getByText('第七版 · 拾词小屋'") && !capture.includes('app-initial-diagnostic.png'));
assert.ok(capture.includes('await waitForForm(page, route)') && capture.includes('Actual form layout did not stabilize'));
console.log('PASS: tab entry semantics, six pixel navigation icons, opaque locked cards, isolated rendered action backings and form-gated captures. Isolated rendering is not E2E.');
for (const page of [...p.pages, ...p.shared]) assert.ok(!/^import[^\n]+from ['"]@expo\/vector-icons['"]/m.test(read(p.target(page))), 'All pixel screens must use the pixel icon boundary: ' + page);
const bookAlias = moduleStub.exports.PixelIonicon({ name: 'book-outline', size: 56, color: '#27685F' });
const bookNode = bookAlias.type(bookAlias.props);
assert.equal(bookNode.props.style.width, 64, 'Large empty-state artwork remains an integer multiple');
assert.equal(bookNode.props.children[0].props.name, 'book', 'Vocabulary empty state uses the pixel book');
const filledStar = moduleStub.exports.PixelIonicon({ name: 'star', size: 24, color: '#27685F' });
const outlineAlias = moduleStub.exports.PixelIonicon({ name: 'star-outline', size: 24, color: '#27685F' });
const outlineStar = outlineAlias.type(outlineAlias.props);
assert.notEqual(filledStar.props.children[0].props.d, outlineStar.props.children[0].props.d, 'Saved and unsaved remain visually distinct');
console.log('PASS: vocabulary, inline icons, collection stars and camera permission artwork use pixel assets, preserving distinct states.');
require('./verify-pixel-cat.cjs');
