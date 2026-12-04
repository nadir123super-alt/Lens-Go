import {useEffect,useState} from 'react';
import {AppState} from 'react-native';
import {catAvatarUri,type UserCat} from '@/shared/userCat';
import {userCatClient} from '@/services/userCatService';

export function useUserCat(userId?:string){
  const [state,setState]=useState<{id:string;cat:UserCat|null}>({id:'',cat:null});
  useEffect(()=>{
    if(!userId)return;
    let active=true;
    const load=()=>{userCatClient.get(userId).then(cat=>{if(active)setState({id:userId,cat});}).catch(()=>{/* Never substitute a different account's cat. */});};
    load();
    const subscription=AppState.addEventListener('change',status=>{if(status==='active')load();});
    const retry=setInterval(load,60000);
    return()=>{active=false;subscription.remove();clearInterval(retry);};
  },[userId]);
  // Identity guard hides the previous account immediately, before effects run.
  const cached=userId?userCatClient.peek(userId):null;
  const cat=userId?(cached||(state.id===userId?state.cat:null)):null;
  return {cat,avatarUri:cat?.avatarUri||(userId?catAvatarUri(userId):null)};
}
