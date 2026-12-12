
(function(){
if(window.__w24ev)return;window.__w24ev=1;
const P='html:not(#evA):not(#evB)';
const PH=P+':not(.pc)';
const W='body:is(.vtx,.app1,.app-bar-on)';
const F='15.2px',T='51px';
const L=(pre,s)=>s.split(",").map(x=>pre+" "+x.trim()).join(",");
const SEG='.sg-seg,.sg-sw,.seg,.shp-seg,.sm-tf,.smt-seg,.sv-seg,.zk-seg,.smn-seg,.rk-seg,.pr-seg,.nt-seg,.lic-seg,.inb-seg,.shp-otabs';
const SEGB=SEG.split(",").map(s=>s+">button").join(",");
const ON=':is([aria-pressed="true"],[aria-selected="true"],[aria-current="page"],[aria-current="true"],.on)';
const SEGON=SEG.split(",").map(s=>s+">button"+ON).join(",");
const css=`
/* ---------- 1. сегменты: без серой плашки, выбранный — белая черта ---------- */
${L(P+" "+W,SEG)}{background:transparent!important;box-shadow:none!important;border:0!important;border-bottom:1px solid var(--w-line,rgba(255,255,255,.08))!important;border-radius:0!important;padding:0!important;gap:0!important}
${L(P+" "+W,SEGB)}{background:transparent!important;box-shadow:none!important;border:0!important;border-radius:0!important;color:var(--w-t2,var(--ink))!important;opacity:1!important;transition:color var(--w-tf,160ms) ease,box-shadow var(--w-tf,160ms) ease}
${SEG.split(",").map(s=>P+" "+W+" "+s.trim()+">button"+ON).join(",")}{background:transparent!important;color:var(--w-ink,#fff)!important;font-weight:600!important;box-shadow:inset 0 -2px 0 var(--w-ink,#fff)!important}
/* у «Главная / Цех / Сегодня / Доска» и «Все / Мои» бегунок уже есть (::before) — делаем его чертой, он сам плавно едет к выбранному */
${P} ${W} :is(.sg-seg,.sg-sw)::before{top:auto!important;bottom:-1px!important;height:2px!important;border-radius:1px!important;background:var(--w-ink,#fff)!important;box-shadow:none!important}
${P} ${W} :is(.sg-seg,.sg-sw)>button${ON}{box-shadow:none!important}
${P} ${W} .sg-mine .sg-sw{border-bottom:0!important}

/* ---------- 2. нижняя панель (телефон): плотнее, с размытием, подписи 13 px ---------- */
${PH} ${W} nav.shp-tabs.bottom{background:rgba(16,16,18,.96)!important;-webkit-backdrop-filter:blur(24px) saturate(160%)!important;backdrop-filter:blur(24px) saturate(160%)!important;border:1px solid rgba(255,255,255,.1)!important}
${PH}:not([data-vt="dark"]) ${W} nav.shp-tabs.bottom{background:rgba(250,250,252,.96)!important;border-color:rgba(0,0,0,.08)!important}
${PH} ${W} nav.shp-tabs.bottom button .lb{font-size:${F}!important;letter-spacing:-.01em!important;line-height:1.05!important}
${PH} ${W} nav.shp-tabs.bottom button[data-v="more"]{padding-left:0!important;padding-right:0!important;flex:1.3 1 0!important}
${PH} ${W} nav.shp-tabs.bottom button[data-v="more"] .lb{white-space:nowrap!important;letter-spacing:-.03em!important;overflow:visible!important;text-overflow:clip!important}
${PH} ${W} nav.shp-tabs.bottom button .bdg{font-size:${F}!important;min-width:21px!important;height:21px!important;line-height:21px!important;padding:0 5px!important;box-sizing:border-box!important}
@media (max-width:360px){${PH} ${W} nav.shp-tabs.bottom button .lb{font-size:14px!important}}

/* ---------- 3. запас внизу: последняя строка докручивается выше панели и микрофона ---------- */
${PH} ${W} main.wrap{padding-bottom:calc(150px + env(safe-area-inset-bottom,0px))!important}
${PH} ${W}.ai-pad::after{height:0!important}
/* открыто окно или лист (касса, зарплата, чек…) — плавающий микрофон прячется, чтобы не закрывать крестики и суммы; закрыли — вернулся */
${PH} ${W}:has(:is(.modal,.sheet,.pr-sheet,.sg-sheet):not([hidden])) .ai-fab:not(.rec){opacity:0!important;pointer-events:none!important;transition:opacity .18s ease!important}

/* ---------- 4. телефон: текст ≥ 13 px, нажимаемое ≥ 44 px на экране ---------- */
${PH} ${W} #view :is(small,.muted,.hint,.note,.sub){font-size:max(${F},.9em)}
${PH} ${W} :is(.sg-seg,.sg-sw)>button{min-height:${T}!important;font-size:16px!important}
${PH} ${W} .sg-rb,${PH} ${W} .sf-rb,${PH} ${W} details.vx-menu>summary.sg-rb{width:${T}!important;height:${T}!important;min-width:${T}!important;min-height:${T}!important}
${PH} ${W} .sg-rb .sg-bn{font-size:${F}!important;min-width:21px!important;height:21px!important;line-height:21px!important}
${PH} ${W} .top-in .install-btn{min-width:${T}!important;min-height:${T}!important}
${PH} ${W} .vx-pop>button{min-height:${T}!important}

/* ---------- 5. компьютер: выбранный пункт боковой панели — мягкая подсветка строки ---------- */
${P}.pc nav.shp-tabs.bottom.app-bar>button[aria-current="page"]{background:rgba(255,255,255,.1)!important;color:var(--w-ink,#fff)!important}
${P}.pc nav.shp-tabs.bottom.app-bar>button[aria-current="page"] :is(.lb,svg){background:transparent!important;color:var(--w-ink,#fff)!important}
${P}.pc:not([data-vt="dark"]) nav.shp-tabs.bottom.app-bar>button[aria-current="page"]{background:rgba(0,0,0,.06)!important}
@media (prefers-reduced-motion:reduce){${L(P,SEGB)}{transition:none!important}}
`;
const add=()=>{if(document.getElementById("w24Ev"))return;const st=document.createElement("style");st.id="w24Ev";st.textContent=css;(document.head||document.documentElement).appendChild(st);};
add();
})();
