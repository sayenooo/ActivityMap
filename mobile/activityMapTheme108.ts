/**
 * ActivityMap v108 visual language. Original app identity: ink,
 * electric blue, lime accents, editorial activity cards and calm surfaces.
 * Pure design tokens — no network, permissions or account preferences.
 */
export const AM108={
  canvas:'#F7F8FC',surface:'#FFFFFF',ink:'#121A33',inkSoft:'#30405B',
  muted:'#697892',border:'#E2E8F2',primary:'#245BFF',
  primaryDark:'#153AB8',primarySoft:'#E9EEFF',
  lime:'#D9FF69',violet:'#8154E8',coral:'#F37D68',
  teal:'#16A589',mint:'#E1F8F1',
  radius:{card:22,button:15,pill:99},
  // v305: shared layout and type scale. Keep the original ActivityMap identity.
  spacing:{xs:4,sm:8,md:12,lg:16,xl:24,xxl:32},
  type:{caption:12,body:15,title:20,heading:28,display:34},
  textSecondary:'#52617A',
  line:'#D8E1EE',
  darkCanvas:'#141518',darkSurface:'#1D1D22',darkSelection:'#26344B',
  darkAccent:'#B7C8FF',
} as const;

export type ActivityCategoryVisual108={accent:string;tint:string;symbol:string};
export function activityCategoryVisual108(raw:string):ActivityCategoryVisual108{
 const value=(typeof raw==='string'?raw:'').toLowerCase();
 if(value==='technology')return {accent:AM108.violet,tint:'#F0E9FF',symbol:'💻'};
 if(value==='music')return {accent:'#D7528D',tint:'#FDE8F2',symbol:'🎵'};
 if(value==='food & drink')return {accent:'#C47738',tint:'#FFF0DF',symbol:'🍜'};
 if(value==='gaming')return {accent:AM108.primary,tint:'#E7EEFF',symbol:'🎮'};
 if(value==='volunteering')return {accent:AM108.teal,tint:'#E3F8F2',symbol:'🤝'};
 if(value==='career')return {accent:AM108.violet,tint:'#F0E9FF',symbol:'💼'};
 if(/sport|fit|gym|soccer|basket|run|lacrosse|yoga|tennis/.test(value))
   return {accent:AM108.primary,tint:'#E7EEFF',symbol:'🏃'};
 if(/study|learn|tech|cod|workshop|education/.test(value))
   return {accent:AM108.violet,tint:'#F0E9FF',symbol:'📚'};
 if(/art|museum|music|dance|paint|creative/.test(value))
   return {accent:'#D7528D',tint:'#FDE8F2',symbol:'🎨'};
 if(/hik(?:e|ing)|nature|walk|outdoor|travel/.test(value))
   return {accent:AM108.teal,tint:'#E3F8F2',symbol:'🌿'};
 if(/coffee|food|social|meet/.test(value))
   return {accent:'#C47738',tint:'#FFF0DF',symbol:'☕'};
 return {accent:AM108.primaryDark,tint:'#EDF1FF',symbol:'✦'};
}

/** Chats-inspired night surfaces, opt-in by screen. No state or API changes. */
export const NIGHT334={
  canvas:'#101014',surface:'#19191F',control:'#28292D',search:'#0B0C0F',
  border:'#35353E',text:'#F4F3F7',muted:'#B2B0BB',accent:'#D1B3FF',onAccent:'#21182C',
  greenSurface:'#20392F',greenText:'#A6E6C5',notice:'#3C3024',noticeText:'#F0D0A0',
  selection:'#40334F',dangerSurface:'#492B35',dangerText:'#FFC1C8',
} as const;
