import type {Feather,Ionicons} from '@expo/vector-icons';
import React from 'react';
import {StyleSheet} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import art from './cottage-icon-paths.json';
import glyphs from './pixel-glyph-paths.json';
import {COTTAGE} from './CottageTheme';
import {COTTAGE_CONTROLS} from './cottage-control-paths';

const aliases:Record<string,string>={
 'book-open':'book','book-outline':'book','camera-outline':'camera','search-outline':'search',
 'message-circle':'chat','message-square':'chat','volume-2':'speaker','headphones':'speaker',
 'phone-call':'phone','mail':'mail','shield':'lock','star-outline':'star','stop-circle':'stop','square':'stop',
};
export function PixelIcon({name,size=24,color=COTTAGE.ink,style,accessibilityLabel,testID,outline=false}:React.ComponentProps<typeof Feather>&{outline?:boolean}){
  const key=aliases[String(name)]||String(name);
  const cells=size<=18?16:size<=26?24:32;
  const width=size>=48?64:cells;
  const flat=StyleSheet.flatten(style);
  const positioning={marginLeft:flat?.marginLeft,marginRight:flat?.marginRight,marginTop:flat?.marginTop,marginBottom:flat?.marginBottom,alignSelf:flat?.alignSelf,transform:flat?.transform};
  const variants=(art as Record<string,Record<string,{color:string;d:string}[]>>)[key];
  if(variants)return <Svg width={width} height={width} viewBox={`0 0 ${cells} ${cells}`} style={positioning} accessibilityLabel={accessibilityLabel} testID={testID}>
    {variants[String(cells)].map(path=><Path key={path.color} d={path.d} fill={(outline||String(name)==='star-outline')&&key==='star'&&!['#49372c','#302c43','#302342'].includes(path.color)?COTTAGE.surface:path.color}/>)}
  </Svg>;
  const path=COTTAGE_CONTROLS[String(name)]||(glyphs as Record<string,string>)[String(name)]||glyphs['help-circle'];
  const glyphSize=size>=48?48:size>=22?32:16;
  return <Svg width={glyphSize} height={glyphSize} viewBox="0 0 16 16" style={positioning} accessibilityLabel={accessibilityLabel} testID={testID}><Path d={path} fill={String(color)}/></Svg>;
}
export function PixelIonicon({name,...props}:React.ComponentProps<typeof Ionicons>){
  return <PixelIcon {...props as React.ComponentProps<typeof Feather>} name={(aliases[String(name)]||String(name)) as React.ComponentProps<typeof Feather>['name']}/>;
}
