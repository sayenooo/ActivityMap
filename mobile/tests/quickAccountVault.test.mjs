import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QuickAccountVault } from '../quickAccountVault.ts';

function store() {
 const data=new Map();
 return {
   data,
   getItemAsync:async key=>data.get(key)??null,
   setItemAsync:async(key,value)=>{data.set(key,value)},
   deleteItemAsync:async key=>{data.delete(key)},
 };
}
const account=(id)=>({email:`${id}@example.com`,refreshToken:`refresh_${id}_`+'x'.repeat(40)});

test('remembered accounts contain only email and rotating refresh token',async()=>{
 const storage=store(),vault=new QuickAccountVault(storage);
 await vault.remember(account('a'));
 await vault.remember(account('b'));
 assert.deepEqual(await vault.listEmails(),['b@example.com','a@example.com']);
 assert.deepEqual(await vault.get(' A@example.com '),account('a'));
 assert.equal(JSON.stringify([...storage.data.values()]).includes('password'),false);
 assert.equal(JSON.stringify([...storage.data.values()]).includes('access_token'),false);
});
test('new session rotates the saved credential for exactly one account',async()=>{
 const vault=new QuickAccountVault(store());
 await vault.remember(account('a'));
 await vault.remember(account('b'));
 await vault.remember({email:'A@example.COM',refreshToken:'updated'+'z'.repeat(40)});
 assert.deepEqual(await vault.listEmails(),['a@example.com','b@example.com']);
 assert.equal((await vault.get('a@example.com')).refreshToken,'updated'+'z'.repeat(40));
 assert.equal((await vault.get('b@example.com')).refreshToken,account('b').refreshToken);
});
test('vault retains only three distinct accounts, newest first',async()=>{
 const vault=new QuickAccountVault(store());
 for(const id of ['a','b','c','d'])await vault.remember(account(id));
 assert.deepEqual(await vault.listEmails(),['d@example.com','c@example.com','b@example.com']);
 assert.equal(await vault.get('a@example.com'),null);
});
test('forget deletes a revoked account without affecting another, clear wipes all',async()=>{
 const storage=store(),vault=new QuickAccountVault(storage);
 await vault.remember(account('a'));await vault.remember(account('b'));
 assert.deepEqual(await vault.forget('b@example.com'),['a@example.com']);
 assert.equal(await vault.get('b@example.com'),null);
 await vault.clear();
 assert.deepEqual(await vault.listEmails(),[]);
 assert.equal(storage.data.size,0);
});
test('writes are serialized so slow token refresh cannot revive cleared vault',async()=>{
 let unblock, started;
 const writing=new Promise(resolve=>{started=resolve});
 const raw=store();
 const s={...raw,setItemAsync:async(k,v)=>{
   started();
   await new Promise(resolve=>{unblock=resolve}); raw.data.set(k,v);
 }};
 const vault=new QuickAccountVault(s);
 const remembered=vault.remember(account('a'));
 const cleared=vault.clear();
 await writing;
 assert.equal(typeof unblock,'function');
 unblock();
 await Promise.all([remembered,cleared]);
 assert.deepEqual(await vault.listEmails(),[]);
});
test('malformed data cannot be turned into selectable accounts',async()=>{
 const s=store();
 s.data.set('activitymap.auth.quickaccounts.v1','{invalid');
 const vault=new QuickAccountVault(s);
 assert.deepEqual(await vault.listEmails(),[]);
 s.data.set('activitymap.auth.quickaccounts.v1',JSON.stringify([{email:'x@a.co',refreshToken:'invalid token'},null,{}]));
 assert.deepEqual(await vault.listEmails(),[]);
 await assert.rejects(vault.remember({email:'bad',refreshToken:'123'}),/Invalid account/);
});
test('storage can recover after a transient write failure',async()=>{
 const raw=store();let fail=true;
 const s={...raw,setItemAsync:async(k,v)=>{if(fail)throw new Error('Keychain unavailable');raw.data.set(k,v)}};
 const vault=new QuickAccountVault(s);
 await assert.rejects(vault.remember(account('a')),/Keychain unavailable/);
 fail=false;
 await vault.remember(account('b'));
 assert.deepEqual(await vault.listEmails(),['b@example.com']);
});

test('provider 12-character refresh token remains selectable across reload',async()=>{
 const storage=store(),account={email:'test@example.com',refreshToken:'abc123def456'};
 await new QuickAccountVault(storage).remember(account);
 assert.deepEqual(await new QuickAccountVault(storage).get(account.email),account);
 await assert.rejects(new QuickAccountVault(storage).remember({...account,refreshToken:''}),/Invalid account/);
});
