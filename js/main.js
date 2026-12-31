/* Routing, event wiring and the live POS feed. */
let VIEW='store';
const cartSheet=Sheet($('#drawer'),{axis:'x',scrim:$('#ov')});
const odSheet=Sheet($('#odet'),{axis:'x',scrim:$('#ov2'),onClosed:()=>{ODET=null;CONFIRM='';drawerBack()}});
const cdSheet=Sheet($('#cdet'),{axis:'x',scrim:$('#ov2'),onClosed:()=>{CDET=null;drawerBack()}});
/* while an order or customer is open the page behind is out of reach, and focus goes back to where it was */
let drawerFrom=null;
function drawerIn(el,id){if(!odSheet.open&&!cdSheet.open)drawerFrom={act:el.dataset.act,id:el.dataset.id};$('#v-admin').inert=true;setTimeout(()=>{const x=$(id+' .x');if(x)x.focus({preventScroll:true})},30)}
function drawerBack(){if(odSheet.open||cdSheet.open)return;$('#v-admin').inert=false;const b=drawerFrom&&($$('#amain button,#amain .omain').find(b=>b.dataset.id===drawerFrom.id&&b.offsetParent)||$('#af'));drawerFrom=null;if(b&&VIEW==='admin')b.focus({preventScroll:true})}
asheet=Sheet($('#asheet'),{axis:'y',grab:'.sh',onClosed:()=>{ASH=null;ACO=null;renderApp();sheetFocus()}});

A.openCart=()=>{if(VIEW==='app'){openSheet({t:'cart'});return}$('#toast').hidden=true;cartSheet.show();renderCart();setTimeout(()=>$('#closeCart').focus({preventScroll:true}),30)};
A.closeCart=()=>cartSheet.hide();
A.closeModal=()=>closeModal();
let menuFrom=null;
function setMenu(open,from){
  $('#menu').classList.toggle('open',open);
  if(open){menuFrom=from;setFind(false)}
  $$('[aria-controls=menu]').forEach(b=>b.setAttribute('aria-expanded',open&&b===from));
  if(open)$('#menu button').focus({preventScroll:true});
}
A.menu=el=>setMenu(!$('#menu').classList.contains('open')||menuFrom!==el,el);
function setFind(open){
  $('#find').hidden=!open;$('#findBtn').setAttribute('aria-expanded',open);
  if(open){setMenu(false);searchSugg();$('#q').focus()}else $('#sugg').hidden=true;
}
A.find=()=>setFind($('#find').hidden);
A.clearQ=()=>{F.q='';$('#q').value=''};
A.fmode=el=>{S.fmode=el.dataset.m;if(CO)CO.method=S.fmode;save();refresh()};

function refresh(){
  if(VIEW==='store')renderPage();else if(VIEW==='app')renderApp();else renderAdmin();
  renderHeader();
}
function keepFocus(id,fn){const el=document.getElementById(id),pos=el&&el.selectionStart;fn();const n=document.getElementById(id);if(n){n.focus({preventScroll:true});try{n.setSelectionRange(pos,pos)}catch(e){}}}

/* ---------- routing ---------- */
let lastPage='';
function route(){
  const h=(location.hash.slice(1)||'home');
  const prevView=VIEW;
  if(h==='app')VIEW='app';else if(h.startsWith('admin'))VIEW='admin';else VIEW='store';
  document.body.dataset.view=VIEW;setMenu(false);setFind(false);setF(false);
  $$('.view').forEach(v=>v.hidden=v.id!=='v-'+VIEW);
  $$('.views a').forEach(a=>a.classList.toggle('on',a.dataset.v===VIEW));
  $('#chrome').hidden=VIEW!=='store';$('#fmodeBar').hidden=VIEW==='admin';$('#utilTxt').hidden=VIEW!=='store';
  if(VIEW!=='store'&&cartSheet.open)cartSheet.hide();
  if(VIEW!=='admin'){if(odSheet.open)odSheet.hide();if(cdSheet.open)cdSheet.hide()}
  if(VIEW==='store'){
    if(h.startsWith('shop')&&h!==lastPage){setShopFromRoute(h);if(h!=='shop'){F.q='';$('#q').value=''}}
    if(h.startsWith('p-')&&h!==lastPage)PQ=1;
    PAGE=['home','checkout','account','weekly-ad'].includes(h)||INFO[h]||/^(shop|p-\d+|order-\d+)/.test(h)?h:'home';
    renderPage();
  }else if(VIEW==='app')renderApp();
  else{const sec=h==='admin'?'dashboard':h.slice(6);AD=SECS.find(s=>s[0]===sec)?sec:'dashboard';CONFIRM='';closeFind();if(odSheet.open)odSheet.hide();if(cdSheet.open)cdSheet.hide();renderAdmin()}
  if(h!==lastPage||prevView!==VIEW)window.scrollTo(0,0);
  if(lastPage&&h!==lastPage&&VIEW==='store')focusTop();
  lastPage=h;$('#sugg').hidden=true;
  setGate();
}
/* a new page starts at its heading, for keyboards and screen readers */
function focusTop(){const t=$$('.view h1').find(e=>e.offsetParent);if(t){t.tabIndex=-1;t.focus({preventScroll:true})}}
/* the doors at the entrance. Asked once per visit. */
let aged=false;try{aged=!!sessionStorage.age}catch(_){}
function setGate(){
  const on=VIEW!=='admin'&&!aged,was=!document.documentElement.classList.contains('in');
  document.documentElement.classList.toggle('in',!on);
  $$('body>*:not(#gate,#toast,script)').forEach(e=>e.inert=on);
  if(on&&(!was||!$('#gate').contains(document.activeElement)))$('#gate').focus({preventScroll:true});
}
A.ageYes=()=>{
  aged=true;try{sessionStorage.age=1}catch(_){}
  const g=$('#gate'),d=$('.deal');g.classList.add('open');setGate();setTimeout(()=>g.classList.remove('open'),950);if(d)d.classList.add('first');
};
A.ageNo=()=>{$('#ageErr').textContent='Sorry, you need to be 21 or older to shop with us. Come back soon!'};

/* ---------- events ---------- */
document.addEventListener('focusout',e=>{const t=e.relatedTarget;if(!t)return;if(e.target.closest('.fgrp')&&!t.closest('.fgrp'))setPan();if(e.target.closest('#filters')&&!t.closest('#filters'))setF(false)});
/* a bottle photo that fails to load becomes the drawn bottle */
document.addEventListener('error',e=>{
  const t=e.target,m=t.tagName==='IMG'&&t.src.match(/assets\/bottles\/(\d+)\.webp/),p=m&&prod(+m[1]);if(!p)return;
  if(t.closest('.refl'))t.remove();else t.outerHTML=bottle(p,300);
},true);
$('#menu').addEventListener('focusout',e=>{if(e.relatedTarget&&!e.relatedTarget.closest('#menu,[data-act=menu]'))setMenu(false)});
$('#find').addEventListener('focusout',e=>{if(e.relatedTarget&&!e.relatedTarget.closest('#find,[data-act=find]'))setFind(false)});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');
  if(!e.target.closest('.search,[data-act=find]'))setFind(false);
  if(!e.target.closest('#menu,[data-act=menu]')||e.target.closest('#menu a'))setMenu(false);
  if(e.target.closest('a[href="#shop"]')){A.clearQ();if(location.hash==='#shop'){setShopFromRoute('shop');renderPage()}}
  if(!e.target.closest('.fgrp'))setPan();
  if(!e.target.closest('#afind'))closeFind();
  if(!e.target.closest('#filters,[data-act=openF]'))setF(false);
  if(e.target===$('#ov'))return A.closeCart();
  if(e.target===$('#ov2')){if(odSheet.open)odSheet.hide();if(cdSheet.open)cdSheet.hide();return}
  if(e.target===$('#modal')&&!$('#mbox [data-locked]'))return closeModal();
  if(!el)return;
  const f=A[el.dataset.act];if(!f)return;
  if(el.tagName==='A'&&el.getAttribute('href')==='#')e.preventDefault();
  if(el.tagName==='TR'&&e.target.closest('button,input,a')&&e.target.closest('[data-act]')!==el)return;
  f(el,e);
});
document.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target;
  if(f.id==='fIn'||f.id==='fUp')authSubmit(f);else if(f.id==='fFind')findOrder(f);else if(f.id==='fMe')saveMe(f);else adminSubmit(f);
});
document.addEventListener('input',e=>{
  const t=e.target,id=t.id;
  /* a message goes away as soon as its field is being fixed */
  if(t.hasAttribute('aria-invalid')){t.removeAttribute('aria-invalid');t.removeAttribute('aria-describedby');const m=$('#'+id+'E');if(m)m.remove();CO.err={}}
  if(id==='q'){searchSugg();return}
  if(id==='aq'){AQ=t.value;$('#agrid').innerHTML=appGrid();return}
  if(id==='af'){renderFind();return}
  if(id==='cNum'){const d=t.value.replace(/\D/g,'').slice(0,16);t.value=d.replace(/(.{4})/g,'$1 ').trim();CO.card=t.value;return}
  if(id==='cExp'){let d=t.value.replace(/\D/g,'').slice(0,4);t.value=d.length>2?d.slice(0,2)+' / '+d.slice(2):d;CO.exp=t.value;return}
  if(id==='coZip'){t.value=t.value.replace(/\D/g,'').slice(0,5);if(t.value.length===5||t.value.length===4){readCO();keepFocus('coZip',renderPage)}return}
  if(t.dataset.ed!==undefined||t.dataset.edtag!==undefined){readEditor();$('#edPv').innerHTML=bottle(EDIT,280)}
});
document.addEventListener('change',e=>{
  const t=e.target,id=t.id,d=t.dataset;
  if(d.f){
    if(d.f==='cat'){F.cats=t.checked?[...new Set([...F.cats,t.value])]:F.cats.filter(c=>c!==t.value)}
    else if(d.f==='price')F.price=t.value;else if(d.f==='sort')F.sort=t.value;else F[d.f]=t.checked;
    renderGrid();return;
  }
  if(id==='coPts'){readCO();CO.usePts=t.checked;renderPage();return}
  if(id==='coCurb'){CO.curbside=t.checked;return}
  if(id==='coState'){readCO();renderPage();return}
  if(id==='aCurb'){ACO.curb=t.checked;return}
  if(id==='aPts'){ACO.usePts=t.checked;renderSheet();return}
  if(id==='icat'){ICAT=t.value;renderAdmin();return}
  if(d.inv){const p=prod(d.id),k=d.inv;const v=k==='price'?Math.max(0,r2(+t.value||0)):Math.max(0,Math.round(+t.value||0));if(k==='stock'&&v!==p.stock)S.feed.unshift({t:now(),txt:'Stock count: '+p.brand+' '+p.name+' set to '+v});const was=p[k];p[k]=v;save();if(v!==was)toast(p.brand+' '+p.name+': '+stockTxt(p),()=>p[k]=was);refresh();return}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!$('#modal').hidden&&!$('#mbox [data-locked]'))return closeModal();
    if(cartSheet.open)return cartSheet.hide();if(odSheet.open)return odSheet.hide();if(cdSheet.open)return cdSheet.hide();if(ASH)return closeSheet();
    const pan=$('.fsum[aria-expanded=true]');if(pan){setPan();pan.focus()}setF(false);
    if($('#menu').classList.contains('open')){setMenu(false);menuFrom.focus()}
    if(!$('#find').hidden){setFind(false);$('#findBtn').focus()}
  }
  if(e.key==='Enter'&&e.target.matches('.co .f input')){e.preventDefault();A.coNext()}
  if(e.target.closest('#afind')){
    const l=[e.target.id==='af'?e.target:$('#af'),...$$('#afr:not([hidden]) button')],i=l.indexOf(e.target);
    if(e.key==='Escape'&&!$('#afr').hidden){closeFind();$('#af').focus()}
    else if(e.key==='Enter'&&i===0&&l[1]){e.preventDefault();l[1].click()}
    else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&l.length>1){e.preventDefault();l[(i+(e.key==='ArrowDown'?1:l.length-1))%l.length].focus()}
  }
  if(e.key==='Enter'&&e.target.id==='q'){e.preventDefault();A.searchAll()}
});
/* while a pop-up is open the page behind it is out of reach, and focus returns to where it was */
let modalFrom=null;
new MutationObserver(()=>{
  const m=$('#modal'),on=!m.hidden,h=$('#mbox h2');
  if(on&&!m.dataset.on)modalFrom=document.activeElement;
  $$('body>*:not(#modal,#toast,script)').forEach(e=>e.inert=on);
  if(on&&h){h.id='mTitle';$('#mbox').setAttribute('aria-labelledby','mTitle')}
  if(!on&&m.dataset.on&&modalFrom&&modalFrom.isConnected)modalFrom.focus({preventScroll:true});
  on?m.dataset.on=1:delete m.dataset.on;
}).observe($('#modal'),{attributes:true,attributeFilter:['hidden']});
window.addEventListener('hashchange',route);
window.addEventListener('storage',e=>{if(e.key!==KEY)return;try{const n=JSON.parse(e.newValue);if(n&&n.v===3){S=n;refresh()}}catch(_){}});

/* ---------- live POS feed: an in-store sale every ~20 s ---------- */
function liveTick(){
  const ps=S.products.filter(p=>p.stock>2);if(ps.length){const p=ps[Math.floor(Math.random()*ps.length)];p.stock--;S.feed.unshift({t:now(),txt:'In-store sale: 1 × '+p.brand+' '+p.name});S.feed=S.feed.slice(0,40)}
  S.synced=now();save();
  const a=document.activeElement,typing=a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName);
  if(!typing&&$('#modal').hidden){
    if(VIEW==='store'){if(PAGE.startsWith('shop')){if(!$('#pgrid :focus-visible'))renderGrid()}else if(PAGE!=='checkout')renderPage();renderHeader()}
    else if(VIEW==='app'){if(!ASH||ASH.t!=='co')renderApp()}
    else if(!['settings','rewards','deals'].includes(AD))renderAdmin();
  }
}
setInterval(liveTick,20000);
setInterval(()=>{const s=ago(S.synced);$$('[data-sync]').forEach(e=>e.textContent=s);const d=new Date();$('#sbTime').textContent=d.getHours()%12||12;$('#sbTime').textContent+=':'+pad(d.getMinutes())},1000);

route();
