import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,AppState,Modal,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {useRouter} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useIsFocused} from '@react-navigation/native';
import {useCatStorage} from '@/hooks/useCatStorage';
import {catStorageSlots,catSupplySlots,type StoredCatAsset} from '@/shared/catStorage';
import {CatAssetSprite} from './CatAssetSprite';
import {PixelIcon} from './CottageIcons';
import {StorageChestSprite} from './StorageChestSprite';
import {PixelRoomCarousel} from './PixelRoomCarousel';
import type {CatSupplyBalance} from '@/services/catCareService';
import {consumeCatSupply,feedCatFood,getCatSupplyBalances,getFeedingStatus,type FeedingStatus} from '@/services/catCareService';
import {careFrameCount,careFrameInterval,catCareSoundCue} from '@/shared/catCareAnimation';
import {playCatSound,preloadCatSounds,stopCatSound} from '@/services/catSoundService';
import {CAT_ASSETS} from '@/shared/catAssets';
import {isCatTestAccount} from '@/services/catTestAccountService';

const WOOD={edge:'#573443',side:'#AA5F2A',body:'#E9A446',light:'#FFE58F',paper:'#FFF6DB',slot:'#FFE8B3',slotTop:'#C88B3C',slotSide:'#FFF5D8',ink:'#352B43',muted:'#6A596C'};

export function CatRoomWithStorage({userId}:{userId?:string}){
  const active=useIsFocused();
  const [open,setOpen]=useState(false);
  const [ownedItems,setOwnedItems]=useState<string[]>([]);
  const [supplies,setSupplies]=useState<CatSupplyBalance[]>([]);
  const [feeding,setFeeding]=useState<FeedingStatus>({fedToday:0,fullUntil:null,foodVisibleUntil:null});
  const [careOpen,setCareOpen]=useState(false);
  const [careMode,setCareMode]=useState<'root'|'snack'|'toy'|null>(null);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [interaction,setInteraction]=useState<{itemId:string;phase:number}|null>(null);
  const careTimer=useRef<ReturnType<typeof setInterval>|null>(null);
  const carePending=useRef(false);
  const refreshSeq=useRef(0);
  async function refresh(){
    if(!userId)return;
    const sequence=++refreshSeq.current;
    const [balance,status,ownedResult,testAccount]=await Promise.allSettled([
      getCatSupplyBalances(),getFeedingStatus(),
      (async()=>await (await import('@/services/supabaseClient')).supabase.from('cat_owned_items').select('item_id').eq('user_id',userId))(),
      isCatTestAccount(),
    ]);
    if(sequence!==refreshSeq.current)return;
    if(ownedResult.status==='fulfilled'&&!ownedResult.value.error&&testAccount.status==='fulfilled')
      setOwnedItems(testAccount.value?CAT_ASSETS.filter(asset=>asset.category!=='supply').map(asset=>asset.itemId):(ownedResult.value.data||[]).map(item=>item.item_id));
    if(balance.status==='fulfilled')setSupplies(balance.value);
    if(status.status==='fulfilled')setFeeding(status.value);
  }
  useEffect(()=>{refreshSeq.current++;setOpen(false);setCareOpen(false);setCareMode(null);setOwnedItems([]);setSupplies([]);setFeeding({fedToday:0,fullUntil:null,foodVisibleUntil:null});},[userId]);
  useEffect(()=>{if(active)refresh().catch(()=>{});},[active,userId]);
  useEffect(()=>{if(!active||!userId)return;const timer=setTimeout(()=>preloadCatSounds(['room-turn','storage-chest','meow','sleep-purr','lie-purr']),400);return()=>clearTimeout(timer);},[active,userId]);
  useEffect(()=>{if(!active)return;const timer=setInterval(()=>setFeeding(value=>({...value,fullUntil:value.fullUntil&&value.fullUntil>Date.now()?value.fullUntil:null,foodVisibleUntil:value.foodVisibleUntil&&value.foodVisibleUntil>Date.now()?value.foodVisibleUntil:null})),1000);return()=>clearInterval(timer);},[active]);
  useEffect(()=>{if(!active){refreshSeq.current++;setOpen(false);setCareOpen(false);setCareMode(null);stopAnimation();stopCatSound();}},[active]);
  useEffect(()=>{const listener=AppState.addEventListener('change',state=>{if(state!=='active'){refreshSeq.current++;setCareOpen(false);setCareMode(null);stopAnimation();stopCatSound();}});return()=>listener.remove();},[]);
  useEffect(()=>()=>{carePending.current=false;if(careTimer.current)clearInterval(careTimer.current);stopCatSound();},[]);
  return <>
    <PixelRoomCarousel userId={userId} storageOpen={open&&active} roomPaused={(open||careOpen||!!careMode)&&active} onOpenStorage={()=>{void playCatSound('storage-chest');setCareMode(null);refresh().catch(()=>{});setOpen(true);}} ownedItems={ownedItems} foodFull={!!feeding.foodVisibleUntil&&feeding.foodVisibleUntil>Date.now()} onOpenBowls={()=>{setCareMode(null);setNotice('');setCareOpen(true);refresh().catch(()=>{});}} onOpenCat={()=>{if(!careMode)void playCatSound('meow');setCareMode(mode=>mode?null:'root');setNotice('');refresh().catch(()=>{});}} careMode={careMode} supplies={supplies} notice={notice} busy={busy} onCareMode={setCareMode} onChooseCare={chooseCare} interaction={interaction}/>
    {open&&active&&<StoragePanel key={userId||'current-account'} userId={userId} onClose={()=>setOpen(false)}/>}
    {careOpen&&active&&<Modal transparent animationType="none" visible onRequestClose={()=>setCareOpen(false)}><View style={s.overlay}><Pressable style={StyleSheet.absoluteFill} onPress={()=>setCareOpen(false)}/><View style={s.carePanel}>
      <Text style={s.careTitle}>喂猫粮</Text>
      <ScrollView contentContainerStyle={{gap:10}}><Text style={s.careHint}>{!ownedItems.includes('food-bowl')?'获得饭碗后才能喂猫粮':!feeding.unlimited&&feeding.fedToday>=3?'今日已完成喂食':feeding.fullUntil&&feeding.fullUntil>Date.now()?'猫粮已喂，小咪吃完可再次操作':'给小咪喂一份猫粮？'}</Text>{ownedItems.includes('food-bowl')&&!feeding.fullUntil&&(feeding.unlimited||feeding.fedToday<3)&&<Pressable style={s.careAction} disabled={busy} onPress={async()=>{setBusy(true);setCareOpen(false);animate('cat-food',true);try{await feedCatFood();refreshSeq.current++;setFeeding(value=>({fedToday:value.fedToday+1,fullUntil:value.unlimited?null:Date.now()+10*60*1000,foodVisibleUntil:Date.now()+10*60*1000,unlimited:value.unlimited}));carePending.current=false;refresh().catch(()=>{});}catch(error){stopAnimation();setNotice(careError(error));setCareOpen(true);await refresh().catch(()=>{});}finally{setBusy(false);}}}><Text style={s.careActionText}>确认喂猫粮</Text></Pressable>}{!!notice&&<Text style={s.careHint}>{notice}</Text>}</ScrollView><Pressable style={s.careClose} onPress={()=>setCareOpen(false)}><Text>关闭</Text></Pressable>
    </View></View></Modal>}
  </>;
  async function chooseCare(itemId:string){
    if(busy)return;
    if(itemId==='cat-brush'||['laser-pointer','fur-ball','teaser-wand','cardboard-box'].includes(itemId)){
      if(!ownedItems.includes(itemId))return;
      setCareMode(null);animate(itemId);return;
    }
    if(careMode!=='snack'||!supplies.some(item=>item.itemId===itemId&&item.remaining>0))return;
    setBusy(true);setCareMode(null);animate(itemId,true);
    try{await consumeCatSupply(itemId);carePending.current=false;refresh().catch(()=>{});}
    catch(error){stopAnimation();setCareMode('snack');setNotice(careError(error));await refresh().catch(()=>{});}
    finally{setBusy(false);}
  }
  function stopAnimation(){carePending.current=false;if(careTimer.current)clearInterval(careTimer.current);careTimer.current=null;setInteraction(null);stopCatSound();}
  function animate(itemId:string,pending=false){if(careTimer.current)clearInterval(careTimer.current);carePending.current=pending;let phase=0;setInteraction({itemId,phase});const firstCue=catCareSoundCue(itemId,0);if(firstCue)void playCatSound(firstCue);careTimer.current=setInterval(()=>{phase++;if(carePending.current&&phase>=20)phase=itemId==='cat-food'?12:13;if(phase>=careFrameCount(itemId)){stopAnimation();}else{setInteraction({itemId,phase});const cue=catCareSoundCue(itemId,phase);if(cue)void playCatSound(cue);}},careFrameInterval(itemId));}
}

function careError(error:unknown){const message=String((error as {message?:string})?.message||error);if(message.includes('daily_limit'))return '今日已完成喂食';if(message.includes('bowl_full'))return '猫粮已喂，小咪吃完可再次操作';if(message.includes('supply_empty'))return '补给已用完，完成任务可以再次获得';return '操作未完成，请稍后再试';}

function StoragePanel({userId,onClose}:{userId?:string;onClose:()=>void}){
  const {state,retry}=useCatStorage(userId);
  const [selected,setSelected]=useState<StoredCatAsset|null>(null);
  const [selectedSupply,setSelectedSupply]=useState<CatSupplyBalance|null>(null);
  const {width,height}=useWindowDimensions();
  const insets=useSafeAreaInsets(),router=useRouter();
  const columns=width<360?4:width>=620&&height<550?8:6;
  const [boardWidth,setBoardWidth]=useState(0);
  const estimatedWidth=Math.min(580,width-32)-40;
  const cellSize=Math.floor(((boardWidth||estimatedWidth)-(columns-1)*3)/columns);
  const spriteSize=cellSize>=64?64:48;
  const items=state.status==='ready'?state.items:[];
  const supplies=state.status==='ready'?state.supplies.filter(item=>item.remaining>0):[];
  const slots=catStorageSlots(items);
  const supplySlots=catSupplySlots(state.status==='ready'?state.supplies:[]);
  const selectedItem=state.status==='ready'?items.find(item=>item.asset.badgeId===selected?.asset.badgeId):undefined;
  function reload(){setSelected(null);setSelectedSupply(null);retry();}
  function toLogin(){onClose();router.push('/login');}
  const maxHeight=Math.max(180,height-insets.top-insets.bottom-32);

  return <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <View style={[s.overlay,{paddingTop:insets.top+16,paddingBottom:insets.bottom+16}]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="关闭储物箱"/>
      <View style={[s.frame,{maxHeight}]} accessibilityViewIsModal testID="cat-storage-panel">
        <View pointerEvents="none" style={s.topShine}/>
        <View style={s.header}>
          <StorageChestSprite open/>
          <View style={s.titleGroup}><Text style={s.title}>小咪储物箱</Text><Text style={s.count} testID="cat-storage-count">{state.status==='ready'?`每日补给 ${supplies.length} 种 · 用品 ${items.length} 件`:state.status==='loading'?'正在整理小咪的物品…':'每日补给与用品'}</Text></View>
          <Pressable style={({pressed})=>[s.close,pressed&&{opacity:.7}]} onPress={onClose} accessibilityRole="button" accessibilityLabel="关上储物箱"><PixelIcon name="x" size={24} color={WOOD.ink}/></Pressable>
        </View>
        <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
          <Text style={s.sectionTitle}>每日补给</Text>
          <View style={s.inventory} testID="cat-storage-supplies">
            <View style={s.grid} onLayout={event=>setBoardWidth(event.nativeEvent.layout.width)}>{supplySlots.map((item,index)=>item?<Pressable key={item.itemId} onPress={()=>{setSelected(null);setSelectedSupply(item);}} accessibilityRole="button" accessibilityLabel={`${item.name}，剩余 ${item.remaining}`} style={[s.slot,{width:cellSize,height:cellSize},selectedSupply?.itemId===item.itemId&&s.slotSelected]} testID={`cat-storage-supply-${item.itemId}`}>
              <CatAssetSprite itemId={item.itemId} size={spriteSize} decorative/>
              <View style={s.quantity}><Text style={s.quantityText}>×{item.remaining}</Text></View>
            </Pressable>:<View key={index} style={[s.slot,{width:cellSize,height:cellSize}]} accessibilityLabel={`补给空位 ${index+1}`}/>)}</View>
          </View>
          <Text style={s.sectionTitle}>用品</Text>
          <View style={s.inventory}>
            <View style={s.grid} testID="cat-storage-grid" onLayout={event=>setBoardWidth(event.nativeEvent.layout.width)}>
              {slots.map((item,index)=>item?<Pressable key={index} style={({pressed})=>[s.slot,{width:cellSize,height:cellSize},selectedItem?.asset.badgeId===item.asset.badgeId&&s.slotSelected,pressed&&{backgroundColor:'#FFE8B9'}]} onPress={()=>{setSelectedSupply(null);setSelected(item);}} accessibilityRole="button" accessibilityLabel={`${item.asset.name}，已获得，选择物品`} accessibilityState={{selected:selectedItem?.asset.badgeId===item.asset.badgeId}} testID={`cat-storage-slot-${index}`}>
                <CatAssetSprite itemId={item.asset.itemId} size={spriteSize} decorative/>
              </Pressable>:<View key={index} style={[s.slot,{width:cellSize,height:cellSize}]} accessible accessibilityLabel={`空位 ${index+1}`} testID={`cat-storage-slot-${index}`}/>)}
            </View>
          </View>
          {state.status==='loading'&&<View style={s.message} testID="cat-storage-loading"><ActivityIndicator color={WOOD.ink}/><Text style={s.messageText}>正在查看小咪的物品…</Text></View>}
          {state.status==='error'&&<View style={s.message} testID="cat-storage-error"><Text style={s.messageText}>暂时没能读到用品，请再试一次。</Text><Pressable onPress={reload} style={s.action} accessibilityRole="button"><Text style={s.actionText}>重新读取</Text></Pressable></View>}
          {state.status==='signed-out'&&<View style={s.message} testID="cat-storage-signed-out"><Text style={s.messageText}>登录后，就能看到自己的收藏。</Text><Pressable onPress={toLogin} style={s.action} accessibilityRole="button"><Text style={s.actionText}>去登录</Text></Pressable></View>}
          {state.status==='account-changed'&&<View style={s.message} testID="cat-storage-account-changed"><Text style={s.messageText}>账号已切换，请返回小屋后重新打开。</Text><Pressable onPress={onClose} style={s.action} accessibilityRole="button"><Text style={s.actionText}>返回小屋</Text></Pressable></View>}
        </ScrollView>
        <View pointerEvents="none" style={s.bottomRail}/>
      </View>
    </View>
  </Modal>;
}

const s=StyleSheet.create({
  carePanel:{width:'90%',maxWidth:360,maxHeight:'80%',backgroundColor:'#FFF6DB',borderWidth:4,borderColor:'#573443',padding:18,gap:10},careTitle:{fontSize:21,fontWeight:'700',color:'#352B43',textAlign:'center'},careHint:{fontSize:15,lineHeight:23,color:'#352B43',textAlign:'center'},careAction:{minHeight:48,paddingHorizontal:12,backgroundColor:'#E9A446',borderWidth:2,borderColor:'#AA5F2A',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},careActionText:{fontSize:16,fontWeight:'700',color:'#352B43'},careClose:{minHeight:42,alignItems:'center',justifyContent:'center'},
  overlay:{flex:1,paddingHorizontal:16,backgroundColor:'rgba(45,33,26,0.5)',alignItems:'center',justifyContent:'center'},
  frame:{width:'100%',maxWidth:580,backgroundColor:WOOD.paper,borderWidth:4,borderColor:WOOD.edge,borderRadius:3,borderBottomWidth:6,overflow:'hidden'},topShine:{height:4,backgroundColor:WOOD.light,borderBottomWidth:2,borderBottomColor:WOOD.side},
  header:{flexDirection:'row',alignItems:'center',gap:8,paddingLeft:8,paddingRight:10,paddingTop:10,paddingBottom:12},titleGroup:{flex:1,minWidth:0},title:{fontSize:23,lineHeight:31,fontWeight:'700',color:WOOD.ink},count:{fontSize:14,lineHeight:22,color:WOOD.muted,marginTop:2},
  close:{width:44,height:44,alignItems:'center',justifyContent:'center',backgroundColor:'#F6C77F',borderWidth:2,borderTopColor:WOOD.light,borderLeftColor:WOOD.light,borderRightColor:WOOD.side,borderBottomColor:WOOD.side,borderRadius:2},
  scroll:{flexGrow:0},content:{paddingHorizontal:12,paddingBottom:15},inventory:{backgroundColor:WOOD.body,borderWidth:2,borderColor:WOOD.side,padding:4},grid:{flexDirection:'row',flexWrap:'wrap',gap:3,justifyContent:'center'},
  sectionTitle:{fontSize:18,fontWeight:'700',color:WOOD.ink,marginTop:10,marginBottom:6},emptySection:{padding:14,color:WOOD.ink,textAlign:'center'},quantity:{position:'absolute',right:1,bottom:1,minWidth:16,paddingHorizontal:1,backgroundColor:WOOD.paper,borderWidth:1,borderColor:WOOD.edge},quantityText:{fontSize:9,lineHeight:11,fontWeight:'700',color:WOOD.ink,textAlign:'center'},
  slot:{alignItems:'center',justifyContent:'center',backgroundColor:WOOD.slot,borderWidth:2,borderTopColor:WOOD.slotTop,borderLeftColor:WOOD.slotTop,borderRightColor:WOOD.slotSide,borderBottomColor:WOOD.slotSide},slotSelected:{backgroundColor:'#FFE9BA',borderColor:'#7B5530'},
  message:{paddingHorizontal:6,paddingTop:18,alignItems:'center',gap:8},messageText:{fontSize:15,lineHeight:24,color:WOOD.ink,textAlign:'center'},emptyTitle:{fontSize:18,lineHeight:26,color:WOOD.ink,fontWeight:'700'},
  action:{marginTop:5,minHeight:44,paddingHorizontal:22,alignItems:'center',justifyContent:'center',backgroundColor:WOOD.side,borderBottomWidth:2,borderBottomColor:WOOD.edge,borderRadius:2},actionText:{fontSize:16,lineHeight:23,color:'#FFF3D7',fontWeight:'600'},
  bottomRail:{height:5,backgroundColor:WOOD.body,borderTopWidth:2,borderTopColor:WOOD.light},
});
