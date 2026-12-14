const workbenchRoutes = ['/','/manage','/chat','/manage/files','/manage/settings','/manage/profile','/manage/accounts'];
const routes = new Set(workbenchRoutes);
const flag = 'bridge:workbench-switching';
export const workbenchReconnectWorker = '/workbench-reconnect.js';

export function isWorkbenchNavigation(request: Request): boolean {
  return request.method === 'GET' && routes.has(new URL(request.url).pathname) &&
    request.headers.get('accept')?.includes('text/html') === true;
}

const waitingPage = (switching: boolean) => `<!doctype html><html lang="zh-CN" data-workbench-reconnect="${switching?'switching':'retry'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Computer Bridge</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#f7faf8;color:#172c2b;font:16px system-ui,sans-serif}main{padding:24px;text-align:center}h1{font-size:20px;margin:0 0 8px}p{margin:0;color:#516862}</style><main role="status"><h1>${switching?'正在切换服务器…':'正在重新连接服务器…'}</h1><p>连接恢复后会自动返回工作台。</p></main><script>
try{if(${switching})localStorage.setItem('${flag}','1');if(localStorage.getItem('${flag}')){document.documentElement.dataset.workbenchReconnect='switching';document.querySelector('h1').textContent='正在切换服务器…';}}catch{}
let delay=3000;async function retry(){try{const r=await fetch('/health',{cache:'no-store',signal:AbortSignal.timeout(8000)});if(r.ok&&(await r.json()).service==='computer-bridge'){location.reload();return;}}catch{}setTimeout(retry,delay=Math.min(delay*2,30000));}setTimeout(retry,delay);
</script></html>`;
const waitHeaders = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"frame-ancestors 'self'",
  'X-Bridge-Workbench-Reconnect':'1'};

export function workbenchReconnectPage(switching: boolean): Response {
  return new Response(waitingPage(switching), {status:503, headers:waitHeaders});
}

export function workbenchReconnectAsset(request: Request): Response | undefined {
  if (request.method !== 'GET' || new URL(request.url).pathname !== workbenchReconnectWorker) return;
  // The browser gets a public status shell for failed top-level/iframe navigations. No user content is stored.
  return new Response(`
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
const routes=new Set(${JSON.stringify(workbenchRoutes)});
self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.mode!=='navigate'||r.method!=='GET'||!routes.has(new URL(r.url).pathname))return;
 const wait=()=>new Response(${JSON.stringify(waitingPage(false))},{status:503,headers:${JSON.stringify(waitHeaders)}});
 event.respondWith(fetch(r).then(response=>response.status>=500&&!response.headers.has('X-Bridge-Workbench-Reconnect')?wait():response,wait));
});
`, {headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache'}});
}
