import {useEffect,useState} from 'react';
import {readCatStorage} from '@/services/catStorageService';
import type {CatStorageLoad} from '@/shared/catStorage';
import { getCatSupplyBalances, type CatSupplyBalance } from '@/services/catCareService';

type State=(Extract<CatStorageLoad,{status:'ready'}> & {supplies:CatSupplyBalance[]})|Exclude<CatStorageLoad,{status:'ready'}>|{status:'loading'|'error'};
/** Mounted only while the chest is open; nothing is shared across accounts. */
export function useCatStorage(userId?:string){
  const [state,setState]=useState<State>({status:'loading'});
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    setState({status:'loading'});
    getCatSupplyBalances().then(async supplies=>{const result=await readCatStorage(userId);return result.status==='ready'?{...result,supplies}:result;}).then(result=>{if(active)setState(result);})
      .catch(()=>{if(active)setState({status:'error'});});
    return()=>{active=false;};
  },[userId,attempt]);
  return {state,retry:()=>setAttempt(value=>value+1)};
}
