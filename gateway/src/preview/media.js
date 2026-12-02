let current;const ready=()=>parent.postMessage({type:'ready'},location.origin);
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.token===current?.token&&e.ports[0])parent.postMessage(e.data,location.origin,[e.ports[0]]);});
window.addEventListener('message',async e=>{if(e.source!==parent||e.origin!==location.origin||e.data.type!=='source')return;current=e.data;const {token,size,mime,audio,url,time}=current;
 let src=url;try{if(navigator.serviceWorker){await navigator.serviceWorker.register('./media-sw.js',{scope:'./'});await navigator.serviceWorker.ready;
 if(!navigator.serviceWorker.controller)await Promise.race([new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true})),new Promise(r=>setTimeout(r,2000))]);
 if(navigator.serviceWorker.controller){src=new URL('./stream/'+token,location.href);src.search=new URLSearchParams({size,mime});}}}catch{}
 const node=document.createElement(audio?'audio':'video');node.controls=true;node.preload='metadata';node.src=src;node.onloadedmetadata=()=>{if(time)node.currentTime=time;};node.ontimeupdate=()=>parent.postMessage({type:'time',time:node.currentTime,token},location.origin);document.body.append(node);node.onerror=()=>{const p=document.createElement('p');p.textContent='当前浏览器无法播放此编码。';document.body.append(p);};});ready();
