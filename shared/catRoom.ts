/** Fixed front-of-room landing point, matching the user's marked study rug.
 * All rooms share the same native camera. Expressive motions return here.
 */
export const CAT_ROOM_ANCHOR={x:166,y:278} as const;

/** Mirror the chest's outer edge at the left side of the room. */
export function roomBowlLeft(stageWidth:number,scale:number,bowlCount:number):number{
  const edge=Math.max(0,Math.floor((stageWidth-320*scale)/2));
  return edge+38*bowlCount*(scale-1)/2;
}

/** Align the bowls' visual center with the 48px chest center. */
export function roomBowlTop(scale:number,topTrim:number):number{
  const chestTop=(270-topTrim)*scale;
  return chestTop+24*scale-19;
}

/** Scene-space center and stopping point for 4px pellets above the bowl rim. */
export function foodBowlPelletGeometry(stageWidth:number,scale:number,topTrim:number,bowlCount:number){
  const visualLeft=roomBowlLeft(stageWidth,scale,bowlCount)-38*bowlCount*(scale-1)/2;
  const sceneLeft=(stageWidth-320*scale)/2;
  const centerX=(visualLeft-sceneLeft)/scale+19;
  const spriteTop=topTrim+(roomBowlTop(scale,topTrim)+19*(1-scale))/scale;
  return {centerX,stopY:spriteTop+7};
}
