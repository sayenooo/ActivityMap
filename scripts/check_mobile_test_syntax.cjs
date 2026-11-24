#!/usr/bin/env node
'use strict';
/**
 * Dependency-free syntax gate for ActivityMap's Node .mjs test files.
 * Runs before npm ci, so a stray apostrophe or bracket cannot hide behind a
 * broken hosted CI runner. `node --check` parses ESM without resolving imports.
 * Works on Node 22 on Windows, macOS and Linux.
 */
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const dir=path.resolve(__dirname,'..','mobile','tests');
if(!fs.existsSync(dir)||!fs.statSync(dir).isDirectory()){
  console.error(`Mobile test directory not found: ${dir}`);
  process.exit(2);
}
const files=fs.readdirSync(dir).filter(file=>file.endsWith('.test.mjs')).sort();
if(!files.length){
  console.error(`No .test.mjs files found in ${dir}`);
  process.exit(2);
}
let failed=0;
for(const file of files){
  const source=path.join(dir,file);
  const result=spawnSync(process.execPath,['--check',source],{
    encoding:'utf8',timeout:30_000,maxBuffer:2*1024*1024,
  });
  if(result.error||result.status!==0){
    failed++;
    console.error(`FAIL ${file}`);
    if(result.stderr)console.error(result.stderr.trim());
    if(result.error)console.error(String(result.error));
    if(!result.stderr&&!result.error)console.error(`node --check exit code: ${result.status}`);
  }
}
if(failed){
  console.error(`Mobile test syntax: ${files.length-failed}/${files.length} PASS; ${failed} FAIL`);
  process.exitCode=1;
}else{
  console.log(`Mobile test syntax: ${files.length}/${files.length} PASS`);
}
