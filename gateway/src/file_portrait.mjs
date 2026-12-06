// File actions are shared by the list and preview, regardless of the layout.
export function mountPortrait({files,el,btn,glyph,navigate,back,forward,filter,current,actions,download,copy,rename,remove}){
 const $=id=>files.querySelector('#'+id),sheet=$('fm-phone-sheet'),body=$('fm-phone-sheet-body');
 const up=$('fm-phone-up'),path=$('fm-phone-path'),where=$('fm-phone-where'),places=$('fm-phone-places'),more=$('fm-phone-more');
 const dl=$('preview-download'),previewMore=$('preview-more'),selectionMore=$('file-selection-more'),controls=$('fm-phone-exit-select');
 function close(){if(sheet.open)sheet.close()}
 function open(title,fill){$('fm-phone-sheet-title').textContent=title;body.replaceChildren();fill();sheet.showModal()}
 function section(title){const group=el('section');group.className='fm-sheet-section';if(title)group.append(el('h3',title));body.append(group);return group}
 function action(parent,text,icon,run,disabled=false){
  const b=btn(null,()=>{close();run()});b.className='fm-sheet-action';b.disabled=disabled;b.append(glyph(icon),el('span',text));parent.append(b);return b
 }
 const click=(id,label,icon,group)=>{const b=$(id);if(!b.hidden)action(group,label,icon,()=>b.click(),b.disabled)};
 function field(label,input){const l=el('label');l.append(el('span',label),input);return l}
 function form(group,fields,label,run){
  const f=el('form'),submit=el('button',label);f.className='fm-sheet-fields';submit.type='submit';
  f.append(...fields,submit);group.append(f);f.onsubmit=e=>{e.preventDefault();close();run()}
 }
 function pathField(value){
  const i=el('input');i.value=value;i.required=true;i.autocomplete='off';i.spellcheck=false;i.autocapitalize='off';i.className='fm-sheet-path';return i
 }
 path.onclick=()=>{if(!current().listing){places.click();return}open('目录路径',()=>{
  const c=current(),input=pathField(c.listing.path);
  form(section(),[field('电脑上的绝对路径',input)],'前往',()=>navigate(input.value));
  const group=section('上级路径');
  for(const crumb of $('crumbs').querySelectorAll('.crumb'))action(group,crumb.title,'folder',()=>navigate(crumb.title));
  action(group,'后退','back',back,$('previous').disabled);action(group,'前进','forward',forward,$('next').disabled)
 })};
 up.onclick=()=>$('up').click();
 places.onclick=()=>open('位置',()=>{
  const machines=$('file-device'),options=machines.cloneNode(true);options.removeAttribute('id');options.removeAttribute('aria-label');options.value=machines.value;
  options.onchange=()=>{close();machines.value=options.value;machines.dispatchEvent(new Event('change'))};
  section().append(field('切换电脑',options));
  for(const [title,group,icon] of [['常用位置',$('shortcuts').children,'folder'],['磁盘与目录',$('roots').querySelectorAll(':scope > div > .tree-line > .tree-dir'),'disk']]){
   if(!group.length)continue;const block=section(title);
   for(const b of group){const iconNode=b.querySelector('svg'),a=action(block,b.textContent,icon,()=>b.click());if(iconNode)a.firstChild.replaceWith(iconNode.cloneNode(true))}
  }
  const bookmarks=actions.bookmarks();
  if(bookmarks.length){const block=section('收藏');for(const p of bookmarks){const b=action(block,p.split(/[\\/]/).filter(Boolean).at(-1)||p,'folder',()=>navigate(p));b.title=p}}
 });
 more.onclick=()=>open('文件操作',()=>{
  const c=current(),group=section();
  click('upload','上传文件','upload',group);click('mkdir','新建文件夹','newfolder',group);
  click('multi',c.multi?'退出多选':'多选','check',group);
  if(actions.canPaste())action(group,'粘贴到此目录','copy',actions.paste);
  click('view',$('view').title,'grid',group);click('reload','刷新目录','refresh',group);
  click('remote-bookmark',$('remote-bookmark').title,'folder',group);
  action(group,'在此目录中查找','search',actions.find,!c.listing);
  const i=el('input');i.type='search';i.value=c.query;i.placeholder='输入文件名';
  const orders=$('sort').cloneNode(true);orders.removeAttribute('id');orders.value=c.sort;
  form(section('列表显示'),[field('筛选此目录',i),field('排序',orders)],'应用',()=>{if(i.value!==c.query||orders.value!==c.sort){filter(i.value,orders.value)}});
 });
 dl.onclick=()=>{const v=current().viewed;if(v)download(v)};
 function entryActions({device,listing,viewed},entries,fromPreview){
  if(!entries.length)return;
  const run=fn=>()=>{const now=current();if(now.device===device&&now.listing?.path===listing.path&&(!fromPreview||now.viewed===viewed))fn()};
  const one=entries.length===1,where=one?entries[0].name:'已选 '+entries.length+' 项';
  open(where,()=>{
   const group=section();
   action(group,one&&entries[0].kind==='file'?'复制文件':'复制所选项目','copy',run(()=>actions.copyItems(entries)));
   action(group,one&&entries[0].kind==='file'?'剪切文件':'剪切所选项目','cut',run(()=>actions.cutItems(entries)));
   action(group,'复制路径','copy',run(()=>copy(entries)));
   action(group,'重命名','edit',run(()=>rename(entries[0])),!one);
   action(group,'删除','trash',run(()=>remove(entries)));
  });
 }
 selectionMore.onclick=()=>{const c=current();entryActions(c,c.selected,false)};
 previewMore.onclick=()=>{const c=current();if(c.viewed)entryActions(c,[c.viewed.entry],true)};
 controls.onclick=()=>$('multi').click();
 $('fm-phone-sheet-close').onclick=close;
 sheet.onpointerdown=e=>{if(e.target!==sheet)return;const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()};
 return {close,update(){
  const c=current(),p=c.listing?.path,name=c.deviceName||'选择电脑';
  $('fm-phone-device-label').textContent=name;where.textContent=p?(p.split(/[\\/]/).filter(Boolean).at(-1)||(p.startsWith('/')?'/':p)):'';
  path.title=p||name;path.setAttribute('aria-label',p?'目录路径：'+p:'切换电脑');
  up.disabled=$('up').disabled;more.disabled=!p;
  more.classList.toggle('has-filter',!!c.query);more.setAttribute('aria-label',c.query?'文件操作（已筛选）':'更多文件操作');
  files.dataset.multi=String(c.multi);dl.disabled=previewMore.disabled=!c.viewed;
 }};
}
