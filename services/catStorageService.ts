import {createCatStorageReader} from '../shared/catStorage';
import {supabase} from './supabaseClient';

/** Read only: opening a chest cannot award, purchase, consume or move an item. */
export const readCatStorage=createCatStorageReader({
  async currentUserId(){
    const {data:{session},error}=await supabase.auth.getSession();
    if(error)throw error;
    return session?.user.id||null;
  },
  async readRecords(userId){
    const {data,error}=await supabase.from('user_achievements')
      .select('user_id, badge_id, unlocked_at').eq('user_id',userId);
    if(error)throw error;
    return data||[];
  },
});
