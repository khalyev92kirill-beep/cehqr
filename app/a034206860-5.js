
(function(){
if(window.__w24obnov)return;window.__w24obnov=1;
const BUILD="a034206860";/*cehqr-build*/
const SEEN="w24-upd-seen",CACHE="w24-upd-cache";
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(_){}}};
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
let list=null,loading=null,vt="";
try{const c=JSON.parse(ls.get(CACHE)||"null");if(Array.isArray(c))list=c;}catch(_){}
const seen=()=>{try{const a=JSON.parse(ls.get(SEEN)||"[]");return Array.isArray(a)?a:[];}catch(_){return[];}};
const unseen=()=>{if(!list)return 0;const s=seen();return list.filter(e=>e&&e.v&&s.indexOf(e.v)<0).length;};
function load(){
if(loading)return loading;
loading=fetch("updates.json?t="+Date.now(),{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(j=>{
if(Array.isArray(j)){list=j.filter(e=>e&&typeof e.v==="string"&&typeof e.note==="string");ls.set(CACHE,JSON.stringify(list));}
else if(!list)list=[];
paintRow();return list;
}).catch(()=>{if(!list)list=[];paintRow();return list;});
fetch("version.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.v===BUILD&&typeof j.t==="string"){vt=j.t;paintRow();}}).catch(()=>{});
return loading;
}
const MON=["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
function when(t){const m=/^(\d{4})-(\d\d)-(\d\d)(?:\s+(\d\d:\d\d))?/.exec(String(t||""));if(!m)return"";return(+m[3])+" "+MON[+m[2]-1]+(m[4]?", "+m[4]:"");}
function shortDate(t){const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(t||""));return m?m[3]+"."+m[2]:"";}
function parse(note){
const big=[],small=[];let last=null;
String(note||"").split(/\n/).forEach(raw=>{const s=raw.trim();if(!s)return;
if(/^~/.test(s)){const t=s.replace(/^~\s*/,"");if(t)small.push(t);last=null;return;}
if(/^[•\-*]/.test(s)||!last){last={t:s.replace(/^[•\-*]\s*/,"")};big.push(last);}else last.t+=" "+s;});
return{big:big.map(x=>split(x.t)),small};
}
function split(t){
const m=/^(.*?)\s*Было:\s*(.*?)\s*Стало:\s*(.*)$/.exec(t);
if(m)return{head:m[1].replace(/[.\s]+$/,""),was:m[2].replace(/\s+$/,""),now:m[3].replace(/\s+$/,"")};
const k=/^(.{3,70}?)(?::\s+|\.\s+)(.+)$/.exec(t);
if(k)return{head:k[1],rest:k[2]};
return{head:t.replace(/\.$/,"")};
}
function title(big,small){
const hs=big.slice(0,3).map(b=>{let h=b.head.split(/[:.(]/)[0].trim();h=h.replace(/^«(.*)»$/,"$1");if(h.length>34)h=h.slice(0,34).replace(/\s+\S*$/,"")+"…";return h;}).filter(Boolean);
if(!hs.length)return small.length?"Мелкие исправления":"Обновление";
return hs.map((h,i)=>i?h.charAt(0).toLowerCase()+h.slice(1):h).join(", ").replace(/^./,c=>c.toUpperCase());
}
const word=(n,a,b,c)=>{const d=n%10,dd=n%100;return n+" "+(d===1&&dd!==11?a:d>=2&&d<=4&&(dd<10||dd>=20)?b:c);};
function itemHtml(b){
let h=`<div class="up-it"><b class="up-ih">${esc(b.head)}</b>`;
if(b.was!=null)h+=`<p><span class="up-was">Было:</span> ${esc(b.was)}</p><p><span class="up-now">Стало:</span> ${esc(b.now)}</p>`;
else if(b.rest)h+=`<p>${esc(b.rest)}</p>`;
return h+`</div>`;
}
function smallHtml(small){
if(!small.length)return"";
return`<details class="up-sm"><summary>Мелкие исправления (${small.length})</summary><ul>${small.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></details>`;
}
function cardHtml(e,i,s0){
const p=parse(e.note),isNew=s0.indexOf(e.v)<0,n=p.big.length;
let h=`<article class="up-card" data-upv="${esc(e.v)}"><div class="up-d">${esc(when(e.t))}${isNew?` · <span class="up-new">НОВОЕ</span>`:""}</div><h2 class="up-t">${esc(title(p.big,p.small))}</h2>`;
const sumTxt=(k)=>[k?(i===0?"ещё ":"")+word(k,"изменение","изменения","изменений"):"",p.small.length?(k?"мелкие ":"мелкие исправления ")+"("+p.small.length+")":""].filter(Boolean).join(" · ");
if(i===0){
h+=`<div class="up-body">${p.big.slice(0,2).map(itemHtml).join("")}`;
if(n>2||p.small.length){h+=`<div class="up-more" hidden>${p.big.slice(2).map(itemHtml).join("")}${smallHtml(p.small)}</div><button type="button" class="up-sum" data-upx>› ${esc(sumTxt(Math.max(0,n-2)))}</button>`;}
h+=`</div>`;
}else{
h+=`<div class="up-body"><div class="up-more" hidden>${p.big.map(itemHtml).join("")}${smallHtml(p.small)}</div><button type="button" class="up-sum" data-upx>› ${esc(sumTxt(n))}</button></div>`;
}
return h+`</article>`;
}
let snap=null;
function feedHtml(){
if(!list)return`<div class="up-sk" aria-hidden="true"><i></i><i></i><i></i></div>`;
if(!list.length)return`<p class="up-empty">Записей пока нет — они появятся с ближайшим обновлением.</p>`;
const s0=snap||seen();return list.map((e,i)=>cardHtml(e,i,s0)).join("");
}
function open(){
close(true);snap=seen();
const m=document.createElement("div");m.id="w24Upd";m.className="up-sc";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");m.setAttribute("aria-label","История обновлений");
m.innerHTML=`<div class="up-in"><div class="up-hd"><button type="button" class="up-back" data-upclose aria-label="Вернуться к настройкам"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></button><h1>Обновления</h1></div><div class="up-list">${feedHtml()}</div></div>`;
document.body.appendChild(m);document.documentElement.classList.add("up-lock");
requestAnimationFrame(()=>m.classList.add("on"));
const done=()=>{const l=m.querySelector(".up-list");if(l&&m.isConnected)l.innerHTML=feedHtml();markSeen();};
if(list)markSeen();load().then(done);
}
function markSeen(){if(!list)return;const s=seen();let ch=false;list.forEach(e=>{if(e&&e.v&&s.indexOf(e.v)<0){s.push(e.v);ch=true;}});if(ch){ls.set(SEEN,JSON.stringify(s.slice(-300)));}paintRow();}
function close(now){const m=document.getElementById("w24Upd");if(!m)return;document.documentElement.classList.remove("up-lock");
if(now){m.remove();return;}m.classList.remove("on");setTimeout(()=>m.remove(),200);}
function rowHtml(){
const n=unseen(),cur=list&&list.find(e=>e.v===BUILD),v=/^__/.test(BUILD)?"":BUILD;
return`<button type="button" class="up-row" data-upopen><span>История обновлений</span>${n?`<span class="up-badge" aria-label="новых: ${n}">${n}</span>`:""}<span class="up-chev" aria-hidden="true">›</span></button>`+
`<div class="up-row up-ver"><span>Версия</span><span class="up-vv">${esc(v||"—")}${cur||vt?" · "+esc(shortDate(cur?cur.t:vt)):""}</span></div>`;
}
const desHtml=()=>{const n=unseen();return`Обновления${n?` <span class="up-badge" aria-label="новых: ${n}">${n}</span>`:""}`;};
function paintRow(){document.querySelectorAll(".up-box").forEach(b=>{const h=rowHtml();if(b.innerHTML!==h)b.innerHTML=h;});
document.querySelectorAll(".up-desb").forEach(b=>{const h=desHtml();if(b.innerHTML!==h)b.innerHTML=h;});}
function inject(){
const db=document.querySelector(".des-bar");
if(db&&!db.querySelector(".up-desb")){const b=document.createElement("button");b.type="button";b.className="btn sm up-desb";b.setAttribute("data-upopen","");b.innerHTML=desHtml();
const out=db.querySelector("[data-desout]");out?db.insertBefore(b,out):db.appendChild(b);if(!list||!loading)load();}
const host=document.getElementById("prLook")||document.querySelector("#accM .modal-card > div")||document.querySelector('#v2Set .v4-pg[data-pg="main"] .v4-bd');
if(!host||host.querySelector(".up-box"))return;
const box=document.createElement("div");box.className="up-box";box.innerHTML=rowHtml();host.appendChild(box);
if(!list||!loading)load();
}
let raf=0;const sched=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;try{inject();}catch(_){}});};
try{new MutationObserver(sched).observe(document.body,{childList:true,subtree:true});}catch(_){}
sched();
window.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-upopen],[data-upclose],[data-upx]");if(!t)return;
e.preventDefault();e.stopPropagation();
if(t.hasAttribute("data-upopen"))return open();
if(t.hasAttribute("data-upclose"))return close();
const body=t.closest(".up-body"),mo=body&&body.querySelector(".up-more");if(mo){mo.hidden=false;t.remove();}},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.getElementById("w24Upd")){e.stopPropagation();close();}},true);
const st=document.createElement("style");st.id="w24ObnovCss";st.textContent=`
.up-box{margin:14px 0 120px;border-radius:16px;background:var(--surface,#1c1c1e);box-shadow:inset 0 0 0 1px var(--frame,var(--line,rgba(255,255,255,.12)));overflow:hidden}
.up-row{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;box-sizing:border-box;padding:0 16px;border:0;background:none;color:var(--ink,#f2f2f2);font:500 16px var(--f-body,system-ui);text-align:left}
button.up-row{cursor:pointer}.up-row>span:first-child{flex:1}
.up-row+.up-row{border-top:1px solid var(--line,rgba(255,255,255,.1))}
.up-badge{min-width:22px;height:22px;padding:0 6px;box-sizing:border-box;border-radius:11px;background:var(--ink,#f2f2f2)!important;color:var(--bg,#000)!important;font:700 13px/22px var(--f-num,var(--f-body,system-ui));text-align:center}
.up-desb{display:inline-flex;align-items:center;gap:6px}.up-desb .up-badge{min-width:20px;height:20px;line-height:20px;font-size:12px}
.up-chev{color:var(--muted,#8e8e93);font-size:22px;line-height:1}
.up-vv{color:var(--muted,#8e8e93);font-size:14px;font-variant-numeric:tabular-nums}
html.up-lock,html.up-lock body{overflow:hidden}
.up-sc{position:fixed;inset:0;z-index:2147483000;background:var(--bg,#000);color:var(--ink,#f2f2f2);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;opacity:0;transform:translateX(24px);transition:opacity .2s ease,transform .2s ease}
.up-sc.on{opacity:1;transform:none}
.up-in{max-width:620px;margin:0 auto;padding:calc(10px + env(safe-area-inset-top,0px)) 16px calc(28px + env(safe-area-inset-bottom,0px))}
.up-hd{display:flex;align-items:center;gap:12px;position:sticky;top:0;z-index:1;margin:0 -16px 6px;padding:8px 16px;background:var(--bg,#000)}
.up-hd h1{margin:0;font:700 28px/1.15 var(--f-brand,var(--f-body,system-ui));letter-spacing:-.02em}
.up-back:focus:not(:focus-visible){outline:none}.up-back{flex:none;width:44px;height:44px;border-radius:50%;display:inline-grid;place-items:center;padding:0;border:1px solid var(--frame,rgba(255,255,255,.12));background:var(--surface,#1c1c1e);color:var(--ink,#f2f2f2);cursor:pointer}
.up-card{margin:12px 0 0;padding:14px 16px;border-radius:18px;background:var(--surface,#1c1c1e);box-shadow:none}
.up-d{color:var(--muted,#8e8e93);font-size:14px}
.up-new{display:inline-block;padding:1px 8px;border-radius:999px;background:var(--ink,#f2f2f2)!important;color:var(--bg,#000)!important;font:700 12px/18px var(--f-body,system-ui);letter-spacing:.04em;vertical-align:1px}
.up-t{margin:4px 0 0;font:700 19px/1.25 var(--f-brand,var(--f-body,system-ui))}
.up-it{padding:10px 0 0;margin:10px 0 0;border-top:1px solid var(--line,rgba(255,255,255,.1))}
.up-ih{display:block;font:600 15.5px/1.3 var(--f-body,system-ui)}
.up-it p{margin:4px 0 0;font-size:15px;line-height:1.4}
.up-was{color:#FF6B5E;font-weight:600}.up-now{color:#32D74B;font-weight:600}
html[data-vt="light"] .up-was{color:#C7361F}html[data-vt="light"] .up-now{color:#1F8A3B}
.up-sum{display:block;width:100%;min-height:44px;margin:8px 0 -6px;padding:0;border:0;background:none;color:var(--muted,#8e8e93);font:500 15px var(--f-body,system-ui);text-align:left;cursor:pointer}
.up-more>.up-it:first-child{margin-top:10px}
.up-sm{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line,rgba(255,255,255,.1))}
.up-sm summary{min-height:36px;display:flex;align-items:center;cursor:pointer;color:var(--muted,#8e8e93);font-weight:600;list-style:none}
.up-sm summary::-webkit-details-marker{display:none}.up-sm summary::before{content:"›";margin-right:8px;transition:transform .15s}.up-sm[open] summary::before{transform:rotate(90deg)}
.up-sm ul{margin:4px 0 0;padding-left:18px;line-height:1.45;font-size:14.5px}
.up-sk i{display:block;height:120px;margin:12px 0 0;border-radius:18px;background:var(--surface,#1c1c1e);opacity:.6}
.up-empty{color:var(--muted,#8e8e93);margin:18px 2px}
@media (prefers-reduced-motion:reduce){.up-sc{transition:none}}
`;document.head.appendChild(st);
})();
