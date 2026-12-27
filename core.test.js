'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {compare,parse}=require('./core');
const head='diff --git a/f b/f\n--- a/f\n+++ b/f\n';
const patch=s=>head+s+'\n';
const change=n=>patch('@@ -'+n+' +'+n+' @@\n-before\n+after');
const add=n=>patch('@@ -'+n+',0 +'+(n+1)+' @@\n+added');
const pair=(a,b)=>compare(a,b)[0];
test('same base line',()=>assert.deepEqual(pair(change(2),change(2)).hits,['L2']));
test('shared context is not an edit',()=>{
 const a=patch('@@ -1,3 +1,3 @@\n-a\n+A\n b\n c');
 const b=patch('@@ -1,3 +1,3 @@\n a\n b\n-c\n+C');
 assert.equal(pair(a,b).type,'shared');
});
test('insertion at start and between lines',()=>{
 for(const n of [0,3])assert.deepEqual(pair(add(n),add(n)).hits,['L'+n+'+']);
 assert.equal(pair(add(3),change(3)).type,'shared');
});
test('insertion inside deleted region',()=>{
 const d=patch('@@ -2,3 +1,0 @@\n-a\n-b\n-c');
 assert.deepEqual(pair(d,add(2)).hits,['L2+']);
 assert.deepEqual(pair(d,d).hits,['L2–4']);
});
test('line offsets and omitted counts',()=>{
 const left=patch('@@ -1 +1,3 @@\n-old\n+x\n+y\n+z\n@@ -11 +13 @@\n-foo\n+bar');
 assert.deepEqual(pair(left,change(11)).hits,['L11']);
});
test('one side and no final newline',()=>assert.equal(pair(change(4)+'\\ No newline at end of file\n','').type,'solo'));
test('CRLF and BOM',()=>assert.equal(pair('\uFEFF'+change(1).replaceAll('\n','\r\n'),change(1)).type,'hit'));
test('paths with spaces and non-ASCII',()=>{
 const a=change(3).replaceAll('/f','/中文 file.txt');
 assert.equal(pair(a,a).name,'中文 file.txt');
});
test('quoted path',()=>{
 const a='diff --git "a/\\303\\251" "b/\\303\\251"\n@@ -1 +1 @@\n-a\n+b';
 assert.equal(pair(a,a).name,'é');
});
test('metadata changes need attention',()=>{
 for(const text of ['Binary files a/f and b/f differ','old mode 100644\nnew mode 100755','rename from x\nrename to f','deleted file mode 100644'])
 assert.equal(pair('diff --git a/f b/f\n'+text,'').type,'manual');
});
test('markers within source are literal',()=>{
 const edit=patch('@@ -1 +1 @@\n--- code\n+++ code');
 assert.deepEqual(pair(edit,edit).hits,['L1']);
});
test('reject partial, malformed and repeated patches',()=>{
 for(const text of ['oops',head,change(1)+change(2),patch('@@ -1,3 +1 @@\n-a\n+b'),patch('@@ -1 +1 @@\n?invalid')])
 assert.throws(()=>parse(text));
});
test('b/ inside a directory name does not mimic a rename',()=>{
 const p=change(1).replaceAll('/f','/team b/file.js');
 assert.equal(pair(p,p).type,'hit');
 assert.equal(pair(p,p).name,'team b/file.js');
 const bin='diff --git a/team b/data.bin b/team b/data.bin\nBinary files a/team b/data.bin and b/team b/data.bin differ\n';
 assert.equal(pair(bin,'').name,'team b/data.bin');
});
