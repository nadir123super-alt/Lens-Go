export const ROOM_TURN_FRAMES=24;
export const ROOM_TURN_COLUMNS=6;
export const ROOM_TURN_ROWS=4;
export const ROOM_TURN_DURATION=1050;
export const ROOM_IDS=['study','bedroom','kitchen','bathroom','living'] as const;
export const ROOM_LABELS=['书房','卧室','厨房','浴室','客厅'] as const;
export type RoomStep=-1|1;
export type CatHeading='left'|'right';
export interface RoomTurnPlan {from:number;to:number;atlas:number;step:RoomStep;catHeading:CatHeading}
export interface RoomTurnCatPose {orientation:'front'|'quarter'|'side';heading:CatHeading;frame:number}

export function planRoomTurn(index:number,step:RoomStep):RoomTurnPlan{
  const from=((index%ROOM_IDS.length)+ROOM_IDS.length)%ROOM_IDS.length;
  const to=(from+step+ROOM_IDS.length)%ROOM_IDS.length;
  return {from,to,atlas:step===1?from:to,step,catHeading:step===1?'right':'left'};
}
export function roomTurnAtlasFrame(plan:RoomTurnPlan,timelineFrame:number):number{
  const frame=Math.max(0,Math.min(ROOM_TURN_FRAMES-1,Math.floor(timelineFrame)));
  return plan.step===1?frame:ROOM_TURN_FRAMES-1-frame;
}
export function roomTurnCrop(frame:number):{left:number;top:number}{
  const n=Math.max(0,Math.min(ROOM_TURN_FRAMES-1,Math.floor(frame)));
  return {left:-(n%ROOM_TURN_COLUMNS)*320,top:-Math.floor(n/ROOM_TURN_COLUMNS)*352};
}
export function roomTurnCatPose(plan:RoomTurnPlan,timelineFrame:number):RoomTurnCatPose{
  const n=Math.max(0,Math.min(ROOM_TURN_FRAMES-1,Math.floor(timelineFrame)));
  const orientation=n===0||n===ROOM_TURN_FRAMES-1?'front':n<3||n>ROOM_TURN_FRAMES-4?'quarter':'side';
  return {orientation,heading:plan.catHeading,frame:Math.floor(n/2)%6};
}
