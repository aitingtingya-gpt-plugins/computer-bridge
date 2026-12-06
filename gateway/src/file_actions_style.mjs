export function styleFileActions(){
 if(document.getElementById('remote-files-css'))return;
 const style=document.createElement('style');style.id='remote-files-css';style.textContent=`
 #files #file-command-menu{position:fixed;inset:auto;margin:0;padding:5px;min-width:172px;width:max-content;max-width:calc(100vw - 8px);max-height:min(75dvh,500px);overflow:auto;color:var(--f-ink);background:#fff;border:1px solid var(--f-line);border-radius:8px;box-shadow:0 5px 20px #20313925}
 #files #listpane{container:remote-file-list/inline-size}#files #fm-list-tools{flex-wrap:nowrap}#files #fm-list-tools>#fm-overflow{display:inline-grid}
 @container remote-file-list (max-width:465px){#files #fm-list-tools>#fm-extra{display:none}}
 @container remote-file-list (max-width:365px){#files #fm-list-tools>:is(#view,#multi){display:none}}
 @container remote-file-list (max-width:305px){#files #fm-list-tools>#mkdir{display:none}}
 @container remote-file-list (max-width:250px){#files #fm-list-tools>#upload{display:none}}
 #files .remote-menu-item,#files .remote-quiet{background:transparent;border:0;color:var(--f-accent);box-shadow:none;padding:5px 9px;min-height:32px;border-radius:5px}
 #files .remote-menu-item{display:block;width:100%;text-align:left;color:var(--f-ink)}#files .remote-menu-item:hover,#files .remote-quiet:hover{background:var(--f-soft)}
 #files .remote-menu-item:disabled,#files .remote-edit-actions button:disabled{opacity:.45}
 #files #file-pane-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;color:var(--f-ink)}
 #files #detail.remote-writing{display:flex;flex-direction:column;padding:0;overflow:hidden}
 .remote-editor-bar,.remote-edit-actions{display:flex;align-items:center;flex-wrap:wrap;gap:4px}
 #files .remote-editor-bar{flex:none;gap:6px 12px;min-height:36px;padding:3px 10px;background:var(--f-soft);border-bottom:1px solid var(--f-line)}
 .remote-editor-bar small{color:var(--f-note);overflow-wrap:anywhere}
 #files .remote-source{flex:1 1 0;width:100%;min-width:0;min-height:0;margin:0;padding:12px 14px;resize:none;box-sizing:border-box;font:14px/1.6 ui-monospace,monospace;tab-size:4;color:var(--f-ink);background:#fff;border:0;border-radius:0;box-shadow:none;overflow:auto}
 #files .remote-source:focus{outline:0}
 #files[data-compact=true] .remote-source{font-size:16px}
 #files[data-compact=true] .remote-edit-actions button{min-height:44px}
 #files .remote-actions-dialog{width:min(35rem,92vw);box-sizing:border-box;background:white;color:var(--f-ink);max-height:70dvh;padding:16px;overflow:auto;border:1px solid var(--f-line);border-radius:10px}
 #files .remote-actions-dialog::backdrop{background:#102c383a}.remote-actions-dialog header,.remote-actions-dialog form{display:flex;align-items:center;gap:6px}.remote-actions-dialog header{justify-content:space-between}.remote-actions-dialog input{flex:1;min-width:0}.remote-actions-dialog p{margin:8px 0!important;color:var(--f-note);overflow-wrap:anywhere}
 .remote-find-results{display:grid;margin-top:8px}#files .remote-found-file{display:grid;grid-template-columns:22px 1fr;align-items:center;text-align:left;gap:2px 5px;border:0;border-bottom:1px solid var(--f-line);background:transparent;box-shadow:none;padding:7px;color:var(--f-ink)}
 .remote-found-file small{grid-column:2;color:var(--f-note);overflow-wrap:anywhere}.remote-found-file span{overflow-wrap:anywhere}
 #files[data-compact=true] #file-command-menu .remote-menu-item{min-height:44px}
 #files[data-portrait=true]>#transfers{display:none}
 #files :is(#fm-phone-transfers,#fm-preview-transfers){position:relative}
 #files :is(#fm-phone-transfers,#fm-preview-transfers)[data-count]:not([data-count=''])::after{content:attr(data-count);position:absolute;top:3px;right:2px;min-width:14px;border-radius:9px;background:var(--f-note);color:white;font:600 10px/14px system-ui;padding:0 2px;text-align:center}
 #files :is(#fm-phone-transfers,#fm-preview-transfers)[data-ready=true]::after{background:var(--f-accent)}
 #files #fm-transfer-dialog{position:fixed;box-sizing:border-box;width:min(100%,36rem);max-width:none;max-height:min(70dvh,var(--wb-visible-height,70dvh));inset:auto 0 var(--bottom,0px);margin:0 auto;border-radius:14px 14px 0 0;padding:0;overflow:hidden;background:white}
 #files #fm-transfer-dialog[open]{display:flex;flex-direction:column}
 #fm-transfer-dialog header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;padding:0 12px;border-bottom:1px solid var(--f-line)}
 #fm-transfer-dialog h2{font-size:15px}#files #fm-transfer-dialog p{padding:0 12px}
 #fm-transfer-dialog #transfers{max-height:none;min-height:0;overflow:auto;overscroll-behavior:contain}
 #fm-transfer-dialog .file-job{gap:2px 8px;padding:8px 12px;border-bottom:1px solid var(--f-line);overflow-wrap:anywhere}
 #fm-transfer-dialog .file-job strong{flex:1 0 100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #fm-transfer-dialog .file-job small{color:var(--f-note)}#fm-transfer-dialog .file-job-actions{display:flex;flex-wrap:wrap;gap:4px}
 #files #fm-transfer-dialog button{min-height:44px;min-width:44px;border:0;border-radius:7px;background:transparent;color:var(--f-accent);padding:0 8px;box-shadow:none}
 #files #fm-transfer-dialog .file-job-save{background:var(--f-soft);font-weight:600}
 `;document.head.append(style)
}
