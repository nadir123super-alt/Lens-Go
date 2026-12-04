import {useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,AppState} from 'react-native';
import {CAT_CLIPS,initialCatAnimation,nextCatAnimation,type CatAnimationState} from '@/shared/catCompanion';

/** One running clock per visible companion; no hidden-screen/background timers. */
export function useCatAnimation(enabled:boolean){
  const [state,setState]=useState<CatAnimationState>(initialCatAnimation);
  const stateRef=useRef(state);
  useEffect(()=>{
    stateRef.current=initialCatAnimation();setState(stateRef.current);
    if(!enabled)return;
    let active=true,reduced=false,reduceKnown=false,foreground=AppState.currentState==='active';
    let timer:ReturnType<typeof setTimeout>|undefined;
    const stop=()=>{if(timer){clearTimeout(timer);timer=undefined;}};
    const publish=(next:CatAnimationState)=>{stateRef.current=next;if(active)setState(next);};
    const schedule=()=>{
      stop();if(!active||!foreground||reduced||!reduceKnown)return;
      const current=stateRef.current;
      timer=setTimeout(()=>{publish(nextCatAnimation(stateRef.current));schedule();},CAT_CLIPS[current.action].frames[current.frame]);
    };
    AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(active){reduced=value;reduceKnown=true;schedule();}}).catch(()=>{if(active){reduceKnown=true;schedule();}});
    const motion=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{
      reduced=value;if(value)publish(initialCatAnimation());schedule();
    });
    const app=AppState.addEventListener('change',status=>{
      foreground=status==='active';if(!foreground)publish(initialCatAnimation());schedule();
    });
    return()=>{active=false;stop();motion.remove();app.remove();};
  },[enabled]);
  return enabled?state:initialCatAnimation();
}
