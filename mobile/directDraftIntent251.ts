/** v251: a private message ACK may clear only the exact draft *intent*.
 * Text equality alone is unsafe: a person can retype identical characters
 * while POST A is pending, and this new text belongs to another attempt.
 */
export function directDraftMayClear251(
  submittedRaw:unknown,currentRaw:unknown,
  submitRevision:unknown,currentRevision:unknown,
):boolean{
  return typeof submittedRaw==='string'&&submittedRaw.length>0&&
    typeof currentRaw==='string'&&submittedRaw===currentRaw&&
    typeof submitRevision==='number'&&Number.isSafeInteger(submitRevision)&&
    submitRevision>=0&&typeof currentRevision==='number'&&
    Number.isSafeInteger(currentRevision)&&currentRevision>=0&&
    submitRevision===currentRevision;
}
