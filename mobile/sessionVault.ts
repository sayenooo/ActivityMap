/**
 * Persist only the refresh token and the email needed to identify the account.
 * The access token remains in React state. Never log or serialize credentials
 * to application logs, plain files, or AsyncStorage.
 *
 * All mutations are serialized: a slow login/refresh write cannot recreate
 * a session after a later sign-out has deleted it.
 */
import {validRefreshToken311} from './sessionRefresh311.ts';

export type StoredSession = { email: string; refreshToken: string };

type Storage = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};

const KEY = 'activitymap.auth.session.v1';

export class SessionVault {
  private pending: Promise<void> = Promise.resolve();

  private readonly storage: Storage;

  constructor(storage: Storage) { this.storage = storage; }

  async load(): Promise<StoredSession | null> {
    await this.pending;
    const raw = await this.storage.getItemAsync(KEY);
    if (raw === null) return null;
    try {
      const value: unknown = JSON.parse(raw);
      if (value && typeof value === 'object' &&
          'email' in value && 'refreshToken' in value &&
          typeof value.email === 'string' && typeof value.refreshToken === 'string' &&
          value.email.includes('@') && value.email.length <= 254 &&
          validRefreshToken311(value.refreshToken)) {
        return { email: value.email, refreshToken: value.refreshToken };
      }
    } catch { /* malformed storage is not a valid session */ }
    // Clear malformed/corrupt credentials. Never leak the content in errors.
    await this.clear();
    return null;
  }

  private enqueue(operation: () => Promise<void>): Promise<void> {
    const result = this.pending.then(operation);
    // The queue must continue even if storage is unavailable.
    this.pending = result.then(() => {}, () => {});
    return result;
  }

  remember(value: StoredSession): Promise<void> {
    if (!value.email.includes('@') || !validRefreshToken311(value.refreshToken)) {
      return Promise.reject(new Error('Invalid session cannot be stored.'));
    }
    return this.enqueue(() => this.storage.setItemAsync(KEY, JSON.stringify(value)));
  }

  clear(): Promise<void> {
    return this.enqueue(() => this.storage.deleteItemAsync(KEY));
  }
}
