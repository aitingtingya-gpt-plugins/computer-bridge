/** A terminal belongs to one file pane; resizing never replaces the other pane's DOM. */
export const remoteCss=`
#files .remote-dock{background:#152322;color:#e3eeea;min-width:0;display:flex;flex-direction:column;flex:0 1 var(--term-size,36%);min-height:90px;max-height:75%;overflow:hidden}
#files .remote-grip{height:7px;flex:none;cursor:row-resize;touch-action:none;background:linear-gradient(transparent 2px,#637b74 3px,#637b74 4px,transparent 5px)}
#files .remote-grip:hover,#files .remote-grip:focus-visible{background:#53a58d}
#files .remote-bar{display:flex;align-items:center;gap:5px;flex:none;padding:2px 7px;background:#203330;color:#dceee8;min-width:0}
#files .remote-tabs{display:flex;gap:3px;overflow:auto;scrollbar-width:thin;flex:1;min-width:0}
#files .remote-bar button{background:transparent;color:inherit;border:0;white-space:nowrap;padding:3px 6px;border-radius:3px}
#files .remote-tabs button{max-width:13em;overflow:hidden;text-overflow:ellipsis;font-size:12px}
#files .remote-tabs button[aria-pressed=true]{background:#3a5750;color:white}
#files .remote-state{font-size:11px;color:#b2cec5;max-width:46%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#files .remote-screens{position:relative;flex:1;min-height:0;margin:4px}
#files .remote-screen{position:absolute;inset:0;overflow:hidden}
#files .fm-preview-title h2{flex:1}
#files .remote-profile input{display:block}
#files .remote-profile small{display:block;margin:7px 0;color:var(--f-note)}
#files[data-file-access=false] :is(#pathform,.fm-tools .fm-actions,.fm-filter,#reload,.places,.fm-split,#preview,.fm-summary,#fm-list-tools > :not(#term-left,#fm-toolbar-toggle)){display:none!important}
#files[data-file-access=false] .file-panes{display:flex}
#files[data-file-access=false] #listpane{flex:1}
#files[data-file-access=false] #listing:before{content:'此电脑已授权终端。点击上方终端按钮开始。';display:block;padding:18px;color:var(--f-note)}
#files[data-file-access=false] #listing>*{display:none}
#files[data-file-access=false] #listpane .remote-dock{max-height:none;flex-grow:1}
#files[data-file-access=false] #listpane:has(.remote-dock:not([hidden])) #listing{display:none}
#files[data-terminal-access=false] :is(#term-left,#term-right){display:none}
@media(pointer:coarse){#files .remote-grip{height:14px;background:linear-gradient(transparent 6px,#637b74 6px,#637b74 8px,transparent 8px)}#files .remote-bar button{min-height:32px}}
`;
