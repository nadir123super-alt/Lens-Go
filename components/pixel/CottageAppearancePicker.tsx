import React,{useState} from 'react';
import {Text,Pressable,View} from 'react-native';
import {useAppearance,type AppearanceMode} from '@/services/AppearanceContext';
import {COTTAGE as C} from './CottageTheme';
import {PixelIcon} from './CottageIcons';

const choices:[AppearanceMode,string][]=[['pixel','像素小屋'],['macaron','柔彩日常'],['heritage','雾蓝探索'],['classic','经典原版']];
export function AppearancePicker(){
  const {mode,ready,saving,error,setMode}=useAppearance();const [open,setOpen]=useState(false);
  return <View style={{marginHorizontal:20,marginVertical:14,backgroundColor:C.surface,borderWidth:1,borderColor:C.outline,borderRadius:3}}>
    <Pressable onPress={()=>setOpen(value=>!value)} accessibilityRole="button" accessibilityLabel="选择外观" accessibilityState={{expanded:open}} style={{minHeight:56,paddingHorizontal:15,flexDirection:'row',gap:11,alignItems:'center'}}>
      <PixelIcon name="settings" size={24}/><Text style={{color:C.ink,fontSize:16,flex:1}}>外观</Text><Text style={{color:C.muted,fontSize:15}}>{choices.find(item=>item[0]===mode)?.[1]}</Text><PixelIcon name={open?'chevron-up':'chevron-down'} size={16}/>
    </Pressable>
    {open&&<View style={{paddingHorizontal:14,paddingBottom:14,gap:8}}>{choices.map(([value,label])=><Pressable key={value} disabled={!ready||saving} onPress={()=>void setMode(value)} accessibilityRole="button" accessibilityState={{selected:mode===value}} style={{minHeight:46,padding:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:mode===value?C.leaf:C.cream,borderRadius:2}}>
      <Text style={{fontSize:16,color:mode===value?C.green:C.ink}}>{label}</Text>{mode===value&&<PixelIcon name="check" size={16} color={C.green}/>}</Pressable>)}</View>}
    {saving&&<Text style={{fontSize:14,color:C.muted,paddingHorizontal:16,paddingBottom:12}}>正在保存…</Text>}
    {!!error&&<Text accessibilityLiveRegion="polite" style={{fontSize:14,color:C.error,padding:14}}>{error}</Text>}
  </View>;
}
