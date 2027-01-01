/* Smooth wheel scrolling (Lenis) on browsing pages, and scroll positions for Back, Forward and reload. */
const FINE=matchMedia('(hover:hover) and (pointer:fine)'),ROOT=document.documentElement;
let lenis=null,spos={},skey,shash;
try{spos=JSON.parse(sessionStorage.getItem('scroll'))||{}}catch(e){}

function lockScroll(){
  const lock=!!lenis&&!($('#modal').hidden&&$('#drawer').hidden);
  if(lenis)lock?lenis.stop():lenis.start();
  // Lenis lets native scrolling through inside pop-ups, and that chains to the page, so the page is locked too.
  ROOT.style.overflowY=lock?'hidden':'';
}
function setLenis(){
  if(lenis)lenis.destroy();
  lenis=null;
  if(typeof Lenis!=='undefined'&&VIEW==='store'&&/^(home|weekly-ad|p-\d+)$/.test(PAGE)&&FINE.matches&&!RM.matches)
    try{lenis=new Lenis({lerp:.13,autoRaf:true,prevent:n=>n.matches('.db,.filters,.mbox,.abody,.sb')})}catch(e){}
  lockScroll();
}

/* A history entry we have seen carries its key in history.state; a new visit has none. */
const keep=()=>{spos[skey]=window.scrollY};
function arrive(){
  skey=history.state&&history.state.k;shash=location.hash;
  if(!skey)history.replaceState({k:skey=Date.now()},'');
  window.scrollTo(0,spos[skey]||0);
  setLenis(); // a fresh instance starts from the restored position, with no glide left from the old page
}
history.scrollRestoration='manual';
ROOT.style.scrollbarGutter='stable'; // locking hides the scrollbar; its space stays, on every page, so nothing shifts
// Runs after route() in main.js. skey and the page stay the old ones until then, so keep() files the old position correctly.
window.addEventListener('hashchange',arrive);
window.addEventListener('scroll',keep,{passive:true});
// Clicking a link to the current page wipes history.state without a hashchange.
window.addEventListener('popstate',()=>{keep();if(!history.state&&location.hash===shash)history.replaceState({k:skey},'')});
window.addEventListener('pagehide',()=>{try{sessionStorage.setItem('scroll',JSON.stringify(spos))}catch(e){}});
// Drop a running glide so it does not fight the keys, Tab focus or find-in-page.
window.addEventListener('keydown',()=>{if(lenis&&!lenis.isStopped)lenis.reset()});
[FINE,RM].forEach(m=>m.addEventListener('change',setLenis));
const lockObs=new MutationObserver(lockScroll);
['#modal','#drawer'].forEach(s=>lockObs.observe($(s),{attributes:true,attributeFilter:['hidden']}));
arrive();
