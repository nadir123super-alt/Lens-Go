const fs=require('node:fs');const path='scripts/round5-presentation-inverses.json';const manifest=JSON.parse(fs.readFileSync(path,'utf8'));
function change(file,fn){const before=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),after=fn(before);if(before===after)throw Error('No change '+file);fs.writeFileSync(file,after);manifest.changes.push({file,before,after});fs.writeFileSync(path,JSON.stringify(manifest,null,2)+'\n');}
change('components/AchievementUnlockModal.tsx',s=>"import { HERITAGE as H, useAppearance, useAppearanceStyles } from '@/services/AppearanceContext';\n"+s.replace('  const [badge, setBadge]', '  const { isHeritage } = useAppearance();\n  const s = useAppearanceStyles(legacyStyles, { modalContent: { backgroundColor: H.surface, padding: 24 }, iconWrapper: { backgroundColor: H.background }, closeBtnText: { color: H.onAction } });\n  const [badge, setBadge]').replace("outputRange: ['#666666', badge.color]","outputRange: isHeritage ? [H.muted, H.gold] : ['#666666', badge.color]").replace('color: badge.color,','color: isHeritage ? H.gold : badge.color,').replace('{ backgroundColor: badge.color }','{ backgroundColor: isHeritage ? H.action : badge.color }').replace('const s = StyleSheet.create({','const legacyStyles = StyleSheet.create({'));
change('components/detection-overlay.tsx',s=>"import { HERITAGE as H, useAppearance, useAppearanceStyles } from '@/services/AppearanceContext';\n"+s.replace("  const dotSize =", "  const { isHeritage } = useAppearance();\n  const styles = useAppearanceStyles(legacyStyles);\n  const dotSize =").replace('const dotBgColor = isSelected ? YELLOW_LEARN : ANCHOR_COLOR;', 'const dotBgColor = isHeritage ? (isSelected ? H.gold : H.actionHighlight) : (isSelected ? YELLOW_LEARN : ANCHOR_COLOR);').replace('const styles = StyleSheet.create({','const legacyStyles = StyleSheet.create({'));
change('components/star-button.tsx',s=>{
 s="import { HERITAGE as H, useAppearance } from '@/services/AppearanceContext';\n"+s;
 const anchor=s.indexOf('  const ',s.indexOf('export default function'));
 if(anchor<0)throw Error('star anchor');s=s.slice(0,anchor)+'  const { isHeritage } = useAppearance();\n'+s.slice(anchor);
 return s.replace("isFav ? '#FF6B6B' : '#ccc'","isHeritage ? (isFav ? H.gold : H.paper) : (isFav ? '#FF6B6B' : '#ccc')");
});
change('app/_layout.tsx',s=>{
 s="import { HERITAGE as H, useAppearance } from '@/services/AppearanceContext';\n"+s;
 s=s.replace('function RootLayoutInner() {','function RootLayoutInner() {\n  const { isHeritage } = useAppearance();');
 s=s.replace("options={{ presentation: 'modal', title: 'Modal' }}", "options={isHeritage ? { presentation: 'modal', title: '学习小站', headerStyle: { backgroundColor: H.background }, headerTintColor: H.gold } : { presentation: 'modal', title: 'Modal' }}");
 return s;
});
change('app/(tabs)/index.tsx',s=>s.replace('backgroundColor: H.ink, alignItems:', 'backgroundColor: H.action, alignItems:').replace('backgroundColor: H.action, marginTop: 18','backgroundColor: H.action, borderTopWidth: 2, borderTopColor: H.actionHighlight, borderBottomWidth: 5, borderBottomColor: H.actionEdge, marginTop: 18'));
// POS labels are presentation only; preserve the whole WordBlocks declaration.
change('app/word-detail.tsx',s=>{
 const posStart=s.indexOf('function PosBadge');const posEnd=s.indexOf('\n}',posStart);
 let pos=s.slice(posStart,posEnd);if(!pos.includes('useAppearance()'))pos=pos.replace('{\n','{\n  const { isHeritage } = useAppearance();\n');
 pos=pos.replace('backgroundColor: bg, borderColor: color','backgroundColor: isHeritage ? H.surface : bg, borderColor: isHeritage ? H.line : color').replace('styles.posBadgeText, { color }','styles.posBadgeText, { color: isHeritage ? H.gold : color }');
 return s.slice(0,posStart)+pos+s.slice(posEnd);
});
console.log('Shared modal, detection, favorite, POS and modal header adapted.');
