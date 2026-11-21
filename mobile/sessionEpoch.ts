/**
 * Invalidates in-flight account requests when the user signs out or signs in
 * as a different account. JWT renewal for the same account does not invalidate.
 *
 * A request captures snapshot() before awaiting the network. Its result may be
 * committed only while isCurrent(snapshot) is true.
 */
export class SessionEpoch {
  private value = 0;

  snapshot(): number {
    return this.value;
  }

  invalidate(): number {
    this.value += 1;
    return this.value;
  }

  isCurrent(captured: number): boolean {
    return captured === this.value;
  }
}
