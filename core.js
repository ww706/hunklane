'use strict';
const Hunklane = (() => {
  // A base line n sits at 2n. The gap immediately after it sits at 2n+1.
  function fileName(raw) {
    let name = raw.split('\t')[0];
    if (name.startsWith('"')) {
      name = JSON.parse(name.replace(/(?:\\[0-7]{3})+/g, bytes =>
        decodeURIComponent(bytes.replace(/\\([0-7]{3})/g, (_, oct) => '%' + parseInt(oct, 8).toString(16).padStart(2,'0')))));
    }
    return name.replace(/^[ab]\//,'');
  }
  function parse(text) {
    if (typeof text !== 'string' || text.length > 4000000) throw Error('4 MB limit');
    const files = new Map();
    let f, before=0, after=0, a, b, index=0, run=null;
    const fail = () => { throw Error('Invalid Git diff @ '+index); };
    function finish() {
      if (!f) return;
      if (before || after || (!f.changes.length && !f.manual)) fail();
      if (files.has(f.name)) throw Error('Duplicate path: '+f.name);
      files.set(f.name, f);
    }
    const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/);
    if (lines.length>120000) throw Error('120000 lines max');
    for (const line of lines) {
      index++;
      if (line==='\\ No newline at end of file') continue;
      if (before || after) {
        const kind=line[0];
        if (![' ','-','+'].includes(kind)) fail();
        f.lines.push({kind,old:kind==='+'?null:a,now:kind==='-'?null:b,value:line.slice(1)});
        if (kind===' ') run=null;
        else {
          if (!run) {run={lo:2*a-1,hi:2*a-1}; f.changes.push(run);}
          if (kind==='-') {
            if (run.lo===run.hi && run.lo%2) run.lo=2*a;
            run.hi=2*a;
          }
        }
        if (kind!=='+') {a++; before--;}
        if (kind!=='-') {b++; after--;}
        if (before<0 || after<0) fail();
        continue;
      }
      if (!line.trim()) continue;
      if (line.startsWith('diff --git ')) {
        finish();
        const parts=line.match(/^diff --git ("(?:\\.|[^"\\])*"|a\/.+?) ("(?:\\.|[^"\\])*"|b\/.+)$/);
        if (!parts) fail();
        // Git leaves spaces unquoted. Check equal paths before treating " b/" as a rename.
        const header=line.slice('diff --git '.length);
        const middle=(header.length-1)/2;
        if (Number.isInteger(middle) && header.startsWith('a/') && header.startsWith(' b/',middle)
            && header.slice(2,middle)===header.slice(middle+3)) {
          parts[1]=header.slice(0,middle);
          parts[2]=header.slice(middle+1);
        }
        const name=fileName(parts[2]);
        f={name,manual:fileName(parts[1])!==name,changes:[],lines:[]};
        run=null;
        continue;
      }
      if (!f) fail();
      const h=line.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
      if (h) {
        before=Number(h[2]??1); after=Number(h[4]??1);
        a=+h[1]+(before===0?1:0); b=+h[3]+(after===0?1:0);
        if (![before,after,a,b].every(n=>Number.isInteger(n) && n>=0 && n<=2147483647) ||
            a<1 || b<1 || !(before || after) || (f.changes.length && 2*a-1<=f.changes.at(-1).hi)) fail();
        run=null;
        f.lines.push({kind:'@',value:line});
      } else if (/^(\+\+\+|---) /.test(line)) {
        const p=fileName(line.slice(4));
        if (p==='/dev/null') f.manual=true;
        else if (line[0]==='+' || f.name!==p && !f.manual) f.name=p;
      } else if (/^(new |deleted |old |rename |copy |Binary files |similarity |dissimilarity )/.test(line)) {
        f.manual=true; f.lines.push({kind:'!',value:line});
      } else if (!line.startsWith('index ')) fail();
    }
    finish();
    return files;
  }
  function overlap(x,y) {
    const hits=[];
    let i=0,j=0;
    while(i<x.length && j<y.length) {
      const p=x[i],q=y[j],lo=Math.max(p.lo,q.lo),hi=Math.min(p.hi,q.hi);
      if(lo<=hi) hits.push(lo%2 ? 'L'+((lo-1)/2)+'+' : 'L'+lo/2+(hi>lo?'–'+hi/2:''));
      if(p.hi<=q.hi)i++;
      if(q.hi<=p.hi)j++;
    }
    return hits;
  }
  function compare(left,right) {
    const x=parse(left),y=parse(right);
    const files=[];
    for(const name of new Set([...x.keys(),...y.keys()])) {
      const a=x.get(name),b=y.get(name);
      const hits=a&&b?overlap(a.changes,b.changes):[];
      const type=a?.manual||b?.manual?'manual':hits.length?'hit':a&&b?'shared':'solo';
      files.push({name,a,b,type,hits});
    }
    const order={hit:0,manual:1,shared:2,solo:3};
    return files.sort((a,b)=>order[a.type]-order[b.type]);
  }
  return {parse,compare};
})();
if(typeof module!=='undefined') module.exports=Hunklane;
