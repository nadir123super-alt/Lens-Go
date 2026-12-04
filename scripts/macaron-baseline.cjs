// Deterministic, presentation-only baseline adapter, also used by strict regression checks.
const baseline = 'ui-baseline-before-art-nouveau-20261202';
const pages = ['app/(tabs)/index.tsx', 'app/(tabs)/achievements.tsx', 'app/(tabs)/ai-conversation.tsx', 'app/(tabs)/vocabulary.tsx', 'app/(tabs)/settings.tsx', 'app/(tabs)/evaluation-summary.tsx', 'app/(tabs)/_layout.tsx', ...['search', 'word-detail', 'practice', 'settings-detail', 'login', 'register', 'camera', 'oral-history', 'oral-history-detail', 'bind-email', 'bind-phone', 'bind-wechat', 'edit-nickname', 'modal'].map(n => `app/${n}.tsx`)];
const shared = ['components/AchievementUnlockModal.tsx', 'components/detection-overlay.tsx', 'components/star-button.tsx'];
const target = file => 'components/macaron/screens/' + file.replace(/^(app|components)\//, '').replace('(tabs)/', 'tabs-');
function adapt(source, file) {
  let text = source.replace(/\r\n/g, '\n');
  const moved = [];
  text = text.replace(/import \{([^}]+)\} from 'react-native';/g, (all, names) => {
    const keep = names.split(',').map(n => n.trim()).filter(Boolean).filter(n => {
      if (['Animated', 'StyleSheet', 'View', 'Text', 'TextInput', 'TouchableOpacity', 'ScrollView', 'ActivityIndicator'].includes(n)) { moved.push(n === 'StyleSheet' ? 'MacaronStyleSheet as StyleSheet' : n); return false; }
      return true;
    });
    return keep.length ? `import { ${keep.join(', ')} } from 'react-native';` : '';
  });
  text = text.replace(/import \{ Feather \} from '@expo\/vector-icons';/, () => { moved.push('Feather'); return ''; });
  text = `// V6 layout source: ${baseline}:${file}. Business statements remain baseline-exact.\nimport { ${moved.join(', ')} } from '@/components/macaron/MacaronPrimitives';\n` + text;
  text = text.replace(/<StatusBar style="light"/g, '<StatusBar style="dark"');
  text = text.replace(/(['"])(?:\.\.\/)+(services|components|hooks|constants|utils)\//g, '$1@/$2/');
  if (file === 'app/(tabs)/index.tsx' || file === 'app/login.tsx') {
    text = "import { AppearanceToggle } from '@/components/HeritageDecor';\n" + text;
    text = file.includes('index') ? text.replace('        {/* ===== 统计卡片 ===== */}', '        <AppearanceToggle />\n\n        {/* ===== 统计卡片 ===== */}') : text.replace('<StatusBar style="dark" />', '<StatusBar style="dark" />\n      <AppearanceToggle />');
  }
  if (file === 'app/(tabs)/_layout.tsx') {
    text = text.replace("const ACTIVE_COLOR = '#FF6B6B';", "const ACTIVE_COLOR = '#7050AE';").replace("const inactiveColor = 'rgba(255,255,255,0.4)';", "const inactiveColor = '#777080';").replace("const bgColor = '#1a1a1a';", "const bgColor = '#FFFFFF';").replace("const borderColor = '#333';", "const borderColor = '#E4DEED';");
    text = text.replace('backgroundColor: bgColor,', "backgroundColor: bgColor,\n          marginHorizontal: 12, marginBottom: 8, borderRadius: 26,\n          shadowColor: '#8B77AF', shadowOpacity: 0.1, shadowRadius: 16,");
    for (const [name, icon] of [['HomeIcon','home'], ['CameraIcon','camera'], ['PracticeIcon','mic'], ['AIIcon','message-circle'], ['SearchIcon','search'], ['VocabularyIcon','book-open']]) {
      text = text.replace(new RegExp(`import ${name} from '[^']+';\\n`), '');
      text = text.replace(new RegExp(`<${name} color=\\{color\\} size=\\{focused \\? \\d+ : \\d+\\} focused=\\{focused\\} />`, 'g'), `<Feather name="${icon}" color={color} size={focused ? 34 : 28} />`);
    }
  }
  for (const component of shared) text = text.replaceAll(`@/${component.replace(/\.tsx$/, '')}`, `@/${target(component).replace(/\.tsx$/, '')}`);
  if (/Animated\.(Value|AnimatedInterpolation|CompositeAnimation)(?=[<;, )])/.test(text)) text = "import { Animated as NativeAnimated } from 'react-native';\n" + text.replace(/Animated\.(Value|AnimatedInterpolation|CompositeAnimation)(?=[<;, )])/g, 'NativeAnimated.$1');
  text = text.replace(/barStyle="light-content"/g, 'barStyle="dark-content"');
  if (text.includes('useRef<TextInput>')) text = "import { TextInputHandle } from '@/components/macaron/MacaronPrimitives';\n" + text.replace(/useRef<TextInput>/g, 'useRef<TextInputHandle>');
  if (text.includes('useRef<ScrollView>')) text = "import { ScrollViewHandle } from '@/components/macaron/MacaronPrimitives';\n" + text.replace(/useRef<ScrollView>/g, 'useRef<ScrollViewHandle>');
  if (file === 'app/modal.tsx') text = text.replace(/from '@\/components\/themed-(text|view)'/g, "from '@/components/macaron/MacaronPrimitives'");
  if (file === 'app/camera.tsx') text = text.replace('MacaronStyleSheet as StyleSheet', 'CameraStyleSheet as StyleSheet');
  if (file === 'app/(tabs)/index.tsx') text = text.replace('name={icon} size={22}', 'name={icon} size={32}').replace('name={icon} size={20}', 'name={icon} size={36}');
  if (file === 'app/login.tsx' || file === 'app/register.tsx') text = text.replace(/import AppLogo from '[^']+';/, "import { ClayLogo as AppLogo } from '@/components/macaron/ClayIcon';");
  if (file === 'app/(tabs)/achievements.tsx') {
    text = "import { ClayBadge } from '@/components/macaron/ClayBadge';\n" + text;
    text = text.replace(/<Feather\s+name=\{badge.icon as any\}\s+size=\{26\}\s+color=\{badge.unlocked \? badge.color : '#666'\}\s*\/>/, '<ClayBadge badge={badge} size={46} />');
    text = text.replace(/<Feather\s+name=\{selectedBadge.icon as any\}\s+size=\{48\}\s+color=\{selectedBadge.unlocked \? selectedBadge.color : '#666'\}\s*\/>/, '<ClayBadge badge={selectedBadge} size={64} />');
    text = text.replace('opacity: badge.unlocked ? 1 : 0.5', 'opacity: 1');
  }
  return text;
}
module.exports = { baseline, pages, shared, target, adapt };
