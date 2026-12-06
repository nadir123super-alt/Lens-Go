import React,{useEffect,useState} from 'react';
import {Modal,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {CAT_ASSET_CATEGORIES,catAssetForBadge,catAssetProgress,type CatAssetBadge} from '@/shared/catAssets';
import {COTTAGE as C} from './CottageTheme';
import {PixelIcon} from './CottageIcons';
import {CatAssetSprite} from './CatAssetSprite';
import {getCatAssetsWithProgress} from '@/services/catAssetService';

type RecordBadge=Omit<CatAssetBadge,'asset'>;
export function CatAssetDetails({badge,onClose,newlyOwned=false}:{badge:RecordBadge|null;onClose:()=>void;newlyOwned?:boolean}){
  const asset=badge?catAssetForBadge(badge.id):undefined;
  const category=CAT_ASSET_CATEGORIES.find(group=>group.id===asset?.category);
  const hasProgress=!!badge?.progress&&badge.progress.target>0;
  const date=badge?.unlockedAt?new Date(badge.unlockedAt):null;
  const validDate=date&&!Number.isNaN(date.getTime());
  return <Modal visible={!!badge&&!!asset} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <View style={s.overlay}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="关闭物品详情"/>
      {badge&&asset&&<View style={s.card} accessibilityViewIsModal testID="cat-asset-detail">
        <View style={s.cardHeader}><Text style={s.eyebrow}>{newlyOwned?'小咪收到新用品':category?.name}</Text><Pressable onPress={onClose} style={s.close} accessibilityRole="button" accessibilityLabel="关闭详情"><PixelIcon name="x" size={24}/></Pressable></View>
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
          <View style={[s.art,{backgroundColor:category?.surface}]}><CatAssetSprite badgeId={badge.id} size={128} decorative/></View>
          <Text style={s.name}>{asset.name}{asset.category==='supply'?` ×${badge.quantity||0}`:''}</Text>
          <View style={[s.status,badge.unlocked?s.owned:s.waiting]}><PixelIcon name={badge.unlocked?'check':'lock'} size={16} color={badge.unlocked?C.green:C.muted}/><Text style={[s.statusText,{color:badge.unlocked?C.green:C.muted}]}>{asset.category==='supply'?'可重复获得':badge.unlocked?'已拥有':'待收集'}</Text></View>
          <View style={s.task}>
            <Text style={s.taskLabel}>获得方式</Text>
            <Text style={s.taskText}>{asset.obtainHint}</Text>
            {!badge.unlocked&&hasProgress&&<View style={s.progressSection}>
              <View style={s.progressLabels}><Text style={s.progressText}>当前进度</Text><Text style={s.progressText}>{badge.progress!.current} / {badge.progress!.target}</Text></View>
              <View style={s.track} accessibilityRole="progressbar" accessibilityValue={{min:0,max:badge.progress!.target,now:Math.min(badge.progress!.target,Math.max(0,badge.progress!.current))}}><View style={[s.fill,{width:`${catAssetProgress(badge.progress)*100}%`,backgroundColor:category?.ink}]}/></View>
            </View>}
          </View>
          {badge.unlocked&&validDate&&<Text style={s.date}>收藏于 {date!.getFullYear()}年{date!.getMonth()+1}月{date!.getDate()}日</Text>}
          <Pressable style={({pressed})=>[s.button,pressed&&{opacity:.8}]} onPress={onClose} accessibilityRole="button"><Text style={s.buttonText}>{newlyOwned?'好好收着':'知道了'}</Text></Pressable>
        </ScrollView>
      </View>}
    </View>
  </Modal>;
}
export function CatAssetUnlockModal({isVisible,badgeId,onClose}:{isVisible:boolean;badgeId:string;onClose:()=>void}){
  const [actual,setActual]=useState<CatAssetBadge|null>(null);
  useEffect(()=>{
    let live=true;
    if(!isVisible){setActual(null);return;}
    void getCatAssetsWithProgress().then(items=>{
      if(live)setActual(items.find(item=>item.id===badgeId&&item.unlocked)||null);
    }).catch(error=>console.warn('[CatAssets] 获得状态验证失败:',error));
    return()=>{live=false;};
  },[isVisible,badgeId]);
  return <CatAssetDetails badge={actual} onClose={onClose} newlyOwned/>;
}
const s=StyleSheet.create({
  overlay:{flex:1,backgroundColor:'rgba(52,43,37,0.6)',alignItems:'center',justifyContent:'center',paddingHorizontal:20,paddingVertical:28},
  card:{width:'100%',maxWidth:380,maxHeight:'100%',backgroundColor:C.surface,borderWidth:1,borderColor:C.wood,borderRadius:6,overflow:'hidden'},
  cardHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingLeft:22,paddingRight:8,paddingVertical:5,backgroundColor:C.cream,borderBottomWidth:1,borderBottomColor:C.outline},
  eyebrow:{fontSize:15,lineHeight:23,color:C.muted,fontWeight:'600'},close:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  content:{paddingHorizontal:24,paddingTop:22,paddingBottom:24,alignItems:'center'},art:{width:144,height:144,alignItems:'center',justifyContent:'center',borderRadius:4,marginBottom:16},
  name:{fontSize:28,lineHeight:38,fontWeight:'700',color:C.ink,textAlign:'center'},status:{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:11,paddingVertical:5,borderRadius:3,marginTop:9},owned:{backgroundColor:C.leaf},waiting:{backgroundColor:C.cream},statusText:{fontSize:14,lineHeight:21,fontWeight:'600'},
  task:{width:'100%',padding:16,marginTop:20,backgroundColor:C.background,borderRadius:3},taskLabel:{fontSize:14,lineHeight:22,color:C.muted,marginBottom:7},taskText:{fontSize:17,lineHeight:27,color:C.ink},
  progressSection:{marginTop:17},progressLabels:{flexDirection:'row',justifyContent:'space-between',marginBottom:8},progressText:{fontSize:14,lineHeight:21,color:C.muted},track:{height:7,backgroundColor:'#E5D7B9',borderRadius:1,overflow:'hidden'},fill:{height:7,borderRadius:1},date:{fontSize:14,lineHeight:23,color:C.muted,marginTop:16},
  button:{width:'100%',minHeight:52,alignItems:'center',justifyContent:'center',backgroundColor:C.primary,borderBottomWidth:3,borderBottomColor:C.primaryEdge,borderRadius:3,marginTop:22},buttonText:{fontSize:17,lineHeight:25,color:C.white,fontWeight:'700'},
});
