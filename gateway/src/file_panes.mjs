// Layout changes only touch CSS/ARIA. Directory rows and the live reader keep their DOM and state.
export function mountFileLayout(files){
 const get=id=>files.querySelector('#'+id),bar=get('fm-toolbar-toggle'),tools=get('fm-toolbar-controls'),places=get('fm-places-toggle'),splitLeft=get('fm-split-places'),splitRight=get('fm-split-preview');
 const prefKey='computer-bridge:file-panes:v1',landscape=matchMedia('(pointer:coarse) and (max-height:500px)');
 let prefs;try{prefs=JSON.parse(localStorage.getItem(prefKey))||{}}catch{prefs={}}
 const save=()=>{try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{}};
 const clamp=(n,low,high)=>Math.min(high,Math.max(low,n));
 let compact=false,listOpen=true,previewOpen=false,previewing=false,w=0,left=0,right=0;
 const grip=6,minLeft=132,minList=218,minRight=220;
 const ranges=()=>({places:[minLeft,w-right-minList-grip*2],preview:[minRight,w-left-minList-grip*(prefs.collapsed?1:2)]});
 const label=(button,text,open)=>{button.title=text;button.setAttribute('aria-label',text);button.setAttribute('aria-expanded',String(open))};
 function toolbar(){
   const show=compact&&previewing?previewOpen:listOpen;
   tools.hidden=!show;files.dataset.toolbarOpen=String(show);
   label(bar,show?'收起顶部工具栏':'展开顶部工具栏',show);
 }
 const heading=get('fm-places-heading'),listTools=get('fm-list-tools');
 function syncPlaces(){
   if(!places)return;
   const open=compact?files.classList.contains('show-places'):!prefs.collapsed,host=open?heading:listTools;
   if(places.parentElement!==host){const focused=document.activeElement===places;host.insertBefore(places,open?null:host.firstChild);if(focused)places.focus({preventScroll:true})}
   label(places,open?'收起左侧位置栏':'展开左侧位置栏',open);
 }
 function layout(){
   if(!w)return;compact=w<=760||(w<=1024&&landscape.matches);
   files.dataset.compact=String(compact);files.dataset.placesCollapsed=String(!!prefs.collapsed);
   toolbar();if(!places)return;syncPlaces();
   if(compact)return;
   left=prefs.collapsed?0:clamp(prefs.places??Math.round(clamp(w*.17,140,215)),minLeft,w-grip*2-minList-minRight);
   const available=w-left-grip*(prefs.collapsed?1:2);
   right=clamp(prefs.preview??Math.round(available*.4878),minRight,available-minList);
   files.style.setProperty('--places-width',left+'px');files.style.setProperty('--preview-width',right+'px');
   for(const [key,handle,width] of [['places',splitLeft,left],['preview',splitRight,right]]){
     if(key==='places'&&prefs.collapsed)continue;const [min,max]=ranges()[key];
     handle.setAttribute('aria-valuemin',String(min));handle.setAttribute('aria-valuemax',String(max));handle.setAttribute('aria-valuenow',String(width));handle.setAttribute('aria-valuetext',width+' 像素');
   }
 }
 function resize(width){if(width>0){w=Math.round(width);layout()}}
 new ResizeObserver(entries=>{const next=entries[0].contentRect.width;if(Math.round(next)!==w)resize(next)}).observe(files);
 landscape.addEventListener('change',layout);
 bar.onclick=()=>{if(compact&&previewing)previewOpen=!previewOpen;else listOpen=!listOpen;toolbar()};
 if(places){
   places.onclick=()=>{if(compact){files.classList.toggle('show-places');syncPlaces()}else{prefs.collapsed=!prefs.collapsed;layout();save()}};
   for(const [key,handle,sign] of [['places',splitLeft,1],['preview',splitRight,-1]]){
     let drag,frame=0;
     const width=()=>key==='places'?left:right;
     function change(value){const [min,max]=ranges()[key];prefs[key]=clamp(Math.round(value),min,max);layout()}
     function apply(){frame=0;if(drag)change(drag.start+sign*(drag.x-drag.from))}
     handle.onpointerdown=e=>{
       if(e.button!==0||drag)return;e.preventDefault();handle.focus({preventScroll:true});
       drag={pointer:e.pointerId,start:width(),x:e.clientX,from:e.clientX,old:{...prefs}};
       // Hold the other boundary in place while dragging.
       if(key==='places')prefs.preview=right;
       handle.dataset.dragging='';handle.setPointerCapture(e.pointerId)
     };
     handle.onpointermove=e=>{if(drag?.pointer!==e.pointerId)return;drag.x=e.clientX;if(!frame)frame=requestAnimationFrame(apply)};
     function end(e,cancel){if(drag?.pointer!==e.pointerId)return;cancelAnimationFrame(frame);frame=0;
       if(cancel){prefs=drag.old;layout()}else{drag.x=e.clientX;apply();save()}
       drag=null;delete handle.dataset.dragging
     }
     handle.onpointerup=e=>end(e,false);handle.onpointercancel=e=>end(e,true);handle.onlostpointercapture=e=>end(e,true);
     handle.onkeydown=e=>{const [min,max]=ranges()[key],delta=e.shiftKey?32:12;
       if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();
       if(key==='places')prefs.preview=right;
       change(e.key==='Home'?min:e.key==='End'?max:width()+(e.key==='ArrowLeft'?-delta:delta)*sign);save()
     };
   }
 }
 resize(files.clientWidth);
 return {
   compact:()=>compact,
   closePlaces(){files.classList.remove('show-places');syncPlaces()},
   preview(value){if(value&&!previewing)previewOpen=false;previewing=value;toolbar()},
   expand(){if(compact&&previewing)previewOpen=true;else listOpen=true;toolbar()}
 };
}
