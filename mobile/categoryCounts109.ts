/**
 * v109 — Count public, time-valid events per category for Explore's visual
 * category shelf. No guessed inventory, network reads or private membership.
 */
// Fixed interests are available even before the first activity is published.
export const ACTIVITY_CATEGORIES = [
  'Sports', 'Study', 'Social', 'Arts', 'Outdoors', 'Food & Drinks',
  'Music', 'Gaming', 'Technology', 'Volunteering',
] as const;

export function availableActivityCategories(
  activities:ReadonlyArray<{category?:unknown}>,
):string[]{
  const names=new Map<string,string>(ACTIVITY_CATEGORIES.map(name=>[name.toLocaleLowerCase(),name]));
  const custom=new Map<string,string>();
  for(const activity of activities){
    if(typeof activity?.category!=='string')continue;
    const name=activity.category.trim(),key=name.toLocaleLowerCase();
    if(name&&name.length<=60&&!names.has(key)&&!custom.has(key))custom.set(key,name);
  }
  return [...names.values(),...Array.from(custom.values()).sort((a,b)=>a.localeCompare(b))];
}

export function categoryCounts109(
  activities:ReadonlyArray<{category?:unknown}>,
):Map<string,number>{
  const counts=new Map<string,number>();
  if(!Array.isArray(activities))return counts;
  for(const activity of activities){
    if(!activity||typeof activity.category!=='string')continue;
    const key=activity.category.trim().toLocaleLowerCase();
    if(!key||key.length>120)continue;
    counts.set(key,(counts.get(key)||0)+1);
  }
  return counts;
}
export function categoryCountText109(count:number):string{
  if(!Number.isSafeInteger(count)||count<0)return '0 activities';
  return count===1?'1 activity':count+' activities';
}
