import React from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {CatAssetSprite} from './CatAssetSprite';
import type {CatSupplyBalance} from '@/services/catCareService';

const TOYS=[{id:'laser-pointer',name:'激光笔'},{id:'fur-ball',name:'毛球'},{id:'teaser-wand',name:'逗猫棒'},{id:'cardboard-box',name:'纸箱子'}];
type Mode='root'|'snack'|'toy';
export function CatCareBubbleMenu({mode,ownedItems,supplies,notice,busy,onMode,onChoose}:{mode:Mode;ownedItems:string[];supplies:CatSupplyBalance[];notice:string;busy:boolean;onMode:(mode:Mode)=>void;onChoose:(itemId:string)=>void}){
  const snacks=supplies.filter(item=>item.itemId!=='cat-food'&&item.remaining>0);
  const toys=TOYS.filter(item=>ownedItems.includes(item.id));
  const items=mode==='snack'?snacks:toys;
  return <View style={s.wrap} pointerEvents="box-none" testID={`cat-care-bubbles-${mode}`}>
    {mode!=='root'&&<Pressable style={s.back} onPress={()=>onMode('root')} accessibilityRole="button" accessibilityLabel="返回互动选项"><Text style={s.backText}>‹</Text></Pressable>}
    <View style={s.grid} pointerEvents="box-none">
      {mode==='root'?<>
        <Bubble label="喂零食" onPress={()=>onMode('snack')}/>
        <Bubble label="逗猫" onPress={()=>onMode('toy')}/>
        {ownedItems.includes('cat-brush')&&<Bubble label="梳毛" onPress={()=>onChoose('cat-brush')}/>}
      </>:items.length?items.map(item=>{const id='itemId' in item?item.itemId:item.id;return <Bubble key={id} label={item.name} onPress={()=>onChoose(id)} disabled={busy} imageId={id}/>;}):<View style={s.messageBubble} onStartShouldSetResponder={()=>true}><Text style={s.messageText}>{mode==='snack'?'完成任务获得零食再来投喂':'还没有获得任何玩具，请完成任务领取～'}</Text><View style={s.messageTail}/></View>}
    </View>
    {!!notice&&<View style={s.notice} onStartShouldSetResponder={()=>true}><Text style={s.messageText}>{notice}</Text></View>}
  </View>;
}
function Bubble({label,onPress,imageId,disabled}:{label:string;onPress:()=>void;imageId?:string;disabled?:boolean}){
  return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} style={({pressed})=>[s.bubble,pressed&&s.pressed]} testID={imageId?`cat-care-option-${imageId}`:undefined}>
    {imageId?<CatAssetSprite itemId={imageId} size={34} decorative/>:<Text style={s.label}>{label}</Text>}
    <View style={s.tail}/>
  </Pressable>;
}
const s=StyleSheet.create({
  wrap:{width:'100%',alignItems:'center'},grid:{width:'100%',flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:8},
  bubble:{width:60,height:52,backgroundColor:'#FFF6DB',borderWidth:2,borderColor:'#573443',borderRadius:8,alignItems:'center',justifyContent:'center',marginBottom:8},pressed:{backgroundColor:'#FFE8B3'},
  label:{color:'#352B43',fontSize:12,fontWeight:'700',textAlign:'center'},tail:{position:'absolute',bottom:-8,left:25,width:11,height:9,backgroundColor:'#FFF6DB',borderLeftWidth:2,borderBottomWidth:2,borderColor:'#573443',transform:[{rotate:'-35deg'}]},
  back:{alignSelf:'flex-start',width:32,height:28,alignItems:'center',justifyContent:'center',backgroundColor:'#FFF6DB',borderWidth:2,borderColor:'#573443',borderRadius:6,marginBottom:5},backText:{fontSize:24,lineHeight:25,color:'#352B43'},
  messageBubble:{maxWidth:190,minHeight:56,padding:8,backgroundColor:'#FFF6DB',borderWidth:2,borderColor:'#573443',borderRadius:8,justifyContent:'center'},messageText:{fontSize:12,lineHeight:17,color:'#352B43',textAlign:'center'},messageTail:{position:'absolute',bottom:-8,alignSelf:'center',width:11,height:9,backgroundColor:'#FFF6DB',borderLeftWidth:2,borderBottomWidth:2,borderColor:'#573443',transform:[{rotate:'-35deg'}]},
  notice:{marginTop:7,maxWidth:210,padding:7,backgroundColor:'#FFF6DB',borderWidth:2,borderColor:'#573443',borderRadius:7},
});
