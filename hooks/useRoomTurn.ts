import {useCallback,useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,AppState} from 'react-native';
import {ROOM_TURN_DURATION,ROOM_TURN_FRAMES,planRoomTurn,type RoomStep,type RoomTurnPlan} from '@/shared/roomTurn';

export interface RoomTurnState {plan:RoomTurnPlan;frame:number;phase:'loading'|'playing';token:number}

/** One clock controls both scene and paws; rapid taps cannot interleave turns. */
export function useRoomTurn(enabled:boolean){
  const [index,setIndex]=useState(0);
  const [turn,setTurn]=useState<RoomTurnState|null>(null);
  const indexRef=useRef(0),turnRef=useRef<RoomTurnState|null>(null),serial=useRef(0);
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const mounted=useRef(true),reduced=useRef(false),foreground=useRef(AppState.currentState==='active');
  const clear=useCallback(()=>{if(timer.current){clearTimeout(timer.current);timer.current=undefined;}},[]);
  const finish=useCallback((token:number)=>{
    const current=turnRef.current;if(!current||current.token!==token)return;
    clear();indexRef.current=current.plan.to;turnRef.current=null;
    if(mounted.current){setIndex(indexRef.current);setTurn(null);}
  },[clear]);
  const loaded=useCallback((token:number)=>{
    const current=turnRef.current;if(!current||current.token!==token||current.phase==='playing')return;
    clear();const start=Date.now();
    const playing={...current,phase:'playing' as const};turnRef.current=playing;setTurn(playing);
    const tick=()=>{
      const active=turnRef.current;if(!active||active.token!==token||!mounted.current)return;
      const elapsed=Date.now()-start;
      if(elapsed>=ROOM_TURN_DURATION){finish(token);return;}
      const frame=Math.min(ROOM_TURN_FRAMES-2,Math.floor(elapsed/ROOM_TURN_DURATION*(ROOM_TURN_FRAMES-1)));
      if(frame!==active.frame){const next={...active,frame};turnRef.current=next;setTurn(next);}
      const nextAt=(frame+1)*ROOM_TURN_DURATION/(ROOM_TURN_FRAMES-1);
      timer.current=setTimeout(tick,Math.max(1,Math.ceil(nextAt-elapsed)));
    };
    timer.current=setTimeout(tick,Math.ceil(ROOM_TURN_DURATION/(ROOM_TURN_FRAMES-1)));
  },[clear,finish]);
  const start=useCallback((step:RoomStep)=>{
    if(!enabled||turnRef.current)return;
    const plan=planRoomTurn(indexRef.current,step);
    if(reduced.current||!foreground.current){indexRef.current=plan.to;setIndex(plan.to);return;}
    const next:RoomTurnState={plan,frame:0,phase:'loading',token:++serial.current};
    turnRef.current=next;setTurn(next);
    // Local atlas errors must not leave the UI locked in a loading turn.
    timer.current=setTimeout(()=>finish(next.token),4000);
  },[enabled,finish]);
  useEffect(()=>{
    mounted.current=true;
    const settle=()=>{const active=turnRef.current;if(active)finish(active.token);};
    AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(mounted.current){reduced.current=value;if(value)settle();}}).catch(()=>{});
    const motion=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{reduced.current=value;if(value)settle();});
    const app=AppState.addEventListener('change',status=>{foreground.current=status==='active';if(!foreground.current)settle();});
    return()=>{mounted.current=false;clear();turnRef.current=null;motion.remove();app.remove();};
  },[clear,finish]);
  useEffect(()=>{if(!enabled&&turnRef.current)finish(turnRef.current.token);},[enabled,finish]);
  return {index,turn,start,loaded,failed:finish};
}
