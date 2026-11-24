/**
 * Guard asynchronous native Image callbacks from an earlier private photo.
 * A response is accepted only for the same selected photo, account/group
 * scope and viewer generation. All fields are local; no media is fetched.
 */
export type PhotoLoadSession191={
  photoId:string;
  scope:string;
  generation:number;
};
export function photoLoadIsCurrent191(
  candidate:PhotoLoadSession191|null|undefined,
  current:PhotoLoadSession191|null|undefined,
):boolean{
  return !!candidate&&!!current&&
    typeof candidate.photoId==='string'&&candidate.photoId.length>0&&
    typeof candidate.scope==='string'&&candidate.scope.length>0&&
    Number.isSafeInteger(candidate.generation)&&candidate.generation>=0&&
    candidate.photoId===current.photoId&&
    candidate.scope===current.scope&&
    candidate.generation===current.generation;
}
