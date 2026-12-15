const CACHE='betofflife-shell-v022-privacy-freepledge1-calm3-calendar1-keyboard1-reflow1-caretype1-offlineroot1-maskable1-png5121-installstate1-careafterfallback1-push3-isolated1-center1-cancel1-origin1-restore1-stability1-auth2-journal1-rest1-identity1-backup1';const FILES=['./journal.js','./privacy.html','./privacy.js','./privacy.css','./index.html','./welcome.html','./advanced.html','./welcome.js','./global.html','./recovery.js','./academy.html','./academy.js','./academy-data.js','./manifest.webmanifest','./icon-192.png','./icon-512.svg','./icon-512.png','./icon-maskable.svg','./care.html','./care.js','./family.html','./professionals.html','./network.js','./collaboration.txt','./community.html','./community.js','./shield.html','./shield.js','./journey.html','./journey-data.js','./journey.js','./shell.css','./shell.js','./install.html','./install.js','./dashboard.html','./dashboard-data.js','./dashboard.js','./finance.html','./finance-data.js','./finance.js','./after.html','./after.js','./payday.html','./payday.js','./reminders.html','./reminders.js','./reminder-data.js','./push-config.js','./push-client.js','./today.html','./today.js','./privacy-sync.js'];const CLEAN_URLS=false;
// Precache canonical URLs on Pages so navigations never replay a redirect.
function canonical(url){
 if(!CLEAN_URLS)return url;
 return url.replace(/\/index\.html$/,'/').replace(/\.html$/,'');
}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(canonical)))));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('betofflife-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));// Only public shell entries in this registration. Never intercept account API,
 // callbacks, arbitrary queries or credential-bearing requests.
const scope=new URL(self.registration.scope);
const assets=new Set(FILES.map(file=>canonical(new URL(file,scope).href)));
self.addEventListener('fetch',event=>{
 const r=event.request,url=new URL(r.url);
 if(r.method!=='GET'||url.origin!==scope.origin||r.headers.has('Authorization')||r.cache==='no-store')return;
 const navigation=r.mode==='navigate';
 if(url.search && !(navigation && /^\?lang=(es|en|pt)$/.test(url.search)))return;
 url.search='';url.hash='';
 const key=canonical(url.href===scope.href?new URL('index.html',scope).href:url.href);
 if(!assets.has(key))return;
 event.respondWith(fetch(r).catch(async()=>{
 const cache=await caches.open(CACHE);
 return await cache.match(key)||new Response('Offline / Sin conexión / Sem conexão',{status:503,headers:{'Cache-Control':'no-store'}});
 }));
});
self.addEventListener('notificationclick',e=>{if(e.notification.data?.kind!=='bl-reminder')return;e.notification.close();const lang=['es','en','pt'].includes(e.notification.data.lang)?e.notification.data.lang:'es';e.waitUntil(self.clients.openWindow(new URL('reminders.html?lang='+lang,self.registration.scope).href))});;self.addEventListener('push',e=>{let d;try{d=e.data.json()}catch{return}if(d?.kind!=='bl-reminder')return;const lang=['es','en','pt'].includes(d.lang)?d.lang:'es';const m={es:['Un momento para vos','Si te sirve, hacé una pausa. Un paso a la vez.'],en:['A moment for you','Take a pause if it helps. One step at a time.'],pt:['Um momento para você','Se ajudar, faça uma pausa. Um passo de cada vez.']}[lang];e.waitUntil(self.registration.showNotification(m[0],{body:m[1],tag:'bl-support',renotify:false,icon:new URL('icon-192.png',self.registration.scope).href,data:{kind:'bl-reminder',lang}}))});