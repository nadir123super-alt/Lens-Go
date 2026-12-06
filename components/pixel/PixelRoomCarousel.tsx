import React,{useEffect,useRef,useState} from 'react';
import {useIsFocused} from '@react-navigation/native';
import {Image,Modal,Platform,Pressable,StyleSheet,Text,View,type ImageStyle} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {useUserCat} from '@/hooks/useUserCat';
import {useRoomTurn} from '@/hooks/useRoomTurn';
import {CAT_ROOM_ANCHOR,roomBowlLeft,roomBowlTop,foodBowlPelletGeometry} from '@/shared/catRoom';
import {ROOM_LABELS,roomTurnAtlasFrame,roomTurnCatPose,roomTurnCrop,ROOM_TURN_COLUMNS,ROOM_TURN_ROWS,type RoomStep} from '@/shared/roomTurn';
import {UserPixelCat} from './UserPixelCat';
import {PIXEL} from './CottageTheme';
import {StorageChestSprite} from './StorageChestSprite';
import {CatAssetSprite} from './CatAssetSprite';
import {BowlKibble,CatCareEffect} from './CatCareEffect';
import {catCareFrame} from '@/shared/catCareAnimation';
import {CatCareBubbleMenu} from './CatCareBubbleMenu';
import type {CatSupplyBalance} from '@/services/catCareService';
import {playCatSound,stopCatSound} from '@/services/catSoundService';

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

export function PixelRoomCarousel({userId,onOpenStorage,storageOpen=false,roomPaused=false,ownedItems=[],foodFull=false,onOpenBowls,onOpenCat,careMode,supplies=[],notice='',busy=false,onCareMode,onChooseCare,interaction}:{userId?:string;onOpenStorage?:()=>void;storageOpen?:boolean;roomPaused?:boolean;ownedItems?:string[];foodFull?:boolean;onOpenBowls?:()=>void;onOpenCat?:()=>void;careMode?:'root'|'snack'|'toy'|null;supplies?:CatSupplyBalance[];notice?:string;busy?:boolean;onCareMode?:(mode:'root'|'snack'|'toy')=>void;onChooseCare?:(itemId:string)=>void;interaction?:{itemId:string;phase:number}|null}){
  const [stageWidth,setStageWidth]=useState(320);
  const stageRef=useRef<View>(null);
  const [stageWindow,setStageWindow]=useState<{x:number;y:number}|null>(null);
  const focused=useIsFocused();
  useEffect(()=>{if(!focused)stopCatSound();},[focused]);
  const {index,turn,start,loaded,failed}=useRoomTurn(focused&&!roomPaused&&!interaction);
  const {cat}=useUserCat(userId);
  // Scale one shared scene so the room, cat and turn aperture keep their proportions.
  // Trim only transparent headroom; all five backgrounds start at native y=63.
  const scale=Math.min(1.15,stageWidth/272),topTrim=32;
  const stageHeight=Math.ceil(((onOpenStorage?368:352)-topTrim)*scale);
  const viewportHeight=Math.ceil((352-topTrim)*scale);
  const room=rooms[index],playing=turn?.phase==='playing';
  const soundTurnToken=useRef<number|null>(null);
  useEffect(()=>{if(focused&&playing&&turn&&soundTurnToken.current!==turn.token){soundTurnToken.current=turn.token;void playCatSound('room-turn');}},[focused,playing,turn?.token]);
  const crop=roomTurnCrop(turn?roomTurnAtlasFrame(turn.plan,turn.frame):0);
  const turnPose=playing&&turn?roomTurnCatPose(turn.plan,turn.frame):undefined;
  const current=ROOM_LABELS[index];
  const bowlCount=Number(ownedItems.includes('food-bowl'))+Number(ownedItems.includes('water-bowl'));
  const care=interaction?catCareFrame(interaction.itemId,interaction.phase):null;
  const chestEdge=Math.max(0,Math.floor((stageWidth-320*scale)/2));
  const pellet=foodBowlPelletGeometry(stageWidth,scale,topTrim,bowlCount);
  useEffect(()=>{if(careMode&&focused)stageRef.current?.measureInWindow((x,y)=>setStageWindow({x,y}));else setStageWindow(null);},[careMode,focused,stageWidth]);
  const bubbleWidth=Math.min(280,stageWidth-8);
  return <><View ref={stageRef} style={[styles.stage,{height:stageHeight}]} testID="pixel-room-carousel" onLayout={event=>setStageWidth(event.nativeEvent.layout.width)}>
    <View style={[styles.viewport,{height:viewportHeight}]}><View accessible accessibilityRole="image" accessibilityState={{busy:!!turn}} accessibilityLabel={turn?`${current}转向${ROOM_LABELS[turn.plan.to]}`:`${current}像素场景${cat?'，你的专属小猫':''}`} testID={`pixel-room-${room.id}`} style={[styles.scene,{top:352*(scale-1)/2-topTrim*scale,transform:[{scale}]}]}>
      {rooms.map((background,i)=><Image key={background.id} source={background.image} style={[styles.background,crisp,{opacity:!playing&&index===i?1:0}]} accessible={false} fadeDuration={0}/>)}
      {turn&&<View pointerEvents="none" style={[styles.aperture,{opacity:playing?1:0}]} testID="room-turn-aperture">
        <Image key={turn.token} source={turns[turn.plan.atlas]} onLoad={()=>loaded(turn.token)} onError={()=>failed(turn.token)} fadeDuration={0} accessible={false} testID="room-turn-atlas" style={[styles.atlas,crisp,{left:crop.left,top:crop.top}]}/>
      </View>}
      {interaction?.itemId==='cardboard-box'&&<CatCareEffect itemId="cardboard-box" phase={interaction.phase} layer="back"/>}
      {cat&&<View pointerEvents="none" testID="room-cat-anchor" style={[styles.cat,care&&{transform:[{translateX:care.catX},{translateY:care.catY}],height:interaction?.itemId==='cardboard-box'&&interaction.phase>=14&&interaction.phase<=25?22:32,overflow:interaction?.itemId==='cardboard-box'?'hidden':'visible',opacity:care.hideCat?0:1}]}>
        <UserPixelCat key={userId} traits={cat.traits} sprite={cat.sprite} active={focused&&!roomPaused} soundEnabled={!!onOpenStorage} turnPose={turnPose} careAction={care?.catAction} careHeading={care?.heading} careFrame={care?.catAction==='eat'?(interaction?.phase||0):(interaction?.phase||0)%6}/>
      </View>}
      {interaction&&<CatCareEffect itemId={interaction.itemId} phase={interaction.phase} pelletCenterX={pellet.centerX} pelletStopY={pellet.stopY}/>}
    </View></View>
    {onOpenBowls&&bowlCount>0&&<Pressable onPress={event=>{event.stopPropagation();onOpenBowls();}} disabled={!!turn||!focused||!!interaction||!!careMode} accessibilityRole="button" accessibilityLabel="喂猫粮" style={[styles.bowls,{top:roomBowlTop(scale,topTrim),left:roomBowlLeft(stageWidth,scale,bowlCount),transform:[{scale}]}]}>
      {ownedItems.includes('food-bowl')&&<View style={styles.bowl}><CatAssetSprite itemId="food-bowl" size={36} decorative/>{foodFull&&!(interaction?.itemId==='cat-food'&&interaction.phase<20)&&<View style={styles.kibble}><BowlKibble/></View>}</View>}
      {ownedItems.includes('water-bowl')&&<View style={styles.bowl}><CatAssetSprite itemId="water-bowl" size={36} decorative/><View style={styles.water}/></View>}
    </Pressable>}
    {cat&&onOpenCat&&<Pressable onPress={event=>{event.stopPropagation();onOpenCat();}} disabled={!!turn||!focused||!!interaction} accessibilityRole="button" accessibilityLabel={careMode?'收起小咪互动选项':'与小咪互动'} accessibilityState={{expanded:!!careMode}} style={[styles.catButton,{top:(CAT_ROOM_ANCHOR.y-45-topTrim)*scale,left:Math.max(0,Math.floor((stageWidth-320*scale)/2))+(CAT_ROOM_ANCHOR.x-22)*scale,width:48*scale,height:48*scale}]}/>}
    {onOpenStorage&&<Pressable style={({pressed})=>[styles.chest,{top:(270-topTrim)*scale,width:48*scale,height:48*scale,right:chestEdge},!!turn&&styles.disabled,pressed&&{transform:[{translateY:1}]}]} onPress={onOpenStorage} disabled={!!turn||!focused||!!careMode||!!interaction||roomPaused} accessibilityRole="button" accessibilityLabel="打开小咪储物箱" accessibilityHint="每日补给和用品" accessibilityState={{expanded:storageOpen,disabled:!!turn||!focused||!!careMode||!!interaction}} testID="cat-storage-button"><View style={{transform:[{scale}]}}><StorageChestSprite open={storageOpen}/></View></Pressable>}
    <View style={styles.caption} pointerEvents="none"><Text accessibilityLiveRegion="polite" style={styles.roomName}>{current}</Text></View>
    {([-1,1] as RoomStep[]).map(step=>{
      const label=ROOM_LABELS[(index+step+rooms.length)%rooms.length];
      return <Pressable key={step} disabled={!!turn||!!interaction||!!careMode} accessibilityRole="button" accessibilityLabel={`${step===1?'下':'上'}一间：${label}`} accessibilityState={{disabled:!!turn||!!interaction||!!careMode,busy:!!turn}} accessibilityHint="房间绕墙角转动，小猫原地向相反方向走" testID={step===1?'pixel-room-next':'pixel-room-previous'} onPress={()=>start(step)} style={({pressed})=>[styles.arrow,step===1?styles.next:styles.previous,(!!turn||!!interaction||!!careMode)&&styles.disabled,pressed&&styles.pressed]}>
        <Svg width={32} height={32} viewBox="0 0 16 16" accessible={false}><Path d={step===1?'M8 2h2v2h2v2h2v2h2v1h-2v2h-2v2h-2v2H8v-3h2v-2H1V7h9V5H8Z':'M8 2H6v2H4v2H2v2H0v1h2v2h2v2h2v2h2v-3H6v-2h9V7H6V5h2Z'} fill={PIXEL.primary}/></Svg>
      </Pressable>;
    })}
  </View>{careMode&&cat&&onCareMode&&onChooseCare&&onOpenCat&&!interaction&&stageWindow&&focused&&<Modal transparent visible statusBarTranslucent animationType="none" onRequestClose={onOpenCat}>
    <View style={styles.menuOverlay}><Pressable style={StyleSheet.absoluteFill} onPress={onOpenCat} accessibilityRole="button" accessibilityLabel="收起小咪互动选项" testID="cat-care-outside-dismiss"/>
      <View pointerEvents="box-none" style={[styles.bubbleMenu,{top:stageWindow.y+(CAT_ROOM_ANCHOR.y-32-topTrim-(careMode==='root'?72:160))*scale,left:stageWindow.x+(stageWidth-bubbleWidth)/2,width:bubbleWidth}]}><CatCareBubbleMenu mode={careMode} ownedItems={ownedItems} supplies={supplies} notice={notice} busy={busy} onMode={onCareMode} onChoose={onChooseCare}/></View>
    </View>
  </Modal>}</>;
}
const styles=StyleSheet.create({
  stage:{alignItems:'center',position:'relative'},
  chest:{position:'absolute',alignItems:'center',justifyContent:'center',zIndex:2},
  bowls:{position:'absolute',flexDirection:'row',alignItems:'center',zIndex:3},bowl:{width:38,height:38,alignItems:'center',justifyContent:'center'},kibble:{position:'absolute',left:10,top:14.5},water:{position:'absolute',width:16,height:4,backgroundColor:'#87C9DF',left:10,top:18,opacity:.8},catButton:{position:'absolute',zIndex:3},
  menuOverlay:{flex:1},bubbleMenu:{position:'absolute',alignItems:'center'},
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
