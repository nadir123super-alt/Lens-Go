import { PixelPanelTrim } from './PixelPanelTrim';
import React from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {PixelIcon} from './CottageIcons';
import {COTTAGE as C} from './CottageTheme';
import {CatRoomWithStorage} from './CatStorageChest';
export {PixelIcon,PixelIonicon} from './CottageIcons';

export function Cottage({onCamera,userId}:{onCamera:()=>void;userId?:string}){
  return <View style={{marginHorizontal:20,marginTop:2,marginBottom:0}}>
    <CatRoomWithStorage userId={userId}/>
    <Pressable accessibilityRole="button" onPress={onCamera} style={({pressed})=>({minHeight:56,marginTop:7,flexDirection:'row',gap:12,justifyContent:'center',alignItems:'center',backgroundColor:'#B05B40',borderRadius:3,borderWidth:1,borderTopColor:C.cream,borderLeftColor:C.cream,borderRightColor:C.wood,borderBottomColor:C.warmEdge,borderBottomWidth:3,transform:[{translateY:pressed?1:0}]})}>
      <PixelPanelTrim kind="badge" /><PixelIcon name="camera" size={32}/><Text style={{color:C.white,fontSize:18,fontWeight:'700'}}>拍照，发现新单词</Text>
    </Pressable>
  </View>;
}
export function PixelLogo({size=80}:{size?:number}){
  return <View style={{width:size,height:size,backgroundColor:C.gold,borderWidth:1,borderColor:C.outline,borderRadius:5,alignItems:'center',justifyContent:'center'}}><PixelIcon name="home" size={64}/></View>;
}
export function CottagePageHeading({title,subtitle,icon}:{title:string;subtitle?:string;icon?:React.ComponentProps<typeof PixelIcon>['name']}){
  return <View style={{paddingHorizontal:20,paddingTop:12,paddingBottom:16,flexDirection:'row',alignItems:'center',gap:12}}>
    {icon&&<PixelIcon name={icon} size={32}/>}
    <View style={{flex:1,minWidth:0}}><Text style={{fontSize:27,lineHeight:36,fontWeight:'700',color:C.ink}}>{title}</Text>{subtitle&&<Text style={{fontSize:15,lineHeight:24,marginTop:4,color:C.muted}}>{subtitle}</Text>}</View>
  </View>;
}
export function CottageSection({title,children}:{title:string;children:React.ReactNode}){
  return <View style={{paddingHorizontal:20,marginBottom:18}}><Text style={{fontSize:18,lineHeight:27,fontWeight:'700',color:C.ink,marginBottom:12}}>{title}</Text><View style={{backgroundColor:C.surface,borderWidth:1,borderColor:C.outline,borderRadius:3}}>{children}</View></View>;
}
export const cottageIconPosition=(style:unknown)=>StyleSheet.flatten(style as any);
