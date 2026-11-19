/**
 * ActivityMap v126: bounded, local-only photo zoom math.
 * No network, persistence, extra permissions, or access to message history.
 */
export type PhotoPoint126={x:number;y:number};
export type PhotoPan126={x:number;y:number};
export type PhotoViewport126={width:number;height:number};

export function photoZoomScale126(value:number):number{
  if(!Number.isFinite(value))return 1;
  return Math.max(1,Math.min(3,value));
}

export function photoTouchDistance126(
  touches:readonly PhotoPoint126[]|null|undefined,
):number|null{
  if(!touches||touches.length!==2)return null;
  const [a,b]=touches;
  if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite))return null;
  const distance=Math.hypot(b.x-a.x,b.y-a.y);
  return Number.isFinite(distance)&&distance>=10?distance:null;
}

export function photoPinchZoom126(
  initialScale:number,initialDistance:number,nextDistance:number,
):number{
  if(!Number.isFinite(initialDistance)||initialDistance<10||
      !Number.isFinite(nextDistance)||nextDistance<0)return photoZoomScale126(initialScale);
  return photoZoomScale126(initialScale*nextDistance/initialDistance);
}

export function photoClampPan126(
  point:PhotoPan126,scale:number,viewport:PhotoViewport126,
):PhotoPan126{
  const safeScale=photoZoomScale126(scale);
  if(safeScale<=1)return {x:0,y:0};
  const width=Number.isFinite(viewport.width)?Math.max(0,viewport.width):0;
  const height=Number.isFinite(viewport.height)?Math.max(0,viewport.height):0;
  const maxX=width*(safeScale-1)/2;
  const maxY=height*(safeScale-1)/2;
  const x=Number.isFinite(point.x)?point.x:0;
  const y=Number.isFinite(point.y)?point.y:0;
  return {x:Math.max(-maxX,Math.min(maxX,x)),
    y:Math.max(-maxY,Math.min(maxY,y))};
}

/** A tap must be intentional; swipes and slow taps never count as double-taps. */
export function photoIsDoubleTap126(
  previous:{time:number;x:number;y:number;scope:string;id:string}|null,
  current:{time:number;x:number;y:number;scope:string;id:string},
):boolean{
  if(!previous||previous.id!==current.id||previous.scope!==current.scope)return false;
  const elapsed=current.time-previous.time;
  return Number.isFinite(elapsed)&&elapsed>=50&&elapsed<=330&&
    Math.hypot(current.x-previous.x,current.y-previous.y)<=32;
}
