// Технолог 3D — работа как приложение и без интернета (для уже открытых заказов). Сборка: ab2f17a1bc
const BUILD="ab2f17a1bc", SHELL_C="cehqr-shell", DATA="cehqr-data", LIBC="cehqr-libs";   // имена постоянные: при обновлении сайта сохранённое не стирается
const SHELL=["./","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","config.json","w24paint.js"];   // 29.11: config.json (адрес таблицы) и w24paint.js — сразу при установке: раньше они сохранялись только со второго открытия, и без сети приложение было пустым
// 11.12 snap507 (Кирилл: «у кого андроид — всё лагает, не заходят»): 3d/ (та же страница 8,9 МБ), vertaks/, smeta/ при установке БОЛЬШЕ НЕ КАЧАЕМ —
//   на первом входе слабый Андроид качал приложение дважды. 3d/ ложится в память, когда его откроют, или в простое через 35 с после входа (site_pwa.js; не при «Экономии трафика» и не на 2g/3g) — QR на детали без интернета откроется.
const LIBS=/cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/;
const PAGE_WAIT=6000;   // 04.12: страница с сервера не пришла за 6 с, а сохранённая есть — показываем сохранённую (свежая докачается и ляжет в память)
// установка: файлы берём прямо с сервера (cache:"reload"), а не из кэша браузера — иначе можно сохранить старую.
// 11.12 snap507: саму страницу "./" — cache:"no-cache" (сервер отвечает «не изменилась» коротко, если только что скачана): раньше первый вход качал её второй раз
// 12.12: код приложения — app/<сборка>-<n>.js, имя меняется с каждой сборкой, поэтому из памяти сразу. Страница кладётся в память только после своего кода: иначе без связи открылась бы пустая
const APPJS=/\/app\/[0-9a-f]{10}-\d+\.js$/, refs=t=>[...new Set(t.match(/app\/[0-9a-f]{10}-\d+\.js/g)||[])].map(x=>new URL(x,self.registration.scope).href);
const getJs=(c,u)=>c.match(u).then(m=>m||fetch(u,{credentials:"same-origin"}).then(x=>{ if(!x.ok) throw new Error("app"); return c.put(u,x.clone()).then(()=>x); }));
const PG=["./","index.html","3d/","3d/index.html","smeta/","smeta/index.html"];
const pruneJs=c=>Promise.all(PG.map(p=>c.match(p).then(m=>m?m.text():""))).then(T=>{ const need=new Set([].concat(...T.map(refs))); return c.keys().then(k=>Promise.all(k.filter(q=>APPJS.test(q.url)&&!need.has(q.url)).map(q=>c.delete(q)))); }).catch(()=>{});
const putPage=(c,key,res)=>res.clone().text().then(t=>Promise.all(refs(t).map(u=>getJs(c,u)))).then(()=>c.put(key,res)).then(()=>pruneJs(c));
self.addEventListener("install",e=>{ e.waitUntil(caches.open(SHELL_C).then(c=>Promise.all(SHELL.map(u=>(u==="./"?fetch(new Request(u,{cache:"no-cache"})).then(x=>{ if(x.ok) return putPage(c,"./",x); }):c.add(new Request(u,{cache:"reload"}))).catch(()=>{})))
  .then(()=>c.match("./").then(m=>m&&c.put("index.html",m)).catch(()=>{})))   // index.html — та же страница, что "./": не качаем второй раз
  .then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{
  // старые сайты (до номера сборки) хранили страницу в кэше "cehqr-<дата>" и сами не проверяют обновления —
  // такие открытые окна один раз перезагружаем, дальше страница следит за версией сама
  const done=caches.keys().then(ks=>{ const legacy=ks.some(k=>/^cehqr-\d{12}$/.test(k));
    return Promise.all(ks.filter(k=>k!==SHELL_C&&k!==DATA&&k!==LIBC).map(k=>caches.delete(k))).then(()=>self.clients.claim()).then(()=>legacy); });
  // первый заход: открытая сейчас страница ещё не сохранена — сохраняем (обычно берётся из кэша браузера, без новой закачки), чтобы следующее открытие было мгновенным
  // (cache:"no-cache" — браузер спросит сервер «не изменилась?»; не изменилась — короткий ответ, без новой закачки; старую из кэша браузера не сохраним)
  const keep=w=>{ const u=new URL(w.url); if(u.origin!==location.origin||!isApp(u)) return null; const key=u.origin+u.pathname;
    return caches.open(SHELL_C).then(c=>c.match(key).then(m=>m||fetch(key,{credentials:"same-origin",cache:"no-cache"}).then(res=>{ if(res.ok&&res.type==="basic"&&!res.redirected) return putPage(c,key,res); }))).catch(()=>{}); };
  e.waitUntil(done);
  done.then(()=>self.clients.matchAll({type:"window"})).then(cl=>Promise.all(cl.map(keep))).catch(()=>{});   // не внутри waitUntil: пока sw включается, заходы на страницы ждут
  // перезагрузка — уже после включения (внутри waitUntil она бы ждала сама себя)
  done.then(legacy=>setTimeout(()=>self.clients.matchAll({type:"window"}).then(cl=>cl.forEach(c=>{
    if(legacy&&c.navigate) c.navigate(c.url).catch(()=>{}); else try{ c.postMessage({type:"cehqr-sw",build:BUILD}); }catch(_){}
  })),0));
});
// 29.11: заказов в памяти телефона — последние 40 (списки orders/index.json, supply.json не трогаем)
const trimOrders=c=>c.keys().then(ks=>{ const o=ks.filter(q=>/\/orders\/(?!index\.json|supply\.json)[^\/]+$/.test(new URL(q.url).pathname)); return Promise.all(o.slice(0,Math.max(0,o.length-40)).map(q=>c.delete(q))); }).catch(()=>{});
const isPage=(r,u)=>r.mode==="navigate"||/\/$|\.html$/.test(u.pathname);
// страницы самого приложения: Work24link (/), Технолог 3D (3d/), Смета (smeta/) — они сами проверяют version.json; vertaks/ — короткий переходник в корень.
// Остальные (страница клиента k/, sketchup/, dizain…) так не умеют — им «сразу из сохранённых» нельзя, берём с сервера.
const ROOT=new URL(self.registration.scope).pathname;
const isApp=u=>u.pathname.startsWith(ROOT)&&/^(?:(?:3d|vertaks|smeta)\/)?(?:index\.html)?$/.test(u.pathname.slice(ROOT.length));
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET") return;
  const u=new URL(r.url);
  // библиотеки (3D, QR, шрифты) — из кэша, они не меняются
  if(LIBS.test(u.host)){ e.respondWith(caches.open(LIBC).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{ if(res.ok||res.type==="opaque") c.put(r,res.clone()); return res; })))); return; }
  if(u.origin!==location.origin) return;
  if(APPJS.test(u.pathname)){ e.respondWith(caches.open(SHELL_C).then(c=>getJs(c,u.href)).catch(()=>fetch(r))); return; }
  // номер сборки — только с сервера, мимо всех кэшей; без интернета — ошибка (страница просто проверит позже)
  if(/\/version\.json$/.test(u.pathname)){ e.respondWith(fetch(r.url,{cache:"no-store"})); return; }
  // страницы сайта — 04.12 СЕТЬ СНАЧАЛА (Кирилл, iPhone: с экрана «Домой» весь вечер открывалась старая сборка — раньше страница шла «сразу из сохранённых»,
  // а новая ложилась в память только «на следующий раз»). Теперь: свежая с сервера (и кладём в память); сохранённая — только без связи
  // или когда связь «есть», но страница не пришла за PAGE_WAIT (плохо ловит — как 29.11 у данных); о новой версии страница всё равно узнает сама (version.json).
  if(isPage(r,u)){
    const key=u.origin+u.pathname;   // без ?v=… и #… — одна запись на страницу
    const nav=r.mode==="navigate";
    const net=()=>fetch(r.url,{cache:"no-cache",credentials:"same-origin",redirect:nav?"manual":"follow"}).then(res=>{ if(res.ok&&res.type==="basic"){ const cp=res.clone(), w=caches.open(SHELL_C).then(c=>isApp(u)?putPage(c,key,cp):c.put(key,cp)).catch(()=>{}); try{ e.waitUntil(w); }catch(_){} return nav?res:w.then(()=>res); } return res; });
    const saved=()=>caches.open(SHELL_C).then(c=>c.match(key).then(m=>m||c.match(key,{ignoreSearch:true})));
    // ответ из кэша с пометкой «переадресован» браузер для перехода не примет — отдаём копию без пометки
    const clean=m=>m&&m.redirected&&nav?m.blob().then(b=>new Response(b,{status:m.status,statusText:m.statusText,headers:m.headers})):m;
    const fallback=()=>saved().then(m=>m||(!nav?Response.error():
        /\/3d\//.test(u.pathname)?caches.match("3d/").then(v=>v||Response.error()):/\/smeta\//.test(u.pathname)?caches.match("smeta/").then(v=>v||Response.error()):/\/vertaks\//.test(u.pathname)?caches.match("vertaks/").then(v=>v||Response.redirect(ROOT+u.search)):caches.match("./").then(v=>v||caches.match("index.html")))).then(clean);
    // перезагрузка ради новой версии (?v=…) и страницы не из приложения — с сервера, без ожидания по времени (без интернета — сохранённые)
    if(u.searchParams.has("v")||!isApp(u)){ e.respondWith(net().catch(fallback)); return; }
    // 11.12 snap507 (Кирилл: «у кого андроид — всё лагает, очень медленно, не заходят»): СОХРАНЁННАЯ — СРАЗУ, свежая качается в фоне и ложится в память
    //   (раньше каждое открытие ждало скачивания 8,9 МБ). Новая сборка всё равно приходит: страница через 1,5 с спрашивает version.json (site_pwa.js) —
    //   свежая уже в памяти к следующему открытию; при возврате в приложение / 3 мин без касаний — перезагрузка с ?v= (выше: с сервера).
    //   Сохранённой нет (первый вход) — как раньше, с сервера.
    let bgDone; e.waitUntil(new Promise(r=>{ bgDone=r; }));   // фоновая закачка не обрывается, пока не ляжет в память
    e.respondWith(saved().catch(()=>null).then(m=>{
      if(m){ net().catch(()=>{}).then(()=>bgDone()); return clean(m); }
      bgDone(); return net().catch(fallback); }).catch(()=>{ bgDone(); return net().catch(fallback); }));
    return;
  }
  // картинки (значки, заставки, образцы декоров и текстур) — сразу из сохранённых, свежие докачиваем в фоне (повторное открытие без ожидания сети)
  if(/\.(png|jpe?g|webp|gif|svg|ico)$/i.test(u.pathname)){ const st=/\/(orders|textures)\//.test(u.pathname)?DATA:SHELL_C, key=r.url.split("#")[0];
    e.respondWith(caches.open(st).then(c=>c.match(key).then(m=>{ const net=fetch(r).then(res=>{ if(res.ok) c.put(key,res.clone()).catch(()=>{}); return res; });
      if(m){ e.waitUntil(net.catch(()=>{})); return m; } return net.catch(()=>caches.match(key,{ignoreSearch:true}).then(x=>x||Response.error())); })));
    return; }
  // заказы, данные и остальное — сначала свежие из интернета, без интернета — последние сохранённые
  // 29.11 «Работа без интернета» (Кирилл: «где связь плохо ловит — не заходит»): связь «есть», но не тянет — раньше ждали ответа минутами (config.json, заказ),
  //   и приложение стояло пустым. Теперь: не ответил интернет за 4 с, а сохранённое есть — отдаём сохранённое; свежее докачивается и ляжет в память на следующий раз.
  //   Заказы (orders/*, зашифрованные) — храним последние 40 открытых, старые убираем.
  const store=/\/(orders|textures)\//.test(u.pathname)?DATA:SHELL_C, key=r.url.split("#")[0], net=fetch(r);
  e.waitUntil(net.then(res=>{ if(res.ok){ const cp=res.clone(); return caches.open(store).then(c=>c.put(key,cp).then(()=>/\/orders\//.test(u.pathname)?trimOrders(c):0)); } }).catch(()=>{}));
  const saved=()=>caches.match(key,{ignoreSearch:true}).catch(()=>null);
  e.respondWith(new Promise(ok=>{ let done=false; const fin=v=>{ if(!done&&v){ done=true; ok(v); } };
    const t=setTimeout(()=>saved().then(fin),4000);
    net.then(res=>{ clearTimeout(t); fin(res); },()=>{ clearTimeout(t); saved().then(m=>{ if(!done){ done=true; ok(m||Response.error()); } }); }); }));
});
