import {CAT_ASSETS,type CatAssetDefinition} from './catAssets';

export const CAT_STORAGE_CAPACITY=24;
export const CAT_SUPPLY_CAPACITY=8;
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
    if(row.user_id!==userId||typeof row.item_id!=='string')continue;
    if(row.unlocked===false)continue;
    if(!owned.has(row.item_id))owned.set(row.item_id,typeof row.obtained_at==='string'?row.obtained_at:null);
  }
  return CAT_ASSETS.flatMap(asset=>asset.category!=='supply'&&asset.itemId!=='food-bowl'&&asset.itemId!=='water-bowl'&&owned.has(asset.itemId)?[{asset,unlockedAt:owned.get(asset.itemId)!}]:[]);
}

export function catStorageSlots(items:readonly StoredCatAsset[]):(StoredCatAsset|null)[]{
  return Array.from({length:CAT_STORAGE_CAPACITY},(_,index)=>items[index]||null);
}

/** Keep eight cells while sorting available supplies by remaining quantity. */
export function catSupplySlots<T extends {itemId:string;remaining:number}>(supplies:readonly T[]):(T|null)[]{
  const supplyOrder=CAT_ASSETS.filter(asset=>asset.category==='supply').map(asset=>asset.itemId);
  const available=supplies.filter(item=>supplyOrder.includes(item.itemId)&&item.remaining>0)
    .sort((a,b)=>b.remaining-a.remaining||supplyOrder.indexOf(a.itemId)-supplyOrder.indexOf(b.itemId));
  return Array.from({length:CAT_SUPPLY_CAPACITY},(_,index)=>available[index]||null);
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
