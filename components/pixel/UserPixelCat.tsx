import React,{useEffect,useMemo} from 'react';
import Svg,{Path} from 'react-native-svg';
import {catPaths,type CatSprite} from '@/shared/userCat';
import {renderCatFrame,renderCatSideWalk,renderCatSideJump,renderCatSideStalk,renderCatQuarterTurn,catFrameOffset,type CatTraits,type CatAction} from '@/shared/catCompanion';
import type {RoomTurnCatPose} from '@/shared/roomTurn';
import {useCatAnimation} from '@/hooks/useCatAnimation';
import {View} from 'react-native';
import {setCatAmbience} from '@/services/catSoundService';

export function UserPixelCat({traits,size=32,active=true,soundEnabled=false,turnPose,careAction,careHeading='front',careFrame=0}:{traits:CatTraits;sprite:CatSprite;size?:number;active?:boolean;soundEnabled?:boolean;turnPose?:RoomTurnCatPose;careAction?:CatAction;careHeading?:'front'|'left'|'right';careFrame?:number}){
  const animation=useCatAnimation(active&&!turnPose);
  useEffect(()=>{
    if(!soundEnabled)return;
    const ambience=active&&!turnPose&&!careAction&&animation.action==='sleep'?'sleep-purr':
      active&&!turnPose&&!careAction&&animation.action==='lie'?'lie-purr':null;
    void setCatAmbience(ambience);
    return()=>{void setCatAmbience(null);};
  },[soundEnabled,active,turnPose,careAction,animation.action]);
  const drawn=useMemo(()=>{
    if(turnPose){
      if(turnPose.orientation==='side')return renderCatSideWalk(traits,turnPose.heading,turnPose.frame);
      if(turnPose.orientation==='quarter')return renderCatQuarterTurn(traits,turnPose.heading);
      return renderCatFrame(traits);
    }
    if(careAction==='stalk'&&careHeading!=='front')return renderCatSideStalk(traits,careHeading,careFrame);
    if(careAction==='jump'&&careHeading!=='front')return renderCatSideJump(traits,careHeading,careFrame);
    if(careAction&&careHeading!=='front')return renderCatSideWalk(traits,careHeading,careFrame);
    return renderCatFrame(traits,careAction|| (active?animation.action:'idle'),careAction?careFrame:active?animation.frame:0);
  },[traits,active,turnPose,animation.action,animation.frame,careAction,careHeading,careFrame]);
  const paths=useMemo(()=>catPaths(drawn),[drawn]);
  const pixels=Math.max(1,Math.floor(size/32))*32;
  const offset=turnPose?{x:0,y:0}:careAction?catFrameOffset(careAction,careFrame):catFrameOffset(animation.action,animation.frame);
  return <View style={{width:pixels,height:pixels,transform:[{translateX:offset.x*(pixels/32)},{translateY:offset.y*(pixels/32)}]}}>
    <Svg width={pixels} height={pixels} viewBox="0 0 32 32" accessibilityLabel="你的专属小猫" testID="user-pixel-cat">
      {paths.map((path,i)=><Path key={i} d={path.d} fill={path.color}/>)}
    </Svg>
  </View>;
}
