import {createCatStorageReader} from '../shared/catStorage';
import {supabase} from './supabaseClient';
import {CAT_ASSETS} from '../shared/catAssets';
import {isCatTestAccount} from './catTestAccountService';

/** Read only: opening a chest cannot award, purchase, consume or move an item. */
export const readCatStorage=createCatStorageReader({
  async currentUserId(){
    const {data:{session},error}=await supabase.auth.getSession();
    if(error)throw error;
    return session?.user.id||null;
  },
  async readRecords(userId){
    const [owned,testAccount]=await Promise.all([
      supabase.from('cat_owned_items').select('user_id, item_id, obtained_at').eq('user_id',userId),
      isCatTestAccount(),
    ]);
    const {data,error}=owned;
    if(error)throw error;
    if(testAccount){
      const existing=new Set((data||[]).map(row=>row.item_id));
      return [...(data||[]),...CAT_ASSETS.filter(asset=>asset.category!=='supply'&&!existing.has(asset.itemId))
        .map(asset=>({user_id:userId,item_id:asset.itemId,obtained_at:null}))];
    }
    return data||[];
  },
});
