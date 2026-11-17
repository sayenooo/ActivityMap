/** Account-owned activity favorites. Persist only UUIDs; activity data comes from Explore. */
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_FAVORITES=100;
export function normalizeFavoriteIds(value:unknown):string[]{
 if(!Array.isArray(value))return [];
 return [...new Set(value.filter((item):item is string=>
   typeof item==='string'&&uuid.test(item)).map(item=>item.toLowerCase()))]
   .slice(0,MAX_FAVORITES);
}
export function filterFavoriteActivities<T extends {id:string}>(
 events:T[],ids:string[],onlyFavorites:boolean,
):T[]{
 if(!onlyFavorites)return events;
 const valid=new Set(normalizeFavoriteIds(ids));
 return events.filter(item=>valid.has(item.id.toLowerCase()));
}
export function countUnavailableFavorites<T extends {id:string}>(
 ids:string[],currentlyDiscoverable:T[],
):number{
 const live=new Set(currentlyDiscoverable.map(item=>item.id.toLowerCase()));
 return normalizeFavoriteIds(ids).filter(id=>!live.has(id)).length;
}
