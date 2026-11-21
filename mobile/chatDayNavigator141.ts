/**
 * ActivityMap v141 — navigate only the currently loaded, authorized messages.
 * Day labels are already calculated by v132/v136; never parse private message
 * bodies, fabricate missing history, or issue a network request.
 */
export type LoadedMessage141={id:string;sent_at:string;deleted_at?:string|null};
export type DayChrome141={day?:string;dayLabel?:string};
export type LoadedDay141={id:string;index:number;label:string};
export type DayPage141={
  items:LoadedDay141[];
  page:number;
  pages:number;
  canOlder:boolean;
  canNewer:boolean;
};

export function loadedDayChoices141(
 messages:readonly LoadedMessage141[],
 chrome:readonly DayChrome141[],
):LoadedDay141[]{
 if(!Array.isArray(messages)||!Array.isArray(chrome)||
    messages.length!==chrome.length||messages.length>500)return [];
 const seen=new Set<string>();
 const seenMessageIds=new Set<string>();
 const result:LoadedDay141[]=[];
 for(let index=0;index<messages.length;index++){
  const row=messages[index];
  const detail=chrome[index];
  if(!row||typeof row.id!=='string'||row.id.length===0||
     row.id.length>128||row.id.startsWith('local-')||
     row.deleted_at||typeof row.sent_at!=='string'||
     !Number.isFinite(Date.parse(row.sent_at))||seenMessageIds.has(row.id))continue;
  const label=typeof detail?.day==='string'?detail.day:detail?.dayLabel;
  if(typeof label!=='string'||!label.trim()||label.length>80||
     /[\x00-\x1f\x7f]/.test(label)||seen.has(label))continue;
  seen.add(label);
  seenMessageIds.add(row.id);
  result.push({id:row.id,index,label});
 }
 return result;
}

/** Page 0 shows the most recently loaded six days; older pages go backward. */
export function loadedDayPage141(
 days:readonly LoadedDay141[],
 page:unknown,
 size=6,
):DayPage141{
 const empty:DayPage141={items:[],page:0,pages:0,canOlder:false,canNewer:false};
 if(!Array.isArray(days)||days.length===0||days.length>500||
    !Number.isSafeInteger(size)||size<1||size>12)return empty;
 const pages=Math.ceil(days.length/size);
 const current=typeof page==='number'&&Number.isSafeInteger(page)
   ?Math.min(Math.max(0,page),pages-1):0;
 const end=days.length-current*size;
 const start=Math.max(0,end-size);
 return {
  items:days.slice(start,end),page:current,pages,
  canOlder:current<pages-1,canNewer:current>0,
 };
}
