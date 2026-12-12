
(function(){
if("serviceWorker"in navigator&&(location.protocol==="https:"||location.hostname==="localhost"))navigator.serviceWorker.register((window.SITE_ROOT||"")+"sw.js",{updateViaCache:"none"}).catch(()=>{});
const INST_OFF=window.APP_MODE?"vtx-inst-off":"cehqr-inst-off";
const APP=window.APP_NAME||(window.APP_MODE==="vertaks"?"Work24link":"Технолог 3D");
const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
if(standalone){document.documentElement.classList.add("pwa");return;}
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
let deferred=null;
const btn=document.createElement("button");btn.type="button";btn.className="btn install-btn";btn.hidden=true;
btn.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Установить</span>';
btn.title="Установить «"+APP+"» на телефон как приложение";
const role=document.getElementById("role");if(role)role.before(btn);
const phone=matchMedia("(max-width: 820px)").matches||/android|iphone|ipad/i.test(navigator.userAgent);
let banShown=false;
let visits=1;try{const VK=INST_OFF+"-v";visits=+localStorage.getItem(VK)||0;if(!sessionStorage.getItem(VK)){visits++;localStorage.setItem(VK,String(visits));sessionStorage.setItem(VK,"1");}}catch(_){}
const banDelay=visits>=2?2500:60000;
function banPlace(b){let h=0;document.querySelectorAll(".shp-tabs.bottom,.sup-bar,.sm-dock").forEach(e=>{if(!e.offsetParent&&getComputedStyle(e).position!=="fixed")return;const r=e.getBoundingClientRect();if(r.height&&r.top<innerHeight&&r.bottom>=innerHeight-2)h=Math.max(h,r.height);});
b.style.bottom=h?(h+8)+"px":"";}
function banner(){if(document.documentElement.classList.contains("v2"))return;if(banShown||!phone)return;try{if(localStorage.getItem(INST_OFF))return;}catch(_){}
banShown=true;const b=document.createElement("div");b.className="inst-ban";
b.innerHTML='<img src="icon-192.png" alt="" width="40" height="40"><div><b>Поставьте «'+APP+'» на телефон</b><span>'+(APP==='Work24link'?'Значок на экране, заказы компании и чат в одно касание':'Значок на экране, открывается на весь экран, заказы видны без интернета')+'</span></div><button class="btn sm primary" type="button">Установить</button><button class="inst-x" type="button" aria-label="Закрыть">✕</button>';
const off=()=>{clearInterval(pt);b.remove();try{localStorage.setItem(INST_OFF,"1");}catch(_){}};
b.querySelector(".primary").onclick=()=>{off();btn.click();};
b.querySelector(".inst-x").onclick=off;
document.body.appendChild(b);banPlace(b);const pt=setInterval(()=>{if(!b.isConnected)clearInterval(pt);else banPlace(b);},700);}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;btn.hidden=false;setTimeout(banner,banDelay);});
window.addEventListener("appinstalled",()=>{btn.hidden=true;toast("Готово: «"+APP+"» на главном экране");});
if(ios){btn.hidden=false;setTimeout(banner,banDelay);}
const st=document.createElement("style");st.textContent=".inst-ban{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:70;display:flex;gap:10px;align-items:center;background:var(--surface,#fff);color:var(--ink,#111);border:1px solid var(--line,#ccc);border-radius:14px;padding:10px 10px 10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.18)}.inst-ban img{border-radius:9px;flex:none}.inst-ban div{flex:1;min-width:0;font:13px/1.3 var(--f-body,system-ui)}.inst-ban b{display:block;font-size:14px}.inst-ban span{color:var(--muted,#666)}.inst-x{border:0;background:none;font-size:18px;padding:6px;color:inherit;cursor:pointer}";document.head.appendChild(st);
btn.addEventListener("click",async()=>{
if(deferred){deferred.prompt();try{await deferred.userChoice;}catch(_){}deferred=null;btn.hidden=true;return;}
const m=document.createElement("div");m.className="modal";m.id="qrModal";
m.innerHTML=`<div class="modal-card" role="dialog" aria-label="Установка приложения"><h2 style="margin:0 0 8px">Установить «${APP}»</h2>
      ${ios?`<ol class="inst"><li>Нажмите кнопку <b>Поделиться</b> <svg viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-3px" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M5 11v9h14v-9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> внизу Safari.</li><li>Выберите <b>«На экран „Домой“»</b>.</li><li>Нажмите <b>«Добавить»</b> — значок появится на главном экране.</li></ol><p class="note">Открывайте сайт именно в Safari: в других браузерах на iPhone этой кнопки может не быть.</p>`
:`<ol class="inst"><li>Откройте меню браузера <b>⋮</b> (справа вверху).</li><li>Выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>.</li></ol>`}
      <p class="note">Приложение открывается на весь экран, а уже открытые заказы видны и без интернета. Обновляется само.</p>
      <button class="btn primary" data-act="qr-close" style="margin-top:8px">Понятно</button></div>`;
m.addEventListener("click",ev=>{if(ev.target===m||ev.target.closest('[data-act="qr-close"]'))m.remove();});
document.body.appendChild(m);
});
})();
(function(){
const BUILD="159e443a15";/*cehqr-build*/
try{const u=new URL(location.href);if(u.searchParams.has("v")){u.searchParams.delete("v");history.replaceState(history.state,"",u.pathname+u.search+u.hash);}}catch(_){}
window.__w24VerWait=0;
if(/^__/.test(BUILD))return;
const TRY="cehqr-upd-try",NK="w24-upd-note",SHELL_C="cehqr-shell",IDLE=3*60000,LOOP=120000;
let want="",note="",checking=false,lastCheck=0,fresh="",fetching="",askOff=0,startV="";
let act=Date.now();["pointerdown","keydown","touchstart","wheel","input"].forEach(ev=>document.addEventListener(ev,()=>{act=Date.now();},{passive:true,capture:true}));
const vis=e=>{try{if(!e||!e.isConnected)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0;}catch(_){return false;}};
function unsaved(){
for(const t of document.querySelectorAll("textarea"))if(!t.readOnly&&!t.disabled&&t.value.trim()&&t.value!==t.defaultValue&&vis(t))return true;
for(const t of document.querySelectorAll('input:not([type]),input[type="text"],input[type="number"],input[type="tel"],input[type="email"],input[type="date"],input[type="url"]'))
if(!t.readOnly&&!t.disabled&&t.value.trim()&&t.value!==t.defaultValue&&vis(t)&&t.closest(".modal,form,dialog,[role=dialog]"))return true;
return false;
}
function busy(){
try{if(typeof window.__w24Busy==="function"&&window.__w24Busy())return true;}catch(_){}
if(document.querySelector(".modal"))return true;
const a=document.activeElement;
if(a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable)&&vis(a))return true;
return unsaved();
}
const onHome=()=>{try{return typeof window.__w24OnHome==="function"&&!!window.__w24OnHome();}catch(_){return false;}};
const pageKey=()=>location.origin+location.pathname;
const swUpdate=()=>{try{navigator.serviceWorker&&navigator.serviceWorker.getRegistration&&navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{});}catch(_){}};
function prefetch(){
if(!want||fresh===want||fetching===want)return;const v=want;fetching=v;
if(!window.caches||!navigator.serviceWorker||!navigator.serviceWorker.controller){fetching="";return;}
const u=new URL(location.href);u.hash="";u.search="";u.searchParams.set("v",v);
fetch(u.href,{cache:"no-store",credentials:"same-origin"}).then(r=>r.ok?r.text():null).then(t=>{
if(!t||t.indexOf('const BUILD="'+v+'"')<0)return;
const js=[...new Set(t.match(/app\/[0-9a-f]{10}-\d+\.js/g)||[])];
return caches.open(SHELL_C).then(c=>Promise.all(js.map(x=>{const a=new URL(x,document.baseURI).href;return c.match(a).then(m=>m||fetch(a,{credentials:"same-origin"}).then(q=>{if(!q.ok)throw 0;return c.put(a,q);}));})).then(()=>c)).then(c=>c.put(pageKey(),new Response(t,{status:200,headers:{"content-type":"text/html; charset=utf-8"}}))).then(()=>{fresh=v;});
}).catch(()=>{}).then(()=>{if(fetching===v)fetching="";});
}
function tried(){try{const t=JSON.parse(sessionStorage.getItem(TRY)||"null");return!!(t&&t.v===want&&Date.now()-t.at<LOOP);}catch(_){return false;}}
function reload(){
if(window.__w24Reload)return true;
try{sessionStorage.setItem(TRY,JSON.stringify({v:want,at:Date.now()}));sessionStorage.setItem("w24-quiet",String(Date.now()));}catch(_){}
window.__w24Reload=1;const b=document.getElementById("updAsk");if(b)b.remove();
try{const u=new URL(location.href);u.searchParams.set("v",want);location.replace(u.href);}catch(_){try{location.reload();}catch(__){window.__w24Reload=0;return false;}}
return true;
}
function applyHidden(){
if(window.__w24Reload||document.visibilityState!=="hidden"||!want||fresh!==want||!onHome()||busy()||tried())return false;
return reload();
}
function apply(why){
if(!want||window.__w24Reload)return;
if(document.visibilityState!=="visible"){applyHidden();return;}
if(why==="start"){startV=want;return;}
if(!busy()&&!tried()&&(why==="open"||Date.now()-act>=IDLE)){reload();return;}
if(why==="bg"&&startV===want)return;
ask();
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")setTimeout(applyHidden,0);else onOpen();});
window.__w24Upd=()=>({build:BUILD,want,fresh,home:onHome(),busy:busy()});
window.__w24UpdHidden=applyHidden;
function go(){
if(unsaved()&&!confirm("Введённый текст не сохранён и пропадёт. Обновить сейчас?"))return;
try{sessionStorage.removeItem(TRY);}catch(_){}
reload();
}
function ask(){if(!want||Date.now()<askOff||document.getElementById("updAsk")||document.visibilityState!=="visible")return;
const b=document.createElement("div");b.id="updAsk";b.setAttribute("role","status");
b.style.cssText="position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:2147483000;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 14px;border-radius:16px;background:#111;color:#fff;border:1px solid rgba(255,255,255,.18);box-shadow:0 6px 24px rgba(0,0,0,.5);font:600 15px var(--f-body,system-ui)";
b.innerHTML='<span style="flex:1 1 160px">Вышла новая версия</span><button type="button" data-u="go" style="min-height:44px;padding:0 16px;border-radius:12px;border:0;background:linear-gradient(180deg,#f6d88c,#dfb550);color:#140d05;font:inherit">Обновить</button><button type="button" data-u="later" aria-label="Позже" style="min-height:44px;min-width:44px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:none;color:#fff;font:inherit">✕</button>';
document.body.appendChild(b);b.addEventListener("click",e=>{const t=e.target.closest("[data-u]");if(!t)return;if(t.dataset.u==="go")go();else{b.remove();askOff=Date.now()+30*60000;}});}
function check(why){
if(checking||navigator.onLine===false)return;checking=true;lastCheck=Date.now();
fetch("version.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{
const v=j&&typeof j.v==="string"?j.v:"";const n=j&&typeof j.note==="string"?j.note:"";
if(v&&v!==BUILD){if(want!==v){want=v;note=n;try{if(n)localStorage.setItem(NK,JSON.stringify({v,note:n}));}catch(_){}}
swUpdate();prefetch();apply(why);}
}).catch(()=>{}).then(()=>{checking=false;});
}
function onOpen(){if(document.visibilityState!=="visible"||Date.now()-lastCheck<3000)return;swUpdate();check("open");}
const UK="w24-upd-log",UN="w24-upd-new";
function updList(){try{const L=JSON.parse(localStorage.getItem(UK)||"[]");return Array.isArray(L)?L:[];}catch(_){return[];}}
function updPing(){try{dispatchEvent(new Event("w24-upd"));}catch(_){}}
function updOpen(){const L=updList();try{localStorage.removeItem(UN);}catch(_){}updPing();
const m=document.createElement("div");m.className="modal";m.id="w24Upd";m.innerHTML='<div class="modal-card" style="width:min(440px,100%);max-height:80dvh;overflow:auto"><h2 style="margin:0 0 8px">Что нового</h2><div data-upd></div><button type="button" class="btn primary" data-act="qr-close">Понятно</button></div>';
const box=m.querySelector("[data-upd]");
if(!L.length){const p=document.createElement("p");p.style.cssText="margin:0 0 14px;line-height:1.45;opacity:.8";p.textContent="Пока записей нет — здесь появится, что изменилось после следующего обновления.";box.appendChild(p);}
L.forEach(x=>{const d=document.createElement("div");d.style.cssText="margin:0 0 14px";const h=document.createElement("div");h.style.cssText="font-size:13px;opacity:.65;margin-bottom:4px";let when="";try{when=new Date(x.t).toLocaleString("ru-RU",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"});}catch(_){}h.textContent=when;
const lines=String(x.note||"").split(/\n/),big=lines.filter(t=>!/^\s*~/.test(t)).join("\n").trim(),small=lines.filter(t=>/^\s*~/.test(t)).map(t=>t.replace(/^\s*~\s*/,"")).filter(Boolean);
const p=document.createElement("p");p.style.cssText="white-space:pre-line;margin:0;line-height:1.45";p.textContent=(big||"Мелкие исправления и ускорение.")+(small.length?"\n· "+small.join("\n· "):"");d.appendChild(h);d.appendChild(p);box.appendChild(d);});
document.body.appendChild(m);m.addEventListener("click",e=>{if(e.target===m||e.target.closest('[data-act="qr-close"]'))m.remove();});}
window.w24UpdLog={list:updList,isNew:()=>{try{return localStorage.getItem(UN)==="1";}catch(_){return false;}},open:updOpen};
setTimeout(()=>{let n="";try{n=sessionStorage.getItem("cehqr-upd-note")||"";sessionStorage.removeItem("cehqr-upd-note");}catch(_){}
try{const s=JSON.parse(localStorage.getItem(NK)||"null");if(s&&s.v===BUILD){if(!n)n=String(s.note||"");localStorage.removeItem(NK);}}catch(_){}
if(!n)return;
try{const L=updList();if(!L.length||L[0].v!==BUILD||L[0].note!==String(n).slice(0,2000)){L.unshift({v:BUILD,note:String(n).slice(0,2000),t:Date.now()});localStorage.setItem(UK,JSON.stringify(L.slice(0,30)));}localStorage.setItem(UN,"1");}catch(_){}updPing();},2500);
setTimeout(function warm3d(){try{
if(!window.caches||!navigator.serviceWorker||!navigator.serviceWorker.controller||/\/(3d|smeta)\//.test(location.pathname))return;
const c=navigator.connection;if(c&&(c.saveData||/^(slow-2g|2g|3g)$/.test(c.effectiveType||"")))return;
if(document.visibilityState!=="visible"||Date.now()-act<4000){setTimeout(warm3d,15000);return;}
const u=new URL("3d/",navigator.serviceWorker.controller.scriptURL).href;
caches.open(SHELL_C).then(k=>k.match(u).then(m=>{if(m)return;return fetch(u,{credentials:"same-origin",cache:"no-cache"}).then(r=>{if(r.ok&&r.type==="basic"&&!r.redirected)return k.put(u,r);});})).catch(()=>{});
}catch(_){}},35000);
setTimeout(()=>check("start"),1500);
setInterval(()=>{if(document.visibilityState==="visible")check("bg");},60000);
addEventListener("pageshow",e=>{if(e.persisted)onOpen();});
addEventListener("focus",onOpen);
addEventListener("online",()=>check("bg"));
if(navigator.serviceWorker){
navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.type==="cehqr-sw"&&e.data.build!==BUILD)check("bg");});
}
})();
