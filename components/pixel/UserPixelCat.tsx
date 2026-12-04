import React,{useMemo} from 'react';
import Svg,{Path} from 'react-native-svg';
import {catPaths,type CatSprite} from '@/shared/userCat';
import {renderCatFrame,renderCatSideWalk,renderCatQuarterTurn,catFrameOffset,type CatTraits} from '@/shared/catCompanion';
import type {RoomTurnCatPose} from '@/shared/roomTurn';
import {useCatAnimation} from '@/hooks/useCatAnimation';
import {View} from 'react-native';

export function UserPixelCat({traits,size=32,active=true,turnPose}:{traits:CatTraits;sprite:CatSprite;size?:number;active?:boolean;turnPose?:RoomTurnCatPose}){
  const animation=useCatAnimation(active&&!turnPose);
  const drawn=useMemo(()=>{
    if(turnPose){
      if(turnPose.orientation==='side')return renderCatSideWalk(traits,turnPose.heading,turnPose.frame);
      if(turnPose.orientation==='quarter')return renderCatQuarterTurn(traits,turnPose.heading);
      return renderCatFrame(traits);
    }
    return renderCatFrame(traits,active?animation.action:'idle',active?animation.frame:0);
  },[traits,active,turnPose,animation.action,animation.frame]);
  const paths=useMemo(()=>catPaths(drawn),[drawn]);
  const pixels=Math.max(1,Math.floor(size/32))*32;
  const offset=turnPose?{x:0,y:0}:catFrameOffset(animation.action,animation.frame);
  return <View style={{width:pixels,height:pixels,transform:[{translateX:offset.x*(pixels/32)},{translateY:offset.y*(pixels/32)}]}}>
    <Svg width={pixels} height={pixels} viewBox="0 0 32 32" accessibilityLabel="你的专属小猫" testID="user-pixel-cat">
      {paths.map((path,i)=><Path key={i} d={path.d} fill={path.color}/>)}
    </Svg>
  </View>;
}
