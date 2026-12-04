/** Room-matched UI. Kept separate so the deferred achievement page stays intact. */
export const COTTAGE={
  background:'#FFF3D7',surface:'#FFFCF0',ink:'#443529',muted:'#75604D',
  primary:'#466D42',primaryInk:'#315934',primaryEdge:'#2F4B32',
  leaf:'#DDEAB4',outline:'#D0B58A',white:'#FFFBEF',error:'#A1443C',
  wood:'#C18A43',cream:'#F7E3B5',green:'#3F6D43',greenEdge:'#2E4D35',
  sky:'#D2E9F5',skyInk:'#2E6384',peach:'#FFDBB9',peachInk:'#995238',
  gold:'#FFE69B',goldInk:'#78551C',rose:'#F7CFD5',roseInk:'#974658',
  purple:'#E7D9F2',purpleInk:'#674A83',selected:'#DEEBBF',warmEdge:'#856037',
} as const;
export const COTTAGE_TONES={
  vocabulary:{surface:COTTAGE.leaf,ink:COTTAGE.green},
  practice:{surface:COTTAGE.peach,ink:COTTAGE.peachInk},
  conversation:{surface:COTTAGE.sky,ink:COTTAGE.skyInk},
  search:{surface:COTTAGE.gold,ink:COTTAGE.goldInk},
  settings:{surface:COTTAGE.purple,ink:COTTAGE.purpleInk},
} as const;
export {COTTAGE as PIXEL,COTTAGE_TONES as PIXEL_TONES};
