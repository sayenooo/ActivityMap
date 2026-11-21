#!/usr/bin/env node
'use strict';
/**
 * ActivityMap v114 offline phone-demo preflight.
 * No network traffic, no remote writes and no printing .env secret values.
 * A PASS verifies configuration + expected checked-out UX, not API liveness.
 */
const fs=require('node:fs');
const path=require('node:path');

const REQUIRED_SCREENS=Object.freeze({
  'App.tsx': ['Find your vibe','categoryTotals109=categoryCounts109(liveDiscoverable)'],
  'ActivityDetailsPanel.tsx': ['styles.heroFeature110','registrationLabel110'],
  'OrganizerPanel.tsx': ['styles.wizardBanner111','accessibilityRole="progressbar"'],
  'CalendarScreen63.tsx': ['styles.headerOrbit112','ACTIVITYMAP  /  YOUR PLANS'],
  'MyCalendarPanel46.tsx': ['styles.planLabel112','changeCalendarPreference61'],
  'MonthCalendarGrid46.tsx': ['styles.monthKicker112','monthCalendarDays(month)'],
  'ChatScreen.tsx': ['styles.headerRail113','onPress={sendSelectedReply}','groupChatHeader98'],
  'DirectChatPanel.tsx': ['styles.headerRail113','onPress={()=>void send()}','privateChatSubtitle85'],
});
const API_KEY='EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL';
const SENSITIVE_PUBLIC_KEY=/(?:SECRET|PASSWORD|TOKEN|PRIVATE|SERVICE_ROLE|SERVICE_KEY|CLIENT_SECRET|ACCESS_KEY)/i;

function parseEnv(text){
  if(typeof text!=='string')throw new Error('mobile/.env must be plain text');
  const values=new Map();
  for(const raw of text.split(/\r?\n/)){
    const line=raw.trim();
    if(!line||line.startsWith('#'))continue;
    const match=line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if(!match)throw new Error('Malformed mobile/.env assignment. Fix syntax before sharing QR.');
    const [,name,valueRaw]=match;
    if(values.has(name))throw new Error('Duplicate mobile/.env key: '+name);
    let value=valueRaw.trim();
    if((value.startsWith('"')&&value.endsWith('"'))||
       (value.startsWith("'")&&value.endsWith("'"))){
      value=value.slice(1,-1);
    }else{
      // Expo .env parser supports inline comments following bare values.
      value=value.replace(/\s+#.*$/,'').trim();
    }
    values.set(name,value);
  }
  return values;
}

function validateApiOrigin(value,allowLocalApi=false){
  if(typeof value!=='string'||!value.trim())
    throw new Error('Set '+API_KEY+' in mobile/.env before scanning the QR.');
  const raw=value.trim();
  if(/[\s\\]/.test(raw)||raw.includes('$'+'{')||raw.includes('$('))
    throw new Error('API origin must be a literal HTTPS URL without whitespace or variables.');
  let uri;
  try {uri=new URL(raw);}catch{
    throw new Error('API origin is not a valid URL.');
  }
  if(uri.username||uri.password||uri.search||uri.hash||uri.pathname!=='/'||
     !uri.hostname||(uri.protocol!=='https:'&&uri.protocol!=='http:')){
    throw new Error('API origin must have no credentials, paths, query or fragment.');
  }
  const localhost=new Set(['localhost','127.0.0.1','[::1]','10.0.2.2']);
  if(uri.protocol==='http:'&&(!allowLocalApi||!localhost.has(uri.hostname.toLowerCase()))){
    throw new Error('Physical phone demo requires HTTPS API. Use --allow-local-api only for a local emulator.');
  }
  if(uri.protocol==='https:'&&localhost.has(uri.hostname.toLowerCase())){
    throw new Error('Physical phone cannot reach a localhost/emulator API. Use the real HTTPS staging origin.');
  }
  return uri.origin;
}

function validatePublicEnv(values){
  if(!(values instanceof Map))throw new Error('Invalid environment configuration.');
  for(const [name,value] of values){
    if(name.startsWith('EXPO_PUBLIC_')&&SENSITIVE_PUBLIC_KEY.test(name)&&name!==API_KEY){
      throw new Error('Public environment variable looks credential-bearing: '+name);
    }
    if(name.startsWith('EXPO_PUBLIC_')&&/-----BEGIN .*PRIVATE KEY-----/.test(value)){
      throw new Error('Private key material must never be exposed as EXPO_PUBLIC_.');
    }
  }
  return true;
}

function verifyScreens(root,readFile=fs.readFileSync){
  const errors=[];
  for(const [file,markers] of Object.entries(REQUIRED_SCREENS)){
    let source='';
    try{
      source=readFile(path.join(root,'mobile',file),'utf8');
    }catch{
      errors.push('missing '+file);
      continue;
    }
    if(typeof source!=='string'||markers.some(marker=>!source.includes(marker))){
      errors.push('outdated '+file);
    }
  }
  if(errors.length)throw new Error('Incomplete ActivityMap v114 checkout: '+errors.join(', ')+
    '. Run git pull --ff-only before starting Expo.');
  return Object.keys(REQUIRED_SCREENS).length;
}

function preflight(root,{allowLocalApi=false,readFile=fs.readFileSync}={}){
  const envPath=path.join(root,'mobile','.env');
  let env;
  try {env=readFile(envPath,'utf8');}
  catch{throw new Error('Missing mobile/.env. Start with scripts/start_mobile_demo_windows.ps1.');}
  const values=parseEnv(env);
  validatePublicEnv(values);
  const apiOrigin=validateApiOrigin(values.get(API_KEY),allowLocalApi);
  const screenCount=verifyScreens(root,readFile);
  return {apiKind:apiOrigin.startsWith('https://')?'HTTPS staging':'local-only emulator',
    screens:screenCount};
}

function main(args=process.argv.slice(2)){
  const flags=args.filter(arg=>arg.startsWith('--'));
  const names=args.filter(arg=>!arg.startsWith('--'));
  if(names.length>1||flags.some(flag=>flag!=='--allow-local-api')){
    throw new Error('Usage: node scripts/demo_readiness_v114.cjs [repo-root] [--allow-local-api]');
  }
  const root=path.resolve(names[0]||path.join(__dirname,'..'));
  const result=preflight(root,{allowLocalApi:flags.includes('--allow-local-api')});
  console.log('PASS ActivityMap v114: '+result.screens+' essential screens match latest UX.');
  console.log('PASS phone demo API origin: '+result.apiKind+' (URL not printed).');
  console.log('NOTE: offline check only; server readiness, writes, login and physical phone require separate verification.');
  return result;
}
if(require.main===module){
  try{main();}
  catch(error){
    console.error('FAIL v114 demo preflight: '+(error instanceof Error?error.message:'Unknown error'));
    process.exitCode=1;
  }
}
module.exports={REQUIRED_SCREENS,parseEnv,validateApiOrigin,validatePublicEnv,verifyScreens,preflight,main};
