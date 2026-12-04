import React from 'react';
import Svg,{Path} from 'react-native-svg';
import {catAssetForBadge} from '@/shared/catAssets';
import artwork from './cat-asset-paths.json';

interface Props {itemId?:string;badgeId?:string;size?:number;locked?:boolean;label?:string;decorative?:boolean}
/** Native pixel paths prevent Android filtering from softening the sprites. */
export function CatAssetSprite({itemId,badgeId,size=64,locked=false,label,decorative=false}:Props){
  const asset=badgeId?catAssetForBadge(badgeId):undefined;
  const id=itemId||asset?.itemId;
  const paths=id?(artwork as Record<string,{color:string;d:string}[]>)[id]:undefined;
  if(!paths)return null;
  return <Svg width={size} height={size} viewBox="0 0 64 64" accessible={!decorative} accessibilityRole="image" accessibilityLabel={label||asset?.name} testID={id?`cat-asset-${id}`:undefined} opacity={locked ? 0.72 : 1}>
    {paths.map(path=><Path key={path.color} d={path.d} fill={path.color}/>)}
  </Svg>;
}
