import {useEffect,useState} from 'react';
import {chatClosesAt119,chatWindowOpen119} from './chatWindow119';
import type {ChatWindowActivity119} from './chatWindow119';

/** Refresh only when an open window crosses its deadline. On foreground
 * return the render uses the current clock, not the last background tick.
 * This is a UI gate only; backend authorization is still mandatory. */
export function useGroupWindow309(activity:ChatWindowActivity119|null,isForeground:boolean):boolean{
 const [,invalidate]=useState(0);
 const closes=chatClosesAt119(activity);
 const open=chatWindowOpen119(activity,Date.now());
 useEffect(()=>{
  if(!isForeground||closes===null||Date.now()>=closes)return;
  let timer:ReturnType<typeof setTimeout>;
  function schedule(){
   if(closes===null)return;
   const remaining=closes-Date.now();
   if(remaining<=0){invalidate(n=>n+1);return;}
   timer=setTimeout(schedule,Math.min(remaining,1000));
  }
  schedule();
  return()=>clearTimeout(timer);
 },[closes,isForeground]);
 return open;
}
