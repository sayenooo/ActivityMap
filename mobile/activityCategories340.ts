/** Shared public category options for discovery and organizer drafts. */
export const ACTIVITY_CATEGORIES340 = [
  'Sports', 'Study', 'Social', 'Arts', 'Outdoors',
  'Technology', 'Music', 'Food & Drink', 'Gaming', 'Volunteering', 'Career',
] as const;

/** Presets are always visible; retain actual custom categories, deduplicated by case. */
export function availableCategories340(rows:ReadonlyArray<{category?:unknown}>):string[]{
  const categories=new Map<string,string>(ACTIVITY_CATEGORIES340.map(name=>[name.toLocaleLowerCase(),name]));
  for(const row of rows){
    if(!row||typeof row.category!=='string')continue;
    const name=row.category.trim();
    if(!name||name.length>60)continue;
    const key=name.toLocaleLowerCase();
    if(!categories.has(key))categories.set(key,name);
  }
  return [...categories.values()];
}
