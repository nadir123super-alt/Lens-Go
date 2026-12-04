import type {BadgeDefinition} from '../services/achievementService';

export type AssetCategory = BadgeDefinition['category'];
export interface CatAssetDefinition {
  badgeId:string;
  itemId:string;
  name:string;
  description:string;
  category:AssetCategory;
}

/** Display identity only. Existing achievement IDs, checks and saved records stay intact. */
export const CAT_ASSETS:readonly CatAssetDefinition[] = [
  {badgeId:'first_word',itemId:'food-bowl',name:'饭碗',description:'小咪的第一只饭碗，盛下热热闹闹的每一天。',category:'basic'},
  {badgeId:'first_practice',itemId:'cat-food',name:'猫粮',description:'给小咪备好口粮，也给自己的进步多一点耐心。',category:'basic'},
  {badgeId:'voice_on',itemId:'water-bowl',name:'水碗',description:'一碗清水，和小咪一起把日常过得有滋有味。',category:'basic'},
  {badgeId:'perfect_score',itemId:'cat-puree',name:'猫条',description:'今天表现这么好，值得为小咪添一份小奖励。',category:'basic'},
  {badgeId:'persistent_learner',itemId:'bib',name:'口水巾',description:'系好小围巾，认真吃饭，也认真长大。',category:'basic'},
  {badgeId:'word_collector',itemId:'goat-milk',name:'羊奶粉',description:'把每天的小小积累，装进一罐温柔的陪伴。',category:'basic'},
  {badgeId:'eloquent_speaker',itemId:'fur-ball',name:'毛球',description:'一颗软乎乎的毛球，留住小咪的好奇心。',category:'basic'},
  {badgeId:'vocab_master_10',itemId:'litter-box',name:'猫砂盆',description:'小咪的家又齐全了一点，舒服自在最重要。',category:'basic'},
  {badgeId:'vocab_master_50',itemId:'cat-brush',name:'猫梳子',description:'梳开细细的毛，也理顺一路学来的新知识。',category:'basic'},
  {badgeId:'golden_tongue',itemId:'cat-can',name:'猫罐头',description:'藏一罐好滋味，庆祝你和小咪的这一小步。',category:'advanced'},
  {badgeId:'repeater',itemId:'chew-stick',name:'磨牙棒',description:'慢慢磨，慢慢练，耐心会留下自己的痕迹。',category:'advanced'},
  {badgeId:'quick_scanner',itemId:'laser-pointer',name:'激光笔',description:'跟着一小束好奇心，发现生活里的新东西。',category:'advanced'},
  {badgeId:'deep_talk',itemId:'dried-fish',name:'小鱼干',description:'给认真陪伴的小咪，留一份香香的小惊喜。',category:'advanced'},
  {badgeId:'chatterbox',itemId:'teaser-wand',name:'逗猫棒',description:'轻轻一晃，又是一个想和小咪分享的好日子。',category:'advanced'},
  {badgeId:'study_enthusiast',itemId:'cat-grass',name:'猫草',description:'小小的嫩芽，记录一天天长起来的坚持。',category:'advanced'},
  {badgeId:'vocab_master_100',itemId:'cardboard-box',name:'纸箱子',description:'不必多华丽，一只纸箱也能装下许多快乐。',category:'advanced'},
  {badgeId:'vocab_master_500',itemId:'freeze-dried',name:'冻干零食',description:'这份酥酥的小奖励，属于一路坚持的你们。',category:'advanced'},
  {badgeId:'midnight_learner',itemId:'scratch-board',name:'猫抓板',description:'给小爪子一个去处，给小咪的家添点安心。',category:'fun'},
  {badgeId:'light_catcher',itemId:'cat-bed',name:'猫窝',description:'一处软软的小角落，装得下阳光和好梦。',category:'fun'},
  {badgeId:'afternoon_translator',itemId:'cat-tree',name:'猫爬架',description:'把视野抬高一点，小咪也有自己的瞭望台。',category:'fun'},
  {badgeId:'street_reporter',itemId:'cat-wheel',name:'小猫跑步机',description:'转过一圈又一圈，把普通日子跑得有声有色。',category:'fun'},
  {badgeId:'unforgettable',itemId:'cat-carrier',name:'猫咪外出包',description:'收好熟悉的小日常，也准备一起去看新风景。',category:'fun'},
];

export const CAT_ASSET_CATEGORIES = [
  {id:'basic',name:'初来小咪家',surface:'#E4EDCF',ink:'#3F6D43'},
  {id:'advanced',name:'陪伴慢慢长',surface:'#D9EAF1',ink:'#2E6384'},
  {id:'fun',name:'日常小惊喜',surface:'#F4D8D8',ink:'#974658'},
] as const;
const byBadge = new Map(CAT_ASSETS.map(asset=>[asset.badgeId,asset]));
export const catAssetForBadge = (badgeId:string) => byBadge.get(badgeId);
export type CatAssetBadge = BadgeDefinition & {unlocked:boolean;unlockedAt:string|null;asset:CatAssetDefinition};

export function mapCatAssets(badges:readonly (BadgeDefinition & {unlocked:boolean;unlockedAt:string|null})[]):CatAssetBadge[] {
  const byId=new Map(badges.map(badge=>[badge.id,badge]));
  return CAT_ASSETS.flatMap(asset=>{
    const badge=byId.get(asset.badgeId);
    return badge?[{...badge,asset}]:[];
  });
}
export function catAssetHint(hint:string):string {
  return hint.replace(/即可解锁/g,'即可获得').replace(/解锁/g,'获得').replace(/AI 实时通话|AI 通话/g,'口语对话');
}
export function catAssetProgress(progress:BadgeDefinition['progress']):number {
  if(!progress||!Number.isFinite(progress.target)||progress.target<=0||!Number.isFinite(progress.current))return 0;
  return Math.max(0,Math.min(1,progress.current/progress.target));
}
