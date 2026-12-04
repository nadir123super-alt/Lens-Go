import {CAT_ASSETS,type CatAssetDefinition} from './catAssets';

export const CAT_STORAGE_CAPACITY=24;
export interface StoredCatAsset {asset:CatAssetDefinition;unlockedAt:string|null}
export type CatStorageLoad =
  | {status:'ready';userId:string;items:StoredCatAsset[]}
  | {status:'signed-out'|'account-changed'};

/** Membership in this user's saved achievement records is the only admission rule. */
export function collectedCatAssets(records:unknown,userId:string):StoredCatAsset[]{
  if(!userId||!Array.isArray(records))return [];
  const owned=new Map<string,string|null>();
  for(const record of records){
    if(!record||typeof record!=='object')continue;
    const row=record as Record<string,unknown>;
    if(row.user_id!==userId||typeof row.badge_id!=='string')continue;
    if(row.unlocked===false)continue;
    if(!owned.has(row.badge_id))owned.set(row.badge_id,typeof row.unlocked_at==='string'?row.unlocked_at:null);
  }
  return CAT_ASSETS.flatMap(asset=>owned.has(asset.badgeId)?[{asset,unlockedAt:owned.get(asset.badgeId)!}]:[]);
}

export function catStorageSlots(items:readonly StoredCatAsset[]):(StoredCatAsset|null)[]{
  return Array.from({length:CAT_STORAGE_CAPACITY},(_,index)=>items[index]||null);
}

export function createCatStorageReader(deps:{currentUserId:()=>Promise<string|null>;readRecords:(userId:string)=>Promise<unknown>}){
  return async(expectedUserId?:string):Promise<CatStorageLoad>=>{
    const userId=await deps.currentUserId();
    if(!userId)return {status:'signed-out'};
    if(expectedUserId&&userId!==expectedUserId)return {status:'account-changed'};
    const records=await deps.readRecords(userId);
    const current=await deps.currentUserId();
    if(current!==userId)return {status:current?'account-changed':'signed-out'};
    return {status:'ready',userId,items:collectedCatAssets(records,userId)};
  };
}
