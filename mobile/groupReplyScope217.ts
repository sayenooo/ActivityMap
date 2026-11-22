/**
 * v217: render-time scope for a group Reply selection.
 * A former activity/account/token session cannot render a private quote in
 * the next chat, including A -> B -> A before a React cleanup effect runs.
 */
export type GroupReplySelection217<T>={
  revision:number;
  message:T|null;
};
export function visibleGroupReply217<T>(
  selected:GroupReplySelection217<T>,currentRevision:number,
):T|null{
  return Number.isSafeInteger(currentRevision)&&currentRevision>=0&&
    selected.revision===currentRevision?selected.message:null;
}
