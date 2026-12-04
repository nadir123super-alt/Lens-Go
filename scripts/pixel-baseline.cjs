// Independent deterministic v7 presentation adapter. No runtime business substitutions.
const baseline = 'ed25e75052bab7b129644239611fe1e434e24b18';
const sunlit = require('../design/pixel-v7/theme-sunlit.json').ui;
const { pages, shared } = require('./macaron-baseline.cjs');
const target = file => 'components/pixel/screens/' + file.replace(/^(app|components)\//, '').replace('(tabs)/', 'tabs-');
function adapt(source, file) {
  let text = source.replace(/\r\n/g, '\n');
  const moved = [];
  text = text.replace(/import \{([^}]+)\} from 'react-native';/g, (all, names) => {
    const keep = names.split(',').map(n => n.trim()).filter(Boolean).filter(n => {
      if (['Animated', 'StyleSheet', 'View', 'Text', 'TextInput', 'TouchableOpacity', 'ScrollView', 'ActivityIndicator'].includes(n)) { moved.push(n === 'StyleSheet' ? (file === 'app/camera.tsx' ? 'CameraStyleSheet' : 'PixelStyleSheet') + ' as StyleSheet' : n); return false; }
      return true;
    });
    return keep.length ? `import { ${keep.join(', ')} } from 'react-native';` : '';
  });
  text = text.replace(/import \{([^}]+)\} from '@expo\/vector-icons';/g, (all, names) => {
    const keep = names.split(',').map(n => n.trim()).filter(Boolean).filter(n => {
      if (['Feather', 'Ionicons'].includes(n)) { moved.push(n); return false; }
      return true;
    });
    return keep.length ? `import { ${keep.join(', ')} } from '@expo/vector-icons';` : '';
  });
  text = `// V7 baseline: ${baseline}:${file}. Generated only by pixel-baseline.cjs.\nimport { ${moved.join(', ')} } from '@/components/pixel/PixelPrimitives';\n` + text;
  text = text.replace(/(['"])(?:\.\.\/)+(services|components|hooks|constants|utils)\//g, '$1@/$2/');
  text = text.replace(/<StatusBar style="light"/g, '<StatusBar style="dark"').replace(/barStyle="light-content"/g, 'barStyle="dark-content"');
  for (const component of shared) text = text.replaceAll(`@/${component.replace(/\.tsx$/, '')}`, `@/${target(component).replace(/\.tsx$/, '')}`);
  if (/Animated\.(Value|AnimatedInterpolation|CompositeAnimation)(?=[<;, )])/.test(text)) text = "import { Animated as NativeAnimated } from 'react-native';\n" + text.replace(/Animated\.(Value|AnimatedInterpolation|CompositeAnimation)(?=[<;, )])/g, 'NativeAnimated.$1');
  for (const n of ['TextInput', 'ScrollView']) if (text.includes(`useRef<${n}>`)) text = `import { ${n}Handle } from '@/components/pixel/PixelPrimitives';\n` + text.replaceAll(`useRef<${n}>`, `useRef<${n}Handle>`);
  if (file === 'app/modal.tsx') text = text.replace(/from '@\/components\/themed-(text|view)'/g, "from '@/components/pixel/PixelPrimitives'");
  if (['app/login.tsx', 'app/register.tsx'].includes(file)) text = text.replace(/import AppLogo from '[^']+';/, "import { PixelLogo as AppLogo } from '@/components/pixel/PixelArtwork';");
  if (file === 'app/login.tsx' || file === 'app/(tabs)/settings.tsx') {
    text = "import { AppearancePicker } from '@/components/pixel/PixelAppearancePicker';\n" + text;
    text = file.includes('login') ? text.replace('<StatusBar style="dark" />', '<StatusBar style="dark" />\n      <AppearancePicker />') : text.replace('<ScrollView', '<ScrollView');
    if (file.includes('settings')) text = text.replace('</ScrollView>', '<AppearancePicker /></ScrollView>');
  }
  if (file === 'app/(tabs)/index.tsx') {
    text = "import { Cottage, PixelTools } from '@/components/pixel/PixelArtwork';\nimport { PIXEL } from '@/components/pixel/PixelTheme';\nimport { AppearancePicker } from '@/components/pixel/PixelAppearancePicker';\n" + text;
    text = text.replace('<View style={statStyles.card}>', "<View style={[statStyles.card, { backgroundColor: icon === 'book' ? PIXEL.leaf : icon === 'calendar' ? PIXEL.sky : PIXEL.gold }] }>");
    text = text.replace('        {/* ===== 统计卡片 ===== */}', '        <Cottage onCamera={() => router.push(\'/(tabs)/camera\')} />\n        {/* ===== 统计卡片 ===== */}');
    text = text.replace('        {/* ===== 工具列表 ===== */}', '        <PixelTools />\n        {/* ===== 工具列表 ===== */}');
    text = text.replace('      </ScrollView>', '        <AppearancePicker />\n      </ScrollView>');
    const profileText = '          <Text style={s.userName}>{nickname}</Text>\n          <Text style={s.userBio}>每天坚持学习 5 分钟</Text>';
    if (text.split(profileText).length !== 2) throw new Error('Home profile text must match exactly once');
    text = text.replace(profileText, '          <View style={{ flex: 1, minWidth: 0, alignItems: \'flex-start\' }}>\n            <Text style={s.userName}>{nickname}</Text>\n            <Text style={s.userBio}>每天坚持学习 5 分钟</Text>\n          </View>');
    text = text.replace('size={88}', 'size={48}').replace('insets.top + 20', 'insets.top + 12').replace('insets.bottom + 100', 'insets.bottom + 24');
    const statStart = text.indexOf('const statStyles = StyleSheet.create({');
    const statEnd = text.indexOf('\n});', statStart) + 4;
    if (statStart < 0 || statEnd < statStart) throw new Error('Home statistics style block missing');
    const statBlock = text.slice(statStart, statEnd).replace('paddingVertical: 18, paddingHorizontal: 8,', 'paddingVertical: 10, paddingHorizontal: 10,').replace('width: 44, height: 44, borderRadius: 22,', 'width: 32, height: 32, borderRadius: 0,').replace('marginBottom: 8,', 'marginBottom: 4,').replace('fontSize: 12,', 'fontSize: 14,');
    text = text.slice(0, statStart) + statBlock + text.slice(statEnd);
    text = text.replace('name={icon} size={22}', 'name={icon} size={32}');
  }
  if (['app/login.tsx', 'app/register.tsx'].includes(file)) text = text.replace('style={[s.container, { paddingTop: insets.top }]}', "style={[s.container, { paddingTop: insets.top, maxWidth: 480, width: '100%', alignSelf: 'center' }]}");
  if (file === 'app/(tabs)/_layout.tsx') {
    text = text.replace('    <Tabs', `    <View style={{ flex: 1, maxWidth: 480, width: '100%', alignSelf: 'center', backgroundColor: '${sunlit.background}' }}><Tabs`).replace('</Tabs>', '</Tabs></View>');
    if (!moved.includes('View')) text = "import { View } from '@/components/pixel/PixelPrimitives';\n" + text;
    text = text.replace("const ACTIVE_COLOR = '#FF6B6B';", `const ACTIVE_COLOR = '${sunlit.primaryInk}';`).replace("const inactiveColor = 'rgba(255,255,255,0.4)';", `const inactiveColor = '${sunlit.muted}';`).replace("const bgColor = '#1a1a1a';", `const bgColor = '${sunlit.surface}';`).replace("const borderColor = '#333';", `const borderColor = '${sunlit.outline}';`);
    text = text.replace('tabBarShowLabel: false', `tabBarShowLabel: true,\n        tabBarLabelStyle: { fontSize: 14 },\n        tabBarActiveBackgroundColor: '${sunlit.selected}',\n        tabBarItemStyle: { minHeight: 44, marginHorizontal: 2, borderRadius: 0 }`);
    text = text.replace('TABBAR_HEIGHT + insets.bottom', '73 + Math.max(insets.bottom, 16)').replace('insets.bottom + 4', 'Math.max(insets.bottom, 16)');
    for (const [name, icon] of [['HomeIcon', 'home'], ['CameraIcon', 'camera'], ['PracticeIcon', 'mic'], ['AIIcon', 'message-circle'], ['SearchIcon', 'search'], ['VocabularyIcon', 'book-open']]) {
      text = text.replace(new RegExp(`import ${name} from '[^']+';\\n`), '');
      text = text.replace(new RegExp(`<${name} color=\\{color\\} size=\\{focused \\? \\d+ : \\d+\\} focused=\\{focused\\} />`, 'g'), `<Feather name="${icon}" color={color} size={32} />`);
    }
    for (const [name, title] of [['camera','拍照'],['practice','跟读'],['search','查词'],['vocabulary','生词本']]) text = text.replace(`name="${name}"\n        options={{`, `name="${name}"\n        options={{ title: '${title}',`);
    text = text.replace("tabBarLabel: 'AI 通话'", "tabBarLabel: 'AI 通话'");
  }
  if (file === 'app/(tabs)/achievements.tsx') {
    // Lock state dims only the medal artwork, never the card/text/progress.
    text = text.replace('          opacity: badge.unlocked ? 1 : 0.5,', '          opacity: 1,');
    text = text.replace('      <Feather\n        name={badge.icon as any}', '      <View style={{ opacity: badge.unlocked ? 1 : 0.55 }}><Feather\n        name={badge.icon as any}');
    text = text.replace("color={badge.unlocked ? badge.color : '#666'}\n      />", "color={badge.unlocked ? badge.color : '#666'}\n      /></View>");
    text = text.replace("{ color: badge.unlocked ? '#FFFFFF' : '#888' }", "{ color: '#283F3A' }");
    text = text.replace('      {/* 量化进度条（未解锁时显示） */}', '      {!badge.unlocked && <Text style={{ color: \'#283F3A\', fontSize: 14 }}>未解锁</Text>}\n      {/* 量化进度条（未解锁时显示） */}');
    text = text.replace('                    s.modalIconWrap,', '                    s.modalIconWrap,\n                    { opacity: selectedBadge.unlocked ? 1 : 0.55 },');
    text = text.replace("{ color: selectedBadge.unlocked ? '#34C759' : '#999' }", "{ color: '#283F3A' }");
  }
  if (file === 'app/practice.tsx') text = text.replace('<View style={styles.waveformInner}>', '<View style={styles.waveformInner}><Feather name="square" size={32} color="#FFFEF8" />');
  if (file === 'app/(tabs)/ai-conversation.tsx') text = text.replace('<Feather name="mic" size={40}', '<Feather name="mic" size={64}');
  if (file === 'app/word-detail.tsx') {
    text = "import { WordDetailHero } from '@/components/pixel/WordDetailHero';\n" + text;
    const start = text.indexOf('          {/* 单词 + 发音按钮（水平排列） */}');
    const end = text.indexOf('          {/* 中文释义 - 按词性分段显示 */}', start);
    if (start < 0 || end < start) throw new Error('Word detail header anchors missing');
    text = text.slice(0, start) + '          <WordDetailHero word={word} translation={translation} definition={definition} phonetic={phonetic} onSpeak={() => handleSpeak(word)} />\n\n' + text.slice(end);
    text = text.replace("coreSection: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 11 }", "coreSection: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 11, maxWidth: 480, width: '100%', alignSelf: 'center' }");
    text = text.replace('scrollContent: { paddingBottom: 60 }', "scrollContent: { paddingBottom: 60, maxWidth: 480, width: '100%', alignSelf: 'center' }");
  }
  if (file === 'app/camera.tsx') {
    for (const condition of ['!permission', '!permission.granted']) text = text.replace(`if (${condition}) {\n    return (\n      <View style={styles.container}>`, `if (${condition}) {\n    return (\n      <View style={[styles.container, { backgroundColor: '${sunlit.background}' }]}>`);
    text = text.replace('<Text style={styles.permissionIcon}>📷</Text>', '<Feather name="camera" size={64} color="#27685F" />');
    text = text.replace('<DetailCard\n              label={selectedObject.l}', '<DetailCard\n              inline\n              label={selectedObject.l}');
    text = text.replace('function DetailCard({\n  label,', 'function DetailCard({\n  inline = false,\n  label,');
    text = text.replace('  label: string;\n  translation: string;\n  phrases:', '  inline?: boolean;\n  label: string;\n  translation: string;\n  phrases:');
    text = text.replace('<View style={styles.detailCard}>', '<View style={[styles.detailCard, inline && { position: \'relative\', bottom: 0, left: 0, right: 0, flex: 1, maxHeight: undefined, margin: 16 }]}>' );
    text = text.replace('<View style={styles.detailCardContent}>', '<View style={[styles.detailCardContent, inline && { flex: 1, maxHeight: undefined }]}>' );
    text = text.replace("previewImageArea: { flex: 1, position: 'relative' }", "previewImageArea: { height: 176, flexShrink: 0, position: 'relative' }");
    text = text.replace('Targeting...', '正在查找例句…');
  }
  text = text.replaceAll('>🎉 ', '>').replaceAll('>📖 ', '>');
  text = text.replaceAll('StyleSheet.create(', `StyleSheet.forPage('${file}').create(`);
  return text;
}
module.exports = { baseline, pages, shared, target, adapt };
if (require.main === module) {
  const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
  for (const f of [...pages, ...shared]) { const dest = target(f); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, adapt(execFileSync('git', ['show', `${baseline}:${f}`], { encoding: 'utf8' }), f)); }
}
