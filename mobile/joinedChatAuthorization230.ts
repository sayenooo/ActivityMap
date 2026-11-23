/** v230: cached ACTIVE does not authorize My Events writes after a session change. */
export type JoinedChatWrite230={
 status:'ACTIVE'|'READ_ONLY'|null;hasError:boolean;loading:boolean;
 isForeground:boolean;verifiedOwnerRevision:number|null;currentOwnerRevision:number;
 verifiedHistoryRevision:number|null;currentHistoryRevision:number;
};
const valid230=(n:unknown):n is number=>
 typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
export function canWriteJoinedChat230(s:JoinedChatWrite230):boolean{
 return s.status==='ACTIVE'&&!s.hasError&&!s.loading&&s.isForeground&&
  valid230(s.verifiedOwnerRevision)&&valid230(s.currentOwnerRevision)&&
  s.verifiedOwnerRevision===s.currentOwnerRevision&&
  valid230(s.verifiedHistoryRevision)&&valid230(s.currentHistoryRevision)&&
  s.verifiedHistoryRevision===s.currentHistoryRevision;
}
