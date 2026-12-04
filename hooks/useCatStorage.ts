import {useEffect,useState} from 'react';
import {readCatStorage} from '@/services/catStorageService';
import type {CatStorageLoad} from '@/shared/catStorage';

type State=CatStorageLoad|{status:'loading'|'error'};
/** Mounted only while the chest is open; nothing is shared across accounts. */
export function useCatStorage(userId?:string){
  const [state,setState]=useState<State>({status:'loading'});
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    setState({status:'loading'});
    readCatStorage(userId).then(result=>{if(active)setState(result);})
      .catch(()=>{if(active)setState({status:'error'});});
    return()=>{active=false;};
  },[userId,attempt]);
  return {state,retry:()=>setAttempt(value=>value+1)};
}
