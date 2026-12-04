/* Local regression checks: no network, credentials or business data access. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');
const baseline = 'ui-baseline-before-art-nouveau-20261202';
const v6 = require('./macaron-baseline.cjs');
const v6Routes = require('./macaron-routes.json');
const snapshot = '.local-ui-backups/v5-before-v6-2026-12-02T14-58-14-568Z/';
const diskRead = file => fs.readFileSync(file, 'utf8');
function stripPixel(source) { return source.replace(/^import PixelScreen from '[^']+';\r?\n/m, '').replace(/withMacaronScreen\((\w+), MacaronScreen, (true|false), PixelScreen\)/, (_, name, show) => `withMacaronScreen(${name}, MacaronScreen${show === 'true' ? ', true' : ''})`).replace(" | 'pixel'", '').replace(" || value === 'pixel'", ''); }
for (const route of v6Routes) {
  const actual = stripPixel(diskRead(route.file)).replace(/\r\n/g, '\n');
  const prefix = `import { withMacaronScreen } from '@/components/macaron/AppearanceRoute';\nimport MacaronScreen from '@/${route.target.replace(/\.tsx$/, '')}';\n`;
  const suffix = `\nexport default withMacaronScreen(${route.name}, MacaronScreen${route.file === 'app/login.tsx' ? ', true' : ''});\n`;
  assert.ok(actual.startsWith(prefix) && actual.endsWith(suffix), `${route.file}: isolated v6 route boundary missing`);
  const restored = actual.slice(prefix.length, -suffix.length).replace(`function ${route.name}`, `export default function ${route.name}`);
  assert.equal(restored, diskRead(snapshot + route.file).replace(/\r\n/g, '\n'), `${route.file}: fifth-round source changed outside route boundary`);
  const baselineSource = execFileSync('git', ['show', `${v6.baseline}:${route.file}`], { encoding: 'utf8' });
  assert.equal(diskRead(route.target).replace(/\r\n/g, '\n'), v6.adapt(baselineSource, route.file), `${route.target}: baseline business/layout changed outside explicit presentation adapter`);
}
for (const file of v6.shared) {
  const source = execFileSync('git', ['show', `${v6.baseline}:${file}`], { encoding: 'utf8' });
  assert.equal(diskRead(v6.target(file)).replace(/\r\n/g, '\n'), v6.adapt(source, file), `${file}: isolated shared component diverged from baseline adapter`);
}
console.log(`PASS: ${v6Routes.length} v6 screens and ${v6.shared.length} shared components baseline-exact through presentation adapter; fifth-round route bodies byte-identical to snapshot.`);
const rawRead = file => {
  const route = v6Routes.find(r => r.file === file);
  if (file === 'services/AppearanceContext.tsx') {
    let source = stripPixel(diskRead(file)).replace(/\r\n/g, '\n');
    const substitutions = [
      ["'heritage' | 'classic' | 'macaron'", "'heritage' | 'classic'"],
      ["mode: 'macaron' as AppearanceMode, ready: false, isHeritage: false", "mode: 'heritage' as AppearanceMode, ready: false, isHeritage: true"],
      ["useState<AppearanceMode>('macaron')", "useState<AppearanceMode>('heritage')"],
      [" || value === 'macaron'", ''],
      ['无法读取外观偏好，暂用第六版马卡龙主题', '无法读取外观偏好，暂用雾蓝探索主题'],
    ];
    for (const [after, before] of substitutions) { assert.ok(source.includes(after)); source = source.replace(after, before); }
    assert.equal(source, diskRead(snapshot + file).replace(/\r\n/g, '\n'), 'Appearance v5 palette and implementation changed');
    return source;
  }
  if (file === 'components/HeritageDecor.tsx') {
    const source = diskRead(file).replace(/\r\n/g, '\n').replace("import { AppearancePicker } from '@/components/macaron/AppearancePicker';\n", '').replace('export function LegacyAppearanceToggle()', 'export function AppearanceToggle()').replace('\nexport function AppearanceToggle() { return <AppearancePicker />; }\n', '');
    assert.equal(source, diskRead(snapshot + file).replace(/\r\n/g, '\n'), 'Fifth-round decor changed outside appearance picker');
    return source;
  }
  return route ? diskRead(snapshot + file) : diskRead(file);
};
const round5 = JSON.parse(rawRead('scripts/round5-presentation-inverses.json'));
const restored = new Map();
for (const file of new Set(round5.changes.map(c => c.file))) {
  let source = rawRead(file).replace(/\r\n/g, '\n');
  for (const change of round5.changes.filter(c => c.file === file).reverse()) {
    assert.equal(source.split(change.after).length - 1, 1, `${file}: exact fifth-round presentation inverse mismatch`);
    source = source.replace(change.after, change.before);
  }
  const expected = rawRead(round5.backup + file).replace(/\r\n/g, '\n');
  assert.equal(source, expected, `${file}: changes outside recorded presentation edits`);
  // Restore the original unused import required by the git/lint baseline.
  if (file === 'app/(tabs)/achievements.tsx') source = source.replace('import React, { useCallback, useState }', 'import React, { useCallback, useEffect, useState }');
  restored.set(file, source);
}
const read = file => restored.get(file) ?? rawRead(file);
// New account sheets and modal retain all original style initializers, too.
for (const file of ['app/bind-email.tsx', 'app/bind-phone.tsx', 'app/bind-wechat.tsx', 'app/edit-nickname.tsx']) {
  assert.equal(declaration(rawRead(round5.backup + file), 's'), declaration(rawRead(file), 'legacyStyles'), `${file}: classic stylesheet changed`);
}
console.log(`PASS: ${restored.size} fifth-round files exactly reversible to backup; four additional classic sheets identical.`);
const old = file => execFileSync('git', ['show', `${baseline}:${file}`], { encoding: 'utf8' });
function normalize(text) { return text.replace(/\r\n/g, '\n').trim(); }
function declaration(source, name) {
  const ast = ts.createSourceFile('page.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let result;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) result = node.initializer.getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(result, `Missing declaration: ${name}`);
  return normalize(result);
}
const pages = [
  ['app/(tabs)/index.tsx', 's', 'legacyHomeStyles'],
  ['app/(tabs)/index.tsx', 'statStyles', 'legacyStatStyles'],
  ['app/(tabs)/index.tsx', 'menuStyles', 'legacyMenuStyles'],
  ...['app/search.tsx', 'app/word-detail.tsx', 'app/practice.tsx', 'app/(tabs)/vocabulary.tsx', 'app/(tabs)/ai-conversation.tsx'].map(f => [f, 'styles', 'legacyStyles']),
  ...['app/settings-detail.tsx', 'app/(tabs)/settings.tsx'].map(f => [f, 's', 'legacyStyles']),
  ['app/(tabs)/settings.tsx', 'sliderStyles', 'legacySliderStyles'],
  ...['app/login.tsx', 'app/register.tsx', 'app/(tabs)/achievements.tsx'].map(f => [f, 's', 'legacyStyles']),
  ...['app/camera.tsx', 'app/oral-history.tsx', 'app/oral-history-detail.tsx', 'app/(tabs)/evaluation-summary.tsx'].map(f => [f, 'styles', 'legacyStyles']),
];
for (const [file, before, after] of pages) {
  assert.equal(declaration(old(file), before), declaration(read(file), after), `${file}: legacy styles must remain exact`);
}
assert.equal(declaration(old('app/word-detail.tsx'), 'WordBlocks'), declaration(read('app/word-detail.tsx'), 'WordBlocks'), 'WordBlocks including left alignment and per-word underline must remain exact');
const changed = execFileSync('git', ['diff', '--name-only', baseline], { encoding: 'utf8' }).trim().split(/\r?\n/);
assert.ok(!changed.some(f => /^(utils|cloudflare|supabase)\//.test(f)), 'Protected speech/proxy/database code changed');
assert.ok(!changed.some(f => /^services\//.test(f) && !['services/AppearanceContext.tsx', 'services/vocabularyService.ts'].includes(f)), 'Existing business services changed');
// New static illustration feature may add only non-blocking work after successful saves.
const vocabularySource = diskRead('services/vocabularyService.ts').replace(/\r\n/g, '\n');
assert.equal(vocabularySource.split("import { wordIllustrations } from './wordIllustrationService';\n").length - 1, 1);
assert.equal(vocabularySource.split('  wordIllustrations.warm({ word, translation });\n').length - 1, 2);
assert.equal(vocabularySource.replace("import { wordIllustrations } from './wordIllustrationService';\n", '').replaceAll('  wordIllustrations.warm({ word, translation });\n', ''), old('services/vocabularyService.ts').replace(/\r\n/g, '\n'), 'Vocabulary changed beyond post-save illustration warming');
// Inverse only the exact third-round JSX literal foreground wrapper. The classic
// branch must be the original literal; arbitrary expressions cannot be stripped.
function stripForegrounds(text) {
  return text.replace(/^          \{isHeritage && <View pointerEvents="none" accessible=\{false\} style=\{\{ position: 'absolute', top: -16, left: '12%', width: '76%', height: 48, borderRadius: 40, backgroundColor: H.option \}\} \/>\}\r?\n/gm, '')
    .replace(/^import \{ LearningIllustration \} from '@\/components\/HeritageDecor';\r?\n/gm, '')
    .replace(/\{isHeritage \? <LearningIllustration size=\{140\} kind="fox" \/> : <AppLogo size=\{80\} \/>\}/g, '<AppLogo size={80} />')
    .replace(/color=\{isHeritage \? H.ink : ANCHOR\}/g, 'color={ANCHOR}')
    .replace(/style=\{isHeritage \? "dark" : "light"\}/g, 'style="light"')
    .replace(/color=\{isHeritage \? H.onAction : '#FFFFFF'\}/g, "color={appearanceColor('#FFFFFF', isHeritage)}")
    .replace(/color=\{isHeritage \? H.onAction : '#fff'\}/g, "color={appearanceColor('#fff', isHeritage)}")
    .replace(/(color|placeholderTextColor)=\{appearanceColor\('((?:#|rgba)[^']+)', isHeritage\)\}/g, '$1="$2"')
    .replace(/^  const \{ isHeritage \} = useAppearance\(\);\r?\n/gm, '');
}
const practice = stripForegrounds(read('app/practice.tsx'));
const withoutPresentation = practice.replace(/^import .*AppearanceContext.*\r?\n/m, '').replace(/^import .*HeritageDecor.*\r?\n/m, '').replace(/^  const styles = useAppearanceStyles.*\r?\n/m, '').replace(/^      <HeritageBackdrop \/>\r?\n/gm, '').replace('const legacyStyles =', 'const styles =').replace(/\nconst heritageOverrides = [\s\S]*$/, '');
assert.equal(normalize(withoutPresentation), normalize(old('app/practice.tsx')), 'Practice changes must be presentation-only');
// Exact, single-use presentation inverses for achievements. Every original false
// branch and the entire restored page are still compared with the git baseline.
function stripAchievementPresentation(text) {
  const replacements = [
    ["isHeritage ? { backgroundColor: badge.unlocked ? H.surface : H.option, borderColor: H.paperOutline, opacity: 1 } : {", '{'],
    ["isHeritage ? (badge.unlocked ? H.olive : H.muted) : (badge.unlocked ? badge.color : '#666')", "badge.unlocked ? badge.color : '#666'"],
    ["isHeritage ? H.ink : (badge.unlocked ? '#FFFFFF' : '#888')", "badge.unlocked ? '#FFFFFF' : '#888'"],
    ['isHeritage ? H.olive : badge.color', 'badge.color'],
    ["isHeritage ? { backgroundColor: selectedBadge.unlocked ? H.practice : H.raised, borderColor: H.paperOutline } : {", '{'],
    ["isHeritage ? (selectedBadge.unlocked ? H.ink : H.muted) : (selectedBadge.unlocked ? selectedBadge.color : '#666')", "selectedBadge.unlocked ? selectedBadge.color : '#666'"],
    ['isHeritage ? { backgroundColor: selectedBadge.unlocked ? H.successContainer : H.raised } : {', '{'],
    ["isHeritage ? (selectedBadge.unlocked ? H.success : H.muted) : (selectedBadge.unlocked ? '#34C759' : '#999')", "selectedBadge.unlocked ? '#34C759' : '#999'"],
    ['isHeritage ? H.olive : selectedBadge.color', 'selectedBadge.color'],
    [`      {isHeritage && (
        <View style={[warmStyles.badgeStatus, { backgroundColor: badge.unlocked ? H.successContainer : H.raised }]}>
          <Feather name={badge.unlocked ? 'check-circle' : 'lock'} size={10} color={badge.unlocked ? H.success : H.muted} />
          <Text style={[warmStyles.badgeStatusText, { color: badge.unlocked ? H.success : H.muted }]}>{badge.unlocked ? '已解锁' : '待解锁'}</Text>
        </View>
      )}
`, ''],
    [`                {isHeritage && (
                  <TouchableOpacity style={warmStyles.closeButton} activeOpacity={0.7} onPress={() => setSelectedBadge(null)} accessibilityRole="button" accessibilityLabel="关闭成就详情">
                    <Text style={warmStyles.closeButtonText}>知道了</Text>
                  </TouchableOpacity>
                )}
`, ''],
  ];
  text = text.replace(/\r\n/g, '\n');
  for (const [addition, original] of replacements) {
    assert.equal(text.split(addition).length - 1, 1, 'Achievement presentation inverse must match exactly once: ' + addition);
    text = text.replace(addition, original);
  }
  return text;
}
for (const [file, sheet] of pages.slice(11)) {
  let stripped = stripForegrounds(file === 'app/(tabs)/achievements.tsx' ? stripAchievementPresentation(read(file)) : read(file))
    .replace(/^import .*AppearanceContext.*\r?\n/m, '')
    .replace(/^  const (s|styles) = useAppearanceStyles.*\r?\n/gm, '')
    .replace('const legacyStyles =', `const ${sheet} =`)
    .replace(/\nconst heritageOverrides = [\s\S]*$/, '');
  if (file === 'app/oral-history-detail.tsx') {
    assert.equal(stripped.split('  }, [styles]);').length - 1, 1, 'Exactly one presentation callback dependency');
    stripped = stripped.replace('  }, [styles]);', '  }, []);');
  }
  // The editor formats import indentation on save. Compare complete parsed pages,
  // preserving tokens/comments/logic, rather than weakening to selected functions.
  const print = text => ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(ts.createSourceFile(file, normalize(text), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  assert.equal(print(stripped), print(old(file)), `${file}: only isolated presentation additions allowed`);
}
// New home JSX is isolated from the original profile/menu branch. Check the
// entire pre-render data/hook region against the actual third-round backup.
const homeFile = 'app/(tabs)/index.tsx';
const round3 = read('.local-ui-backups/round3-before-warm-learning-1796217232922/' + homeFile);
const home = read(homeFile);
const dataRegion = text => text.slice(text.indexOf('export default function HomeScreen()'), text.indexOf('  return (', text.indexOf('export default function HomeScreen()')));
assert.equal(dataRegion(home), dataRegion(round3), 'Home profile/statistics/achievement logic changed');
const classicStart = home.indexOf('        ) : (<>');
const classicEnd = home.indexOf('        </>)}', classicStart);
const classicHome = home.slice(classicStart + '        ) : (<>\n'.length, classicEnd).trim();
const oldHome = round3.slice(round3.indexOf('        {/* ===== 顶部个人资料 ===== */}'), round3.indexOf('      </ScrollView>')).replace(/\s*\{isHeritage && <>[\s\S]*?<\/>\}/, '').trim();
assert.equal(classicHome, oldHome, 'Home classic JSX must stay exact');
// Fourth-round feedback: real profile data in the new branch; explicit contrast
// on black practice actions. Keep the complete classic/business checks above.
const warmHome = home.slice(home.indexOf('        {isHeritage ? ('), classicStart);
assert.ok(warmHome.includes('userId && avatarType > 0 ? (') && warmHome.includes('<UserAvatar userId={userId} avatarType={avatarType} size={56} />'), 'Warm home must render the existing real avatar');
assert.ok(warmHome.includes('style={warmHome.avatarPlaceholder}') && warmHome.includes('你好，{nickname}'), 'Warm home must retain the placeholder and real nickname');
const practiceSource = read('app/practice.tsx');
for (const icon of [
  '<Feather name="mic" size={36} color={isHeritage ? H.onAction : \'#fff\'} />',
  '<Feather name="mic" size={18} color={isHeritage ? H.onAction : \'#fff\'} />',
  '<Feather name="refresh-cw" size={18} color={isHeritage ? H.onAction : \'#fff\'} />',
  '<Feather name="chevron-right" size={20} color={isHeritage ? H.onAction : \'#fff\'} />',
]) assert.ok(practiceSource.includes(icon), 'Black practice action icon must use explicit onAction with original classic white');
console.log(`PASS: ${pages.length} original style sheets identical; WordBlocks identical; home data/hooks and classic JSX exact; practice and 7 additional screens presentation-only; protected services unchanged; warm home real avatar and black practice action foregrounds retained.`);

if (process.argv.includes('--lint-baseline')) {
  const files = [...new Set(pages.map(p => p[0]).concat(['app/_layout.tsx', 'app/(tabs)/_layout.tsx', 'app/bind-email.tsx', 'app/bind-phone.tsx', 'app/bind-wechat.tsx', 'app/edit-nickname.tsx', 'app/modal.tsx', 'components/AchievementUnlockModal.tsx', 'components/detection-overlay.tsx', 'components/star-button.tsx']))];
  const eslint = new (require('eslint').ESLint)();
  const count = messages => messages.reduce((out, m) => { const k = `${m.severity}:${m.ruleId}`; out[k] = (out[k] || 0) + 1; return out; }, {});
  (async () => {
    let total = 0;
    for (const file of files) {
      const before = (await eslint.lintText(old(file), { filePath: file }))[0].messages;
      const after = (await eslint.lintText(read(file), { filePath: file }))[0].messages;
      const actual = (await eslint.lintText(rawRead(file), { filePath: file }))[0].messages;
      assert.deepEqual(count(actual), count(before), `${file}: introduced lint diagnostics`);
      assert.deepEqual(count(after), count(before), `${file}: restored lint baseline changed`);
      total += after.length;
    }
    console.log(`PASS: ${total} lint diagnostics on modified existing pages match baseline by rule/severity.`);
  })().catch(error => { console.error(error); process.exitCode = 1; });
}
