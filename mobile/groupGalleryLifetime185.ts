/** Fail-closed guard for a batch of private group media uploads.
 * Each file upload may be slow; never enqueue the next one after leaving the
 * group, switching accounts, unmounting, or backgrounding the app.
 * In-flight HTTP requests are NOT claimed to be cancellable here.
 */
export type GroupGalleryScope185={
  mounted:boolean;
  foreground:boolean;
  expectedActivityId:string;
  expectedAuthToken:string;
  currentActivityId:string|undefined;
  currentAuthToken:string|undefined;
};
export function isActiveGroupGalleryScope185(scope:GroupGalleryScope185):boolean{
  return scope.mounted&&scope.foreground&&
    !!scope.expectedActivityId&&!!scope.expectedAuthToken&&
    scope.expectedActivityId===scope.currentActivityId&&
    scope.expectedAuthToken===scope.currentAuthToken;
}
