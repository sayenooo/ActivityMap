/** v276: A private chat must not paint any previous conversation/session UI
 * during the render between a changed auth identity and its cleanup effects.
 * The gate has no side effects and never handles message bodies or tokens.
 */
export function canShowPrivateView276(
  committedScope:unknown,currentScope:unknown,authenticated:unknown,
):boolean{
  return authenticated===true&&
    typeof committedScope==='string'&&committedScope.length>0&&
    typeof currentScope==='string'&&currentScope.length>0&&
    committedScope===currentScope;
}
