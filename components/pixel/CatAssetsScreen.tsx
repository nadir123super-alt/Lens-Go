import { PixelPanelTrim } from './PixelPanelTrim';
import React,{useCallback,useRef,useState} from 'react';
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useRouter} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {getCatAssetsWithProgress} from '@/services/catAssetService';
import {supabase} from '@/services/supabaseClient';
import {CAT_ASSET_CATEGORIES,catAssetProgress,type CatAssetBadge} from '@/shared/catAssets';
import {CatAssetSprite} from './CatAssetSprite';
import {CatAssetDetails} from './CatAssetDetails';
import {PixelIcon} from './CottageIcons';
import {COTTAGE as C} from './CottageTheme';

type Filter='all'|'owned'|'waiting';
type LoadState='loading'|'ready'|'error'|'signed-out';

export default function CatAssetsScreen(){
  const insets=useSafeAreaInsets(),router=useRouter();
  const [assets,setAssets]=useState<CatAssetBadge[]>([]);
  const [state,setState]=useState<LoadState>('loading');
  const [filter,setFilter]=useState<Filter>('all');
  const [selected,setSelected]=useState<CatAssetBadge|null>(null);
  const [gridWidth,setGridWidth]=useState(0);
  const request=useRef(0);
  const loadedFor=useRef<string|null>(null);
  const load=useCallback(async()=>{
    const token=++request.current;
    setState('loading');
    try{
      const {data:{user}}=await supabase.auth.getUser();
      if(token!==request.current)return;
      if(!user){loadedFor.current=null;setAssets([]);setSelected(null);setState('signed-out');return;}
      if(loadedFor.current!==user.id){setAssets([]);setSelected(null);loadedFor.current=user.id;}
      const badges=await getCatAssetsWithProgress();
      if(token!==request.current)return;
      setAssets(badges);setState('ready');
    }catch{
      if(token===request.current)setState('error');
    }
  },[]);
  useFocusEffect(useCallback(()=>{void load();return()=>{request.current++;};},[load]));
  const owned=assets.filter(item=>item.asset.category!=='supply'&&item.unlocked).length;
  const total=assets.filter(item=>item.asset.category!=='supply').length;
  const visible=assets.filter(item=>filter==='all'||(filter==='owned'?item.unlocked:!item.unlocked));
  // Match the original achievement cards: three columns, 10px gaps, height = width + 8.
  const cellWidth=gridWidth>0?(gridWidth-20)/3:undefined;
  const iconSize=cellWidth&&cellWidth<100?48:64;
  const close=()=>setSelected(null);

  function renderItem(item:CatAssetBadge){
    const group=CAT_ASSET_CATEGORIES.find(category=>category.id===item.asset.category)!;
    return <Pressable key={item.id} testID={`asset-cell-${item.asset.itemId}`} onPress={()=>setSelected(item)} accessibilityRole="button" accessibilityLabel={`${item.asset.name}，${item.unlocked?'已拥有':'待收集'}，查看获得方式`} style={({pressed})=>[s.item,{width:cellWidth,height:cellWidth?cellWidth+8:undefined,backgroundColor:item.unlocked?group.surface:C.surface,borderColor:item.unlocked?'#B5C294':C.outline},!cellWidth&&{width:'31%',aspectRatio:1},pressed&&{opacity:.8}]}>
      <PixelPanelTrim kind="slot" />
      <View style={[s.itemArt,{width:iconSize,height:iconSize}]}><CatAssetSprite badgeId={item.id} size={iconSize} locked={!item.unlocked} decorative/></View>
      <View style={[s.check,{backgroundColor:item.unlocked?group.surface:C.surface}]}><PixelIcon name={item.unlocked?'check':'lock'} size={16} color={item.unlocked?group.ink:C.muted}/></View>
      <Text style={[s.itemName,!item.unlocked&&{color:C.muted}]} numberOfLines={1}>{item.asset.name}{item.asset.category==='supply'?` ×${item.quantity||0}`:''}</Text>
      {!item.unlocked&&item.progress&&item.progress.target>0&&<View style={s.miniTrack}><View style={[s.miniFill,{backgroundColor:group.ink,width:`${catAssetProgress(item.progress)*100}%`}]}/></View>}
    </Pressable>;
  }

  return <View style={s.screen}><StatusBar style="dark"/>
    <View style={[s.frame,{paddingTop:insets.top}]}>
      <View style={s.header}>
        <Pressable onPress={()=>router.back()} style={s.back} accessibilityRole="button" accessibilityLabel="返回小屋"><PixelIcon name="arrow-left" size={24}/></Pressable>
        <Text style={s.title}>小咪资产</Text>
      </View>
      {state==='loading'&&total===0?<View style={s.center} testID="cat-assets-loading"><ActivityIndicator color={C.primary}/><Text style={s.stateText}>正在打开小咪的收藏柜…</Text></View>:
      state==='signed-out'?<View style={s.center} testID="cat-assets-signed-out"><CatAssetSprite itemId="cardboard-box" size={128}/><Text style={s.stateTitle}>小咪的用品，等你回来</Text><Text style={s.stateText}>登录后，查看自己收集到的用品。</Text><Pressable style={s.retry} onPress={()=>router.push('/login')} accessibilityRole="button"><Text style={s.retryText}>去登录</Text></Pressable></View>:
      state==='error'&&total===0?<View style={s.center} testID="cat-assets-error"><PixelIcon name="wifi-off" size={48}/><Text style={s.stateTitle}>收藏柜暂时没打开</Text><Text style={s.stateText}>网络有些不顺，稍后再试一次。</Text><Pressable style={s.retry} onPress={()=>void load()} accessibilityRole="button"><Text style={s.retryText}>重新打开</Text></Pressable></View>:
      <ScrollView testID="cat-assets-scroll" contentContainerStyle={[s.content,{paddingBottom:insets.bottom+32}]} showsVerticalScrollIndicator={false}>
        <View style={s.hero} testID="cat-assets-summary">
          <PixelPanelTrim kind="sign" />
          <Text style={s.heroLabel} testID="cat-assets-summary-title">小咪收藏柜</Text>
          <Text style={s.heroCount} testID="cat-assets-summary-count">用品 {owned}/{total} 件</Text>
        </View>
        {state==='error'&&<View style={s.errorBanner}><Text style={s.errorText}>暂时无法更新，已保留上次的收藏记录。</Text><Pressable onPress={()=>void load()} style={s.inlineRetry} accessibilityRole="button"><Text style={s.inlineRetryText}>重试</Text></Pressable></View>}
        <View style={s.filters} accessibilityRole="tablist">
          {([{id:'all',label:'全部',count:assets.length},{id:'owned',label:'已拥有',count:assets.filter(item=>item.unlocked).length},{id:'waiting',label:'待收集',count:assets.filter(item=>!item.unlocked).length}] as const).map(option=><Pressable key={option.id} testID={`asset-filter-${option.id}`} onPress={()=>setFilter(option.id)} accessibilityRole="tab" accessibilityState={{selected:filter===option.id}} style={[s.filter,filter===option.id&&s.filterActive]}><Text style={[s.filterText,filter===option.id&&s.filterTextActive]}>{option.label} {option.count}</Text></Pressable>)}
        </View>
        {visible.length===0?<View style={s.empty} testID="cat-assets-empty"><CatAssetSprite itemId="cardboard-box" size={64} decorative/><Text style={s.stateTitle}>{filter==='owned'?'第一件用品，正在路上':filter==='waiting'?'小咪的用品收集齐了':'收藏柜还在整理中'}</Text><Text style={s.stateText}>{filter==='owned'?'从拍照识别一个单词开始吧。':filter==='waiting'?'每一份小收藏，都有你的陪伴。':'稍后再来看看小咪的新收藏。'}</Text></View>:
          CAT_ASSET_CATEGORIES.map((group,index)=>{
            const items=visible.filter(item=>item.asset.category===group.id);
            if(!items.length)return null;
            const allInGroup=assets.filter(item=>item.asset.category===group.id);
            const groupOwned=allInGroup.filter(item=>item.unlocked).length;
            return <View key={group.id} style={s.section} testID={`asset-group-${group.id}`}>
              <View style={s.sectionHeader}><View style={[s.chapter,{backgroundColor:group.surface}]}><Text style={[s.chapterText,{color:group.ink}]}>{index+1}</Text></View><Text style={s.sectionTitle}>{group.name}</Text><Text style={s.sectionCount}>{groupOwned} / {allInGroup.length}</Text></View>
              <View style={s.grid} onLayout={event=>setGridWidth(event.nativeEvent.layout.width)}>{items.map(renderItem)}</View>
            </View>;
          })}
      </ScrollView>}
      <CatAssetDetails badge={selected} onClose={close}/>
    </View>
  </View>;
}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:C.background},frame:{flex:1,width:'100%',maxWidth:480,alignSelf:'center'},header:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:16,paddingTop:6,paddingBottom:14},back:{width:44,height:44,alignItems:'center',justifyContent:'center'},title:{fontSize:28,lineHeight:38,fontWeight:'700',color:C.ink,flex:1},content:{paddingHorizontal:20,paddingTop:2},
  hero:{backgroundColor:'#E4EDCF',borderRadius:4,minHeight:64,paddingHorizontal:18,paddingVertical:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,marginBottom:18},heroLabel:{fontSize:18,lineHeight:26,color:C.primaryInk,fontWeight:'600',flexShrink:1},heroCount:{fontSize:18,lineHeight:26,color:C.primaryInk,fontWeight:'600',textAlign:'right',flexShrink:0},
  filters:{flexDirection:'row',gap:7,padding:4,backgroundColor:'#EFDFBC',borderRadius:4,marginBottom:25},filter:{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',paddingHorizontal:3,borderRadius:2},filterActive:{backgroundColor:C.surface,borderBottomWidth:2,borderBottomColor:C.wood},filterText:{fontSize:15,lineHeight:22,color:C.muted},filterTextActive:{color:C.ink,fontWeight:'700'},
  section:{marginBottom:24},sectionHeader:{flexDirection:'row',alignItems:'center',gap:9,marginBottom:12},chapter:{width:26,height:26,justifyContent:'center',alignItems:'center',borderRadius:2},chapterText:{fontSize:15,lineHeight:23,fontWeight:'700'},sectionTitle:{fontSize:19,lineHeight:28,color:C.ink,fontWeight:'700',flex:1},sectionCount:{fontSize:14,lineHeight:22,color:C.muted},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:10},
  item:{alignItems:'center',justifyContent:'center',paddingHorizontal:4,paddingVertical:8,borderWidth:1.5,borderRadius:3},
  itemArt:{alignItems:'center',justifyContent:'center',marginBottom:2},
  check:{position:'absolute',right:4,top:4,width:18,height:18,alignItems:'center',justifyContent:'center',borderRadius:2},
  itemName:{fontSize:15,lineHeight:21,color:C.ink,fontWeight:'600',textAlign:'center'},
  miniTrack:{position:'absolute',left:10,right:10,bottom:6,height:3,backgroundColor:'#E3D3B3',overflow:'hidden'},miniFill:{height:3},
  center:{flex:1,alignItems:'center',justifyContent:'center',padding:26},stateTitle:{fontSize:21,lineHeight:30,fontWeight:'700',color:C.ink,textAlign:'center',marginTop:15},stateText:{fontSize:16,lineHeight:26,color:C.muted,textAlign:'center',marginTop:9},retry:{minHeight:52,marginTop:24,paddingHorizontal:28,alignItems:'center',justifyContent:'center',backgroundColor:C.primary,borderRadius:3},retryText:{fontSize:17,lineHeight:25,color:C.white,fontWeight:'600'},empty:{paddingVertical:40,alignItems:'center',paddingHorizontal:15},errorBanner:{backgroundColor:C.peach,padding:12,marginBottom:14,flexDirection:'row',alignItems:'center'},errorText:{fontSize:14,lineHeight:23,color:C.peachInk,flex:1},inlineRetry:{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center'},inlineRetryText:{fontSize:15,color:C.peachInk,fontWeight:'700'},
});
