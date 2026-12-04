import React, {useCallback,useLayoutEffect,useRef,useState} from 'react';
import {ScrollView,StyleSheet,View,type LayoutChangeEvent} from 'react-native';

export type PracticeTypography={
  fontSize:number;lineHeight:number;translationFont:number;translationLine:number;
  translationGap:number;wordGap:number;letterSpacing:number;
};
const wordSizes=[42,38,34,30,28,26,24,22,20,18];
const sentenceSizes=[25,23,21,20,19,18,17,16];

/** Measure real text height, not character counts. Reserve a separate viewport
 * so long bilingual content cannot push the pronunciation button out of its card.
 */
export function PracticeCardTextFit({kind,children}:{kind:'word'|'sentence';children:(type:PracticeTypography,onPrimaryLayout:(event:LayoutChangeEvent)=>void)=>React.ReactNode}){
  const [tier,setTier]=useState(0);
  const [viewport,setViewport]=useState({width:0,height:0});
  const [overflow,setOverflow]=useState(false);
  const content=useRef<View>(null);
  const primary=useRef({tier:-1,height:0});
  const latest=useRef({tier,viewport});latest.current={tier,viewport};
  const sizes=kind==='word'?wordSizes:sentenceSizes;
  const compact=tier/(sizes.length-1);
  const font=sizes[tier];
  const translationFont=Math.round((kind==='word'?19:17)*(1-compact)+14*compact);
  const typography:PracticeTypography={
    fontSize:font,lineHeight:Math.ceil(font*1.35),translationFont,translationLine:Math.ceil(translationFont*1.4),
    translationGap:Math.round(18-compact*12),wordGap:tier>2?0:2,letterSpacing:kind==='word'&&tier<2?1:0,
  };
  const fit=useCallback((height:number,currentTier:number)=>{
    const {tier:activeTier,viewport:{height:available}}=latest.current;
    if(available<=0||currentTier!==activeTier)return;
    const tooTall=height>available-8;
    const tooManyWordLines=kind==='word'&&primary.current.tier===currentTier&&primary.current.height>Math.ceil(wordSizes[currentTier]*1.35)*2+2;
    if((tooTall||tooManyWordLines)&&currentTier<sizes.length-1){setTier(currentTier+1);setOverflow(false);}
    else setOverflow(tooTall);
  },[kind,sizes.length]);
  // Keep the same child mounted while fitting so speech highlight/fade animations
  // retain their subscriptions. Measure again even if two font tiers share a height.
  useLayoutEffect(()=>{
    const frame=requestAnimationFrame(()=>content.current?.measure((_x,_y,_width,height)=>fit(height,tier)));
    return()=>cancelAnimationFrame(frame);
  },[tier,viewport.width,viewport.height,fit]);
  function layout(event:LayoutChangeEvent){
    const {width,height}=event.nativeEvent.layout;
    if(Math.abs(width-viewport.width)>1||Math.abs(height-viewport.height)>1){
      setViewport({width,height});setTier(0);setOverflow(false);
    }
  }
  return <View style={s.viewport} onLayout={layout} testID="practice-text-viewport">
    <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} scrollEnabled={overflow} showsVerticalScrollIndicator={overflow} nestedScrollEnabled bounces={false} testID="practice-text-scroll">
      <View ref={content} style={s.content} testID="practice-fitted-text" onLayout={event=>{
        fit(event.nativeEvent.layout.height,tier);
      }}>{children(typography,event=>{
        primary.current={height:event.nativeEvent.layout.height,tier};
        content.current?.measure((_x,_y,_width,height)=>fit(height,tier));
      })}</View>
    </ScrollView>
  </View>;
}
const s=StyleSheet.create({
  viewport:{flex:1,minHeight:0,width:'100%',overflow:'hidden'},scroll:{flex:1,width:'100%'},
  scrollContent:{flexGrow:1,justifyContent:'center',alignItems:'center',paddingVertical:4},
  content:{width:'100%',flexShrink:0,alignItems:'center'},
});
