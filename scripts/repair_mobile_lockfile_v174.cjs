#!/usr/bin/env node
'use strict';
/**
 * ActivityMap v174: safely diagnose/repair the committed Expo 58 npm lock.
 * Default mode is read-only. --repair is an explicit opt-in and never stages,
 * commits, pushes, resets, discards local changes or reads mobile/.env.
 */
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {inspectCheckout}=require('./verify_mobile_lockfile_v120.cjs');

function lockRepairDecision174({ready,repair,dirty,nodeMajor}){
  if(ready)return 'ready';
  if(!repair)return 'report';
  if(dirty)return 'protect-local-changes';
  if(nodeMajor!==22)return 'require-node22';
  return 'repair-lock';
}

function run174(argv=process.argv.slice(2),deps={}){
  const root=deps.root||path.resolve(__dirname,'..');
  const run=deps.run||spawnSync;
  const stdout=deps.stdout||process.stdout;
  const stderr=deps.stderr||process.stderr;
  const inspect=deps.inspect||inspectCheckout;
  const isRepair=argv.includes('--repair');
  if(argv.some(x=>x!=='--repair')){
    stderr.write('Usage: node scripts/repair_mobile_lockfile_v174.cjs [--repair]\n');
    return 2;
  }

  const initial=inspect(root);
  stdout.write('ActivityMap v174 lockfile: '+(initial.ready?'READY':'BLOCKED')+'\n');
  for(const issue of initial.issues)stdout.write(' - '+issue+'\n');
  if(initial.ready){
    stdout.write('Already synchronized. No files were changed or staged.\n');
    return 0;
  }
  if(!isRepair){
    stdout.write('Read-only diagnosis. To prepare a real SDK 58 lock on a clean checkout,\n');
    stdout.write('run: node scripts/repair_mobile_lockfile_v174.cjs --repair\n');
    stdout.write('If your local SDK 58 lock is already READY, keep it and commit that exact file.\n');
    return 1;
  }

  const status=run('git',['status','--porcelain','--',
    'mobile/package.json','mobile/package-lock.json'],{
    cwd:root,encoding:'utf8',windowsHide:true
  });
  if(status.error||status.status!==0){
    stderr.write('Git status unavailable. No package files changed.\n');
    return 1;
  }
  const decision=lockRepairDecision174({
    ready:false,repair:true,dirty:!!status.stdout.trim(),
    nodeMajor:Number(process.versions.node.split('.')[0])
  });
  if(decision==='protect-local-changes'){
    stderr.write('Protected existing local mobile/package.json or package-lock.json edits.\n');
    stderr.write('No regeneration attempted. Verify the local lock or back it up before proceeding.\n');
    return 1;
  }
  if(decision==='require-node22'){
    stderr.write('Node.js 22 required for the reproducible Expo SDK 58 workflow.\n');
    return 1;
  }

  stdout.write('Regenerating ONLY mobile/package-lock.json using the npm registry.\n');
  stdout.write('No scripts will execute and nothing will be staged or pushed.\n');
  const npmCommand=process.platform==='win32'?'npm.cmd':'npm';
  const install=run(npmCommand,[
    'install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund'
  ],{cwd:path.join(root,'mobile'),stdio:'inherit',
    shell:process.platform==='win32',windowsHide:true});
  if(install.error||install.status!==0){
    stderr.write('npm lockfile regeneration failed. Inspect your working tree; nothing was committed.\n');
    return 1;
  }
  const final=inspect(root);
  for(const issue of final.issues)stderr.write(' - '+issue+'\n');
  if(!final.ready){
    stderr.write('Still BLOCKED: do not commit this lockfile until verification passes.\n');
    return 1;
  }
  stdout.write('READY: Expo 58 manifest, lock root and resolved Expo are synchronized.\n');
  stdout.write('Review: git diff -- mobile/package-lock.json\n');
  stdout.write('Then run the normal mobile typecheck, tests and Expo checks before committing.\n');
  return 0;
}

if(require.main===module)process.exitCode=run174();
module.exports={lockRepairDecision174,run174};
