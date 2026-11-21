/**
 * One shared, account-scoped draft vault for composers and the Chats inbox.
 * Reusing a single ChatDraftStore means scans wait for pending composer writes.
 */
import * as SecureStore from 'expo-secure-store';
import {ChatDraftStore} from './chatDrafts';

export const chatDraftVault106=new ChatDraftStore(SecureStore);
