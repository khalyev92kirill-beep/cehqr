
(function(){
const de=document.documentElement;de.classList.add("ios");de.setAttribute("data-theme","dark");{const sb=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(sb)sb.setAttribute("content","black");}
const cs=document.querySelector('meta[name="color-scheme"]');if(cs)cs.setAttribute("content","dark");
const tc=()=>{const dark=true;let m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement("meta");m.name="theme-color";document.head.appendChild(m);}m.content=dark?"#000000":"#f2f2f7";};
tc();try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",tc);}catch(_){}
const st=document.createElement("style");st.id="iosTheme";st.textContent=`
html.ios:not(.no-ios){
  --bg:var(--w2-soft); --surface:#ffffff; --sunk:#e9e9ee; --line:#d8d8dd; --hair:rgba(60,60,67,.18); --ink:#000000; --muted:#6c6c70;
  --accent:#000000; --accent-ink:#ffffff; --accent-soft:rgba(0,0,0,.06);
  --tape:#000000; --tape-ink:#ffffff; --graphite:var(--w2-soft); --graphite-2:#e9e9ee;
  --ok:#248a3d; --warn:#c93400; --bad:#d70015; --bad2:#d70015;
  --sys-green:#34c759; --sys-orange:var(--w2-yt); --sys-red:#ff3b30; --sys-blue:#000000; --sys-indigo:var(--w2-neu); --sys-fill:rgba(118,118,128,.12);
  --glass:rgba(249,249,249,.86);
  --f-body:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
  --f-brand:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Roboto,sans-serif;
  --f-mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace;
  --r:12px; --shadow:none; --shadow-lg:0 10px 40px rgba(0,0,0,.18);
  color-scheme:light;
}
@media all{html.ios:not(.no-ios){
  --bg:#000000; --surface:#1c1c1e; --sunk:#2c2c2e; --line:#38383a; --hair:rgba(84,84,88,.6); --ink:#ffffff; --muted:#98989f;
  --accent:#ffffff; --accent-ink:#000000; --accent-soft:rgba(255,255,255,.12);
  --tape:#ffffff; --tape-ink:#000000; --graphite:#000000; --graphite-2:#1c1c1e;
  --ok:#30d158; --warn:#ff9f0a; --bad:#ff453a; --bad2:#ff453a;
  --sys-green:#30d158; --sys-orange:var(--w2-yt); --sys-red:#ff453a; --sys-blue:#ffffff; --sys-indigo:var(--w2-neu); --sys-fill:rgba(118,118,128,.24);
  --glass:rgba(22,22,24,.82);
  color-scheme:dark;
}}
html.ios:not(.no-ios) body{background:var(--bg);color:var(--ink);font-family:var(--f-body);font-size:16px;letter-spacing:-.01em;-webkit-font-smoothing:antialiased}
html.ios:not(.no-ios) h1{font-family:var(--f-brand);font-size:30px;font-weight:700;letter-spacing:.005em;line-height:1.15}
html.ios:not(.no-ios) h2{font-size:19px;font-weight:600;letter-spacing:-.01em}
html.ios:not(.no-ios) .muted,html.ios:not(.no-ios) .note{color:var(--muted)}
/* шапка: полупрозрачная, как навигационная панель iOS */
html.ios:not(.no-ios) .top{background:var(--glass);color:var(--ink);border-bottom:.5px solid var(--hair);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px)}
html.ios:not(.no-ios) .brand{color:var(--ink)}
html.ios:not(.no-ios) .brand-mark{background:var(--accent);color:var(--accent-ink);border-radius:8px}
html.ios:not(.no-ios) .brand-mark svg{color:#fff;stroke:#fff}
html.ios:not(.no-ios) .brand-word{font-family:var(--f-brand);font-weight:700;font-size:17px;letter-spacing:-.01em}
html.ios:not(.no-ios) .brand-word b{color:var(--accent)}
html.ios:not(.no-ios) .top .find input{background:var(--sys-fill);border:0;color:var(--ink);border-radius:10px}
html.ios:not(.no-ios) .top .find input::placeholder{color:var(--muted)}
html.ios:not(.no-ios) .top .btn{background:transparent;border:0;color:var(--accent)}
html.ios:not(.no-ios) .top .role{color:var(--muted);border-color:var(--hair)}
/* вкладки сверху — как сегменты */
html.ios:not(.no-ios) .nav{border-bottom:0;gap:2px;background:var(--sys-fill);border-radius:10px;padding:2px;margin-block:12px 16px;width:max-content;max-width:100%}
html.ios:not(.no-ios) .nav button{color:var(--ink);border:0!important;border-radius:8px;font-weight:500;margin:0!important;padding:7px 14px}
html.ios:not(.no-ios) .nav button[aria-current="true"]{background:var(--surface);color:var(--ink);font-weight:600;box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04)}
/* кнопки */
html.ios:not(.no-ios) .btn{border:0;border-radius:12px;background:var(--sys-fill);color:var(--accent);font-weight:600;box-shadow:none}
html.ios:not(.no-ios) .btn:hover{filter:none;background:color-mix(in srgb,var(--sys-fill) 100%,var(--ink) 4%)}
html.ios:not(.no-ios) .btn.primary,html.ios:not(.no-ios) .modal .btn.primary{background:var(--accent);color:var(--accent-ink);border:0;box-shadow:none}
html.ios:not(.no-ios) .btn.primary:hover{filter:brightness(1.06)}
html.ios:not(.no-ios) .btn.danger,html.ios:not(.no-ios) .btn.sm.danger{color:var(--sys-red)}
html.ios:not(.no-ios) .linkbtn{color:var(--accent)}
html.ios:not(.no-ios) a:not(.btn){color:var(--accent)}
/* карточки и списки — сгруппированные блоки iOS */
html.ios:not(.no-ios) :is(.card,.order,.tablebox,.facts,.empty,.tblock,.banner){background:var(--surface);border:0;border-radius:var(--r);box-shadow:none}
html.ios:not(.no-ios) .order{border-left:0}
html.ios:not(.no-ios) .chip,html.ios:not(.no-ios) .tag{border-radius:999px}
html.ios:not(.no-ios) table th{color:var(--muted);font-weight:600}
html.ios:not(.no-ios) tbody tr{border-color:var(--hair)}
/* поля ввода */
html.ios:not(.no-ios) :is(input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea){border-radius:10px;border-color:var(--line);background:var(--surface);color:var(--ink)}
html.ios:not(.no-ios) input[type=checkbox]{accent-color:var(--accent)}
html.ios:not(.no-ios) :is(input,select,textarea,button):focus-visible{outline:3px solid color-mix(in srgb,var(--accent) 45%,transparent);outline-offset:1px}
/* сегменты */
html.ios:not(.no-ios) :is(.seg,.shp-seg){background:var(--sys-fill);border:0;border-radius:9px;padding:2px;gap:0}
html.ios:not(.no-ios) :is(.seg,.shp-seg) button{background:transparent;border:0!important;border-radius:7px;color:var(--ink);font-weight:500}
html.ios:not(.no-ios) :is(.seg,.shp-seg) button[aria-pressed="true"],html.ios:not(.no-ios) .seg button.on{background:var(--surface)!important;color:var(--ink)!important;font-weight:600;box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04)}
@media all{html.ios:not(.no-ios) :is(.seg,.shp-seg) button[aria-pressed="true"],html.ios:not(.no-ios) .seg button.on{background:#636366!important}}
/* окна — шторка снизу на телефоне, как в iOS */
html.ios:not(.no-ios) .modal{background:rgba(0,0,0,.4);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
html.ios:not(.no-ios) .modal-card{background:var(--surface);color:var(--ink);border-radius:14px;box-shadow:var(--shadow-lg)}
@media (max-width:600px){html.ios:not(.no-ios) .modal{place-items:end stretch;padding:0}
  html.ios:not(.no-ios) .modal-card{width:100%!important;max-width:none;border-radius:14px 14px 0 0;padding:22px 16px calc(18px + env(safe-area-inset-bottom,0px));max-height:92vh;position:relative}
  html.ios:not(.no-ios) .modal-card::before{content:"";position:absolute;top:7px;left:50%;width:36px;height:5px;margin-left:-18px;border-radius:3px;background:var(--line)}
  @media (prefers-reduced-motion:no-preference){html.ios:not(.no-ios) .modal-card{animation:iosUp .28s cubic-bezier(.2,.9,.3,1)}}}
@keyframes iosUp{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}
html.ios:not(.no-ios) .toast{background:rgba(30,30,32,.9);color:#fff;border-radius:14px;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);box-shadow:0 8px 30px rgba(0,0,0,.25)}
/* ===== Work24link ===== */
html.ios:not(.no-ios) body[data-page="shop"]{background:var(--bg)}
html.ios:not(.no-ios) .shp-tabs.bottom{background:var(--glass);border-top:.5px solid var(--hair);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px)}
html.ios:not(.no-ios) .shp-tabs.bottom button{color:#8e8e93;font-weight:500}
html.ios:not(.no-ios) .shp-tabs.bottom button[aria-current="page"]{color:var(--accent)}
html.ios:not(.no-ios) .shp-tabs.bottom button[aria-current="page"]::before{display:none}
html.ios:not(.no-ios) .shp-tabs.top{background:var(--sys-fill);border:0;border-radius:10px;padding:2px}
html.ios:not(.no-ios) .shp-tabs.top button{border:0!important;border-radius:8px;color:var(--ink)}
html.ios:not(.no-ios) .shp-tabs.top button[aria-current="page"]{background:var(--surface);color:var(--ink);box-shadow:0 3px 8px rgba(0,0,0,.12)}
html.ios:not(.no-ios) .shp-tabs .bdg,html.ios:not(.no-ios) .bdg{background:var(--sys-red);color:#fff}
html.ios:not(.no-ios) :is(.shp-card,.shp-row,.shp-task,.shp-ev,.shp-ci,.shp-strip,.shp-mform){background:var(--surface);border:0;border-radius:12px;box-shadow:none}
html.ios:not(.no-ios) .shp-card{border-left:0;padding:12px 14px}
html.ios:not(.no-ios) .shp-card:hover{background:color-mix(in srgb,var(--surface) 94%,var(--ink))}
html.ios:not(.no-ios) .shp-kb .shp-col{background:transparent}
html.ios:not(.no-ios) .shp-colh h2{color:var(--ink)}
html.ios:not(.no-ios) .shp-cnt{background:var(--sys-fill);color:var(--muted)}
html.ios:not(.no-ios) .shp-col.drop{background:var(--accent-soft);box-shadow:inset 0 0 0 2px var(--accent)}
html.ios:not(.no-ios) .shp-chip{border:0;background:var(--sys-fill);color:var(--ink);border-radius:999px}
html.ios:not(.no-ios) .shp-chip.bad{background:color-mix(in srgb,var(--sys-red) 16%,transparent);color:var(--bad)}
html.ios:not(.no-ios) .shp-chip.warn{background:color-mix(in srgb,var(--sys-orange) 18%,transparent);color:var(--warn)}
html.ios:not(.no-ios) .shp-chip.new{background:var(--accent);color:var(--accent-ink)}
html.ios:not(.no-ios) .shp-chip.ok{background:color-mix(in srgb,var(--sys-green) 18%,transparent);color:var(--ok)}
html.ios:not(.no-ios) .shp-chip.buy{background:color-mix(in srgb,var(--sys-indigo) 15%,transparent);color:var(--sys-indigo)}
html.ios:not(.no-ios) .shp-chip.lost{background:var(--sys-fill);color:var(--muted)}
html.ios:not(.no-ios) .shp-av{background:var(--accent-soft);color:var(--accent)}
html.ios:not(.no-ios) .shp-msg{background:var(--sys-fill);border-radius:18px}
html.ios:not(.no-ios) .shp-msg.me{background:var(--accent);color:var(--accent-ink);border-radius:18px 18px 4px 18px}
html.ios:not(.no-ios) .shp-msg.me .shp-mh,html.ios:not(.no-ios) .shp-msg.me .shp-mh b,html.ios:not(.no-ios) .shp-msg.me .shp-mh span{color:rgba(255,255,255,.85)}
html.ios:not(.no-ios) .shp-msg.kl{background:color-mix(in srgb,var(--sys-green) 16%,var(--surface));border-left:0}
html.ios:not(.no-ios) .shp-otabs{border-bottom:0;background:var(--sys-fill);border-radius:9px;padding:2px;gap:0}
html.ios:not(.no-ios) .shp-otabs button{border:0;border-radius:7px;color:var(--ink);font-size:14px;margin:0;flex:1}
html.ios:not(.no-ios) .shp-otabs button[aria-selected="true"]{background:var(--surface);box-shadow:0 3px 8px rgba(0,0,0,.12);border:0}
html.ios:not(.no-ios) .shp-stage-l select{border-color:var(--line)}
html.ios:not(.no-ios) .shp-wd{background:var(--surface);border:0}html.ios:not(.no-ios) .shp-wd.today{box-shadow:inset 0 0 0 2px var(--accent)}
html.ios:not(.no-ios) .shp-md{background:var(--surface);border:0}html.ios:not(.no-ios) .shp-md.today{background:var(--accent);color:var(--accent-ink);--ink:var(--accent-ink)}
html.ios:not(.no-ios) .shp-ld{background:var(--surface);border:0}html.ios:not(.no-ios) .shp-ld-n,html.ios:not(.no-ios) .shp-ld-head{background:var(--surface)}
html.ios:not(.no-ios) .shp-ld-d.td b{background:var(--sys-red);color:#fff}
html.ios:not(.no-ios) .shp-ld-b{background:var(--w-l2,#3a3a3c);color:var(--w-ink,#fff)}html.ios:not(.no-ios) .shp-ld-b.k-mt{background:rgba(127,127,127,.4)}
html.ios:not(.no-ios) .shp-leg .k-prod{--c:var(--sys-orange)}
html.ios:not(.no-ios) .shp-ld-c.td{background:color-mix(in srgb,var(--sys-red) 8%,transparent)}
html.ios:not(.no-ios) .shp-find input{background:var(--sys-fill);border:0;border-radius:10px}
html.ios:not(.no-ios) .shp-evi.t-stage{background:var(--accent);color:var(--accent-ink)}
html.ios:not(.no-ios) .shp-cl-new,html.ios:not(.no-ios) .shp-fab{background:var(--accent);color:var(--accent-ink)}
html.ios:not(.no-ios) .shp-list{gap:0;background:var(--surface);border-radius:12px;overflow:hidden}
html.ios:not(.no-ios) .shp-list>li>.shp-row{border-radius:0;background:transparent}
html.ios:not(.no-ios) .shp-list>li+li>.shp-row{box-shadow:inset 64px .5px 0 var(--surface),inset 0 .5px 0 var(--hair)}
/* ===== Снабжение ===== */
html.ios:not(.no-ios) .sup-card{border-radius:14px}
html.ios:not(.no-ios) .sup-vd.v-ok{background:color-mix(in srgb,var(--sys-green) 15%,transparent);color:var(--ok)}html.ios:not(.no-ios) .sup-vd.v-ok i{background:var(--sys-green)}
html.ios:not(.no-ios) .sup-vd.v-w{background:color-mix(in srgb,var(--sys-orange) 15%,transparent);color:var(--warn)}html.ios:not(.no-ios) .sup-vd.v-w i{background:var(--sys-orange)}
html.ios:not(.no-ios) .sup-vd.v-bad{background:color-mix(in srgb,var(--sys-red) 13%,transparent);color:var(--bad)}html.ios:not(.no-ios) .sup-vd.v-bad i{background:var(--sys-red)}
html.ios:not(.no-ios) .sup-ring{--c:var(--sys-green)}html.ios:not(.no-ios) .sup-ring.v-w{--c:var(--sys-orange)}html.ios:not(.no-ios) .sup-ring.v-bad{--c:var(--sys-red)}
html.ios:not(.no-ios) .sb .g,html.ios:not(.no-ios) .sb-leg .g::before{background:var(--sys-green)}html.ios:not(.no-ios) .sb .y,html.ios:not(.no-ios) .sb-leg .y::before{background:var(--sys-orange)}html.ios:not(.no-ios) .sb .r,html.ios:not(.no-ios) .sb-leg .r::before{background:var(--sys-red)}
html.ios:not(.no-ios) .sup-pill.p0{background:color-mix(in srgb,var(--sys-red) 14%,transparent);color:var(--bad)}
html.ios:not(.no-ios) .sup-pill.p1{background:color-mix(in srgb,var(--sys-orange) 16%,transparent);color:var(--warn)}
html.ios:not(.no-ios) .sup-pill.p2{background:color-mix(in srgb,var(--sys-green) 16%,transparent);color:var(--ok)}
html.ios:not(.no-ios) .sup-pill.p3{background:var(--accent-soft);color:var(--accent)}
html.ios:not(.no-ios) .sup-hv b,html.ios:not(.no-ios) .sup-hv span,html.ios:not(.no-ios) .sb-r.done>span{color:var(--ok)}
html.ios:not(.no-ios) .sup-gmore{color:var(--accent)}
html.ios:not(.no-ios) .sup-row3{border-top-color:var(--hair)}html.ios:not(.no-ios) .sup-grp{border-top-color:var(--hair)}
html.ios:not(.no-ios) .sup-bar{background:var(--glass);border-top:.5px solid var(--hair);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px)}
html.ios:not(.no-ios) .sup-new{background:var(--accent)}
`;
document.head.appendChild(st);
})();
(function(){const st=document.createElement("style");st.textContent=`.top{top:0!important;padding-top:env(safe-area-inset-top,0px)}html.tgapp.tg-inset .top{top:var(--tg-st,0px)!important;padding-top:0}`;document.head.appendChild(st);})();
