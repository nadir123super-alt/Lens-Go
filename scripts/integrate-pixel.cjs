// One-time surgical integration; refuses unexpected source boundaries.
const fs = require('node:fs');
const routes = require('./macaron-routes.json');
function edit(file, before, after) { let s = fs.readFileSync(file, 'utf8'); if (!s.includes(before)) throw Error('Unexpected source: ' + file); fs.writeFileSync(file, s.replace(before, after)); }
for (const r of routes) {
  const importLine = `import MacaronScreen from '@/${r.target.replace(/\.tsx$/, '')}';\n`;
  edit(r.file, importLine, importLine + `import PixelScreen from '@/${r.target.replace('macaron/', 'pixel/').replace(/\.tsx$/, '')}';\n`);
  edit(r.file, `withMacaronScreen(${r.name}, MacaronScreen${r.file === 'app/login.tsx' ? ', true' : ''})`, `withMacaronScreen(${r.name}, MacaronScreen, ${r.file === 'app/login.tsx'}, PixelScreen)`);
}
edit('services/AppearanceContext.tsx', "'heritage' | 'classic' | 'macaron'", "'heritage' | 'classic' | 'macaron' | 'pixel'");
edit('services/AppearanceContext.tsx', "value === 'macaron'", "value === 'macaron' || value === 'pixel'");
edit('components/macaron/AppearanceRoute.tsx', 'showLegacyPicker = false)', 'showLegacyPicker = false, PixelScreen?: React.ComponentType<P>)');
edit('components/macaron/AppearanceRoute.tsx', "    if (mode === 'macaron')", "    if (mode === 'pixel' && PixelScreen) return <PixelScreen {...props} />;\n    if (mode === 'macaron')");
edit('components/macaron/AppearancePicker.tsx', "const light = mode === 'macaron';", "const light = mode === 'macaron' || mode === 'pixel';\n  const pixel = mode === 'pixel';");
edit('components/macaron/AppearancePicker.tsx', "([['macaron'", "([['pixel', '第七版 · 拾词小屋'], ['macaron'");
edit('components/macaron/AppearancePicker.tsx', "borderRadius: 24, backgroundColor: light ? '#FFFFFF'", "borderRadius: pixel ? 4 : 24, backgroundColor: pixel ? '#FFFCF3' : light ? '#FFFFFF'");
edit('components/macaron/AppearancePicker.tsx', "mode === value ? '#7050AE'", "mode === value ? (pixel ? '#526C46' : '#7050AE')");
// Existing choices keep their exact presentation; only pixel gets readable 14px and square controls.
edit('components/macaron/AppearancePicker.tsx', 'borderRadius: 18, paddingHorizontal', 'borderRadius: pixel ? 2 : 18, minHeight: 44, paddingHorizontal');
edit('components/macaron/AppearancePicker.tsx', 'fontSize: 12, fontWeight', 'fontSize: pixel ? 14 : 12, fontWeight');
// Extend old regression by reversing only the explicit v7 routing / preference additions.
edit('scripts/verify-ui-theme.cjs', "const actual = diskRead(route.file).replace(/\\r\\n/g, '\\n');", "const actual = stripPixel(diskRead(route.file)).replace(/\\r\\n/g, '\\n');");
edit('scripts/verify-ui-theme.cjs', "let source = diskRead(file).replace(/\\r\\n/g, '\\n');", "let source = stripPixel(diskRead(file)).replace(/\\r\\n/g, '\\n');");
edit('scripts/verify-ui-theme.cjs', "const diskRead = file => fs.readFileSync(file, 'utf8');", "const diskRead = file => fs.readFileSync(file, 'utf8');\nfunction stripPixel(source) { return source.replace(/^import PixelScreen from '[^']+';\\r?\\n/m, '').replace(/withMacaronScreen\\((\\w+), MacaronScreen, (true|false), PixelScreen\\)/, (_, name, show) => `withMacaronScreen(${name}, MacaronScreen${show === 'true' ? ', true' : ''})`).replace(\" | 'pixel'\", '').replace(\" || value === 'pixel'\", ''); }");
