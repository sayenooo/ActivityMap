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
} as const;

export type ActivityCategoryVisual108={accent:string;tint:string;symbol:string};
export function activityCategoryVisual108(raw:string):ActivityCategoryVisual108{
 const value=(typeof raw==='string'?raw:'').toLowerCase();
 if(value==='music')return {accent:'#A44F91',tint:'#FCE9F6',symbol:'🎵'};
 if(value==='gaming')return {accent:'#6554C0',tint:'#EEE9FF',symbol:'🎮'};
 if(value==='technology')return {accent:'#2867B2',tint:'#E7F1FF',symbol:'💻'};
 if(value==='volunteering')return {accent:'#16866B',tint:'#E1F8F1',symbol:'🤝'};
 if(value==='food & drinks')return {accent:'#C47738',tint:'#FFF0DF',symbol:'🍽️'};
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
