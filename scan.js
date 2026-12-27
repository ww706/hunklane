#!/usr/bin/env node
'use strict';
const fs=require('node:fs'), path=require('node:path');
const {execFileSync}=require('node:child_process');
const {compare}=require('./core');
function git(dir,...args) {
  const out=execFileSync('git',['-C',dir,'-c','core.quotePath=false','-c','core.fsmonitor=false',...args],
    {maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']});
  return new TextDecoder('utf-8',{fatal:true}).decode(out);
}
function scan(dirs) {
  const heads=dirs.map(d=>git(d,'rev-parse','--verify','HEAD').trim());
  const base=git(dirs[0],'merge-base',...heads).trim();
  const patches=dirs.map(d=>git(d,'diff','--no-color','--no-ext-diff','--no-textconv','--no-renames',
    '--src-prefix=a/','--dst-prefix=b/','--unified=3',base,'--'));
  return {base,patches};
}
function main(args) {
  if(args.length!==3) throw Error('Usage: node scan.js <left-worktree> <right-worktree> <new.html|->');
  const data=scan(args.slice(0,2));
  const files=compare(...data.patches).map(({name,type,hits})=>({name,type,hits}));
  if(args[2]==='-') return console.log(JSON.stringify({base:data.base,files},null,2));
  if(!/\.html$/i.test(args[2])) throw Error('Expected .html');
  const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
  const html=read('index.html')
    .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
    .replace('<script src="core.js"></script>',()=>'<script>'+read('core.js')+'</script>')
    .replace('<script src="app.js"></script>',()=>'<script>const INPUT='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n'+read('app.js')+'</script>');
  fs.writeFileSync(args[2],html,{flag:'wx',mode:0o600});
  console.log(files.length+' files. Private report includes code. Untracked files excluded.');
}
try {main(process.argv.slice(2));} catch(e){ console.error(e.message);process.exitCode=1; }
