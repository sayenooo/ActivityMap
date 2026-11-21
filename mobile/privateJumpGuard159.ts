import {directVisibleIndex156} from './privateVirtualJump156.ts';
import type {DirectJump156,DirectVirtualRow156} from './privateVirtualJump156.ts';

/**
 * v159: a delayed FlatList retry must never replay a previous Reply or search
 * jump after the user requests Latest, switches accounts, or receives a new
 * history snapshot. The caller supplies only the last committed chat rows.
 *
 * Identity comparison also cancels a retry superseded by a different jump.
 */
export function privateVirtualReplayIndex159(
  expected:DirectJump156|null,
  active:DirectJump156|null,
  committedScope:unknown,
  committedRows:readonly DirectVirtualRow156[],
  followingLatest:unknown,
):number|null{
  if(!expected||active!==expected||followingLatest!==false||
     expected.scope!==committedScope||
     !Number.isInteger(expected.retries)||
     expected.retries<1||expected.retries>2||
     !Number.isFinite(expected.viewPosition)||
     expected.viewPosition<0||expected.viewPosition>1)return null;
  const index=directVisibleIndex156(committedRows,expected.id);
  return index>=0?index:null;
}
