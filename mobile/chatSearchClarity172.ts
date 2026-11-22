/**
 * v172: keep inbox search language faithful to the actual permitted search.
 * Only server-authorized filtered chat counts are displayed. Never echo the
 * query or expose private message previews through the search status.
 */
export function chatSearchPlaceholder172(previewsHidden:unknown):string{
  return previewsHidden===false?'Search chat names and previews':'Search chat names';
}

export function chatSearchSummary172(
  query:unknown,filteredCount:unknown,previewsHidden:unknown,
):string{
  if(typeof query!=='string'||!query.trim()||
     typeof filteredCount!=='number'||!Number.isSafeInteger(filteredCount)||
     filteredCount<0)return '';
  const scope=previewsHidden===false?'names and previews':'names only';
  return `${filteredCount} matching conversation${filteredCount===1?'':'s'} · ${scope}`;
}
