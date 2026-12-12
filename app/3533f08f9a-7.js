
(function(){
if(window.__skin2)return;window.__skin2=1;
const de=document.documentElement;
const X='html.vt.sk.sk.sk.sk.sk';
const D=X+'[data-vt="dark"]',L=X+'[data-vt="light"]';
const A=s=>s.split(",").map(x=>X+" "+x.trim()).join(",");
const AH=s=>s.split(",").map(x=>X+':not(#w2no) '+x.trim()).join(",");
const Dk=s=>s.split(",").map(x=>D+" "+x.trim()).join(",");
const Lt=s=>s.split(",").map(x=>L+" "+x.trim()).join(",");
const P=X+':not(.pc)';
const Ph=s=>s.split(",").map(x=>P+" "+x.trim()).join(",");
const T='51px';
const css=`
/* ---------- 1. цвета ---------- */
${D}{--bg:#0b0b0b;--surface:#1c1c1e;--card:#1c1c1e;--sunk:#2a2a2c;--field:#2a2a2c;--line:rgba(255,255,255,.08);--hair:rgba(255,255,255,.08);--frame:rgba(255,255,255,.08);--frame-strong:rgba(255,255,255,.2);
 --ink:#fff;--muted:rgba(235,235,245,.55);--accent:#fff;--accent-ink:#000;--accent-soft:rgba(255,255,255,.12);--link:#fff;--tape:#fff;--tape-ink:#000;--graphite:#0b0b0b;--graphite-2:#1c1c1e;
 --bar:transparent;--dock:rgba(28,28,30,.72);--dock-ink:#fff;--dock-muted:rgba(235,235,245,.55);--dock-line:rgba(255,255,255,.08);--glass:rgba(28,28,30,.72);--sys-fill:rgba(118,118,128,.24);
 --ok:#30d158;--warn:#ffd60a;--bad:#ff453a;--bad2:#ff453a;--sys-green:#30d158;--sys-orange:#ffd60a;--sys-red:#ff453a;--sys-blue:#fff;--sys-indigo:#fff;
 --ok-soft:rgba(48,209,88,.14);--warn-soft:rgba(255,214,10,.14);--bad-soft:rgba(255,69,58,.14);--warn-bg:rgba(255,214,10,.1);--warn-edge:rgba(255,214,10,.35);
 --dk-lane:#121214;--dk-card:#1c1c1e;--dk-line:rgba(255,255,255,.08);--dk-ink:#fff;--dk-mut:rgba(235,235,245,.55);--dk-bad:#ff453a;--dk-warn:#ffd60a;--dk-ok:#30d158;
 --w2-l3:#3a3a3c;--w2-solid:#3a3a3c;--w2-soft:rgba(118,118,128,.18);--w2-yt:#ffd60a;--w2-glass:rgba(30,30,32,.62);--w2-glass-line:rgba(255,255,255,.1);--w2-fade:#0b0b0b;--w2-t3:rgba(235,235,245,.3);
 --w2-pill:#fff;--w2-pill-ink:#000;--w2-sel:#3a3a3c;--w2-neu:#8e8e93;color-scheme:dark}
/* светлая: фон и слои берём из общих переменных стиля (site_stil.js: --w-bg / --w-l1), чтобы все экраны и доска были одного цвета */
${L}{--bg:var(--w-bg,#f2f2f7);--surface:var(--w-l1,#fff);--card:var(--w-l1,#fff);--sunk:#e9e9ee;--field:#fff;--line:rgba(60,60,67,.12);--hair:rgba(60,60,67,.12);--frame:rgba(60,60,67,.12);--frame-strong:rgba(60,60,67,.25);
 --ink:#000;--muted:rgba(60,60,67,.78);--accent:#000;--accent-ink:#fff;--accent-soft:rgba(0,0,0,.06);--link:#000;--tape:#000;--tape-ink:#fff;--graphite:#000;--graphite-2:#1c1c1e;
 --bar:transparent;--dock:rgba(255,255,255,.72);--dock-ink:#000;--dock-muted:rgba(60,60,67,.6);--dock-line:rgba(60,60,67,.12);--glass:rgba(255,255,255,.72);--sys-fill:rgba(118,118,128,.12);
 --ok:#248a3d;--warn:#a37b00;--bad:#d70015;--bad2:#d70015;--sys-green:#34c759;--sys-orange:#ffcc00;--sys-red:#ff3b30;--sys-blue:#000;--sys-indigo:#000;
 --ok-soft:rgba(52,199,89,.14);--warn-soft:rgba(255,204,0,.18);--bad-soft:rgba(255,59,48,.1);--warn-bg:rgba(255,204,0,.12);--warn-edge:rgba(255,204,0,.5);
 --dk-lane:#e9e9ee;--dk-card:#fff;--dk-line:rgba(60,60,67,.12);--dk-ink:#000;--dk-mut:rgba(60,60,67,.6);--dk-bad:#d70015;--dk-warn:#a37b00;--dk-ok:#248a3d;
 --w2-l3:#e5e5ea;--w2-solid:#1c1c1e;--w2-soft:rgba(118,118,128,.12);--w2-yt:#a37b00;--w2-glass:rgba(255,255,255,.66);--w2-glass-line:rgba(0,0,0,.06);--w2-fade:var(--w-bg,#f2f2f7);--w2-t3:rgba(60,60,67,.3);
 --w2-pill:#000;--w2-pill-ink:#fff;--w2-sel:#fff;--w2-neu:#8e8e93;color-scheme:light}
@media screen{${D},${D} body{background:#0b0b0b!important}${L},${L} body{background:var(--w-bg,#f2f2f7)!important}}
${X} body{color:var(--ink)!important;-webkit-font-smoothing:antialiased;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",Roboto,sans-serif}
${A(".muted,small,.dq-h")}{color:var(--muted)!important}
${A("a")}{color:var(--ink)!important}

/* ---------- 2. верх как в чате Claude: без сплошной шапки, кнопки плавают поверх ---------- */
${AH("header.top")}{background:transparent!important;border:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${AH("header.top::before")}{content:"";position:absolute;left:0;right:0;top:0;height:calc(100% + 40px);pointer-events:none;z-index:-1;
  background:linear-gradient(to bottom,var(--w2-fade) 0%,color-mix(in srgb,var(--w2-fade) 96%,transparent) calc(100% - 40px),transparent 100%)}
/* 13.11 (скрин Кирилла 08:25): под верхними кнопками при прокрутке просвечивали «Надиктовать», «Мои цены» — текст на тексте.
   Теперь под всей полосой верха — сплошной фон (96 %), ниже — короткий переход 16 px; содержимое уходит под верх и сквозь кнопки не читается */
${AH("header.top::before")}{height:calc(100% + 16px)!important;background:linear-gradient(to bottom,var(--w2-fade) 0%,color-mix(in srgb,var(--w2-fade) 100%,transparent) calc(100% - 16px),transparent 100%)!important}
${AH("header.top .top-in")}{gap:8px!important;align-items:center!important}
${AH("header.top .brand,header.top .install-btn,header.top .role,header.top #role,header.top .app-find")}{
  min-height:${T};height:${T}!important;border-radius:999px!important;background:var(--w2-glass)!important;border:1px solid var(--w2-glass-line)!important;box-shadow:none!important;
  -webkit-backdrop-filter:blur(20px) saturate(160%);backdrop-filter:blur(20px) saturate(160%);color:var(--ink)!important;align-items:center;justify-content:center}   /* display не трогаем — что скрыто, остаётся скрытым */
${AH("header.top .brand")}{width:${T};min-width:${T};padding:0!important;flex:none}
${AH("header.top .brand .brand-word")}{display:none!important}
${AH("header.top .brand .brand-mark svg")}{width:30px;height:30px}
${AH("header.top .install-btn,header.top .app-find")}{width:${T};min-width:${T};padding:0!important;flex:none}
${AH("header.top .install-btn span")}{display:none!important}
${AH("header.top .w2-hb,header.top .brand")}{order:1}
${AH("header.top .role,header.top #role")}{order:2;margin-right:auto!important}
${AH("header.top .install-btn")}{order:3}
${AH("header.top .app-find")}{order:4}
${AH("header.top .role,header.top #role")}{padding:0 18px!important;font-size:15px!important;font-weight:600!important;max-width:58vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:${T}!important}
${AH("header.top .app-find svg,header.top .install-btn svg")}{width:22px;height:22px}
${D} header.top .brand-mark svg rect{fill:#0b0b0b}
/* заголовки экранов — крупно, как в настройках iPhone */
${A("#view h1")}{font-weight:700!important;letter-spacing:-.02em}
${A("#view h2")}{font-weight:600!important}

/* ---------- кнопка «назад» — «‹» в круглой кнопке 44 ---------- */
${A(".w2-back:not([hidden])")}{width:${T}!important;min-width:${T}!important;height:${T}!important;min-height:${T}!important;padding:0!important;border-radius:50%!important;font-size:0!important;line-height:0!important;color:transparent!important;
  background:var(--w2-l3)!important;border:1px solid var(--w2-glass-line)!important;box-shadow:none!important;
  display:inline-grid!important;place-items:center;position:relative;flex:none;overflow:hidden;gap:0!important;margin-bottom:0!important;align-self:center}   /* 16.11 «единый вид»: без margin-bottom:6px — кружок «‹» вровень с соседними кнопками */
${A(".w2-back>*")}{display:none!important}
${AH("header.top .w2-bhid,#view .w2-bhid,.w2-bhid.w2-bhid")}{display:none!important}
${A(".pr-empty")}{box-shadow:none!important}
${AH("header.top.w2-nofind .app-find")}{display:none!important}
${AH("header.top .w2-hb")}{margin:0!important;background:var(--w2-glass)!important;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
${A(".w2-back::before")}{content:"";width:22px;height:22px;background:var(--ink);-webkit-mask:var(--w2-chev) center/contain no-repeat;mask:var(--w2-chev) center/contain no-repeat}
${X}{--w2-chev:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14.5 5.5L8 12l6.5 6.5'/%3E%3C/svg%3E")}
/* «‹ К заказам», «‹ Сметы» — таблетка с уголком и названием */
${A(".w2-backt")}{min-height:${T}!important;border-radius:999px!important;padding:0 18px 0 12px!important;background:var(--sunk)!important;border:1px solid transparent!important;color:var(--ink)!important;box-shadow:none!important;font-weight:600!important}

/* ---------- 3. кнопки ---------- */
${A(".btn")}{border-radius:999px!important;box-shadow:none!important;font-weight:600}
${A(".btn:not(.primary):not(.w2-back):not(.w2-backt)")}{background:var(--sunk)!important;border:1px solid transparent!important;color:var(--ink)!important}
${A(".btn:not(.sm):not(.w2-back)")}{min-height:${T}}
${A(".btn.sm")}{min-height:44px}
${A(".vx-menu")}{background:none!important;border:0!important;box-shadow:none!important}
${A(".btn.primary,.vx-new,.w-pill,.lic-big.primary")}{background-image:none!important;background:var(--w2-pill)!important;color:var(--w2-pill-ink)!important;border:1px solid var(--w2-pill)!important;font-weight:600!important;border-radius:999px!important}
${A(".btn.primary *,.vx-new *")}{color:var(--w2-pill-ink)!important}
${A(".btn.primary:disabled,.btn.primary[disabled]")}{opacity:.45}
${A(".btn.danger,.btn.bad,.btn.red")}{color:var(--bad)!important}
${A(".vx-ib,.dq-b,.dq-help,summary.vx-ib")}{width:${T}!important;height:${T}!important;min-width:${T};padding:0!important;border-radius:50%!important;place-items:center;
  background:var(--w2-glass)!important;border:1px solid var(--w2-glass-line)!important;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);color:var(--ink)!important}
${A(".ai-fab")}{background:var(--w2-glass)!important;border:1px solid var(--w2-glass-line)!important;-webkit-backdrop-filter:blur(20px) saturate(160%)!important;backdrop-filter:blur(20px) saturate(160%)!important;color:var(--ink)!important;box-shadow:0 8px 24px rgba(0,0,0,.25)!important}
${A("button,.btn,[role=tab],summary")}{-webkit-tap-highlight-color:transparent}
${A(":is(.btn,.vx-ib,.w2-back,.w2-backt,.shp-row,nav.shp-tabs.bottom button):active")}{transform:scale(.97);opacity:.85;transition:transform 0s,opacity 0s}
${A(":is(.btn,.vx-ib,.w2-back,.w2-backt,.shp-row,nav.shp-tabs.bottom button)")}{transition:transform 180ms cubic-bezier(.2,.8,.2,1),opacity 180ms ease}
@media (prefers-reduced-motion:reduce){${A(":is(.btn,.vx-ib,.w2-back,.w2-backt,.shp-row):active")}{transform:none}}

/* сегменты: подложка-слой, выбранный — светлее (как в iPhone); жирность одна — ничего не прыгает */
${A(".shp-seg,.seg,.sm-tf,.smt-seg,.des-seg")}{background:var(--surface)!important;border:0!important;border-radius:999px!important;padding:3px!important;gap:2px!important;box-shadow:none!important}
${A(".shp-seg button,.seg button,.sm-tf button,.smt-seg button,.des-seg button")}{background:transparent!important;color:var(--muted)!important;border:0!important;border-radius:999px!important;font-weight:600!important;box-shadow:none!important}
${A(".shp-seg button[aria-pressed=\"true\"],.seg button[aria-pressed=\"true\"],.shp-seg .on,.sm-tf button[aria-pressed=\"true\"],.smt-seg button[aria-pressed=\"true\"],.des-seg button[aria-pressed=\"true\"]")}{background:var(--w2-sel)!important;color:var(--ink)!important;font-weight:600!important}
${Lt(".shp-seg button[aria-pressed=\"true\"],.seg button[aria-pressed=\"true\"],.shp-seg .on,.sm-tf button[aria-pressed=\"true\"],.smt-seg button[aria-pressed=\"true\"],.des-seg button[aria-pressed=\"true\"]")}{box-shadow:0 1px 4px rgba(0,0,0,.12)!important}
/* чипы-вкладки (Главное · Деньги · Цех…): слой, выбранный — белый (в светлой — чёрный) */
${A(".pr-tabs button,.kb-st button,.vx-chip,.dq-ch,.drw-tab,.qk-k")}{background:var(--surface)!important;color:var(--ink)!important;border:0!important;box-shadow:none!important;font-weight:600!important;border-radius:999px!important}
${A(".pr-tabs button[aria-selected=\"true\"],.kb-st button.on,.kb-st button[aria-current=\"true\"],.vx-chip.on,.vx-chip[aria-pressed=\"true\"],.dq-ch.on,.qk-k.on,[role=tablist]>button[aria-selected=\"true\"],[role=group]>button[aria-pressed=\"true\"]")}{background:var(--w2-pill)!important;color:var(--w2-pill-ink)!important;border-color:var(--w2-pill)!important;font-weight:600!important}
${A(".pr-tabs button[aria-selected=\"true\"] *,.vx-chip.on *,[role=tablist]>button[aria-selected=\"true\"] *")}{color:var(--w2-pill-ink)!important}
${A(".ap-tabs[role=tablist]>button")}{background:none!important;color:var(--muted)!important;border-radius:0!important;box-shadow:none!important;font-weight:600!important}
${A(".ap-tabs[role=tablist]>button[aria-selected=\"true\"]")}{background:none!important;color:var(--ink)!important;font-weight:600!important;box-shadow:inset 0 -2px 0 var(--ink)!important}
${A(".bdg:not(.bad)")}{background:var(--w2-l3)!important;color:var(--ink)!important}
${A(".bdg.bad,nav.shp-tabs.bottom button .bdg.bdg.bad")}{background:var(--bad)!important;color:#fff!important}

/* поля ввода */
${A("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select")}{background:var(--sunk)!important;border:1px solid transparent!important;color:var(--ink)!important;border-radius:12px;box-shadow:none!important}
${Lt("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select")}{background:#fff!important;border-color:rgba(60,60,67,.12)!important}
${A("input:focus,textarea:focus,select:focus")}{border-color:var(--frame-strong)!important;outline:none!important}
${A("input::placeholder,textarea::placeholder")}{color:var(--muted)!important}
${A("input[type=checkbox],input[type=radio],input[type=range]")}{accent-color:var(--ok)}
/* переключатели как в iPhone: включено — зелёный */
${A("input[type=checkbox][role=switch]")}{-webkit-appearance:none;appearance:none;width:59px!important;height:36px!important;min-height:0!important;border-radius:999px!important;background:var(--w2-l3)!important;border:0!important;position:relative;flex:none;margin:0;cursor:pointer;transition:background 200ms ease;padding:0!important}
${A("input[type=checkbox][role=switch]::before")}{content:"";position:absolute;top:3px;left:3px;width:30px;height:30px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25);transition:transform 200ms cubic-bezier(.2,.8,.2,1)}
${A("input[type=checkbox][role=switch]:checked")}{background:var(--sys-green)!important}
${A("input[type=checkbox][role=switch]:checked::before")}{transform:translateX(23px)}

/* ---------- 4. карточки, группы, списки ---------- */
${A(".card,.ocard,.fm-box,.shp-money,.vx-deal,.tablebox,.op-tile,.fu-grp,.qk-card,.dp-card,.dp-list,.of-tile,.of-sum,.of-note,.of-ai,.of-zp,.note,.banner,.pr-hint,.shp-card,.firm-top,.pr-simple,.vx-tile,.r3-zp,.r4-sec,.r4-bar,.sb-tc")}{background:var(--surface)!important;border-color:transparent!important;box-shadow:none!important;border-radius:20px!important}
${A(".fm-box .card,.card .card,.fm-box .ocard,.modal-card .card,.sheet .card,.shp-list .shp-card,.card .shp-list,.modal-card .shp-list")}{background:none!important;border:0!important}
${A(".modal-card,.sheet,.pr-sheet")}{background:var(--surface)!important;border:0!important;border-radius:22px!important;box-shadow:0 20px 60px rgba(0,0,0,.45)!important}
${A(".shp-list")}{background:var(--surface)!important;border:0!important;border-radius:22px!important;overflow:hidden;box-shadow:none!important;padding:0!important}
${A(".shp-list>li")}{border:0!important;position:relative;background:none!important}
${A(".shp-list>li:not(:last-child)::after")}{content:"";position:absolute;left:62px;right:0;bottom:0;height:1px;background:var(--line);pointer-events:none}
${A(".shp-row")}{background:none!important;border:0!important;min-height:${T};padding:14px 18px!important;gap:14px!important;color:var(--ink)!important;box-shadow:none!important}
${A(".shp-row .shp-av,.pr-grp .shp-av")}{background:none!important;border:0!important;color:var(--ink)!important;width:28px!important;height:28px!important;min-width:28px;flex:none;display:grid;place-items:center;box-shadow:none!important}
${A(".shp-row .shp-av svg")}{width:24px;height:24px;stroke-width:1.6}
${A(".shp-rr")}{color:var(--w2-t3)!important;font-size:22px!important;font-weight:400!important}
${A(".shp-rb b")}{font-weight:500!important}
${A(".pr-grp h2,.vx-grp h2,.w-sec")}{font-size:15px!important;color:var(--muted)!important;font-weight:600!important;margin:22px 4px 8px!important}
${A(".shp-av:not(.shp-row .shp-av),.onl-av")}{background:var(--w2-l3)!important;color:var(--ink)!important;border:0!important}
/* «Выйти» — красным текстом */
${A(".w2-exit.w2-exit.w2-exit.w2-exit.w2-exit,.w2-exit.w2-exit.w2-exit.w2-exit.w2-exit *")}{color:var(--bad)!important}
${A(".w2-exit.w2-exit.w2-exit.w2-exit.w2-exit")}{background:var(--surface)!important;border:0!important}

/* ---------- низ: панель-таблетка с размытием (телефон) ---------- */
${Ph("nav.shp-tabs.bottom")}{left:10px!important;right:10px!important;bottom:calc(env(safe-area-inset-bottom,0px) * .35 + 4px)!important;width:auto!important;border-radius:32px!important;
  background:var(--w2-glass)!important;border:1px solid var(--w2-glass-line)!important;box-shadow:0 10px 30px rgba(0,0,0,.28)!important;
  -webkit-backdrop-filter:blur(24px) saturate(160%)!important;backdrop-filter:blur(24px) saturate(160%)!important;padding-bottom:3px!important;padding-top:3px!important;height:58px!important;min-height:0!important;box-sizing:border-box!important;align-items:center}
/* таблетка выше края на 6 px и ниже на 6 px — верх там же, где у прежней панели (64 px): окна над панелью (итог сметы) не перекрываются */
${A("nav.shp-tabs.bottom button,nav.shp-tabs.bottom button *,nav.shp-tabs.bottom button::before,nav.shp-tabs.bottom button::after,nav.shp-tabs.bottom svg")}{background:transparent!important;box-shadow:none!important}
${A("nav.shp-tabs.bottom button")}{color:var(--muted)!important;font-weight:600!important}
${A("nav.shp-tabs.bottom button[aria-current=\"page\"],nav.shp-tabs.bottom button[aria-current=\"page\"] *")}{color:var(--ink)!important;font-weight:600!important}
${A("nav.shp-tabs.bottom button.app-scan .app-scan-c.app-scan-c")}{background:var(--w2-pill)!important;color:var(--w2-pill-ink)!important;border:0!important;width:34px!important;height:34px!important;margin:0 auto!important;box-shadow:none!important}
${A("nav.shp-tabs.bottom button.app-scan .app-scan-c svg")}{width:19px;height:19px}
${A("nav.shp-tabs.bottom button.app-scan .app-scan-c.app-scan-c *")}{color:var(--w2-pill-ink)!important}
/* компьютер: боковая панель — слой, выбранный раздел — белая таблетка */
${X}.pc #appBar{background:var(--surface)!important;border:0!important}
${X}.pc #appBar>button[aria-current="page"],${X}.pc #appBar>button[aria-current="page"] *{background:var(--w2-pill)!important;background-image:none!important;color:var(--w2-pill-ink)!important}
${X}.pc #appBar .pc-sw button{white-space:nowrap!important;font-weight:600!important;min-height:0!important}
${X}.pc #appBar .pc-sw button[aria-pressed="true"]{background:var(--w2-pill)!important;color:var(--w2-pill-ink)!important}

/* ---------- низ сметы (Кирилл 13.11: «как в iPhone» — ничего не просвечивает и ничего не прячется под панелью):
   полоса итога («Клиенту · Добавьте материал») — сплошной слой от своего верха до самого низа экрана, панель-таблетка лежит на ней;
   содержимое внизу с запасом = панель + полоса, кнопки шага («Дальше», «‹ Материалы») докручиваются над полосой ---------- */
${A(".sm-dock")}{background:var(--surface)!important;opacity:1!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}   /* сплошной слой везде (и у дизайнера /smeta/, где нижней панели нет) */
${X}:not(.pc){--w2-navh:calc(64px + env(safe-area-inset-bottom,0px));--w2-dockh:72px}
${Ph("body.app-bar-on .sm-dock")}{bottom:0!important;padding-bottom:calc(var(--w2-navh) + 10px)!important;background:var(--surface)!important;color:var(--ink)!important;opacity:1!important;border-top:0!important;border-radius:22px 22px 0 0!important;box-shadow:0 -10px 30px rgba(0,0,0,.45)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${Lt("body.app-bar-on .sm-dock")}{box-shadow:0 -6px 24px rgba(0,0,0,.10)!important}
${Ph("body.app-bar-on .sm-spacer")}{height:calc(var(--w2-navh) + var(--w2-dockh) + 24px)!important}
${Ph("body.app-bar-on.w2-dockpad #view")}{padding-bottom:calc(var(--w2-navh) + var(--w2-dockh) + 24px)!important}
${Ph("body.app-bar-on .smn-done")}{bottom:calc(var(--w2-navh) + var(--w2-dockh))!important}
${Ph("body.app-bar-on.w2-dock .ai-fab")}{bottom:calc(var(--w2-navh) + var(--w2-dockh) + 12px)!important}

/* всплывашки и меню — стекло */
${A(".toast")}{background:var(--w2-glass)!important;color:var(--ink)!important;border:1px solid var(--w2-glass-line)!important;-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);border-radius:18px!important}
/* 13.11 (видео Кирилла): всплывашки («Кромка в тон…», «Премиум: заменено…», «Смета сохранена») — выше нижней панели и полосы суммы, не налезают */
${Ph("body.app-bar-on .toast")}{bottom:calc(var(--w2-navh) + 12px)!important}
${Ph("body.app-bar-on.w2-dock .toast,body.app-bar-on.w2-dock .sv-snack")}{bottom:calc(var(--w2-navh) + var(--w2-dockh) + 12px)!important}
${Ph("body.w2-dock:not(.app-bar-on) .toast,body.w2-dock:not(.app-bar-on) .sv-snack")}{bottom:calc(var(--w2-dockh) + env(safe-area-inset-bottom,0px) + 12px)!important}
${X}.pc body.w2-dock .toast,${X}.pc body.w2-dock .sv-snack{bottom:110px!important}
${A(".vx-pop,.dq-menu,.asm-pick,.gest-hint,.of-add")}{background:var(--surface)!important;border:1px solid var(--line)!important;border-radius:18px!important;box-shadow:0 18px 50px rgba(0,0,0,.35)!important}

/* 13.11: эмодзи, которые ставят стили (::before/::after), — тонкими значками или знаком */
${A(".sm-sl.no b::after")}{content:" !"!important;color:var(--w2-yt)!important;font-weight:800}
${A(".dq-tiles .dq-mi[data-dra='open'] span::before,.sup-sw .cat-sw.none::after")}{content:""!important;display:inline-block;width:1.2em;height:1.2em;background:currentColor!important;opacity:.7;-webkit-mask:var(--w2-mi) center/contain no-repeat;mask:var(--w2-mi) center/contain no-repeat}
${A(".dq-tiles .dq-mi[data-dra='open'] span::before")}{--w2-mi:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='1.7' stroke-linejoin='round'%3E%3Cpath d='M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z'/%3E%3C/svg%3E")}
${A(".sup-sw .cat-sw.none::after")}{--w2-mi:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='1.7' stroke-linejoin='round'%3E%3Cpath d='M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5L16 6.5h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z'/%3E%3Ccircle cx='12' cy='12.5' r='3.3'/%3E%3C/svg%3E")}
${X} input.w2-qi{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238e8e93' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='6.5'/%3E%3Cpath d='M16 16l4 4'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:12px center!important;background-size:18px!important;padding-left:38px!important}
/* значки вместо эмодзи */
${X} .w2-ei{width:1.1em;height:1.1em;vertical-align:-.17em;flex:none;display:inline-block;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
${X} .w2-ei+.w2-sp{display:inline-block;width:.35em}
${A(".emj")}{filter:none!important}

/* вход и заставка — вид в site_login.js */
@media (min-width:720px){#ppad .pp-in{background:linear-gradient(180deg,#2a1e10,#171008)!important}}
html.sw-drag{background:#0b0b0b!important}
html[data-vt="light"].sw-drag{background:#f2f2f7!important}
`;
const st=document.createElement("style");st.id="w2Skin";st.textContent=css;
const put=()=>{const h=document.head;if(h&&!st.isConnected)h.appendChild(st);};
const I={search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 19c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c1.8.6 3 2.2 3.5 4.7"/>',
lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2.5 2.5M14 9l2 2"/>',
chart:'<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',phone:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
call:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1.5 1.5 0 0 1-1.5 1.5A16 16 0 0 1 3.5 5.5 1.5 1.5 0 0 1 5 4z"/>',
desk:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.5V20"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
mail:'<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
ruler:'<path d="M4 20L20 4M4 20h16M4 20V4"/><path d="M8 16v-2M12 16v-3M16 16v-2"/>',cal:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',pen:'<path d="M15.5 4.5l4 4L8 20H4v-4z"/>',box:'<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
cart:'<path d="M3 4h2.5l2 11h11l2-8H7"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>',truck:'<path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
money:'<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',warn:'<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5v.2"/>',
check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',trash:'<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
print:'<path d="M7 9V3.5h10V9M7 17H4.5V9h15v8H17"/><rect x="7" y="14" width="10" height="6.5"/>',down:'<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',up:'<path d="M12 20V9M7 13.5l5-5 5 5M5 4h14"/>',
link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
folder:'<path d="M3.5 6.5a2 2 0 0 1 2-2H10l2 2.5h6.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',cam:'<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13.3" r="3.3"/>',
img:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/>',
home:'<path d="M4 11l8-6.5 8 6.5V20h-5v-5.5H9V20H4z"/>',star:'<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
bulb:'<path d="M9 17h6M10 20.5h4M12 3.5a6 6 0 0 0-3.5 10.9c.4.4.5.9.5 1.4V17h6v-1.2c0-.5.1-1 .5-1.4A6 6 0 0 0 12 3.5z"/>',fire:'<path d="M12 21c-4 0-6.5-2.8-6.5-6.3 0-3.7 3-5.8 3.6-9.7 2.8 1.6 4.4 4 4.4 6.3.9-.8 1.4-2 1.5-3.2 2 1.6 3.5 4 3.5 6.6 0 3.5-2.5 6.3-6.5 6.3z"/>',
gift:'<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M3.5 13h17M12 9v11.5M12 9C10 5 6.5 5.5 7.5 7.8 8 9 12 9 12 9zM12 9c2-4 5.5-3.5 4.5-1.2C16 9 12 9 12 9z"/>',
re:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5"/>',eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
clip:'<path d="M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17a1.7 1.7 0 0 1-2.4-2.4L15 7"/>',tool:'<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3z M14.5 6.5L17 4l3 3-2.5 2.5"/><path d="M4 4l5.5 5.5"/>',
flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',book:'<path d="M4 5.5A2 2 0 0 1 6 3.5h13v14H6a2 2 0 0 0-2 2zM4 19.5a2 2 0 0 0 2 2h13v-4"/>',
target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',spark:'<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z"/>',
bolt:'<path d="M13 3L5 13.5h6L10.5 21 19 10h-6z"/>',cut:'<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.5 8.5L20 18M8.5 15.5L20 6"/>',
plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
q:'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2-2.4 3.5M12 17v.2"/>',moon:'<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
cube:'<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',hand:'<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11M10 10V5a1.5 1.5 0 0 1 3 0v5M13 10V6a1.5 1.5 0 0 1 3 0v6M16 10.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L4 14.5a1.5 1.5 0 0 1 2.5-1.6L7 13.5"/>',
door:'<path d="M6 21V3.5h12V21M4 21h16"/><path d="M14.5 12.5v.2"/>',chair:'<path d="M7 3.5v9h10v-9M5.5 12.5h13M7 12.5V21M17 12.5V21M7 17h10"/>',
brush:'<path d="M14 4l6 6-7.5 7.5-6-6zM6.5 11.5l-2 2a3 3 0 0 0 0 4.2 3 3 0 0 0 4.2 0l2-2"/>',play:'<path d="M8 5.5v13l10-6.5z"/>',ok:'<path d="M7 11v9H4v-9zM7 11l4-7.5c1.5 0 2.5 1 2.5 2.5V9h5a2 2 0 0 1 2 2.3l-1.2 6.7a2 2 0 0 1-2 1.5H7"/>',
pause:'<path d="M9 5.5v13M15 5.5v13"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',dot:'<circle cx="12" cy="12" r="4"/>',
calc:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8.5 11.5h.5M12 11.5h.5M15.5 11.5h.5M8.5 15h.5M12 15h.5M15.5 15h.5M8.5 18h.5M12 18h4"/>',
crown:'<path d="M4 18h16M4.5 15L3 7l5 4 4-6 4 6 5-4-1.5 8z"/>',save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
sound:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',mute:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',win:'<rect x="4" y="3.5" width="16" height="17" rx="1.5"/><path d="M12 3.5v17M4 12h16"/>',snow:'<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
plug:'<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21"/>',wifi:'<path d="M3.5 9a12 12 0 0 1 17 0M6.5 12.3a7.5 7.5 0 0 1 11 0M9.5 15.5a3.3 3.3 0 0 1 5 0"/><circle cx="12" cy="18.5" r=".8"/>',
plane:'<path d="M10.5 13.5L3 11l1.5-1.5 8 .5 4.5-5a1.8 1.8 0 0 1 2.5 2.5l-5 4.5.5 8L13.5 21l-2.5-7.5"/>',flask:'<path d="M9.5 3.5h5M10 3.5v6L4.8 18.3A1.5 1.5 0 0 0 6.1 20.5h11.8a1.5 1.5 0 0 0 1.3-2.2L14 9.5v-6"/><path d="M7.5 15h9"/>',
party:'<path d="M4 20l4.5-12 7.5 7.5zM14 4.5v2M19.5 10h-2M17.5 6.5l-1.5 1.5"/>',new:'<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',left:'<path d="M19 12H5M11 6l-6 6 6 6"/>',send:'<path d="M4 12l16-8-6 16-2.5-6.5z"/>',fan:'<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8"/>',hot:'<path d="M8 4c-1.5 2 1.5 3 0 5M12 4c-1.5 2 1.5 3 0 5M16 4c-1.5 2 1.5 3 0 5M4 13h16l-1.5 7h-13z"/>'};
const E={"🔍":"search","🔎":"search","🎤":"mic","🎙":"mic","👤":"user","🧑":"user","👨":"user","👩":"user","🙋":"user","👷":"user","👥":"users","🤝":"users","👪":"users",
"🔐":"lock","🔒":"lock","🔓":"lock","🔑":"key","🗝":"key","📊":"chart","📈":"chart","📉":"chart","📱":"phone","📲":"phone","📞":"call","☎":"call","🖥":"desk","💻":"desk","⚙":"gear","🛠":"tool","🔧":"tool","🔩":"tool","🔨":"tool","🪚":"tool","⚒":"tool","🧰":"tool","🪛":"tool",
"✉":"mail","📧":"mail","📨":"mail","📩":"mail","📮":"mail","📬":"mail","⏰":"clock","⏱":"clock","⏳":"clock","⌛":"clock","🕐":"clock","🕒":"clock","⌚":"clock","📐":"ruler","📏":"ruler",
"📅":"cal","📆":"cal","🗓":"cal","📄":"doc","📃":"doc","📋":"doc","📑":"doc","🧾":"doc","📝":"pen","🗒":"doc","📜":"doc","✏":"pen","🖊":"pen","✍":"pen","🖋":"pen","📦":"box","🗃":"box","🗄":"box","📥":"down","📤":"up",
"🛒":"cart","🛍":"cart","🚚":"truck","🚛":"truck","🚗":"truck","💰":"money","💵":"money","💸":"money","💳":"money","🪙":"money","💲":"money","🏦":"money","🔔":"bell","🔕":"bell","📢":"bell","📣":"bell",
"📌":"pin","📍":"pin","⚠":"warn","❗":"warn","‼":"warn","🚨":"warn","⛔":"x","🚫":"x","✅":"check","✔":"check","☑":"check","✓":"check","❌":"x","✖":"x","❎":"x","🗑":"trash","🖨":"print",
"⬇":"down","⏬":"down","⬆":"up","🔗":"link","📁":"folder","📂":"folder","🗂":"folder","📷":"cam","📸":"cam","🖼":"img","🎞":"img","💬":"chat","🗨":"chat","💭":"chat","🏠":"home","🏭":"home","🏢":"home","🏪":"home",
"⭐":"star","🌟":"star","💡":"bulb","🔥":"fire","🎁":"gift","🔄":"re","🔃":"re","♻":"re","🔁":"re","👁":"eye","👀":"eye","📎":"clip","🖇":"clip","🧊":"cube","🪑":"chair","🛋":"chair","🛏":"chair","🚪":"door",
"🚩":"flag","🏁":"flag","📖":"book","📚":"book","📘":"book","📗":"book","📕":"book","📒":"book","📓":"book","🎨":"brush","🖌":"brush","🎯":"target","✨":"spark","🤖":"spark","🪄":"spark","🌐":"globe","⚡":"bolt",
"✂":"cut","➕":"plus","➖":"minus","ℹ":"info","❓":"q","❔":"q","🌙":"moon","☀":"sun","🌞":"sun","🔆":"sun","👍":"ok","👌":"ok","🙏":"ok","🧱":"cube","🪵":"cube","🧩":"cube","🔢":"doc","🏷":"doc",
"▶":"play","⏸":"pause","⏹":"stop","🔴":"dot","🟢":"dot","🟡":"dot","⚪":"dot","⚫":"dot","🟠":"dot","🔵":"dot","🟣":"dot","🗣":"chat","✋":"hand","👋":"hand","🖐":"hand",
"✎":"pen","👑":"crown","🍽":"home","💾":"save","☰":"menu","✚":"plus","♨":"hot","🔊":"sound","🔇":"mute","⛶":"full","🪟":"win","☝":"hand","❄":"snow","💨":"fan","📡":"wifi","🔌":"plug",
"✌":"hand","👆":"hand","✈":"plane","🎉":"party","🧮":"calc","🧪":"flask","⛽":"truck","➤":"send","☾":"moon","🆕":"new","⬅":"left","⭕":"dot","☐":"stop"};
const ico=n=>'<svg class="w2-ei" viewBox="0 0 24 24" aria-hidden="true">'+(I[n]||"")+'</svg>';
const EMO=/(?:[\u{1F000}-\u{1FAFF}]|[☀-➿]|[⬅-⭕]|[⌚⌛⏩-⏺‼⁉ℹⓂ〰〽㊗㊙™©®])(?:️|‍(?:[\u{1F000}-\u{1FAFF}]|[☀-➿])️?|[\u{1F3FB}-\u{1F3FF}])*/gu;
const KEEP=/^[©®™←-⇿■-◿☀★☆☐✓✕✖✗•…]$/u;
const NOT='textarea,input,select,option,[contenteditable],[class*="msg"],[class*="bub"],[class*="chat-t"],[class*="ch-tx"],[class*="prev"],[class*="last"],[class*="snip"],[class*="comment"],[class*="cmt"],[class*="note-t"],[class*="nt-t"],[class*="nt-b"],[class*="-txt"],[class*="text"],[class*="quote"],.shp-mt,.shp-tt,.shp-sys,.shp-evt,.inb-tc2,.ct-note,.nt-txt,.vx-cm,.ch-m,.chat,.chat-list .muted,.ib-m,.ib-t,svg,canvas,script,style,pre,code,.w2-skipemo,#w24sp,.asm,[class*="drw"]';
function emoText(tn){
const s=tn.nodeValue;if(!s||!EMO.test(s))return;EMO.lastIndex=0;
const p=tn.parentElement;if(!p||p.closest(NOT))return;
const frag=document.createDocumentFragment();let last=0,any=false,m;
EMO.lastIndex=0;
while((m=EMO.exec(s))){
const raw=m[0],base=raw.replace(/[️‍]|[\u{1F3FB}-\u{1F3FF}]/gu,"").slice(0,2);
const ch=[...raw][0];if(KEEP.test(ch))continue;
any=true;if(m.index>last)frag.appendChild(document.createTextNode(s.slice(last,m.index)));
const n=E[ch]||E[base]||(!s.replace(raw,"").trim()&&p.closest(".emj,.cat-sw,.shp-av,[class*=ico],[class*=-ic]")?"dot":"");
if(n){const t=document.createElement("template");t.innerHTML=ico(n);frag.appendChild(t.content.firstChild);}
last=m.index+raw.length;
if(n&&s.charAt(last)===" "){frag.appendChild(document.createTextNode(" "));last++;}
else if(!n&&s.charAt(last)===" "&&(m.index===0||s.charAt(m.index-1)===" "))last++;
}
EMO.lastIndex=0;
if(!any)return;
if(last<s.length)frag.appendChild(document.createTextNode(s.slice(last)));
tn.parentNode.replaceChild(frag,tn);
}
const AEMO=/(?:[\u{1F000}-\u{1FAFF}]|[☀-➿]|[⬅-⭕]|[⌚⌛⏩-⏺])[️‍\u{1F3FB}-\u{1F3FF}]*\s?/gu;
const ASEL='[placeholder],[title],[aria-label],input[type=button][value],input[type=submit][value],option';
function attrEmo(root){if(root.nodeType!==1)return;const L=root.matches&&root.matches(ASEL)?[root]:[];if(root.firstElementChild)L.push(...root.querySelectorAll(ASEL));
for(const e of L){for(const a of["placeholder","title","aria-label","value"]){const v=e.getAttribute(a);if(!v||!EMO.test(v)){EMO.lastIndex=0;continue;}EMO.lastIndex=0;
if(a==="value"&&!/^(button|submit)$/i.test(e.type||""))continue;
if(a==="placeholder"&&/🔍|🔎/u.test(v))e.classList.add("w2-qi");
const nv=v.replace(AEMO,c=>KEEP.test([...c][0])?c:"").replace(/\s{2,}/g," ").trim();if(nv!==v)e.setAttribute(a,nv);}
if(e.tagName==="OPTION"&&!e.closest(".chat,[class*=msg]")){const t=e.textContent;if(EMO.test(t)){EMO.lastIndex=0;const nt=t.replace(AEMO,c=>KEEP.test([...c][0])?c:"").trim();if(nt&&nt!==t)e.textContent=nt;}EMO.lastIndex=0;}}}
function emoIn(root){
if(root.nodeType===3){emoText(root);return;}
if(root.nodeType!==1||root.closest&&root.closest("svg,canvas,textarea,script,style"))return;
if(!EMO.test(root.textContent||"")){EMO.lastIndex=0;return;}EMO.lastIndex=0;
const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),L=[];let t;while((t=w.nextNode()))L.push(t);
L.forEach(emoText);
}
const BACKC='.pr-back,.fv-back,.vt-fsback,.prf-back,.op-back,.dp-back,.r3-back,.r4-back,.smn-back,.csf-x,[data-act$="-back"],[data-act="back"]';
const BACKT=/^‹?\s*Назад$/;
function markBack(b){if(b.classList.contains("w2-back"))return;b.classList.add("w2-back");if(!b.getAttribute("aria-label"))b.setAttribute("aria-label","Назад");if(!b.title)b.title="Назад";}
function backs(root){
const L=root.querySelectorAll("button,a");let n=0;
for(const b of L){if(++n>400)break;
if(b.classList.contains("w2-back")||b.classList.contains("w2-backt"))continue;
const t=(b.textContent||"").trim();if(!t||t.length>28||t.charCodeAt(0)!==8249&&t.charCodeAt(0)!==1053){if(t===""&&b.matches(BACKC))markBack(b);continue;}
if(b.closest("#ppad,.lg-x,.asm,.zm-tb,.kb-ar,header.top"))continue;
const tt=t.replace(/\s+/g," "),al=b.getAttribute("aria-label")||"";
if(BACKT.test(tt))markBack(b);
else if(/^‹\s*\S/.test(tt)&&!b.closest("[class*=cal],[class*=month],.r3-mn")&&!/месяц|лист|деталь|фото|этап/i.test(al))b.classList.add("w2-backt");
}
}
let hb=null,hbFor=null;
function findTopBack(v){
const c=v.querySelector(BACKC);const h=v.querySelector("h1,h2");
const before=x=>!h||(x.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING);
if(c&&before(c)&&!c.closest("[hidden],dialog,.modal-card,.sheet")){markBack(c);return c;}
const L=v.querySelectorAll("button,a");for(let i=0;i<L.length&&i<12;i++){const b=L[i];if(!before(b))break;
if(BACKT.test((b.textContent||"").replace(/\s+/g," ").trim())&&!b.closest("[hidden],dialog,.modal-card,.sheet")){markBack(b);return b;}}
return null;
}
function topBack(){
const v=document.getElementById("view"),top=document.querySelector("header.top .top-in"),brand=top&&top.querySelector(".brand");
if(!top||!brand)return;
const hd=top.closest("header.top"),nf=!!(v&&v.querySelector(".sg-head,.dk-head"));if(hd&&hd.classList.contains("w2-nofind")!==nf)hd.classList.toggle("w2-nofind",nf);
const dk=v&&v.querySelector(".sm-dock"),bd=document.body,hasDk=!!dk,pad=hasDk&&!v.querySelector(".sm-spacer");
if(bd.classList.contains("w2-dock")!==hasDk)bd.classList.toggle("w2-dock",hasDk);
if(bd.classList.contains("w2-dockpad")!==pad)bd.classList.toggle("w2-dockpad",pad);
const b=v&&!v.hidden?findTopBack(v):null;
if(b===hbFor&&(!b||hb&&hb.isConnected))return;
if(hbFor&&hbFor!==b)hbFor.classList.remove("w2-bhid");
if(!b){if(hb){hb.remove();hb=null;}brand.classList.remove("w2-bhid");hbFor=null;return;}
if(!hb){hb=document.createElement("button");hb.type="button";hb.className="w2-back w2-hb";hb.setAttribute("aria-label","Назад");hb.title="Назад";
hb.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();if(hbFor&&hbFor.isConnected)hbFor.click();});}
if(hb.parentNode!==top||hb.nextSibling!==brand)top.insertBefore(hb,brand);
brand.classList.add("w2-bhid");b.classList.add("w2-bhid");hbFor=b;
}
function exits(root){for(const b of root.querySelectorAll("button,a")){const t=b.firstChild&&b.textContent;if(t&&t.length<40&&/^\s*(Выйти|Выход)(:|\s|$)/.test(t))b.classList.add("w2-exit");}}
const COL=/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g;
function parse(c){let r,g,b,a=1;
if(c[0]==="#"){let h=c.slice(1);if(h.length===3||h.length===4)h=h.split("").map(x=>x+x).join("");if(h.length!==6&&h.length!==8)return null;
r=parseInt(h.slice(0,2),16);g=parseInt(h.slice(2,4),16);b=parseInt(h.slice(4,6),16);if(h.length===8)a=parseInt(h.slice(6,8),16)/255;}
else if(/^rgb/i.test(c)){const n=c.match(/[\d.]+%?/g);if(!n||n.length<3)return null;[r,g,b]=n.slice(0,3).map(x=>/%$/.test(x)?parseFloat(x)*2.55:+x);if(n[3]!=null)a=/%$/.test(n[3])?parseFloat(n[3])/100:+n[3];}
else{const n=c.match(/-?[\d.]+/g);if(!n||n.length<3)return null;return{h:((+n[0])%360+360)%360,s:+n[1]/100,l:+n[2]/100,a:n[3]!=null?+n[3]:1};}
r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,s=0;
if(d>1e-6){s=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360;}
return{h,s,l,a};}
function kind(p){if(!p||p.a<.04||p.s<.22||p.l<.07||p.l>.97)return null;const h=p.h;
if(h<12||h>=345||h>=42&&h<170)return null;return(h<42&&p.s>=.6&&p.l>=.28&&p.l<=.8)?"orange":"other";}
function mapColor(c,prop){const p=parse(c),k=kind(p);if(!k)return c;const soft=p.a<.45||p.l>=.82;
if(/^(color|fill|stroke)$/.test(prop))return k==="orange"?"var(--w2-yt)":"var(--ink)";
if(/border|outline/.test(prop))return k==="orange"?"rgba(255,214,10,.45)":(soft?"var(--line)":"var(--frame-strong)");
if(/background/.test(prop))return k==="orange"?(soft?"var(--warn-soft)":"var(--w2-solid)"):(soft?"var(--w2-soft)":"var(--w2-solid)");
return c;}
const IPROPS=["color","background","background-color","border-color","border-left-color","border-top-color","fill","stroke"];
const SKIPEL='.cat-sw,svg,canvas,.asm,[class*="drw"],[class*="cut"],[class*="chert"],[class*="decor"],[class*="swatch"],[class*="mat-"],[class*="tex"],.op-pic,.oc-pic,#w24sp,#ppad,.lg-x,[class*="part"],[class*="sheet"],[class*="plan"],[class*="lay"],[class*="cal"],.k-zm,.k-mt,.k-dl,.k-tk';
function inl(root){
const L=root.querySelectorAll('[style*="#"],[style*="rgb"],[style*="hsl"]');
for(const e of L){if(e.closest(SKIPEL))continue;
if(!e.firstChild&&e.style.width&&parseFloat(e.style.width)<=40&&!e.closest("button,.shp-av,.onl-av"))continue;
const s=e.style;for(const pr of IPROPS){const v=s.getPropertyValue(pr);if(!v||!/#|rgb|hsl/i.test(v)||/url\(/.test(v))continue;
const nv=v.replace(COL,c=>mapColor(c,pr));if(nv!==v)s.setProperty(pr,nv,s.getPropertyPriority(pr));}}
}
function meta(){const dk=de.getAttribute("data-vt")!=="light";let c="#0b0b0b";if(!dk){try{c=(getComputedStyle(de).getPropertyValue("--w-bg")||"").trim()||"#f2f2f7";}catch(_){c="#f2f2f7";}}
const m=document.querySelector('meta[name="theme-color"]');if(m&&de.classList.contains("vt")&&m.content!==c)m.content=c;}
const Q=new Set();let qOn=false,down=false;
const ric=window.requestIdleCallback?(f=>requestIdleCallback(f,{timeout:600})):(f=>setTimeout(()=>f({timeRemaining:()=>8,didTimeout:true}),120));
function work(dl){
qOn=false;if(down){return;}
const it=Q.values();let n;
while(!(n=it.next()).done){const r=n.value;Q.delete(r);
if(!r.isConnected)continue;
if(r.nodeType===1&&r.childElementCount>1&&r.getElementsByTagName("*").length>250){for(const c of r.children)Q.add(c);for(const c of r.childNodes)if(c.nodeType===3&&c.nodeValue.length>1)Q.add(c);continue;}
try{if(r.nodeType===3)emoText(r);else{backs(r);exits(r);inl(r);emoIn(r);attrEmo(r);}}catch(e){console.warn("skin2",e);}
if(dl&&!dl.didTimeout&&dl.timeRemaining()<2)break;}
if(Q.size)plan();
}
function plan(){if(qOn||down)return;qOn=true;ric(work);}
function add(n){for(let p=n.parentNode;p;p=p.parentNode){if(Q.has(p))return;}Q.add(n);}
let tbq=false;const tbLater=()=>{if(tbq||down)return;tbq=true;queueMicrotask(()=>{tbq=false;try{topBack();}catch(e){console.warn("skin2 back",e);}});};
function go(){
put();meta();try{emoIn(document.body);attrEmo(document.body);}catch(e){console.warn("skin2 emo",e);}add(document.body);plan();topBack();
try{
const view=()=>document.getElementById("view");
new MutationObserver(ms=>{let v=null,near=false;
for(const m of ms){for(const n of m.addedNodes){if(n.nodeType===1||n.nodeType===3&&n.nodeValue.length>1){add(n);if(!down&&n.isConnected)try{if(n.nodeType===3)emoText(n);else{emoIn(n);attrEmo(n);}}catch(_){}}}
if(!near){v=v||view();if(v&&(m.target===v||v.contains(m.target)&&m.target.parentNode===v))near=true;}}
if(near)tbLater();if(Q.size)plan();})
.observe(document.body,{childList:true,subtree:true});
new MutationObserver(meta).observe(de,{attributes:true,attributeFilter:["data-vt"]});
const tcm=document.querySelector('meta[name="theme-color"]');if(tcm)new MutationObserver(meta).observe(tcm,{attributes:true,attributeFilter:["content"]});
}catch(_){}
addEventListener("pointerdown",()=>{down=true;},true);
const up=()=>{if(!down)return;down=false;tbLater();if(Q.size)plan();};
addEventListener("pointerup",up,true);addEventListener("pointercancel",up,true);
}
if(document.body)go();else document.addEventListener("DOMContentLoaded",go);
})();
