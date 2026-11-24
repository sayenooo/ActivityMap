/** v199 — a safe, text-only double-tap recognition decision.
 * Both taps must target one verified message in the same authorized chat,
 * inside a short interval and near the same finger location.
 * The caller independently enforces backend permissions and pending locks.
 */
export type GroupTextTap199={
  scope:string;
  id:string;
  at:number;
  x:number;
  y:number;
};
export type GroupDoubleTapDecision199={
  heart:boolean;
  next:GroupTextTap199|null;
};

const DOUBLE_TAP_MS199=340;
const MIN_TAP_MS199=40;
const SAME_SPOT_PX199=48;

export function groupDoubleTap199(
  previous:GroupTextTap199|null,
  id:unknown,
  scope:unknown,
  at:unknown,
  x:unknown,
  y:unknown,
  enabled:boolean,
):GroupDoubleTapDecision199{
  if(!enabled||typeof id!=='string'||!id||
    id.length>128||id.startsWith('local-')||
    typeof scope!=='string'||!scope||
    typeof at!=='number'||!Number.isFinite(at)||at<=0||
    typeof x!=='number'||!Number.isFinite(x)||
    typeof y!=='number'||!Number.isFinite(y)){
    return {heart:false,next:null};
  }
  const current:GroupTextTap199={id,scope,at,x,y};
  if(previous&&previous.id===id&&previous.scope===scope&&
    Number.isFinite(previous.at)&&Number.isFinite(previous.x)&&Number.isFinite(previous.y)&&
    at-previous.at>=MIN_TAP_MS199&&at-previous.at<=DOUBLE_TAP_MS199&&
    Math.abs(x-previous.x)<=SAME_SPOT_PX199&&
    Math.abs(y-previous.y)<=SAME_SPOT_PX199){
    // Consume the pair so a third tap cannot send another reaction.
    return {heart:true,next:null};
  }
  return {heart:false,next:current};
}
