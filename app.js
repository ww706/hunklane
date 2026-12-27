'use strict';
const $=id=>document.getElementById(id);
let en=navigator.language.startsWith('en');
const t=(cn,eng)=>en?eng:cn;
const paths={
 upload:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
 download:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
 file:'M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h5',
 branch:'M6 4v12M6 16c0-7 12-2 12-10M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 arrow:'M4 12h16m-6-6 6 6-6 6', check:'M4 12l5 5L20 6',
 globe:'M3 12h18M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 3q-8 9 0 18 8-9 0-18',
 warn:'M12 3 2 21h20ZM12 10v4m0 3v.2'
};
function icon(key){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',paths[key]);svg.append(p);svg.classList.add('icon');return svg;
}
function el(tag,cls='',text=''){const x=document.createElement(tag);x.className=cls;x.textContent=text;return x;}
function button(id,key,label){$(id).replaceChildren(icon(key),label);}
function example(){
 const patch=(name,start,old,now,context=[])=>{
  const n=old.length+context.length, m=now.length+context.length;
  return ['diff --git a/'+name+' b/'+name,'--- a/'+name,'+++ b/'+name,
    '@@ -'+start+','+n+' +'+start+','+m+' @@', ...context.slice(0,3).map(x=>' '+x),
    ...old.map(x=>'-'+x),...now.map(x=>'+'+x),...context.slice(3).map(x=>' '+x)].join('\n')+'\n';
 };
 const around=['export const defaults = {','  retries: 3,','  cache: true,','  debug: false,','};','','export function configure(opts) {','  return { ...defaults, ...opts };','}'];
 const base=(a)=>patch('src/config.ts',15,['  timeout: 3000,'],a?['  timeout: 8000,','  backoff: 250,']:['  timeout: 5000,','  signal: undefined,'],around)+
  patch('src/runner.ts',52,['  await run(job);'],a?['  await retry(job, 3);']:['  await run(job, signal);'])+
  patch('src/client.ts',a?13:76,[a?'  init();':'  stop();'],[a?'  init(options);':'  stop(signal);']);
 return [base(true)+patch('tests/retry.test.ts',9,['expect(n).toBe(1);'],['expect(n).toBe(3);'])+
 patch('README.md',24,['Run once'],['Retry on timeout']),base(false)+patch('src/abort.ts',8,['return false;'],['return signal.aborted;'])];
}
let files=[],active,filter='all',kind='demo',names=[],base='';
const types=()=>({hit:t('重叠','Overlap'),manual:t('待核对','Inspect'),shared:t('不同位置','Separate'),solo:t('单侧','One side')});
const choices=()=>[t('待处理','Pending'),t('优先 A','Prefer A'),t('优先 B','Prefer B'),t('手动整合','Combine manually'),t('已核对','Reviewed')];
const high=f=>['hit','manual'].includes(f.type);
function visible(){return files.filter(f=>filter==='all'||(filter==='high'?high(f):!f.decision));}
function load(data,source,labels,hash=''){
 const next=Hunklane.compare(...data);
 if(!next.length && source==='import')throw Error(t('请至少提供一份含改动的补丁。','Add a non-empty patch.'));
 files=next.map(f=>({...f,decision:0,note:''}));kind=source;names=labels;base=hash;filter='all';active=files[0];render();
}
function render(){
 document.documentElement.lang=en?'en':'zh-CN';
 $('local').textContent=t('仅本地','Local only');
 button('lang','globe',t('EN','中文'));button('save','download',t('导出清单','Export'));button('open','upload',t('导入改动','Import diffs'));
 $('heading').textContent=t('改动审阅','Patch review');
 $('mode').textContent=kind==='demo'?t('示例数据','Sample'):base?'base · '+base.slice(0,8):t('自定义','Imported');
 const total=files.length, hits=files.filter(f=>f.type==='hit').length, shared=files.filter(f=>f.a&&f.b).length;
 $('summary').textContent=t('共 '+total+' 个文件，双方都改了 '+shared+' 个，其中 '+hits+' 个改到了同一位置。',total+' files · '+shared+' edited on both sides · '+hits+' with overlapping edits');
 $('flow').replaceChildren();
 names.forEach((name,i)=>{
  const tag=el('span','source side'+i);tag.append(el('b','',i?'B':'A'),icon('branch'),el('span','',name));
  if(i) $('flow').append(el('span','versus','↔'));
  $('flow').append(tag);
 });
 $('fileTitle').textContent=t('变更文件','Changed files');$('count').textContent=total;
 $('tip').textContent=t('依据共同基线定位改动。重叠不一定产生合并冲突。刷新前请导出清单。','Uses base coordinates. Overlaps may merge cleanly. Export before reloading.');
 $('demo').textContent=t('重载示例','Load sample');
 $('save').disabled=!total;
 list();detail();
}
function list(){
 const done=files.filter(f=>f.decision).length,total=files.length;
 $('progress').textContent=t('已处理 ','Reviewed ')+done+' / '+total;$('percent').textContent=Math.round(100*done/(total||1))+'%';
 $('meter').value=done/(total||1);
 $('filters').replaceChildren();
 for(const [id,label] of [['all',t('全部','All')],['high',t('需关注','Inspect')],['pending',t('待处理','Pending')]]){
  const tab=el('button',id===filter?'on':'',label);
  tab.onclick=()=>{filter=id; if(!visible().includes(active)) active=visible()[0]; list(); detail();};
  $('filters').append(tab);
 }
 $('list').replaceChildren();
 for(const f of visible()){
  const row=el('button','entry'+(active===f?' current':'')),label=el('div');
  const n=f.name.lastIndexOf('/')+1;
  label.append(el('strong','',f.name.slice(n)),el('small','',f.name.slice(0,n)||'/'));
  const tag=el('span','tag '+(f.decision?'done':f.type),f.decision?'':types()[f.type]);
  if(f.decision) tag.append(icon('check'));
  row.append(icon('file'),label,tag);row.title=f.name;row.setAttribute('aria-pressed',active===f);
  row.onclick=()=>{active=f;list();detail();};$('list').append(row);
 }
 if(!visible().length)$('list').append(el('p','empty',t('当前筛选下没有文件','No matching files')));
}
function pane(file,i){
 const box=el('section','pane side'+i),head=el('div','paneHead'),body=el('div','code');
 const lines=file?.lines||[];
 const digits=String(Math.max(99,lines.at(-1)?.now||0,lines.at(-1)?.old||0)).length;
 body.style.setProperty('--digits',digits+'ch');
 head.append(el('b','',i?'B':'A'),el('strong','',names[i]),el('span','plus','+'+lines.filter(l=>l.kind==='+').length),el('span','minus','−'+lines.filter(l=>l.kind==='-').length));
 body.tabIndex=0;
 function append(start){
  const end=Math.min(lines.length,start+400);
  for(const l of lines.slice(start,end)){
   const row=el('div','line '+({'+':'add','-':'del','@':'chunk','!':'chunk'}[l.kind]||''));
   if(['@','!'].includes(l.kind))row.textContent=l.value;
   else {
    const old=el('span','num',l.old??''),now=el('span','num',l.now??'');
    old.title=t('基线行号','Base line');now.title=t('修改后行号','New line');
    row.append(old,now,el('span','sign',l.kind),el('span','',l.value));
   }
   body.append(row);
  }
  if(end<lines.length){
   const more=el('button','more',t('继续显示','Show more'));
   more.onclick=()=>{more.remove();append(end);};body.append(more);
  }
 }
 if(!file)body.append(el('p','empty',t('这一侧没有改动','No changes on this side')));
 append(0);box.append(head,body);return box;
}
function detail(){
 const f=active;
 $('pathbar').replaceChildren();$('panes').replaceChildren();$('review').hidden=!f;
 if(!f){$('panes').append(el('p','empty',t('没有可显示的改动','No edits to show')));return;}
 const badge=el('span','tag '+f.type,types()[f.type]);
 $('pathbar').append(icon('file'),el('strong','',f.name),badge);
 const message=f.type==='manual'?t('文件结构或二进制变化，请人工核对','Structural or binary change. Check manually.'):f.hits.join(', ');
 if(message){const target=el('code','location',message);target.title=message;$('pathbar').append(target);}
 $('panes').append(pane(f.a,0),pane(f.b,1));
 $('label').textContent=t('审阅决定','Decision');$('decision').replaceChildren();
 choices().forEach((c,i)=>{const op=new Option(c,i);op.disabled=(i===1&&!f.a)||(i===2&&!f.b)||(i===3&&!(f.a&&f.b));$('decision').add(op);});
 $('decision').value=f.decision;$('note').value=f.note;
 $('note').placeholder=t('给接手的人留一条备注…','Add a handoff note…');$('note').setAttribute('aria-label',$('note').placeholder);
 $('next').disabled=visible().length<2;$('next').replaceChildren(t('下一项','Next'),icon('arrow'));
}
$('decision').onchange=()=>{
 const before=visible(),pos=before.indexOf(active);active.decision=+$('decision').value;
 if(filter==='pending'&&active.decision){active=visible()[pos]||visible()[0];detail();}
 list();
};
$('note').oninput=()=>{active.note=$('note').value;};
$('next').onclick=()=>{const rows=visible();active=rows[(rows.indexOf(active)+1)%rows.length];list();detail();document.querySelector('.current')?.scrollIntoView({block:'nearest'});};
$('lang').onclick=()=>{en=!en;render();};
const allowReset=()=>!files.some(f=>f.note||f.decision)||confirm(t('将清除本次审阅决定和备注，继续吗？','Discard all review notes and decisions?'));
function demo(){load(example(),'demo',['fix/retry','feat/cancel']);}
$('demo').onclick=()=>{if(allowReset())demo();};
function md(s){return s.replace(/[\r\n\t]/g,' ').replace(/[\\<>*_#|!\[\]`~&]/g,'\\$&');}
$('save').onclick=()=>{
 const output=['# Hunklane · '+$('mode').textContent,'','A · '+md(names[0]),'','B · '+md(names[1]),'',base?'Base '+base:'',''];
 for(const f of files)output.push('- ['+(f.decision?'x':' ')+'] '+md(f.name)+' · '+types()[f.type]+' '+f.hits.join(', ')+' · '+choices()[f.decision]+(f.note?' — '+md(f.note):''));
 const link=el('a');link.href=URL.createObjectURL(new Blob([output.join('\n')],{type:'text/markdown;charset=utf-8'}));
 link.download='hunklane-'+kind+'.md';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
};
$('open').onclick=()=>{
 $('importTitle').textContent=t('比较两份 Git 改动','Compare two Git diffs');
 $('instructions').textContent=t('在两棵工作树中使用相同的基线提交，粘贴输出或读取 UTF-8 补丁。未跟踪文件不包含在内。','Use the same base commit in both trees. Paste output or load UTF-8 patches. Untracked files are excluded.');
 $('reset').textContent=t('仅在当前页面处理，不会上传。','Processed in this tab only.');
 $('compare').textContent=t('开始比较','Compare');$('error').textContent='';
 const area=document.querySelector('.inputs');area.replaceChildren();
 for(const id of ['A','B']){
  const div=el('div'),name=el('input'),pick=el('input'),text=el('textarea');
  name.value=id;name.id='name'+id;name.maxLength=50;name.setAttribute('aria-label',id);
  pick.type='file';pick.accept='.patch,.diff,.txt';pick.setAttribute('aria-label',id+' file');
  text.id='text'+id;text.placeholder='diff --git a/… b/…';text.spellcheck=false;text.setAttribute('aria-label',id+' diff');
  pick.onchange=async()=>{
   const file=pick.files[0];if(!file)return;
   text.value='';text.disabled=true;
   try{
    if(file.size>4000000)throw Error('4 MB limit');
    text.value=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    name.value=file.name.slice(0,50);$('error').textContent='';
   }catch(e){$('error').textContent=e.message;}finally{text.disabled=false;pick.value='';}
  };
  div.append(name,pick,text);area.append(div);
 }
 $('importBox').showModal();
};
$('importBox').onclose=()=>document.querySelector('.inputs').replaceChildren();
$('close').onclick=()=>$('importBox').close();
$('compare').onclick=()=>{
 try{
  const boxes=['A','B'].map(id=>$('text'+id));if(boxes.some(x=>x.disabled))return;
  const inputs=boxes.map(x=>x.value);
  if(!inputs.some(s=>s.trim()))throw Error(t('请先粘贴或导入改动。','Add a patch first.'));
  if(!allowReset())return;
  load(inputs,'import',['A','B'].map(id=>$('name'+id).value.trim()||id));$('importBox').close();
 }catch(e){$('error').textContent=e.message;}
};
if(typeof INPUT==='undefined')demo();else load(INPUT.patches,'git',['Worktree A','Worktree B'],INPUT.base);
