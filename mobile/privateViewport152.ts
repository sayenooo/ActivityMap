import {contentHeightChanged138} from './chatScrollStability138.ts';
import {shouldFollowComposer135} from './chatComposerViewport135.ts';

/**
 * v152: Native ScrollView onLayout can be dispatched after unrelated composer
 * and message renders even when the viewport has not changed. Keep the last
 * accepted physical height regardless of whether the user is at the bottom,
 * but reanchor only for a real viewport resize while following latest.
 *
 * The caller owns the height ref, so no cross-chat or session state lives here.
 * This is pure presentation logic: no message fetching or permissions.
 */
export function privateViewportUpdate152(
  previousHeight:unknown,nextHeight:unknown,
  searching:unknown,followingLatest:unknown,
):{record:boolean;reanchor:boolean}{
  const record=contentHeightChanged138(previousHeight,nextHeight);
  return {
    record,
    reanchor:record&&shouldFollowComposer135(searching,followingLatest),
  };
}
