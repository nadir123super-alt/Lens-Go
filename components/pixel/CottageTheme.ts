/** Room-matched UI. Kept separate so the deferred achievement page stays intact. */
export const COTTAGE={
  background:'#F6F8F1',surface:'#FFFEF7',ink:'#292D44',muted:'#596176',
  primary:'#356F46',primaryInk:'#225431',primaryEdge:'#20482F',
  leaf:'#BDEB72',outline:'#AEB6C5',white:'#FFFEF7',error:'#B13C50',
  wood:'#CD8D36',cream:'#FFF0C2',green:'#287344',greenEdge:'#1F4B33',
  sky:'#9DDFFF',skyInk:'#245AA5',peach:'#FFC28E',peachInk:'#A44126',
  gold:'#FFDC43',goldInk:'#735000',rose:'#FFB6D1',roseInk:'#8D244B',
  purple:'#CDB2FF',purpleInk:'#54318B',selected:'#B9EB69',warmEdge:'#704532',
  pinkPale:'#FFF0F6',pinkLight:'#FFD0E6',pink:'#F779B4',pinkDeep:'#932450',
  redPale:'#FFE3E5',redBright:'#F66C78',redDeep:'#98263A',lavenderPale:'#F4EBFF',
  callBackground:'#F7F0FF',violetLight:'#F0DFFF',violetDeep:'#713FB5',
  blue:'#52BDFF',blueEdge:'#1D68B1',blueLight:'#BBF2FF',
  lime:'#AFE74C',limeEdge:'#4E8A22',sun:'#FFD12E',sunEdge:'#BA691B',
  coral:'#FF8E68',coralEdge:'#B34538',violet:'#AD8BFF',violetEdge:'#6440B0',
} as const;
export const COTTAGE_TONES={
  vocabulary:{surface:COTTAGE.leaf,ink:COTTAGE.green},
  practice:{surface:COTTAGE.peach,ink:COTTAGE.peachInk},
  conversation:{surface:COTTAGE.sky,ink:COTTAGE.skyInk},
  search:{surface:COTTAGE.gold,ink:COTTAGE.goldInk},
  settings:{surface:COTTAGE.purple,ink:COTTAGE.purpleInk},
} as const;
export {COTTAGE as PIXEL,COTTAGE_TONES as PIXEL_TONES};
