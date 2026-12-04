import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useWordIllustration } from '@/hooks/useWordIllustration';
import { spritePaths, type PixelSprite } from '@/shared/wordIllustration';
import {prepareWordObject,WORD_OBJECT_FRAME,WORD_OBJECT_CANVAS} from '@/shared/wordObjectPresentation';
import { Feather, PIXEL } from './CottagePrimitives';

function ObjectSprite({ sprite }: { sprite: PixelSprite }) {
  const paths = useMemo(() => spritePaths(sprite), [sprite]);
  return (
    <Svg width={WORD_OBJECT_CANVAS} height={WORD_OBJECT_CANVAS} viewBox="0 0 48 48" testID="word-object-pixel-canvas">
      {paths.map(({ color, d }) => <Path key={color} d={d} fill={color} />)}
    </Svg>
  );
}

export function WordDetailHero({ word, translation, definition, phonetic, onSpeak }: {
  word: string; translation: string; definition: string; phonetic: string; onSpeak: () => void;
}) {
  const illustration = useWordIllustration({ word, translation, definition });
  const sprite=useMemo(()=>illustration?.status==='ready'?prepareWordObject(illustration.sprite):null,[illustration]);
  const loading=!illustration||illustration.status==='pending';
  const showArt=loading||!!sprite;
  return (
    <View style={styles.row}>
      <View style={styles.textColumn}>
        <Text style={styles.word} testID="word-detail-headword">{word}</Text>
        <View style={styles.soundRow}>
          {phonetic ? <Text style={styles.phonetic} testID="word-detail-phonetic" accessibilityLabel={`音标 ${phonetic}`}>{phonetic}</Text> : null}
          <TouchableOpacity style={styles.sound} onPress={onSpeak} accessibilityRole="button" accessibilityLabel={`播放 ${word} 的发音`}>
            <Feather name="volume-2" size={24} color={PIXEL.primary} />
          </TouchableOpacity>
        </View>
      </View>
      {showArt && (
        <View style={styles.art} pointerEvents="none" accessible={!!sprite} aria-hidden={!sprite} accessibilityRole={sprite?'image':undefined} accessibilityLabel={sprite ? `${sprite.label}的像素插图，仅作记忆参考` : undefined} accessibilityElementsHidden={!sprite} importantForAccessibility={sprite?'auto':'no-hide-descendants'} testID="word-object-illustration">
          {sprite?<ObjectSprite sprite={sprite}/>:null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8, maxWidth: 440, width: '100%', alignSelf: 'center' },
  textColumn: { flex: 1, minWidth: 0 },
  word: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: PIXEL.ink, flexShrink: 1 },
  soundRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  phonetic: { fontSize: 16, lineHeight: 22, color: PIXEL.muted, flexShrink: 1 },
  sound: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: PIXEL.sky, borderWidth: 0, borderRadius: 3 },
  art: { width:WORD_OBJECT_FRAME,height:WORD_OBJECT_FRAME,maxWidth:WORD_OBJECT_FRAME,maxHeight:WORD_OBJECT_FRAME,padding:4,borderWidth:0,backgroundColor:'transparent',overflow:'hidden',alignItems:'center',justifyContent:'center',flexShrink:0 },
});
