const fs=require('node:fs');
const manifest='scripts/round5-presentation-inverses.json';
const record=JSON.parse(fs.readFileSync(manifest,'utf8'));
function edit(file,before,after){let text=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');before=before.replace(/\r\n/g,'\n');after=after.replace(/\r\n/g,'\n');if(text.split(before).length!==2)throw Error('single match '+file+' '+before.slice(0,80));fs.writeFileSync(file,text.replace(before,after));record.changes.push({file,before,after});fs.writeFileSync(manifest,JSON.stringify(record,null,2)+'\n');}
function transform(file,fn){const before=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');edit(file,before,fn(before));}
// Replace only artwork implementation; keep exported API used by existing pages.
transform('components/HeritageDecor.tsx',s=>{
 s=s.replace("import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';","import { MistyCompanion, MistyWave } from '@/components/MistyArtwork';");
 const start=s.indexOf('  return <View pointerEvents="none"');const end=s.indexOf('\nexport function CelestialSeal',start);
 s=s.slice(0,start)+'  return <MistyCompanion size={size} kind={kind} />;\n}'+s.slice(end);
 s=s.replace('export function HeritageBackdrop() { return null; }',`export function HeritageBackdrop() {
  const { isHeritage } = useAppearance();
  if (!isHeritage) return null;
  return <View pointerEvents="none" accessible={false} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 84, opacity: 0.35 }}><MistyWave color={H.illustrationBlue} /></View>;
}`);
 s=s.replaceAll('暖趣学习','雾蓝探索');
 s=s.replace('style={decor.switch}>',"style={[decor.switch, !isHeritage && { backgroundColor: '#171715', borderBottomWidth: 0, borderTopWidth: 0 }]}>");
 s=s.replace("backgroundColor: H.ink }, switchText", "backgroundColor: H.action, borderTopWidth: 2, borderTopColor: H.actionHighlight, borderBottomWidth: 4, borderBottomColor: H.actionEdge }, switchText");
 return s;
});
transform('app/(tabs)/_layout.tsx',s=>{
 s="import { MistyWave } from '@/components/MistyArtwork';\n"+s;
 s=s.replace('        headerShown: false,','        headerShown: false,\n        tabBarBackground: isHeritage ? () => <View pointerEvents="none" style={{ position: \'absolute\', top: -20, left: 0, right: 0, bottom: 0 }}><MistyWave /><View style={{ flex: 1, backgroundColor: H.navigation }} /></View> : undefined,');
 s=s.replace('backgroundColor: bgColor,','backgroundColor: isHeritage ? \'transparent\' : bgColor,\n          borderTopLeftRadius: isHeritage ? 28 : 0,\n          borderTopRightRadius: isHeritage ? 28 : 0,');
 const start=s.indexOf(' return <View style={{ backgroundColor: focused');
 const end=s.indexOf('\n}',start);
 s=s.slice(0,start)+` const play = icon === 'mic';
 return <View style={{ backgroundColor: play ? H.action : H.navigation, borderRadius: 99, paddingHorizontal: 7, height: play ? 58 : 46, marginTop: play ? -19 : 0, minWidth: play ? 58 : 44, alignItems: 'center', justifyContent: 'center', gap: 2, borderTopWidth: play ? 2 : 0, borderTopColor: H.actionHighlight, borderBottomWidth: play ? 5 : 0, borderBottomColor: H.actionEdge }}><Feather name={play ? 'play' : icon} size={play ? 25 : 21} color={focused && !play ? H.gold : H.paper} /><Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '800', color: focused && !play ? H.gold : H.paper }}>{label}</Text></View>;`+s.slice(end);
 return s;
});
transform('app/(tabs)/index.tsx',s=>{
 // New branch only; never touch original classic branch or pre-render hooks.
 const start=s.indexOf('        {isHeritage ? (');const end=s.indexOf('        ) : (<>',start);
 let branch=s.slice(start,end).replace('<LearningIllustration size={144} />','<LearningIllustration size={118} kind="fox" />').replace('size={112}','size={96}');
 branch=branch.replace('</View>\n          </View>','</View>\n            <TouchableOpacity accessibilityRole="button" style={warmHome.link} onPress={() => Alert.alert(\'关于\', \'LensGo\\n版本 1.0.0\\n用 AI 让英语学习更有趣\')}><Text style={warmHome.linkText}>关于 Lens Go</Text></TouchableOpacity>\n          </View>');
 s=s.slice(0,start)+branch+s.slice(end);
 s=s.replace("isHeritage ? '#D4C3A7'",'isHeritage ? H.line');
 const stylesStart=s.indexOf('const warmHome =');
 if(stylesStart>=0){const head=s.slice(0,stylesStart);let tail=s.slice(stylesStart);tail=tail.replace('backgroundColor: H.olive','backgroundColor: H.surface').replaceAll('color: H.onOlive','color: H.paper').replace('backgroundColor: H.option','backgroundColor: H.action').replace('continueText: {','continueText: {').replace(/(continueText: \{[^}]*color:) H.ink/,'$1 H.onAction');tail=tail.replace("hero: {", "hero: { flexWrap: 'wrap',").replace("course: {", "course: { flexWrap: 'wrap',");s=head+tail;}
 return s;
});
transform('app/modal.tsx',s=>{
 s="import { HERITAGE as H, useAppearance } from '@/services/AppearanceContext';\nimport { LearningIllustration } from '@/components/HeritageDecor';\nimport { View, Text } from 'react-native';\n"+s;
 s=s.replace('export default function ModalScreen() {','export default function ModalScreen() {\n  const { isHeritage } = useAppearance();\n  if (isHeritage) return <View style={[styles.container, { backgroundColor: H.background }]}><LearningIllustration size={156} kind="plant" /><Text style={{ fontSize: 30, fontWeight: \'900\', color: H.gold, marginTop: 20 }}>继续你的探索</Text><Text style={{ color: H.muted, marginVertical: 18 }}>回到首页，发现更多学习入口</Text><Link href="/" dismissTo style={{ backgroundColor: H.action, borderRadius: 28, padding: 18, borderTopWidth: 2, borderTopColor: H.actionHighlight, borderBottomWidth: 5, borderBottomColor: H.actionEdge }}><Text style={{ color: H.onAction, fontWeight: \'800\' }}>返回首页</Text></Link></View>;');
 return s;
});
console.log('Artwork, wave navigation, home and modal connected; '+record.changes.length+' exact inverses.');
