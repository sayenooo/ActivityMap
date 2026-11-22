export type MessageAnchor180={x:number;y:number};
const MENU_WIDTH180=304;
const MIN_MARGIN180=12;
const MAX_MENU_HEIGHT180=460;

function clamp180(value:number,min:number,max:number):number{
  return Math.min(Math.max(value,min),max);
}
/**
 * Position an anchored context menu near the long-pressed bubble.
 * When insufficient room exists below, open upward; clamp to both edges
 * on small iPhones and landscape. No coordinates are persisted.
 */
export function messagePopoverPosition180(
  anchor:MessageAnchor180|null,width:number,height:number,measuredHeight=340,
){
  const w=Number.isFinite(width)&&width>0?width:375;
  const h=Number.isFinite(height)&&height>0?height:667;
  const menuWidth=Math.min(MENU_WIDTH180,Math.max(150,w-MIN_MARGIN180*2));
  const menuHeight=Math.max(1,Math.min(measuredHeight,MAX_MENU_HEIGHT180,h-72));
  const x=anchor&&Number.isFinite(anchor.x)?anchor.x:w/2;
  const y=anchor&&Number.isFinite(anchor.y)?anchor.y:h/2;
  const left=clamp180(x> w/2?x-menuWidth+36:x-36,MIN_MARGIN180,
    Math.max(MIN_MARGIN180,w-menuWidth-MIN_MARGIN180));
  const spaceBelow=h-y-18;
  const spaceAbove=y-48;
  let top:number;
  if(spaceBelow>=menuHeight+12)top=y+12;
  else if(spaceAbove>=menuHeight+12)top=y-menuHeight-12;
  else top=y-menuHeight/2;
  top=clamp180(top,48,Math.max(48,h-menuHeight-16));
  return {left,top,width:menuWidth,maxHeight:Math.max(150,h-64)};
}


