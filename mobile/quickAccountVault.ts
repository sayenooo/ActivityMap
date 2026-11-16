/**
 * Up to three account switches on this trusted device, without saving
 * passwords. Stores only refresh tokens in Expo SecureStore, never plaintext
 * AsyncStorage or a tracked source file. A full sign-out clears all slots.
 *
 * All reads/writes are serialized to prevent a delayed token rotation from
 * overwriting a newer one or recreating a removed account.
 */
export type QuickAccount = { email: string; refreshToken: string };
type Storage = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};
const KEY = 'activitymap.auth.quickaccounts.v1';
const MAX = 3;
function emailKey(value: string) { return value.trim().toLowerCase(); }
function valid(entry: unknown): entry is QuickAccount {
  if (!entry || typeof entry !== 'object') return false;
  const obj = entry as Record<string, unknown>;
  return typeof obj.email === 'string' &&
    obj.email.length <= 254 && obj.email.includes('@') &&
    typeof obj.refreshToken === 'string' &&
    obj.refreshToken.length >= 20 && obj.refreshToken.length <= 2048;
}
function parse(raw: string | null): QuickAccount[] {
  if (!raw) return [];
  try {
    const decoded: unknown = JSON.parse(raw);
    if (!Array.isArray(decoded)) return [];
    const seen = new Set<string>();
    const results: QuickAccount[] = [];
    for (const account of decoded) {
      if (!valid(account)) continue;
      const email = emailKey(account.email);
      if (seen.has(email)) continue;
      seen.add(email);
      results.push({ email, refreshToken: account.refreshToken });
      if (results.length === MAX) break;
    }
    return results;
  } catch { return []; }
}
export class QuickAccountVault {
  private pending: Promise<unknown> = Promise.resolve();
  private readonly storage: Storage;
  constructor(storage: Storage) { this.storage = storage; }

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const result = this.pending.then(job, job);
    this.pending = result.then(() => {}, () => {});
    return result;
  }
  private async current(): Promise<QuickAccount[]> {
    return parse(await this.storage.getItemAsync(KEY));
  }
  listEmails(): Promise<string[]> {
    return this.enqueue(async () => (await this.current()).map(a => a.email));
  }
  get(email: string): Promise<QuickAccount | null> {
    return this.enqueue(async () =>
      (await this.current()).find(a => a.email === emailKey(email)) ?? null);
  }
  remember(account: QuickAccount): Promise<string[]> {
    if (!valid(account)) return Promise.reject(new Error('Invalid account for secure storage'));
    return this.enqueue(async () => {
      const email = emailKey(account.email);
      const others = (await this.current()).filter(a => a.email !== email);
      const accounts = [{ email, refreshToken: account.refreshToken }, ...others].slice(0, MAX);
      await this.storage.setItemAsync(KEY, JSON.stringify(accounts));
      return accounts.map(a => a.email);
    });
  }
  forget(email: string): Promise<string[]> {
    return this.enqueue(async () => {
      const accounts = (await this.current()).filter(a => a.email !== emailKey(email));
      if (accounts.length) await this.storage.setItemAsync(KEY, JSON.stringify(accounts));
      else await this.storage.deleteItemAsync(KEY);
      return accounts.map(a => a.email);
    });
  }
  clear(): Promise<void> {
    return this.enqueue(() => this.storage.deleteItemAsync(KEY));
  }
}
