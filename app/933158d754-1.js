
(function(){try{
if(window.APP_ENTRY!=="vertaks"||window.APP_DES)return;
var de=document.documentElement,ios=/iPhone|iPad|iPod/.test(navigator.userAgent),g=ios?103.2:120,
sp=document.createElement("style");
sp.textContent='html.w24v2sp #w24sp{background:#0e0a06!important;--u:1;--zc:#f2cf7a;--zg:rgba(242,207,122,.5);--zw:rgba(255,240,214,.66)}html.w24v2sp.w24zv #w24sp{zoom:1.1628!important;--u:.86}html.w24v2sp #w24sp::before{content:"";position:fixed;left:0;top:0;width:150vmax;height:150vmax;pointer-events:none;background:radial-gradient(calc(60vw*var(--u)) calc(24vh*var(--u)) at calc(50vw*var(--u)) calc(18vh*var(--u)),rgba(242,207,122,.13),rgba(242,207,122,0) 70%),radial-gradient(calc(42vmax*var(--u)) calc(42vmax*var(--u)) at calc(14vw*var(--u)) calc(6vh*var(--u)),rgba(240,190,90,.16),rgba(240,190,90,0) 80%),radial-gradient(calc(36vmax*var(--u)) calc(36vmax*var(--u)) at calc(90vw*var(--u)) calc(40vh*var(--u)),rgba(205,140,50,.12),rgba(205,140,50,0) 80%),radial-gradient(calc(40vmax*var(--u)) calc(40vmax*var(--u)) at calc(22vw*var(--u)) calc(78vh*var(--u)),rgba(150,95,40,.11),rgba(150,95,40,0) 80%),linear-gradient(165deg,#1b130a 0,#0e0a06 calc(60vh*var(--u)),#080604 calc(115vh*var(--u)))}html.w24v2sp #w24sp.zl::before{display:none}html.w24v2sp #w24sp svg{display:none!important}';
(document.head||de).appendChild(sp);de.className+=" w24v2sp";
try{var ios2=ios||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);if(ios2){var mv=document.querySelector('meta[name="viewport"]');if(mv){var ld;if(typeof window.orientation==="number")ld=Math.abs(window.orientation)===90;else{ld=innerWidth>innerHeight;try{var ot=screen.orientation&&screen.orientation.type;if(typeof ot==="string"&&ot)ld=ot.indexOf("landscape")===0}catch(e){}}
var sa=Math.min(screen.width,screen.height)||0,sb=Math.max(screen.width,screen.height)||0,sd=(ld?sb:sa)||innerWidth||0,vc="width="+Math.round(sd/0.86)+",viewport-fit=cover",v0=mv.getAttribute("content")||"";
if(sd){if(v0!==vc&&v0!==vc+",maximum-scale=1")mv.setAttribute("content",vc);de.className+=" w24zv";}}}}catch(e){}
if(location.hash.length>1||/[?&](f|demo|inv|deal)=/.test(location.search))return;
var L=localStorage,j=JSON.parse(L.getItem("w24-snap")||"null"),now=Date.now();
if(!j||j.v!==2||!j.h||!j.pk||!j.ph)return;
var pin=L.getItem(j.pk);if(!pin)return;
var who=L.getItem("cehqr-who")||"";
var h=5381,s="w24snap|"+pin+"|"+who;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;
if((h>>>0).toString(36)!==j.ph)return;
var sw=Math.min(screen.width,screen.height),sh=Math.max(screen.width,screen.height);
if(j.sw!==sw||j.sh!==sh||(innerWidth>innerHeight)!==!!j.land)return;
var d0=new Date(j.at),d1=new Date(now);
if(!(now-j.at<3600000||j.home&&d0.toDateString()===d1.toDateString()))return;
if(now-j.at>=3600000){
var bv=L.getItem("vx-bview")||"";if(bv==="ceh"||bv==="board"||bv==="deals")return;
var bk=null;try{bk=JSON.parse(L.getItem("w24-bk")||"null")}catch(e){}
if(bk&&bk.cur&&now-(+bk.at||0)<=3600000&&(bk.who||"")===who){var c=bk.cur;
if(!(c.view==="shop"&&c.shop&&c.shop.mode==="board"&&(c.shop.bv||c.shop.bview||"home")==="home"&&!((+c.y||0)>2)))return;}}
var m=document.querySelector('meta[name="viewport"]'),w=document.createElement("div"),st=document.createElement("style");
if(!w.attachShadow)return;
if(j.vp&&m&&m.getAttribute("content")!==j.vp)m.setAttribute("content",j.vp);
st.textContent='html.w24snap #w24sp{display:none!important}html.w24snap body{min-height:100vh}#w24snap{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483600;overflow:hidden;background:'+(j.bg||"#0b0b0b")+';contain:strict;will-change:opacity;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#w24snap.out{opacity:0;transition:opacity .14s ease;pointer-events:none}';
(document.head||de).appendChild(st);
w.id="w24snap";w.setAttribute("aria-hidden","true");
var R=w.attachShadow({mode:"open"});
R.innerHTML='<style>w24-h,w24-b{display:block}w24-h{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden}w24-b{min-height:100%}*{animation:none!important;transition:none!important;caret-color:transparent}</style><style>'+(j.css||"")+'</style>'+j.h;
var EV=["click","touchstart","touchend","mousedown","mouseup","pointerdown","pointerup","contextmenu","dblclick"],O={capture:true,passive:false};
var stop=function(e){if(!w.parentNode||/\bout\b/.test(w.className))return;var p=e.composedPath?e.composedPath():[e.target];if(p.indexOf(w)<0&&e.target!==w)return;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()};
var off=function(){EV.forEach(function(t){window.removeEventListener(t,stop,O)});window.removeEventListener("error",bad,true);clearTimeout(T)};
var gone=function(fast){off();if(!w.parentNode)return;w.className+=" out";setTimeout(function(){try{w.parentNode&&w.parentNode.removeChild(w)}catch(e){}de.className=de.className.replace(/\s*\bw24snap\b/g,"")},fast?0:160)};
var pg=location.href.split("#")[0].split("?")[0].replace(/[^\/]*$/,"");
var bad=function(e){if(!e||e.target&&e.target!==window&&e.target.nodeType===1)return;
if(/ResizeObserver loop/i.test(String(e.message||"")))return;
if(!pg||String(e.filename||"").indexOf(pg)!==0)return;
gone(0)};
EV.forEach(function(t){window.addEventListener(t,stop,O)});
window.addEventListener("error",bad,true);
var T=setTimeout(function(){gone()},6000);
de.appendChild(w);de.className+=" w24snap";
window.__w24Snap={t:now,at:j.at,k:j.k,s:j.s||"",b:j.b,el:w,st:0,off:off,gone:gone};
}catch(e){}})();