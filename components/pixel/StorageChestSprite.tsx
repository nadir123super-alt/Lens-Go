import React from 'react';
import Svg,{Path} from 'react-native-svg';
import poses from './storage-chest-paths.json';

export function StorageChestSprite({open=false,size=48}:{open?:boolean;size?:number}){
  return <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false} testID={open?'storage-chest-open':'storage-chest-closed'}>
    {poses[open?'open':'closed'].map(path=><Path key={path.color} d={path.d} fill={path.color}/>)}
  </Svg>;
}
