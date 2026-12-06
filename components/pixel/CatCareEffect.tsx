import React from 'react';
import {StyleSheet,View} from 'react-native';
import Svg,{Circle,ClipPath,Defs,Ellipse,G} from 'react-native-svg';
import {catCareFrame} from '@/shared/catCareAnimation';
import {CatAssetSprite} from './CatAssetSprite';

export function BowlKibble(){return <Svg width={18} height={6} viewBox="0 0 18 6" testID="bowl-kibble-pellets"><Defs><ClipPath id="bowl-interior"><Ellipse cx="9" cy="3" rx="8" ry="1.85"/></ClipPath></Defs><G clipPath="url(#bowl-interior)"><Circle cx="2.3" cy="2.3" r="1.25" fill="#8B4E25"/><Circle cx="4.9" cy="2.3" r="1.25" fill="#C88A44"/><Circle cx="7.5" cy="2.3" r="1.25" fill="#A7652D"/><Circle cx="10.1" cy="2.3" r="1.25" fill="#92572A"/><Circle cx="12.7" cy="2.3" r="1.25" fill="#B67838"/><Circle cx="15.3" cy="2.3" r="1.25" fill="#CE9250"/><Circle cx="3.6" cy="3.7" r="1.25" fill="#9A5B2C"/><Circle cx="6.2" cy="3.7" r="1.25" fill="#BA7737"/><Circle cx="8.8" cy="3.7" r="1.25" fill="#8D5429"/><Circle cx="11.4" cy="3.7" r="1.25" fill="#C88A44"/><Circle cx="14" cy="3.7" r="1.25" fill="#A7652D"/></G></Svg>}

export function CatCareEffect({itemId,phase,layer='front',pelletCenterX=30,pelletStopY=280}:{itemId:string;phase:number;layer?:'back'|'front';pelletCenterX?:number;pelletStopY?:number}){
  const frame=catCareFrame(itemId,phase);
  if(itemId==='cardboard-box'){
    if(layer==='back')return <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="cat-box-back"><View style={{position:'absolute',left:frame.propX,top:frame.propY}}><CatAssetSprite itemId={itemId} size={48} decorative/></View></View>;
    if(phase<10||phase>31)return null;
    return <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="cat-box-front"><View style={{position:'absolute',left:frame.propX,top:frame.propY+24,width:48,height:24,overflow:'hidden'}}><View style={{position:'absolute',top:-24,left:0}}><CatAssetSprite itemId={itemId} size={48} decorative/></View></View></View>;
  }
  if(layer==='back')return null;
  if(itemId==='cat-food')return <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="cat-food-pour-animation">
    {Array.from({length:8},(_,i)=>{const progress=Math.max(0,Math.min(1,(phase-i*2)/9));if(phase<i*2||phase>=i*2+12)return null;return <View key={i} style={{position:'absolute',left:pelletCenterX-6+(i%4)*3,top:pelletStopY-24+progress*progress*24,width:4,height:4,borderRadius:2,backgroundColor:i%2?'#A7662D':'#C68942',borderWidth:1,borderColor:'#7A4828'}}/>;})}
  </View>;
  if(itemId==='laser-pointer')return <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="cat-laser-chase-animation"><View style={{position:'absolute',left:frame.propX,top:frame.propY}}><Svg width={8} height={8}><Circle cx={4} cy={4} r={3} fill="#F4434D" stroke="#FFF0AA" strokeWidth={1}/></Svg></View></View>;
  if(itemId==='fur-ball')return <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="cat-ball-play-animation"><View style={{position:'absolute',left:frame.propX-9,top:frame.propY-9,transform:[{rotate:`${phase*24}deg`}]}}><CatAssetSprite itemId={itemId} size={18} decorative/></View></View>;
  if(itemId==='teaser-wand')return <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="cat-wand-play-animation"><View style={{position:'absolute',left:frame.propX,top:frame.propY,transform:[{rotate:`${Math.round(Math.sin(phase*.58)*12)}deg`}]}}><CatAssetSprite itemId="teaser-wand" size={40} decorative/></View></View>;
  if(itemId==='cat-brush')return <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="cat-brushing-animation"><View style={{position:'absolute',left:frame.propX,top:frame.propY,transform:[{rotate:phase%4<2?'-30deg':'30deg'}]}}><CatAssetSprite itemId={itemId} size={20} decorative/></View></View>;
  return <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="cat-snack-animation">
    {phase<21&&<View style={{position:'absolute',left:frame.propX,top:frame.propY}}><CatAssetSprite itemId={itemId} size={phase<9?16:phase<15?11:7} decorative/></View>}
    {phase>=13&&phase<=23&&Array.from({length:3},(_,i)=><View key={i} style={{position:'absolute',left:frame.propX+3+i*3+(phase-13),top:frame.propY+8+i*2+Math.floor((phase-13)/3),width:2,height:2,backgroundColor:i%2?'#D9A25B':'#A66A31'}}/>)}
  </View>;
}
