import React,{useState} from 'react';
import {useIsFocused} from '@react-navigation/native';
import {Image,Platform,Pressable,StyleSheet,Text,View,type ImageStyle} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {useUserCat} from '@/hooks/useUserCat';
import {useRoomTurn} from '@/hooks/useRoomTurn';
import {CAT_ROOM_ANCHOR} from '@/shared/catRoom';
import {ROOM_LABELS,roomTurnAtlasFrame,roomTurnCatPose,roomTurnCrop,ROOM_TURN_COLUMNS,ROOM_TURN_ROWS,type RoomStep} from '@/shared/roomTurn';
import {UserPixelCat} from './UserPixelCat';
import {PIXEL} from './CottageTheme';
import {StorageChestSprite} from './StorageChestSprite';

const rooms=[
  {id:'study',image:require('../../assets/images/personal-rooms/study.png')},
  {id:'bedroom',image:require('../../assets/images/personal-rooms/bedroom.png')},
  {id:'kitchen',image:require('../../assets/images/personal-rooms/kitchen.png')},
  {id:'bathroom',image:require('../../assets/images/personal-rooms/bathroom.png')},
  {id:'living',image:require('../../assets/images/personal-rooms/living.png')},
] as const;
const turns=[
  require('../../assets/images/room-turns/study-bedroom.png'),
  require('../../assets/images/room-turns/bedroom-kitchen.png'),
  require('../../assets/images/room-turns/kitchen-bathroom.png'),
  require('../../assets/images/room-turns/bathroom-living.png'),
  require('../../assets/images/room-turns/living-study.png'),
] as const;
const crisp=Platform.OS==='web'?({imageRendering:'pixelated'} as ImageStyle):undefined;

export function PixelRoomCarousel({userId,onOpenStorage,storageOpen=false}:{userId?:string;onOpenStorage?:()=>void;storageOpen?:boolean}){
  const [stageWidth,setStageWidth]=useState(320);
  const focused=useIsFocused();
  const {index,turn,start,loaded,failed}=useRoomTurn(focused&&!storageOpen);
  const {cat}=useUserCat(userId);
  // Scale one shared scene so the room, cat and turn aperture keep their proportions.
  // Trim only transparent headroom; all five backgrounds start at native y=63.
  const scale=Math.min(1.15,stageWidth/272),topTrim=32;
  const stageHeight=Math.ceil(((onOpenStorage?368:352)-topTrim)*scale);
  const viewportHeight=Math.ceil((352-topTrim)*scale);
  const room=rooms[index],playing=turn?.phase==='playing';
  const crop=roomTurnCrop(turn?roomTurnAtlasFrame(turn.plan,turn.frame):0);
  const turnPose=playing&&turn?roomTurnCatPose(turn.plan,turn.frame):undefined;
  const current=ROOM_LABELS[index];
  return <View style={[styles.stage,{height:stageHeight}]} testID="pixel-room-carousel" onLayout={event=>setStageWidth(event.nativeEvent.layout.width)}>
    <View style={[styles.viewport,{height:viewportHeight}]}><View accessible accessibilityRole="image" accessibilityState={{busy:!!turn}} accessibilityLabel={turn?`${current}转向${ROOM_LABELS[turn.plan.to]}`:`${current}像素场景${cat?'，你的专属小猫':''}`} testID={`pixel-room-${room.id}`} style={[styles.scene,{top:352*(scale-1)/2-topTrim*scale,transform:[{scale}]}]}>
      {rooms.map((background,i)=><Image key={background.id} source={background.image} style={[styles.background,crisp,{opacity:!playing&&index===i?1:0}]} accessible={false} fadeDuration={0}/>)}
      {turn&&<View pointerEvents="none" style={[styles.aperture,{opacity:playing?1:0}]} testID="room-turn-aperture">
        <Image key={turn.token} source={turns[turn.plan.atlas]} onLoad={()=>loaded(turn.token)} onError={()=>failed(turn.token)} fadeDuration={0} accessible={false} testID="room-turn-atlas" style={[styles.atlas,crisp,{left:crop.left,top:crop.top}]}/>
      </View>}
      {cat&&<View pointerEvents="none" testID="room-cat-anchor" style={styles.cat}>
        <UserPixelCat key={userId} traits={cat.traits} sprite={cat.sprite} active={focused&&!storageOpen} turnPose={turnPose}/>
      </View>}
    </View></View>
    {onOpenStorage&&<Pressable style={({pressed})=>[styles.chest,{top:(270-topTrim)*scale,width:48*scale,height:48*scale,right:Math.max(0,Math.floor((stageWidth-320*scale)/2))},!!turn&&styles.disabled,pressed&&{transform:[{translateY:1}]}]} onPress={onOpenStorage} disabled={!!turn||!focused} accessibilityRole="button" accessibilityLabel="打开小咪储物箱" accessibilityHint="24格，只存放已经获得的小咪资产" accessibilityState={{expanded:storageOpen,disabled:!!turn||!focused}} testID="cat-storage-button"><View style={{transform:[{scale}]}}><StorageChestSprite open={storageOpen}/></View></Pressable>}
    <View style={styles.caption} pointerEvents="none"><Text accessibilityLiveRegion="polite" style={styles.roomName}>{current}</Text></View>
    {([-1,1] as RoomStep[]).map(step=>{
      const label=ROOM_LABELS[(index+step+rooms.length)%rooms.length];
      return <Pressable key={step} disabled={!!turn} accessibilityRole="button" accessibilityLabel={`${step===1?'下':'上'}一间：${label}`} accessibilityState={{disabled:!!turn,busy:!!turn}} accessibilityHint="房间绕墙角转动，小猫原地向相反方向走" testID={step===1?'pixel-room-next':'pixel-room-previous'} onPress={()=>start(step)} style={({pressed})=>[styles.arrow,step===1?styles.next:styles.previous,!!turn&&styles.disabled,pressed&&styles.pressed]}>
        <Svg width={32} height={32} viewBox="0 0 16 16" accessible={false}><Path d={step===1?'M8 2h2v2h2v2h2v2h2v1h-2v2h-2v2h-2v2H8v-3h2v-2H1V7h9V5H8Z':'M8 2H6v2H4v2H2v2H0v1h2v2h2v2h2v2h2v-3H6v-2h9V7H6V5h2Z'} fill={PIXEL.primary}/></Svg>
      </Pressable>;
    })}
  </View>;
}
const styles=StyleSheet.create({
  stage:{alignItems:'center',position:'relative'},
  chest:{position:'absolute',alignItems:'center',justifyContent:'center',zIndex:2},
  viewport:{width:'100%',height:352,alignItems:'center',overflow:'hidden'},
  scene:{width:320,height:352,position:'relative'},
  background:{position:'absolute',left:0,top:0,width:320,height:352,resizeMode:'contain'},
  aperture:{position:'absolute',left:0,top:0,width:320,height:352,overflow:'hidden'},
  atlas:{position:'absolute',width:320*ROOM_TURN_COLUMNS,height:352*ROOM_TURN_ROWS,resizeMode:'stretch'},
  cat:{position:'absolute',left:CAT_ROOM_ANCHOR.x-16,top:CAT_ROOM_ANCHOR.y-32,width:32,height:32},
  caption:{position:'absolute',bottom:0,left:48,right:48,height:36,justifyContent:'center',alignItems:'center'},
  roomName:{fontSize:15,fontWeight:'600',color:PIXEL.muted},
  arrow:{position:'absolute',bottom:0,width:48,height:48,alignItems:'center',justifyContent:'center'},
  next:{right:0},previous:{left:0},disabled:{opacity:.45},
  pressed:{backgroundColor:PIXEL.selected},
});
