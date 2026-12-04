// One-time, local presentation edits. Each replacement is recorded for exact inverse regression.
const fs = require('node:fs');
const ts = require('typescript');
const backup = '.local-ui-backups/round5-before-misty-learning-1796219897478/';
const changes = [];
function edit(file, before, after) {
 const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
 before = before.replace(/\r\n/g, '\n');
 after = after.replace(/\r\n/g, '\n');
 if (text.split(before).length !== 2) throw Error('Expected one match: '+file+' '+before.slice(0,100));
 fs.writeFileSync(file, text.replace(before, after));
 changes.push({file,before,after});
}
edit('app/(tabs)/achievements.tsx', "import React, { useCallback, useState } from 'react';", "import React, { useCallback, useEffect, useState } from 'react';");
// Semantic colors: readable text stays on dark slate; lighter blue is decorative only.
const file='services/AppearanceContext.tsx';
const text=fs.readFileSync(file,'utf8').replace(/\r\n/g, '\n');
const start=text.indexOf('  // Round four:');
const end=text.indexOf('\n} as const;',start);
edit(file,text.slice(start,end),`  // Round five: misty exploration. Light blue is reserved for non-text artwork.
  background: '#394D75', navigation: '#425B85', surface: '#425B85', raised: '#465F89',
  practice: '#394D75', option: '#425B85', olive: '#F6DD65', onOlive: '#394D75',
  primary: '#F6DD65', primaryContainer: '#425B85', onPrimary: '#FFFFFF', onAction: '#FFFFFF',
  onSurface: '#FFFFFF', onSurfaceMuted: '#FFF3D9', onPaper: '#FFFFFF', paperMuted: '#FFF3D9',
  secondary: '#FFF3D9', secondaryContainer: '#425B85', onSecondary: '#FFFFFF',
  tertiary: '#F6DD65', tertiaryContainer: '#425B85', onTertiary: '#FFFFFF',
  success: '#F6DD65', successContainer: '#425B85', error: '#FFFFFF', errorContainer: '#854033',
  outline: '#91A8CD', paperOutline: '#425B85',
  ink: '#F6DD65', gold: '#F6DD65', goldLight: '#F6DD65', goldDim: '#FFF3D9', line: '#637FAE',
  paper: '#FFFFFF', muted: '#FFF3D9', rose: '#F6DD65', roseDark: '#425B85',
  blue: '#425B85', blueLight: '#FFF3D9', sage: '#F6DD65', danger: '#FFFFFF',
  action: '#A64B20', actionEdge: '#743411', actionHighlight: '#E89B60',
  illustrationBlue: '#637FAE', illustrationLight: '#A9C9E9',`);
edit(file,'暂用暖趣学习主题','暂用雾蓝探索主题');
edit(file,"'#000': HERITAGE.ink", "'#000': HERITAGE.paper");
edit(file,"'#1a1a1a': HERITAGE.ink, '#000000': HERITAGE.ink", "'#1a1a1a': HERITAGE.background, '#000000': HERITAGE.background");
edit(file,"const action = /^(mainBtn|startButton|searchButton|detailButton|primaryBtn|nextBtn|retryBtn|sendCodeBtn)$/i.test(name);", "const action = /^(mainBtn|startButton|searchButton|detailButton|primaryBtn|nextBtn|retryBtn|sendCodeBtn|submitBtn|codeBtn|recordBtn|reRecordBtn|closeBtn|closeButton|loginBtn|registerBtn|saveBtn)$/i.test(name);");
edit(file,"...(action ? { borderRadius: 99, borderWidth: 0, borderBottomWidth: 0, backgroundColor: HERITAGE.ink } : {}),\n        ...(overrides?.[name as keyof T] ?? {}),", "...(overrides?.[name as keyof T] ?? {}),\n        ...(action ? { borderRadius: 28, borderWidth: 0, borderTopWidth: 2, borderTopColor: HERITAGE.actionHighlight, borderBottomWidth: 5, borderBottomColor: HERITAGE.actionEdge, backgroundColor: HERITAGE.action } : {}),\n        ...(/^(container|safeArea|safeContainer|screen)$/.test(name) ? { backgroundColor: HERITAGE.background } : {}),\n        ...(/^(title|headerTitle|pageTitle)$/.test(name) ? { color: HERITAGE.gold, fontWeight: '900' } : {}),");
// Existing bright status bars need white icons on the new slate canvas, classic unchanged.
for (const f of ['app/login.tsx','app/register.tsx','app/practice.tsx','app/search.tsx','app/word-detail.tsx','app/camera.tsx','app/(tabs)/achievements.tsx','app/(tabs)/ai-conversation.tsx','app/(tabs)/vocabulary.tsx','app/(tabs)/settings.tsx','app/settings-detail.tsx','app/oral-history.tsx','app/oral-history-detail.tsx','app/(tabs)/evaluation-summary.tsx','app/(tabs)/index.tsx']) {
 let source=fs.readFileSync(f,'utf8');
 const literal='style={isHeritage ? "dark" : "light"}';
 if(source.includes(literal)) edit(f,source,source.split(literal).join('style={isHeritage ? "light" : "light"}'));
}
// Previously omitted account screens: unchanged handlers, timers, validation and legacy sheets.
for(const f of ['app/bind-email.tsx','app/bind-phone.tsx','app/bind-wechat.tsx','app/edit-nickname.tsx']) {
 const source=fs.readFileSync(f,'utf8');
 edit(f,"import { Feather } from '@expo/vector-icons';", "import { HERITAGE as H, appearanceColor, useAppearance, useAppearanceStyles } from '@/services/AppearanceContext';\nimport { HeritageBackdrop, LearningIllustration } from '@/components/HeritageDecor';\nimport { Feather } from '@expo/vector-icons';");
 edit(f,'  const insets = useSafeAreaInsets();','  const { isHeritage } = useAppearance();\n  const s = useAppearanceStyles(legacyStyles, heritageOverrides);\n  const insets = useSafeAreaInsets();');
 edit(f,'const s = StyleSheet.create({','const legacyStyles = StyleSheet.create({');
 edit(f,'      <StatusBar style="light" />','      <StatusBar style="light" />\n      <HeritageBackdrop />');
 edit(f,'      <View style={s.content}>','      <View style={s.content}>\n        {isHeritage && <View style={{ alignItems: \'center\', marginBottom: 12 }}><LearningIllustration size={100} kind="plant" /></View>}');
 const current=fs.readFileSync(f,'utf8');
 for(const literal of ['#FFFFFF','#666','#ccc','#999']) {
  for(const prop of ['color','placeholderTextColor']) {
   const match=prop+'="'+literal+'"';
   let n=0;
   // Record individual occurrences using a whole-file exact edit, preserving every original literal.
   const now=fs.readFileSync(f,'utf8');
   if(now.includes(match))edit(f,now,now.split(match).join(prop+"={appearanceColor('"+literal+"', isHeritage)}"));
  }
 }
 const tree=ts.createSourceFile(f,source,99,true,4);let keys=[];
 function walk(n){if(ts.isVariableDeclaration(n)&&n.name.getText(tree)==='s')keys=n.initializer.arguments[0].properties.map(p=>p.name.getText(tree));ts.forEachChild(n,walk);}walk(tree);
 const overrides={content:"{ width: '100%', maxWidth: 600, alignSelf: 'center', marginTop: 0 }",header:'{ backgroundColor: H.background, borderBottomWidth: 0 }',inputWrapper:'{ flex: 1, minWidth: 0, backgroundColor: H.surface, borderRadius: 24 }',input:'{ color: H.paper, minWidth: 0 }',codeBtn:'{ flex: 1, minWidth: 96 }',codeBtnDisabled:'{ opacity: 0.65 }',tip:'{ color: H.muted }',headerTitle:'{ color: H.gold, fontSize: 24, fontWeight: \'900\' }',submitBtnText:'{ color: H.onAction, fontWeight: \'800\' }',codeBtnText:'{ color: H.onAction }'};
 const append='\nconst heritageOverrides = {\n'+Object.entries(overrides).filter(([k])=>keys.includes(k)).map(([k,v])=>'  '+k+': '+v+',').join('\n')+'\n} as const;\n';
 const now=fs.readFileSync(f,'utf8');edit(f,now,now+append);
}
// All exact replacements are replayed backwards before comparing against round-five backups.
fs.writeFileSync('scripts/round5-presentation-inverses.json',JSON.stringify({backup,changes},null,2)+'\n');
console.log('Recorded '+changes.length+' exact reversible presentation edits.');
