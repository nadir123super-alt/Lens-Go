import type {BadgeDefinition} from '../services/achievementService';

export type AssetCategory = 'supply' | 'home' | 'surprise';
export interface CatAssetDefinition {
  badgeId:string;
  itemId:string;
  name:string;
  description:string;
  category:AssetCategory;
  obtainHint:string;
}

export const CAT_ASSETS:readonly CatAssetDefinition[] = [
  {badgeId:'first_practice',itemId:'cat-food',name:'猫粮',description:'小咪的日常口粮。',category:'supply',obtainHint:'每完成一次拍照识别获得一袋；每日签到也获得一袋'},
  {badgeId:'word_collector',itemId:'goat-milk',name:'羊奶粉',description:'暖暖的羊奶粉。',category:'supply',obtainHint:'每新增 3 个完成拍照识别的不同日期获得一袋'},
  {badgeId:'perfect_score',itemId:'cat-puree',name:'猫条',description:'小咪最爱的小奖励。',category:'supply',obtainHint:'每完成 3 次得分不低于 80 的口语练习获得一根'},
  {badgeId:'golden_tongue',itemId:'cat-can',name:'猫罐头',description:'一罐好滋味。',category:'supply',obtainHint:'每完成 5 次得分不低于 90 的口语练习获得一罐'},
  {badgeId:'repeater',itemId:'chew-stick',name:'磨牙棒',description:'给小咪磨磨牙。',category:'supply',obtainHint:'每完整听完 30 次单词发音获得一根'},
  {badgeId:'vocab_master_500',itemId:'freeze-dried',name:'冻干小零食',description:'酥酥的小奖励。',category:'supply',obtainHint:'每新增掌握 15 个不同单词获得一袋'},
  {badgeId:'deep_talk',itemId:'dried-fish',name:'小鱼干',description:'香香的小鱼干。',category:'supply',obtainHint:'每完成 5 次至少 3 分钟的有效 AI 通话获得一份'},
  {badgeId:'study_enthusiast',itemId:'cat-grass',name:'猫草',description:'给小咪的一抹绿色。',category:'supply',obtainHint:'每新增 14 个学习日获得一份'},
  {badgeId:'first_word',itemId:'food-bowl',name:'饭碗',description:'小咪的第一只饭碗。',category:'home',obtainHint:'首次成功完成拍照识别'},
  {badgeId:'voice_on',itemId:'water-bowl',name:'水碗',description:'清清的水碗。',category:'home',obtainHint:'首次完成口语练习'},
  {badgeId:'vocab_master_50',itemId:'cat-brush',name:'猫梳子',description:'给小咪梳毛。',category:'home',obtainHint:'累计掌握 10 个不同单词'},
  {badgeId:'persistent_learner',itemId:'bib',name:'口水巾',description:'小咪的口水巾。',category:'home',obtainHint:'累计学习 7 天'},
  {badgeId:'vocab_master_10',itemId:'litter-box',name:'猫砂盆',description:'小咪的猫砂盆。',category:'home',obtainHint:'累计完成 20 次口语练习'},
  {badgeId:'light_catcher',itemId:'cat-bed',name:'猫窝',description:'软软的小窝。',category:'home',obtainHint:'累计完成 10 次至少 3 分钟的有效 AI 通话'},
  {badgeId:'unforgettable',itemId:'cat-carrier',name:'猫咪外出包',description:'一起去看新风景。',category:'home',obtainHint:'累计掌握 100 个不同单词，且学习 30 天'},
  {badgeId:'quick_scanner',itemId:'laser-pointer',name:'激光笔',description:'跟着光点跑。',category:'surprise',obtainHint:'累计拍照识别 10 个不同单词'},
  {badgeId:'eloquent_speaker',itemId:'fur-ball',name:'毛球',description:'软乎乎的毛球。',category:'surprise',obtainHint:'累计完成 10 次口语练习'},
  {badgeId:'chatterbox',itemId:'teaser-wand',name:'逗猫棒',description:'陪小咪玩一会儿。',category:'surprise',obtainHint:'累计完成 5 次有效 AI 通话'},
  {badgeId:'vocab_master_100',itemId:'cardboard-box',name:'纸箱子',description:'小咪爱玩的纸箱。',category:'surprise',obtainHint:'累计掌握 20 个不同单词'},
  {badgeId:'midnight_learner',itemId:'scratch-board',name:'猫抓板',description:'给小爪子一个去处。',category:'surprise',obtainHint:'累计学习 14 天'},
  {badgeId:'afternoon_translator',itemId:'cat-tree',name:'猫爬架',description:'小咪的瞭望台。',category:'surprise',obtainHint:'累计完成 20 次口语练习，其中 5 次得分不低于 90'},
  {badgeId:'street_reporter',itemId:'cat-wheel',name:'小猫跑步机',description:'跑得有声有色。',category:'surprise',obtainHint:'累计完成 15 次有效 AI 通话，其中 5 次至少 3 分钟'},
];

export const CAT_ASSET_CATEGORIES = [
  {id:'supply',name:'每日补给',surface:'#FCE6B5',ink:'#8A5B12'},
  {id:'home',name:'生活用品',surface:'#CFEBFF',ink:'#245AA5'},
  {id:'surprise',name:'日常小惊喜',surface:'#FFD5E0',ink:'#8D244B'},
] as const;
const byBadge = new Map(CAT_ASSETS.map(asset=>[asset.badgeId,asset]));
export const catAssetForBadge = (badgeId:string) => byBadge.get(badgeId);
export type CatAssetBadge = BadgeDefinition & {unlocked:boolean;unlockedAt:string|null;asset:CatAssetDefinition;quantity?:number};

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
