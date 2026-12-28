export const desktopCss=`

#files .fm-device-tools{display:flex;align-items:center;gap:4px;min-width:0;max-width:clamp(156px,24%,260px)}
#files .fm-device-tools .fm-machine{max-width:100%;flex:1}
#files[data-compact=true] .fm-device-tools{max-width:100%}
#files :is(#fm-phone-desktop,#fm-view-desktop){color:var(--f-accent)}
#files [aria-controls=fm-desktop][aria-expanded=true]{background:var(--f-active)}
#files #fm-desktop{padding:0;border:1px solid var(--f-line);border-radius:14px;margin:auto;box-sizing:border-box;
  width:min(448px,calc(100% - 24px));max-width:none;max-height:calc(100dvh - 32px);background:white;color:var(--f-ink);
  box-shadow:0 10px 38px #10252218;overflow:hidden;line-height:1.45;text-align:left}
#files #fm-desktop::backdrop{background:#10262243}
#files #fm-desktop[open]{display:flex;flex-direction:column}
#files #fm-desktop>header,#files #fm-desktop-actions,#files #fm-desktop h3,#files .desktop-choice,
#files #fm-desktop-actions button{display:flex;align-items:center;gap:10px}
#files #fm-desktop>header{padding:13px 14px 13px 19px;border-bottom:1px solid var(--f-line);flex:none}
#files #fm-desktop>header>.fm-icon{width:23px;height:23px;color:var(--f-accent)}
#files #fm-desktop>header div,#files #fm-desktop h3 span,#files .desktop-choice span{min-width:0;flex:1}
#files #fm-desktop :is(h2,h3 span,.desktop-choice span,#fm-desktop-device){margin:0;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
#files #fm-desktop h2{font-size:16px;line-height:1.45;font-weight:650;color:inherit}
#files #fm-desktop p,#files #fm-desktop small{font-size:12px;font-weight:400;color:var(--f-note);font-variant-numeric:tabular-nums}
#files #fm-desktop-content{flex:auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 18px 12px}
#files #fm-desktop-content h3{margin:0;font-size:13px;font-weight:600;color:var(--f-note);padding:16px 0 6px;gap:7px}
#files #fm-desktop h3>.fm-icon{width:17px;height:17px}
#files #fm-desktop .desktop-choice{width:100%;min-height:48px;padding:9px 8px 9px 12px;box-shadow:none;border:0;
  text-align:left;font-size:15px;background:transparent;color:var(--f-ink);border-radius:8px;line-height:1.4}
#files #fm-desktop .desktop-choice[data-current=true] small{color:var(--f-accent)}
#files #fm-desktop .desktop-choice .fm-icon{width:16px;color:var(--f-note)}
#files #fm-desktop .desktop-choice:hover,#files #fm-desktop .desktop-choice:focus-visible{color:var(--f-accent);background:var(--f-soft)}
#files #fm-desktop-content>section+section{margin-top:5px;border-top:1px solid var(--f-line)}
#files #fm-desktop-content>p{padding:10px 12px;flex:none}
#files #fm-desktop .desktop-status,#files #fm-desktop .desktop-error{display:flex;min-height:125px;padding:8px 12px;
  gap:10px;align-items:center;justify-content:center;color:var(--f-note);font-size:14px}
#files #fm-desktop [role=alert]{color:#9b4b20}
#files #fm-desktop .desktop-status::before{content:"";width:15px;height:15px;flex:none;border-radius:50%;
  border:2px solid var(--f-active);border-top-color:var(--f-accent);animation:fm-desk-wait .8s linear infinite}
@keyframes fm-desk-wait{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#files #fm-desktop .desktop-status::before{animation:none}}
#files #fm-desktop[data-image=true]{width:min(1440px,calc(100% - 28px))}
#files #fm-desktop[data-image=true] #fm-desktop-content{display:flex;flex-direction:column;padding:0;overflow:hidden}
#files #fm-desktop .desktop-frame{min-height:0;overflow:auto;overscroll-behavior:contain;background:var(--f-soft)}
#files #fm-desktop .desktop-frame img{display:block;width:100%;max-height:calc(100dvh - 178px);object-fit:contain;margin:auto}
#files #fm-desktop .desktop-frame.actual img{width:auto;max-width:none;max-height:none}
#files #fm-desktop-actions{flex:none;gap:8px;justify-content:flex-end;padding:10px 16px;border-top:1px solid var(--f-line)}
#files #fm-desktop-actions button{font-size:14px;font-weight:550;gap:6px;justify-content:center;border:0;border-radius:8px;
  color:var(--f-accent);min-height:36px;padding:0 12px;background:var(--f-soft);box-shadow:none;white-space:nowrap}
#files #fm-desktop-actions button[aria-pressed]{margin-right:auto;background:transparent}
#files #fm-desktop-actions button:hover{background:var(--f-active)}
#files #fm-desktop-actions button.is-primary{color:white;background:var(--f-accent)}
#files #fm-desktop-actions button.is-primary:hover{background:#155d52}
@media(max-width:675px),(pointer:coarse){
  #files #fm-desktop,#files #fm-desktop[data-image=true]{width:calc(100% - 16px);max-height:calc(100dvh - 18px)}
  #files #fm-desktop>header{padding:8px 7px 8px 12px;gap:8px}
  #files #fm-desktop-content{padding-inline:12px}
  #files #fm-desktop-actions{padding:8px;gap:4px}
  #files #fm-desktop-actions button,#files #fm-desktop-close,#files[data-compact=true] #fm-view-desktop{min-height:44px;min-width:44px;padding:0 9px}
  #files #fm-desktop h2{font-size:15px}
  #files #fm-desktop .desktop-frame img{max-height:calc(100dvh - 150px)}
}
@media(max-width:400px){
  #files[data-portrait=true] #fm-phone-path>.fm-icon:first-child,#files[data-portrait=true] #fm-phone-path .fm-phone-path-divider,
  #files[data-portrait=true] #fm-phone-path #fm-phone-where{display:none}
  #files[data-portrait=true] #fm-phone-path #fm-phone-device-label{max-width:none;color:var(--f-accent);font-weight:600}
  #files #fm-desktop-actions button{font-size:13px;padding-inline:7px}
}
`;
