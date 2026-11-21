/**
 * v109 — Count public, time-valid events per category for Explore's visual
 * category shelf. No guessed inventory, network reads or private membership.
 */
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
