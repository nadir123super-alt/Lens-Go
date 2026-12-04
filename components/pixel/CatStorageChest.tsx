import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Modal,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {useRouter} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useIsFocused} from '@react-navigation/native';
import {useCatStorage} from '@/hooks/useCatStorage';
import {CAT_STORAGE_CAPACITY,catStorageSlots,type StoredCatAsset} from '@/shared/catStorage';
import {CatAssetSprite} from './CatAssetSprite';
import {PixelIcon} from './CottageIcons';
import {StorageChestSprite} from './StorageChestSprite';
import {PixelRoomCarousel} from './PixelRoomCarousel';

const WOOD={edge:'#69432E',side:'#A66B35',body:'#D99B4E',light:'#FFDB8A',paper:'#FFE1A0',slot:'#F7CA82',slotTop:'#C98D4B',slotSide:'#FFDFA0',ink:'#5B3C29',muted:'#805C37'};

export function CatRoomWithStorage({userId}:{userId?:string}){
  const active=useIsFocused();
  const [open,setOpen]=useState(false);
  useEffect(()=>{if(!active)setOpen(false);},[active]);
  useEffect(()=>{setOpen(false);},[userId]);
  return <>
    <PixelRoomCarousel userId={userId} storageOpen={open&&active} onOpenStorage={()=>setOpen(true)}/>
    {open&&active&&<StoragePanel key={userId||'current-account'} userId={userId} onClose={()=>setOpen(false)}/>}
  </>;
}

function StoragePanel({userId,onClose}:{userId?:string;onClose:()=>void}){
  const {state,retry}=useCatStorage(userId);
  const [selected,setSelected]=useState<StoredCatAsset|null>(null);
  const {width,height}=useWindowDimensions();
  const insets=useSafeAreaInsets(),router=useRouter();
  const columns=width<360?4:width>=620&&height<550?8:6;
  const [boardWidth,setBoardWidth]=useState(0);
  const estimatedWidth=Math.min(580,width-32)-40;
  const cellSize=Math.floor(((boardWidth||estimatedWidth)-(columns-1)*3)/columns);
  const spriteSize=cellSize>=64?64:48;
  const items=state.status==='ready'?state.items:[];
  const slots=catStorageSlots(items);
  const selectedItem=state.status==='ready'?items.find(item=>item.asset.badgeId===selected?.asset.badgeId):undefined;
  function reload(){setSelected(null);retry();}
  function toLogin(){onClose();router.push('/login');}
  const maxHeight=Math.max(180,height-insets.top-insets.bottom-32);

  return <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <View style={[s.overlay,{paddingTop:insets.top+16,paddingBottom:insets.bottom+16}]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="关闭储物箱"/>
      <View style={[s.frame,{maxHeight}]} accessibilityViewIsModal testID="cat-storage-panel">
        <View pointerEvents="none" style={s.topShine}/>
        <View style={s.header}>
          <StorageChestSprite open/>
          <View style={s.titleGroup}><Text style={s.title}>小咪储物箱</Text><Text style={s.count} testID="cat-storage-count">{state.status==='ready'?`已存放 ${items.length} / ${CAT_STORAGE_CAPACITY}`:state.status==='loading'?'正在整理用品…':'24 格收藏空间'}</Text></View>
          <Pressable style={({pressed})=>[s.close,pressed&&{opacity:.7}]} onPress={onClose} accessibilityRole="button" accessibilityLabel="关上储物箱"><PixelIcon name="x" size={24} color={WOOD.ink}/></Pressable>
        </View>
        <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
          <View style={s.inventory}>
            <View style={s.grid} testID="cat-storage-grid" onLayout={event=>setBoardWidth(event.nativeEvent.layout.width)}>
              {slots.map((item,index)=>item?<Pressable key={index} style={({pressed})=>[s.slot,{width:cellSize,height:cellSize},selectedItem?.asset.badgeId===item.asset.badgeId&&s.slotSelected,pressed&&{backgroundColor:'#FFE8B9'}]} onPress={()=>setSelected(item)} accessibilityRole="button" accessibilityLabel={`${item.asset.name}，已获得，选择物品`} accessibilityState={{selected:selectedItem?.asset.badgeId===item.asset.badgeId}} testID={`cat-storage-slot-${index}`}>
                <CatAssetSprite itemId={item.asset.itemId} size={spriteSize} decorative/>
              </Pressable>:<View key={index} style={[s.slot,{width:cellSize,height:cellSize}]} accessible accessibilityLabel={`空位 ${index+1}`} testID={`cat-storage-slot-${index}`}/>)}
            </View>
          </View>
          {state.status==='loading'&&<View style={s.message} testID="cat-storage-loading"><ActivityIndicator color={WOOD.ink}/><Text style={s.messageText}>正在查看小咪已获得的用品…</Text></View>}
          {state.status==='error'&&<View style={s.message} testID="cat-storage-error"><Text style={s.messageText}>暂时没能读到用品，请再试一次。</Text><Pressable onPress={reload} style={s.action} accessibilityRole="button"><Text style={s.actionText}>重新读取</Text></Pressable></View>}
          {state.status==='signed-out'&&<View style={s.message} testID="cat-storage-signed-out"><Text style={s.messageText}>登录后，就能看到自己的收藏。</Text><Pressable onPress={toLogin} style={s.action} accessibilityRole="button"><Text style={s.actionText}>去登录</Text></Pressable></View>}
          {state.status==='account-changed'&&<View style={s.message} testID="cat-storage-account-changed"><Text style={s.messageText}>账号已切换，请返回小屋后重新打开。</Text><Pressable onPress={onClose} style={s.action} accessibilityRole="button"><Text style={s.actionText}>返回小屋</Text></Pressable></View>}
          {state.status==='ready'&&items.length===0&&<View style={s.message} testID="cat-storage-empty"><Text style={s.emptyTitle}>箱子还是空的</Text><Text style={s.messageText}>完成学习成就，为小咪添第一件用品。</Text></View>}
        </ScrollView>
        <View pointerEvents="none" style={s.bottomRail}/>
      </View>
    </View>
  </Modal>;
}

const s=StyleSheet.create({
  overlay:{flex:1,paddingHorizontal:16,backgroundColor:'rgba(45,33,26,0.5)',alignItems:'center',justifyContent:'center'},
  frame:{width:'100%',maxWidth:580,backgroundColor:WOOD.paper,borderWidth:4,borderColor:WOOD.edge,borderRadius:3,borderBottomWidth:6,overflow:'hidden'},topShine:{height:4,backgroundColor:WOOD.light,borderBottomWidth:2,borderBottomColor:WOOD.side},
  header:{flexDirection:'row',alignItems:'center',gap:8,paddingLeft:8,paddingRight:10,paddingTop:10,paddingBottom:12},titleGroup:{flex:1,minWidth:0},title:{fontSize:23,lineHeight:31,fontWeight:'700',color:WOOD.ink},count:{fontSize:14,lineHeight:22,color:WOOD.muted,marginTop:2},
  close:{width:44,height:44,alignItems:'center',justifyContent:'center',backgroundColor:'#F6C77F',borderWidth:2,borderTopColor:WOOD.light,borderLeftColor:WOOD.light,borderRightColor:WOOD.side,borderBottomColor:WOOD.side,borderRadius:2},
  scroll:{flexGrow:0},content:{paddingHorizontal:12,paddingBottom:15},inventory:{backgroundColor:WOOD.body,borderWidth:2,borderColor:WOOD.side,padding:4},grid:{flexDirection:'row',flexWrap:'wrap',gap:3,justifyContent:'center'},
  slot:{alignItems:'center',justifyContent:'center',backgroundColor:WOOD.slot,borderWidth:2,borderTopColor:WOOD.slotTop,borderLeftColor:WOOD.slotTop,borderRightColor:WOOD.slotSide,borderBottomColor:WOOD.slotSide},slotSelected:{backgroundColor:'#FFE9BA',borderColor:'#7B5530'},
  message:{paddingHorizontal:6,paddingTop:18,alignItems:'center',gap:8},messageText:{fontSize:15,lineHeight:24,color:WOOD.ink,textAlign:'center'},emptyTitle:{fontSize:18,lineHeight:26,color:WOOD.ink,fontWeight:'700'},
  action:{marginTop:5,minHeight:44,paddingHorizontal:22,alignItems:'center',justifyContent:'center',backgroundColor:WOOD.side,borderBottomWidth:2,borderBottomColor:WOOD.edge,borderRadius:2},actionText:{fontSize:16,lineHeight:23,color:'#FFF3D7',fontWeight:'600'},
  bottomRail:{height:5,backgroundColor:WOOD.body,borderTopWidth:2,borderTopColor:WOOD.light},
});
