import {escape,type Data} from './types';
import {remoteCss} from './remote_css';
import {desktopCss} from './desktop_css';
import {icon} from './file_icons';
const tool=(id:string,label:string,glyph:string,extra='')=>`<button type="button" class="fm-tool" id="${id}" aria-label="${label}" title="${label}" ${extra}>${icon(glyph)}</button>`;
export function fileWorkspace(devices:Data[],current:string,nonce:string){
 const options=devices.map(d=>`<option data-system="${escape(d.system||'')}" data-files="${d.filesystem===true}" data-terminal="${d.terminal===true}" data-revision="${Number(d.revision)}" value="${escape(d.id)}" ${d.id===current?'selected':''}>${escape(d.name)}${d.online?'':' · 离线'}</option>`).join('');
 const toggle=tool('fm-toolbar-toggle','收起顶部工具栏','toolbarToggle','aria-controls="fm-toolbar-controls" aria-expanded="true"');
 const desktop=(id:string)=>tool(id,'查看桌面','viewDesktop','aria-haspopup="dialog" aria-controls="fm-desktop"');
 const split=(pane:string,label:string,id:string)=>`<div class="fm-split" id="fm-split-${pane}" role="separator" aria-orientation="vertical" aria-label="${label}" aria-controls="${id}" aria-valuemin="0" aria-valuenow="0" aria-valuemax="100" tabindex="0"></div>`;
 return `<section id="files" data-device="${escape(current)}" data-nonce="${escape(nonce)}">
 <div class="fm-shell"><div class="fm-tools">${toggle}<div id="fm-toolbar-controls">
 <div class="fm-device-tools"><label class="fm-machine">${icon('device')}<select id="file-device" aria-label="选择电脑" ${!devices.length?'disabled':''}>${options||'<option>没有可用电脑</option>'}</select></label>
 ${devices.length?desktop('fm-view-desktop'):''}</div>
 ${!devices.length?'</div></div><div class="fm-empty">'+icon('device')+'<h2>暂无可访问的电脑</h2><p>获授权的电脑会在这里出现。</p></div></div>':`
 <div class="fm-actions">${tool('previous','后退','back','disabled')}${tool('next','前进','forward','disabled')}${tool('up','上级目录','up','disabled')}</div>
 <form id="pathform"><div id="crumbs"></div><input id="path" hidden aria-label="电脑上的绝对路径" autocomplete="off" spellcheck="false">${tool('editpath','输入路径','edit')}</form>
 ${tool('reload','刷新目录','refresh')}<label class="fm-filter">${icon('search')}<input id="file-filter" aria-label="筛选此目录" placeholder="筛选文件" type="search"></label></div></div>
 <div id="fm-phone-nav" aria-label="目录导航"><div id="fm-phone-nav-controls">
 ${tool('fm-phone-up','上级目录','up','disabled')}
 <button type="button" id="fm-phone-path" aria-label="切换电脑或目录" aria-haspopup="dialog" aria-controls="fm-phone-sheet">${icon('device')}<span id="fm-phone-device-label">${escape(devices.find(d=>d.id===current)?.name||'电脑')}</span><span class="fm-phone-path-divider" aria-hidden="true">/</span><span id="fm-phone-where">目录</span>${icon('forward')}</button>
 ${desktop('fm-phone-desktop')}${tool('fm-phone-places','常用位置','location','aria-haspopup="dialog" aria-controls="fm-phone-sheet"')}
 ${tool('fm-phone-transfers','文件传输','transfer','hidden aria-haspopup="dialog" aria-controls="fm-transfer-dialog"')}
 ${tool('fm-phone-more','更多目录操作','more','aria-haspopup="dialog" aria-controls="fm-phone-sheet"')}</div></div>
 <div class="file-panes"><aside id="fm-places" class="places"><div class="fm-places-heading" id="fm-places-heading"><h2>常用位置</h2>${tool('fm-places-toggle','收起左侧位置栏','placesToggle','aria-controls="fm-places" aria-expanded="true"')}</div><div id="shortcuts"></div><h2>磁盘与目录</h2><div id="roots"></div></aside>${split('places','调整位置栏宽度','fm-places')}
 <section id="listpane"><div id="fm-list-tools" class="fm-actions fm-commandbar">${tool('term-left','文件列表终端','terminal','hidden aria-expanded="false"')}${tool('upload','上传文件','upload')}${tool('mkdir','新建文件夹','newfolder')}${tool('multi','多选','check','aria-pressed="false"')}${tool('fm-phone-exit-select','结束多选','close')}${tool('view','切换到网格视图','grid')}${tool('fm-overflow','更多目录操作','more','aria-expanded="false" aria-controls="fm-extra"')}<div id="fm-extra">${tool('copy','复制路径','copy','disabled')}${tool('rename','重命名','edit','disabled')}${tool('remove','删除所选项目','trash','disabled')}</div><div id="fm-selection-tools" role="group" aria-label="所选文件操作">${tool('file-preview','预览所选文件','eye','disabled')}${tool('download','下载所选文件','downloads','disabled')}${tool('file-selection-more','更多所选文件操作','more','aria-haspopup="dialog" aria-controls="fm-phone-sheet" disabled')}</div><input type="file" id="pick" multiple hidden></div>
 <div class="fm-summary"><span id="count">文件</span><label>${icon('sort')}<select id="sort" aria-label="排序"><option value="name">名称 ↑</option><option value="-name">名称 ↓</option><option value="-modified">最近修改</option><option value="-size">大小 ↓</option><option value="type">文件类型</option></select></label></div>
 <div id="listing"><div id="rows" role="group" aria-label="文件列表"></div><button type="button" id="more" hidden>查看更多</button></div></section>${split('preview','调整预览栏宽度','preview')}
 <aside id="preview"><div class="fm-preview-title"><button type="button" class="fm-tool" id="back" aria-label="返回列表" title="返回列表">${icon('close')}${icon('back')}</button><h2 id="file-pane-name">文件内容</h2>${tool('term-right','文件内容终端','terminal','hidden aria-expanded="false"')}${tool('preview-download','下载当前文件','downloads','disabled')}${tool('fm-preview-transfers','文件传输','transfer','hidden aria-haspopup="dialog" aria-controls="fm-transfer-dialog"')}${tool('preview-more','更多文件操作','more','aria-haspopup="dialog" aria-controls="fm-phone-sheet"')}</div><div id="detail"></div></aside></div></div>
 <div id="status" role="status" aria-live="polite"></div><section id="transfers" aria-live="polite"></section>
 <dialog id="file-dialog"><form method="dialog"><h2></h2><p></p><label id="dialog-name-label">名称<input id="dialog-name" autocomplete="off" maxlength="255"></label><div class="fm-dialog-actions"><button type="submit" value="cancel" formnovalidate>取消</button><button type="button" id="permanent">永久删除…</button><button id="dialog-ok" value="ok" type="submit">确定</button></div></form></dialog>
 <dialog id="fm-phone-sheet" aria-labelledby="fm-phone-sheet-title"><header><h2 id="fm-phone-sheet-title"></h2>${tool('fm-phone-sheet-close','关闭菜单','close')}</header><div id="fm-phone-sheet-body"></div></dialog>
 <dialog id="fm-desktop" aria-labelledby="fm-desktop-title">
  <header>${icon('viewDesktop')}<div><h2 id="fm-desktop-title">查看桌面</h2><p id="fm-desktop-device"></p></div>${tool('fm-desktop-close','关闭查看桌面','close','autofocus')}</header>
  <div id="fm-desktop-content"></div><footer id="fm-desktop-actions" hidden></footer>
 </dialog>`}
 </section><style>${styles}
${remoteCss}${desktopCss}</style>`;
}
const styles=`
#files{--f-ink:#203139;--f-note:#657780;--f-line:#dde6e6;--f-soft:#eef5f3;--f-active:#dceee9;--f-accent:#226f62;color:var(--f-ink);min-width:0;width:100%;display:flex;flex-direction:column}#files :where(h1,h2,h3,p){margin:0}#files [hidden]{display:none!important}#files button:not(:disabled),#files select{cursor:pointer}
#files .fm-icon{width:19px;height:19px;flex:none;vertical-align:middle}#files button{font:inherit}#files button:focus-visible,#files input:focus-visible,#files select:focus-visible{outline:2px solid #308b78;outline-offset:-2px}
.fm-tools,.fm-actions,.fm-summary,.fm-machine,.fm-filter,.fm-preview-title,.fm-summary label,.fm-dialog-actions,.file-job{display:flex;align-items:center}.fm-summary,#status,.fm-empty p{color:var(--f-note);font-size:13px}
.fm-machine{display:flex;min-width:0;max-width:clamp(108px,20%,216px);margin:0;gap:4px;padding:0 5px;background:var(--f-soft);border-radius:7px;color:var(--f-accent)}#files select{font:inherit;color:inherit;background-color:transparent;border:0;width:auto;max-width:100%;min-height:36px;padding:2px 24px 2px 3px}#files #file-device{min-width:0;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}.fm-machine svg{pointer-events:none}
.fm-shell{position:relative;overflow:hidden;background:white;display:flex;flex:1;flex-direction:column;min-height:0}.fm-tools{gap:5px;padding:2px 7px;border-bottom:1px solid var(--f-line);min-width:0}#fm-toolbar-controls{display:contents}
.fm-actions{gap:2px}
#files .fm-tool,#files .tree-dir,#files .tree-toggle,#files .place-btn,#files .file-row,#files .crumb,#files #more{color:var(--f-ink);background:transparent;border:0;box-shadow:none;min-height:36px;padding:0 7px;border-radius:7px;font-size:13px;font-weight:500;line-height:1.2}
#files .fm-tool{width:36px;height:36px;display:inline-grid;place-items:center;flex:none}#files .fm-tool:disabled{opacity:.3;cursor:default}#files :is(.fm-tool,.tree-dir,.tree-toggle,.place-btn,.file-row,.crumb):hover:not(:disabled){background:var(--f-soft)}#files .fm-tool[aria-pressed=true],#files .place-btn.current,#files .file-row[aria-pressed=true]{background:var(--f-active);color:var(--f-accent)}
#files #pathform{min-width:0;flex:1;display:flex;align-items:center;gap:4px;background:#f3f6f7;border-radius:8px;padding-left:6px}#files #path,#files #file-filter{min-width:0;min-height:34px;color:var(--f-ink);border:0;background:transparent;box-shadow:none;margin:0;padding:4px;font-size:14px}#files #path{width:100%;flex:1}#crumbs{display:flex;align-items:center;gap:1px;min-height:36px;flex:1;min-width:0;overflow:auto;scrollbar-width:none}#crumbs>*{flex:none}#files .crumb{min-height:30px;white-space:nowrap}#crumbs .fm-icon{width:12px;height:14px;color:#879593}.fm-filter{gap:4px;border-radius:8px;background:#f3f6f7;padding-left:8px;color:var(--f-note)}#files #file-filter{width:110px}
.file-panes{--fm-list-columns:var(--places-width,17%) 6px minmax(0,1fr);display:grid;grid-template-columns:var(--fm-list-columns);flex:1;min-height:0}
#files.view-preview .file-panes{grid-template-columns:var(--fm-list-columns) 6px var(--preview-width,40%)}
#files:not(.view-preview) :is(#preview,#fm-split-preview){display:none}
.file-panes>*{min-width:0;min-height:0}.file-panes h2,.places h2{font-size:13px;font-weight:650}.places{overflow:auto;background:#f5f8f7;padding:0 7px 7px}.places h2{color:var(--f-note);font-size:11px;margin:0 8px 8px!important;letter-spacing:.055em}.places h2:not(:first-child){margin-top:18px!important}#files .place-btn,#files .tree-dir{display:flex;align-items:center;gap:9px;width:100%;text-align:left;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.place-btn .fm-icon,.tree-dir .fm-icon{color:var(--f-accent)}.tree-line{display:flex;align-items:center}.tree-children{padding-left:10px}#files .tree-toggle{padding:0;width:19px;flex:none}.tree-toggle .fm-icon{width:13px!important}.tree-toggle[aria-expanded=true] svg{transform:rotate(90deg)}
#listpane,#preview{display:flex;flex-direction:column;overflow:hidden}.fm-commandbar{padding:7px;flex-wrap:wrap;border-bottom:1px solid var(--f-line)}.fm-summary,.fm-preview-title{justify-content:space-between;gap:6px;min-height:38px;padding:0 10px}.fm-summary label{gap:3px;margin:0}.fm-summary .fm-icon{width:15px!important}.fm-summary select{font-size:12px!important}.fm-preview-title{gap:0;padding:0 3px;border-bottom:1px solid var(--f-line)}.fm-preview-title h2{color:var(--f-note);font-size:13px;min-width:0;margin-right:4px}#listing,#detail{overflow:auto;overscroll-behavior:contain;min-height:0;flex:1}#listing{padding:2px 7px 12px}#detail{padding:14px;overflow-wrap:anywhere}#detail img{max-width:100%;height:auto}#detail iframe{max-width:100%}
#fm-selection-tools{display:flex;align-items:center;flex:none;margin-inline-start:auto}
#files:not([data-selected=true]) #fm-selection-tools,#files[data-selected=true] #fm-extra{display:none}
#files[data-selected=true] #fm-list-tools{flex-wrap:wrap}
#files :is(#fm-selection-tools,.fm-preview-title,#fm-phone-sheet) .fm-tool,#files #term-left{width:44px;min-width:44px;height:44px;min-height:44px;padding:0;flex:none}
#files .fm-preview-recovery{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#files .fm-preview-recovery button{min-height:44px}
#files .file-row{display:flex;align-items:center;gap:9px;width:100%;text-align:left;min-height:39px;min-width:0;padding:5px 7px}.file-row .fname{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.file-row small{font-size:11px;color:var(--f-note);white-space:nowrap}.file-row>img{width:23px;height:23px;object-fit:cover;border-radius:4px}.file-row svg{color:#697a88}.file-row[data-type=folder] svg{color:#ca9633}.file-row[data-type=pdf] svg{color:#c14b55}.file-row:is([data-type=pictures],[data-type=slides]) svg{color:#b66b37}.file-row:is([data-type=music],[data-type=videos]) svg{color:#8969a9}.file-row:is([data-type=sheets],[data-type=code]) svg{color:#307f6d}.file-row[data-type=documents] svg{color:#4c7fa9}.file-row[data-type=archive] svg{color:#90844d}
#rows.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(93px,1fr));gap:4px}.grid .file-row{display:flex!important;flex-direction:column;justify-content:center;padding:10px 5px!important;height:100px}.grid .file-row>.fm-icon,.grid .file-row>img{width:34px!important;height:34px!important}.grid .fname{flex:0 0 auto;max-width:100%;min-height:1.2em}.file-row .tick{width:14px;height:14px;flex:none;border:1px solid #93a5a1;border-radius:3px}.file-row[aria-pressed=true] .tick{background:#28826d;border-color:#28826d;color:white}.tick .fm-icon{width:12px!important;height:12px!important;color:inherit!important}
.fm-empty{display:grid;place-content:center;justify-items:center;gap:9px;min-height:160px;color:var(--f-note);text-align:center}.fm-empty>.fm-icon{width:38px!important;height:38px!important;opacity:.57}.fm-empty h2{font-size:16px}.files-drag #listing{outline:2px dashed var(--f-accent);outline-offset:-3px;background:var(--f-soft)}#status:not(:empty),.file-job{padding:6px 9px}.file-job{gap:8px;flex-wrap:wrap;font-size:13px}.file-job progress{width:120px}#files dialog{width:min(400px,90vw);border:0;border-radius:14px;box-shadow:0 15px 70px #182f3650;padding:20px;color:var(--f-ink)}#files dialog::backdrop{background:#142a3545}#files dialog p{margin:10px 0;color:var(--f-note);white-space:pre-line;overflow-wrap:anywhere}#files dialog input{width:100%;margin-top:5px}.fm-dialog-actions{justify-content:flex-end;gap:7px;flex-wrap:wrap;margin-top:18px}#files .fm-dialog-actions button{background:var(--f-soft);color:var(--f-ink);border:0;border-radius:8px;padding:8px 12px}#files #dialog-ok{background:var(--f-accent);color:white}#files #permanent,#files dialog[data-danger=true] #dialog-ok{color:#a82e39;background:#fbe8ea}
body.files-page>main.wb-panel{display:flex;flex-direction:column;overflow:hidden}
#files{flex:1;min-height:0}.fm-shell>.fm-empty{flex:1}#transfers{max-height:20%;overflow:auto}.fm-tools,.fm-commandbar,.fm-summary,.fm-preview-title{flex:none}
#files #fm-overflow{display:none}#fm-extra{display:contents}.fm-commandbar{position:relative}#files .tree-dir span{overflow:hidden;text-overflow:ellipsis;min-width:0}
#crumbs>select{width:36px;padding:0;min-height:32px;text-align:center;color:var(--f-note);appearance:none}#crumbs .crumb:last-child{max-width:100%;min-width:0;flex-shrink:1;overflow:hidden;text-overflow:ellipsis}
#files #fm-toolbar-toggle{width:44px;height:44px;min-width:44px;min-height:44px;color:var(--f-accent)}
.fm-tools:has([aria-expanded=false]#fm-toolbar-toggle){position:absolute;z-index:2;inset:0 auto auto 0;display:block;border:0;padding:0}.fm-tools #fm-toolbar-toggle[aria-expanded=false]{background:var(--f-soft);border-radius:0 0 9px 0}
#files[data-toolbar-open=false] .fm-places-heading{padding-left:40px}
.fm-split{position:relative;touch-action:none;cursor:col-resize;user-select:none}.fm-split:before{content:'';position:absolute;inset:0 2px 0 3px;background:var(--f-line)}.fm-split:hover:before,.fm-split:focus-visible:before,.fm-split[data-dragging]:before{inset:0 1px;background:var(--f-accent)}
#files:not([data-compact=true])[data-places-collapsed=true] :is(.places,#fm-split-places){display:none}#files[data-places-collapsed=true] .file-panes{--fm-list-columns:minmax(0,1fr)}
#files:not([data-compact=true])[data-toolbar-open=false][data-places-collapsed=true] .fm-commandbar{padding-left:48px}
#files :is(#fm-toolbar-toggle,#fm-places-toggle) .fm-toggle-direction{transform-box:fill-box;transform-origin:center}
#fm-toolbar-toggle[aria-expanded=false] .fm-toggle-direction{transform:scaleY(-1)}
#fm-places-toggle[aria-expanded=false] .fm-toggle-direction{transform:scaleX(-1)}
#files #fm-places-toggle{color:var(--f-accent);flex-shrink:0}
.fm-places-heading{display:flex;align-items:center;justify-content:space-between;gap:2px;min-height:44px}
#files .places .fm-places-heading h2{margin:0!important;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#files[data-compact=true]{
 .fm-tools{display:grid;grid-template-columns:44px minmax(0,1fr) auto 44px;gap:2px;padding:2px 4px}
 .fm-machine{justify-self:start;min-width:0;max-width:100%}
 #file-device,#file-filter,#path{font-size:16px!important}
 .fm-tools .fm-actions{grid-row:1;grid-column:3}.fm-tools #reload{grid-row:1;grid-column:4}
 #pathform{grid-column:1/4;grid-row:2;min-height:38px}.fm-filter{grid-column:4;grid-row:2;position:relative;justify-self:end;justify-content:center;width:44px;min-height:40px;margin:0;padding:0;cursor:text}.fm-filter #file-filter{position:absolute;inset:0;width:100%!important;opacity:0}.fm-filter:focus-within{width:min(70vw,280px);background:white;box-shadow:0 0 0 1px var(--f-accent);padding-left:7px}.fm-filter:focus-within #file-filter{position:static;opacity:1}.fm-filter:has(input:not(:placeholder-shown)){color:var(--f-accent);background:var(--f-active)}
 .file-panes{display:flex;flex-direction:column}.places,.fm-split{display:none}
 &.show-places .places{display:block;max-height:44%;padding:7px;border-bottom:1px solid var(--f-line)}.places #shortcuts{display:grid;grid-template-columns:1fr 1fr}.places #roots{display:block}.places h2{margin:5px!important}
 #listpane{flex:1;border:0}#fm-overflow{display:inline-grid}.fm-commandbar{gap:0;padding:2px 3px}.fm-commandbar .fm-tool{flex:1 1 30px;max-width:48px}
 .file-panes .fm-tool,.place-btn,.file-row,.fm-tools .fm-tool,.tree-dir{min-height:44px!important}
 .file-panes #detail{padding:8px}
 &.view-preview:not([data-portrait=true]) .file-panes{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
 &.view-preview:not([data-portrait=true]).show-places .file-panes{grid-template-rows:auto minmax(0,1fr)}
 &.view-preview:not([data-portrait=true]).show-places .places{grid-column:1/-1;max-height:min(40dvh,16rem)}
 &.view-preview:not([data-portrait=true]) #preview{border-left:1px solid var(--f-line)}
 &[data-toolbar-open=false] .fm-tools{display:block;padding:0}
 &[data-toolbar-open=false]:not(.show-places) .fm-commandbar{padding-left:48px}
 #fm-extra{display:none}#fm-extra.open{display:flex;position:absolute;z-index:3;right:5px;top:calc(100% - 2px);flex-direction:column;width:150px;background:white;box-shadow:0 4px 24px #243b3f24;border:1px solid var(--f-line);border-radius:10px;padding:4px}#fm-extra .fm-tool{width:100%;max-width:none;flex:auto;display:flex;gap:10px;padding:5px 10px;justify-content:flex-start}#fm-extra .fm-tool:after{content:attr(aria-label);font-size:13px}
 .file-job{padding:4px 7px}.file-job progress{width:65px}.file-job button{min-height:36px}
}
#files:not([data-portrait=true]) :is(#fm-phone-nav,#fm-phone-exit-select),#files #back svg:last-child{display:none}
#files[data-portrait=true]{
 .fm-tools,&[data-toolbar-open=false] .fm-tools,.file-panes .places,&.show-places .file-panes .places,#fm-list-tools>:is(#fm-places-toggle,#upload,#mkdir,#multi,#view,#fm-overflow,#fm-extra),.fm-summary label{display:none}
 &[data-toolbar-open=false] #fm-phone-nav,&.view-preview #fm-phone-nav #fm-phone-transfers{display:none}
 #fm-phone-nav-controls{display:contents}
 &.view-preview :is(#listpane,.places){display:none}
 &.view-preview #preview{flex:1}
 #fm-phone-nav,.fm-preview-title{display:flex;flex:none;align-items:center;gap:0;min-height:45px;padding:0 3px;border-bottom:1px solid var(--f-line)}
 :is(#fm-phone-nav,.fm-preview-title,#fm-list-tools,#fm-phone-sheet) .fm-tool{width:44px;height:44px;min-width:44px;min-height:44px;padding:0;flex:none}
 #fm-phone-path{display:flex;align-items:center;gap:4px;flex:1;min-width:0;min-height:44px;padding:0 5px;border:0;border-radius:7px;background:var(--f-soft);color:var(--f-accent);text-align:left;font-size:13px}
 #fm-phone-path .fm-icon{width:15px;height:15px}
 #fm-phone-path .fm-icon:last-child{width:12px;height:14px;margin-left:auto}
 #fm-phone-device-label,#fm-phone-where{min-width:0;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
 #fm-phone-device-label{max-width:44%;color:var(--f-note)}
 #fm-phone-where{flex:1;font-weight:650}
 .fm-phone-path-divider{color:var(--f-note)}
 #fm-phone-more.has-filter{background:var(--f-active);color:var(--f-accent)}
 &[data-file-access=false] :is(#fm-phone-up,#fm-phone-places,#fm-phone-more,#fm-phone-where,.fm-phone-path-divider){display:none}
 &[data-file-access=false] #fm-phone-device-label{max-width:none}
 #fm-list-tools{padding:0 3px;gap:0}
 &[data-toolbar-open=false]:not(.show-places) #fm-list-tools{padding-left:3px}
 #fm-list-tools .fm-summary{order:-1;flex:1;min-width:0;min-height:0;padding:0 8px}
 #fm-list-tools #fm-toolbar-toggle{order:-2}
 #fm-list-tools #count{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 &:not([data-multi=true]) #fm-phone-exit-select{display:none}
 &[data-toolbar-open=true][data-terminal-access=false]:not([data-multi=true]):not([data-selected=true]) #fm-list-tools{display:none}
 .fm-preview-title #back svg:first-child{display:none}
 .fm-preview-title #back svg:last-child{display:block}
 .fm-preview-title h2{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:4px}
 #detail:not(.remote-writing){padding:8px}
}
#files #fm-phone-sheet{position:fixed;inset:auto 0 var(--bottom,0px);margin:0;width:100%;max-width:none;max-height:min(75dvh,38rem);box-sizing:border-box;overflow:hidden;padding:0;border:1px solid var(--f-line);border-radius:14px 14px 0 0;background:white}
#files #fm-phone-sheet[open]{display:flex;flex-direction:column}
#fm-phone-sheet header{display:flex;align-items:center;justify-content:space-between;flex:none;padding:0 5px 0 16px;border-bottom:1px solid var(--f-line)}
#fm-phone-sheet h2{font-size:16px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#fm-phone-sheet-body{min-height:0;overflow:auto;overscroll-behavior:contain;padding:6px 10px 12px}
.fm-sheet-section{display:grid;gap:2px;padding:6px 0;border-bottom:1px solid var(--f-line)}
.fm-sheet-section:last-child{border:0}
.fm-sheet-section :is(h3,h4){font-size:12px;color:var(--f-note);padding:0 7px}
#fm-phone-sheet-body .fm-sheet-action{display:flex;align-items:center;gap:9px;min-height:44px;width:100%;margin:0;padding:6px 8px;border:0;border-radius:7px;background:none;color:var(--f-ink);text-align:left;overflow-wrap:anywhere}
#fm-phone-sheet-body .fm-sheet-action:disabled{opacity:.4}
#fm-phone-sheet-body .fm-sheet-action:hover:not(:disabled),#fm-phone-sheet-body .fm-sheet-action:focus-visible{background:var(--f-soft)}
#fm-phone-sheet-body .fm-sheet-action :is(svg,.fm-icon){color:var(--f-accent)}
.fm-sheet-fields{display:grid;gap:6px;padding:5px 7px}
#fm-phone-sheet-body label{display:grid;gap:3px;margin:0;color:var(--f-note);font-size:13px}
#fm-phone-sheet-body :is(input,select){box-sizing:border-box;width:100%;min-height:44px;max-width:100%;margin:3px 0;padding:6px 9px;border:1px solid var(--f-line);border-radius:7px;color:var(--f-ink);background-color:var(--f-soft);font-size:16px}
#fm-phone-sheet-body select{padding-right:25px}
#fm-phone-sheet-body button[type=submit]{justify-self:end;min-height:44px;margin:0;padding:0 13px;border:0;border-radius:7px;color:white;background:var(--f-accent)}
#fm-phone-sheet-body .fm-sheet-path{padding:6px 7px;color:var(--f-note);overflow-wrap:anywhere}
`;
