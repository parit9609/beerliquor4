/* Customer website: home, shop, product, cart, checkout, order tracking, account. */
const F={cats:[],price:'',inStock:false,deal:false,bonus:false,q:'',sort:'feat'};
let PAGE='home';

/* ---------- header ---------- */
function renderHeader(){
  const c=me();
  $('#cartN').textContent=cartCount()||'';
  $$('.acctLbl').forEach(e=>e.textContent=c?c.name.split(' ')[0]:'Sign in');
  $('#ptsChip').textContent=c?c.points.toLocaleString()+' pts':'Rewards';
  $$('[data-act=fmode]').forEach(b=>b.classList.toggle('on',b.dataset.m===S.fmode));
  const ST=S.settings,f=S.fmode;
  $('#hrsTxt').textContent='Open today '+hoursTxt();
  $$('.catnav a').forEach(a=>a.setAttribute('aria-current',VIEW==='store'&&a.getAttribute('href')==='#'+PAGE?'page':'false'));
  $('#utilTxt').innerHTML=f==='pickup'?`Pickup at <b>${esc(ST.name)}</b>, ${esc(ST.address.split(',')[0])} · ${isOpen()?'Open now':'Closed now'}, ${hoursTxt()}`:f==='delivery'?`Delivery ${S.zip?'to <b>'+esc(S.zip)+'</b>':'in <b>about 1 hour</b>'} · free over ${money(ST.delivery.free)}`:`Shipping to <b>${ST.shipping.states.join(', ')}</b> · adult signature required`;
}

/* ---------- carved shelf ---------- */
/* One product in a bay. The picture behind each row is drawn in css/style.css. */
function bay(p,app){
  const d=dealFor(p),u=unit(p),q=inCart(p.id),n=esc(p.brand+' '+p.name),to=app?`href="#app" data-act="aProd" data-id="${p.id}"`:`href="#p-${p.id}"`,pts=app&&S.loyalty.bonus[p.id];
  return `<li class="bay${p.stock<=0?' gone':''}${p.shape==='can'?' can':''}"><a class="niche" ${to} tabindex="-1" aria-hidden="true">${shelfBottle(p)}</a>
  <h3><a ${to}>${esc(p.brand)}</a></h3><b class="plaque${d?' sale':''}">${money(u)}</b><p>${esc(p.name)}</p><p>${esc(p.size)}</p>
  ${d?`<p class="hot">Usually ${money(p.price)}</p>`:''}${p.stock<=0?'':p.stock<=p.low?`<p class="hot">${stockTxt(p)}</p>`:'<p>In stock</p>'}${pts?`<p class="ink">+${pts} bonus pts</p>`:''}
  <div class="bact">${p.stock<=0?'<button class="btn ghost" disabled>Sold out</button>':q?`<div class="qtyc"><button data-act="dec" data-id="${p.id}" aria-label="One less">−</button><b>${q}</b><button data-act="inc" data-id="${p.id}" aria-label="One more">+</button></div>`:`<button class="btn ghost" data-act="add" data-id="${p.id}" aria-label="Add ${n}">Add</button>`}</div></li>`;
}
function shelf(title,sub,href,list){
  return `<section class="shelfsec"><div class="shead"><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}<a href="${href}">See all</a></div><ul class="shelf">${list.map(p=>bay(p)).join('')}</ul></section>`;
}

/* ---------- home ---------- */
/* i18n.js loads last, so read the language from the page, not from PREF. */
const LOC=()=>document.documentElement.lang==='es'?'es-US':'en-US';
/* The dark wood wall: one bottle in a lit niche. Offer = featured deal, else any deal, else a plain pick. */
const firstLine=t=>(t.match(/^.*?[.!](?= |$)/)||[t])[0];
const buyBtn=(p,cls,label)=>inCart(p.id)?`<div class="qtyc"><button data-act="dec" data-id="${p.id}" aria-label="One less">−</button><b>${inCart(p.id)}</b><button data-act="inc" data-id="${p.id}" aria-label="One more">+</button></div>`:`<button class="btn ${cls}" data-act="add" data-id="${p.id}" aria-label="Add ${esc(p.brand+' '+p.name)}">${label}</button>`;
function dealWall(){
  const ps=shown().filter(p=>p.stock>0),on=ps.filter(dealFor),p=on.find(p=>dealFor(p).banner)||on[0]||ps[0];
  if(!p)return'';
  const d=dealFor(p),all=d&&d.target.startsWith('cat:');
  const till=d&&(d.end<=addDays(today(),7)?'this week':'until '+new Date(d.end+'T12:00').toLocaleDateString(LOC(),{month:'long',day:'numeric'}));
  /* the gleam plays once as the page opens, not on every 20-second refresh */
  const cut=!p.img&&shelfBottle(p).match(/src="([^"]+)"/);
  return `<section class="deal${performance.now()<2500?' first':''}"><div class="alcove"><a class="niche" href="#p-${p.id}" tabindex="-1" aria-hidden="true">${shelfBottle(p)}${cut?`<span class="gleam" style="--b:url(${new URL(cut[1],document.baseURI)})"></span>`:''}</a></div>
  <div class="dtext"><h1><span>${d?"Today's deal:":"Today's pick:"}</span> <a href="#p-${p.id}">${esc(p.brand)}</a></h1>
    <p class="dprice"><b>${money(unit(p))}</b>${d?` <span>Usually ${money(p.price)}</span>`:''}</p>
    <p class="dsay"><span>${esc(firstLine(p.desc))}</span>${all?` <span class="dall">${esc(`All ${p.cat.toLowerCase()} is ${dealTxt(d)} ${till}.`)}</span>`:''}</p>
    ${buyBtn(p,'gold','Add to cart')}</div></section>`;
}
/* Five for a home shelf: the chosen ids first, then others that fit, so a sold-out or hidden bottle leaves no gap. */
const five=(ids,fits)=>[...new Set([...ids.map(prod),...shown()])].filter(p=>p&&p.visible!==false&&p.stock>0&&fits(p)).slice(0,5);
function homePage(){
  const ps=shown(),top=five([8,10,16,26,28],p=>p.price>=29),low=five([6,1,5,24,7],p=>unit(p)<20);
  const mood=[['Wine',6],['Whiskey',12],['Vodka',16],['Tequila',18],['Rum',22],['Gin',26],['Liqueur',29],['Beer',30]].map(([c,id])=>[c,ps.find(p=>p.id===id)||ps.find(p=>p.cat===c)]).filter(m=>m[1]);
  const live=S.deals.filter(d=>dealStatus(d)==='Live'&&ps.some(p=>dealFor(p)===d)),day=t=>new Date(t+'T12:00').toLocaleDateString(LOC(),{month:'short',day:'numeric'});
  return `${dealWall()}
  ${top.length?shelf('The top shelf','Special bottles, for gifts and good nights','#shop-spirits',top):''}
  <section class="mood"><h2>What are you in the mood for?</h2><div class="moods">${mood.map(([c,p])=>`<a href="#shop-${c.toLowerCase()}"><b>${c}</b><span class="peek" aria-hidden="true">${shelfBottle(p)}</span></a>`).join('')}</div></section>
  ${low.length?shelf('Under $20','Good bottles, small prices','#shop-under-20',low):''}
  ${live.length?`<section class="adline"><div class="shead"><h2>This week's ad</h2><a href="#weekly-ad">See the weekly ad</a></div><ul>${live.map(d=>`<li><b>${dealTxt(d)}</b><span>${esc(targetName(d.target))}</span><span>Ends ${day(d.end)}</span></li>`).join('')}</ul></section>`:''}`;
}

/* ---------- shop ---------- */
function setShopFromRoute(r){
  const k=r.replace('shop','').replace(/^-/,'');
  Object.assign(F,{cats:[],price:'',inStock:false,deal:false,bonus:false,staff:false,fresh:false});
  if(!k)return;
  const c=cats().find(x=>x.toLowerCase()===k);
  if(c)F.cats=[c];
  else if(k==='wine')F.cats=GROUPS.Wine;else if(k==='spirits')F.cats=GROUPS.Spirits;else if(k==='beer-seltzer')F.cats=GROUPS['Beer & Seltzer'];
  else if(k==='deals')F.deal=true;else if(k==='bonus')F.bonus=true;
  else if(k==='staff')F.staff=true;else if(k==='under-20')F.price='a';else if(k==='new')F.fresh=true;
}
/* Search: every word typed must start a word on the bottle. Only when nothing fits are near spellings tried. */
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').toLowerCase().replace(/whisky/g,'whiskey').split(/[^a-z0-9]+/).filter(Boolean);
function typos(a,b){
  let r=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(r[j]+1,n[j-1]+1,r[j-1]+(a[i-1]!==b[j-1]));r=n}
  return r[b.length];
}
function search(q,from=shown()){
  const ts=plain(q),all=from.map(p=>({p,name:plain(p.brand+' '+p.name+' '+p.cat+' '+(LOC()==='es-US'&&tr(p.cat)||'')),more:plain(p.origin+' '+p.notes.join(' '))}));
  if(!ts.length)return{list:[]};
  const near=(t,w)=>t.length>3&&w.length>2&&Math.min(typos(t,w),typos(t,w.slice(0,t.length)))<=(t.length>5?2:1);
  const run=hit=>all.map(x=>({p:x.p,ok:ts.every(t=>x.name.some(w=>hit(t,w))||x.more.some(w=>hit(t,w))),n:ts.filter(t=>x.name.some(w=>hit(t,w))).length,far:hit===near?ts.reduce((s,t)=>s+Math.min(...x.name.map(w=>typos(t,w))),0):0})).filter(x=>x.ok).sort((a,b)=>b.n-a.n||a.far-b.far).map(x=>x.p);
  const exact=run((t,w)=>w.startsWith(t));
  return exact.length?{list:exact}:{list:run(near),guess:true};
}
function filtered(){
  const ps=(F.q.trim()?search(F.q).list:shown()).filter(p=>(!F.cats.length||F.cats.includes(p.cat))
    &&(!F.inStock||p.stock>0)&&(!F.deal||dealFor(p))&&(!F.bonus||S.loyalty.bonus[p.id])&&(!F.staff||p.tags.includes('staff'))&&(!F.fresh||p.tags.includes('new')||p.tags.includes('local'))
    &&(()=>{const u=unit(p);return!F.price||(F.price==='a'&&u<20)||(F.price==='b'&&u>=20&&u<40)||(F.price==='c'&&u>=40&&u<60)||(F.price==='d'&&u>=60)})());
  const s=F.sort;
  if(s==='lo')ps.sort((a,b)=>unit(a)-unit(b));else if(s==='hi')ps.sort((a,b)=>unit(b)-unit(a));else if(s==='az')ps.sort((a,b)=>(a.brand+a.name).localeCompare(b.brand+b.name));else if(s==='deal')ps.sort((a,b)=>(dealFor(b)?1:0)-(dealFor(a)?1:0));
  ps.sort((a,b)=>(a.stock<=0)-(b.stock<=0));
  return ps;
}
const shopTitle=()=>F.q.trim()?`Results for “${F.q.trim()}”`:F.staff?'Staff picks':F.fresh?'New and local':F.cats.length===1?F.cats[0]:F.cats.length?(F.cats.length===GROUPS.Spirits.length&&F.cats.every(c=>GROUPS.Spirits.includes(c))?'Spirits':F.cats.join()===GROUPS['Beer & Seltzer'].join()?'Beer and seltzer':F.cats.join(', ')):F.deal?"This week's deals":F.bonus?'Bonus points items':F.price==='a'?'Under $20':'All products';
const fcount={type:()=>F.cats.length,price:()=>F.price?1:0,only:()=>F.inStock+F.deal+F.bonus};
function shopPage(){
  const chk=(f,on,t,v='')=>`<label class="chk"><input type="checkbox" data-f="${f}" value="${v}" ${on?'checked':''}>${t}</label>`;
  const grp=(k,t,body)=>`<div class="fgrp"><button class="fsum" data-act="fpan" aria-expanded="false" aria-controls="fp-${k}"><span>${t}</span><span data-cnt="${k}"></span><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg></button><div class="fpan" id="fp-${k}" role="group" aria-label="${t}"><h3>${t}</h3>${body}</div></div>`;
  return `<section class="shopsec"><div class="crumb"><a href="#home">Home</a> / <a href="#shop">Shop</a></div>
  <div class="shead"><h1 id="stitle" tabindex="-1"></h1><p id="rcount" role="status"></p></div>
  <div class="fbar"><button class="btn ghost fbtn" id="fopen" data-act="openF" aria-expanded="false" aria-controls="filters"><span>Filters</span><span data-cnt="all"></span></button>
    <div class="filters" id="filters" role="group" aria-label="Filters"><div class="fhead"><h2>Filters</h2><button class="x" data-act="closeF" aria-label="Close filters">×</button></div>
    ${grp('type','Type',`<div class="fcols">${Object.values(GROUPS).map(cs=>`<div>${cs.map(c=>chk('cat',F.cats.includes(c),`<span>${c}</span> <span class="muted">${shown().filter(p=>p.cat===c).length}</span>`,c)).join('')}</div>`).join('')}</div>`)}
    ${grp('price','Price',[['','Any price'],['a','Under $20'],['b','$20 to $40'],['c','$40 to $60'],['d','$60 and up']].map(([k,t])=>`<label class="chk"><input type="radio" name="pr" data-f="price" value="${k}" ${F.price===k?'checked':''}>${t}</label>`).join(''))}
    ${grp('only','Show only',chk('inStock',F.inStock,'In stock now')+chk('deal',F.deal,'On deal')+chk('bonus',F.bonus,'Bonus points'))}
    <div class="fend"><button class="link" id="fclear" data-act="clearF">Clear filters</button><button class="btn gold fbtn" data-act="closeF">Show results</button></div></div>
    <select data-f="sort" aria-label="Sort by">${[['feat','Featured'],['deal','Deals first'],['lo','Price: low to high'],['hi','Price: high to low'],['az','Name: A to Z']].map(([k,t])=>`<option value="${k}" ${F.sort===k?'selected':''}>Sort: ${t}</option>`).join('')}</select></div>
  <h2 class="vh">Bottles</h2><div id="pgrid"></div></section>`;
}
function renderGrid(){
  const g=$('#pgrid');if(!g)return;
  const ps=filtered(),q=F.q.trim(),s=q?search(q):null,none=s&&!s.list.length;
  $('.fbar').hidden=!!none;$('#stitle').textContent=shopTitle();
  $('#rcount').textContent=none?'':ps.length+(ps.length===1?' product':' products');
  let all=0;for(const k in fcount){const n=fcount[k]();all+=n;$(`[data-cnt=${k}]`).textContent=n?`(${n})`:''}
  $('[data-cnt=all]').textContent=all?`(${all})`:'';$('#fclear').hidden=!all;
  g.innerHTML=ps.length?`${s&&s.guess?`<p class="fnote">No exact match. These are the closest names.</p>`:''}<ul class="shelf">${ps.map(p=>bay(p)).join('')}</ul>`
  :`<div class="none"><p>${none?'We could not find that one. Check the spelling, or call the store and ask.':'No bottle fits all of these filters.'}</p>${none?'<button class="btn" data-act="clearF" data-all="1">See all bottles</button><a class="btn ghost" href="tel:'+S.settings.phone.replace(/[^\d+]/g,'')+'">Call the store</a>':'<button class="btn" data-act="clearF">Clear filters</button>'}</div>${none?shelf('Staff picks','','#shop-staff',shown().filter(p=>p.stock>0&&p.tags.includes('staff')).slice(0,5)):''}`;
}

/* ---------- product ---------- */
let PQ=1;
/* shortcut: one food line per kind of drink, add a field in admin if the store wants its own per bottle */
const FOOD=[[/Cabernet|Pinot|Malbec/,'Steak, burgers and aged cheese.'],[/Rosé/,'Shrimp, salads and soft cheese.'],[/Prosecco|Champagne/,'Oysters, fried chicken and salty snacks.'],[/Wine/,'Grilled fish, chicken and creamy pasta.'],[/Whiskey/,'Barbecue, smoked meats and dark chocolate.'],[/Vodka/,'Smoked salmon, olives and pickles.'],[/Tequila/,'Tacos, ceviche and grilled corn.'],[/Rum/,'Jerk chicken, grilled pineapple and coconut desserts.'],[/Gin/,'Oysters, cucumber salad and soft cheese.'],[/Liqueur/,'Ice cream, coffee and chocolate cake.'],[/Beer/,'Burgers, wings and pizza.'],[/Seltzer/,'Fish tacos, chips and salsa.']];
function productPage(id){
  const p=prod(id);if(!p)return `<div class="wrap empty"><h2>Product not found</h2><a class="btn" href="#shop">Back to shop</a></div>`;
  const d=dealFor(p),u=unit(p),c=me(),bn=S.loyalty.bonus[p.id]||0,mult=c?tierOf(c).mult:1,earn=Math.floor(u*S.loyalty.earn*mult)+bn,ST=S.settings,q=inCart(p.id);
  const rel=shown().filter(x=>x.cat===p.cat&&x.id!==p.id).concat(shown().filter(x=>groupOf(x.cat)===groupOf(p.cat)&&x.cat!==p.cat)).sort((a,b)=>(a.stock<=0)-(b.stock<=0)).slice(0,5);
  const food=FOOD.find(([re])=>re.test(p.cat==='Wine'?p.name+' Wine':p.cat));
  if(PQ>Math.max(1,p.stock-q))PQ=Math.max(1,p.stock-q);
  return `<div class="wrap"><div class="crumb"><a href="#home">Home</a> / <a href="#shop-${p.cat.toLowerCase()}">${esc(p.cat)}</a> / ${esc(p.brand)} ${esc(p.name)}</div>
  <div class="pdp"><div class="stage"><div class="alcove"><div class="niche" aria-hidden="true">${shelfBottle(p)}</div></div></div>
  <div class="pinfo"><h1>${esc(p.brand)}</h1><p class="pname">${esc(p.name)}</p><p class="muted">${esc(p.size)}</p>
    <p class="pprice"><b${d?' class="sale"':''}>${money(u)}</b>${d?` <span class="hot">Usually ${money(p.price)}</span>`:''}</p>
    ${d?`<p class="muted"><span>${esc(d.name)}</span>. <span>Deal ends ${new Date(d.end+'T12:00').toLocaleDateString(LOC(),{month:'long',day:'numeric'})}</span></p>`:''}
    <p class="pstock ${stockCls(p)}">${stockTxt(p)} at ${esc(ST.name)}</p>
    ${p.stock>0?`<div class="pbuy"><div class="qty"><button data-act="pq" data-n="-1" aria-label="Fewer">−</button><b>${PQ}</b><button data-act="pq" data-n="1" aria-label="More">+</button></div><button class="btn gold" data-act="addPQ" data-id="${p.id}">Add to cart · ${money(u*PQ)}</button></div>${q?`<p class="sm muted">${q} already in your cart · <button class="link" data-act="openCart">View cart</button></p>`:''}`:'<div class="pbuy"><button class="btn ghost" disabled>Sold out for now</button></div>'}
    <p class="sm">Earn <b>${earn*PQ} points</b>${bn?` (includes ${bn*PQ} bonus)`:''}${c?'':` · <button class="link" data-act="signInModal">sign in</button> to collect`}</p>
    <div class="ful">
      <div>${ICON.pickup}<span><b>Pickup</b>: ${p.stock>0?(isOpen()?`ready in about ${ST.pickupMins} minutes`:'ready tomorrow from '+hr(ST.open)):'unavailable'}</span></div>
      ${ST.delivery.on?`<div>${ICON.delivery}<span><b>Delivery</b>: ${p.stock>0?'today in about an hour to '+ST.delivery.zips.length+' nearby ZIP codes':'unavailable'}</span></div>`:''}
      ${ST.shipping.on?`<div>${ICON.shipping}<span><b>Shipping</b>: ships in 1 to 2 business days to ${ST.shipping.states.join(', ')}</span></div>`:''}
    </div></div></div>
  <div class="pmore"><section><h2>Taste</h2><p>${esc(p.desc)}</p><p class="notes">${p.notes.map(n=>`<span>${esc(n)}</span>`).join('')}</p></section>
    ${food?`<section><h2>Good with</h2><p>${food[1]}</p></section>`:''}
    ${p.cocktail?`<section><h2>Mix it</h2><p>${esc(p.cocktail)}</p></section>`:''}
    <section><h2>Details</h2><dl><dt>Alcohol</dt><dd>${p.abv}% ABV</dd><dt>From</dt><dd>${esc(p.origin)}</dd></dl>${p.tags.includes('staff')?'<p>Staff pick</p>':''}</section></div></div>
  ${rel.length?shelf('You might also like','','#shop-'+p.cat.toLowerCase(),rel):''}`;
}

/* ---------- cart drawer ---------- */
function renderCart(){
  renderHeader();
  if($('#drawer').hidden)return;
  const c=me(),q=quote({lines:S.cart,method:S.fmode,usePts:false,cid:c&&c.id}),ST=S.settings;
  $('#cartBody').innerHTML=q.rows.length?q.rows.map(r=>`<div class="li"><a class="th" href="#p-${r.p.id}" data-act="closeCart" tabindex="-1" aria-hidden="true">${shelfBottle(r.p)}</a><div class="tx"><span class="muted tiny">${esc(r.p.brand)}</span><br><b>${esc(r.p.name)}</b><br><span class="muted">${esc(r.p.size)}</span><div class="row" style="margin-top:8px;justify-content:space-between"><div class="qty"><button data-act="dec" data-id="${r.p.id}" aria-label="One less">−</button><b>${r.qty}</b><button data-act="inc" data-id="${r.p.id}" aria-label="One more">+</button></div><span><b>${money(r.u*r.qty)}</b>${r.u<r.p.price?`<br><s class="muted tiny">${money(r.p.price*r.qty)}</s>`:''}</span></div>${r.qty>r.p.stock?`<p class="err">${r.p.stock>0?`Only ${r.p.stock} left. Lower the amount to order.`:'Sold out. Remove it to order.'}</p>`:''}</div></div>`).join('')+`<button class="link" style="margin:14px 0" data-act="clearCart">Empty cart</button>`
  :`<div class="empty"><svg width="70" height="70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" style="margin:0 auto 10px"><path d="M10 2h4v5l2 3v12H8V10l2-3z"/></svg><h3>Your cart is empty</h3><p>Let's fix that.</p><a class="btn" href="#shop" data-act="closeCart">Start shopping</a></div>`;
  const D=ST.delivery,ship=S.fmode==='shipping',at=ship?ST.shipping.free:!D.on?0:q.sub<D.min?D.min:D.free,what=ship?'free shipping':at===D.min&&q.sub<at?'local delivery':'free delivery';
  $('#cartFoot').innerHTML=q.rows.length?`${at?`<div class="sm">${q.sub>=at?`<b style="color:var(--ok)">You've unlocked ${what}</b>`:`Add <b>${money(at-q.sub)}</b> <span>for ${what}</span>`}<div class="prog"><i style="transform:scaleX(${Math.min(1,q.sub/at)})"></i></div></div>`:''}
    <div class="sum"><div><span>Subtotal (${q.count} item${q.count>1?'s':''})</span><b>${money(q.sub)}</b></div>${q.saved?`<div class="g"><span>Deal savings</span><span>−${money(q.saved)}</span></div>`:''}<div class="muted tiny"><span>${c?`You'll earn ${q.earn} points on this order`:`Sign in to earn ${q.earn} points`}</span></div></div>
    <a class="btn gold block" href="#checkout" data-act="closeCart" style="min-height:52px">Checkout · ${money(q.sub)}</a>`:'';
}
A.openCart=()=>{$('#ov').hidden=false;$('#drawer').hidden=false;renderCart();setTimeout(()=>$('#closeCart').focus(),20)};
A.closeCart=()=>{$('#ov').hidden=true;$('#drawer').hidden=true;$('#ov').dataset.for=''};
A.clearCart=()=>{const keep=S.cart.map(l=>({...l}));S.cart=[];save();toast('Cart emptied',()=>{S.cart=keep});refresh()};
/* the page is drawn again after a change, so put keyboard focus back on the same bottle */
function redo(el){
  const box=el.closest('#drawer')?'#drawer':'#spage',had=document.activeElement===el,k=`[data-id="${el.dataset.id}"]`,act=el.dataset.act;refresh();
  if(had){const n=$(`${box} [data-act=${act}]${k}`)||$(`${box} [data-act=inc]${k}`)||$(`${box} [data-act=add]${k}`)||(box==='#drawer'&&$('#closeCart'));if(n)n.focus({preventScroll:true})}
}
A.inc=el=>{if(setQty(+el.dataset.id,inCart(+el.dataset.id)+1,!!el.closest('#drawer')))redo(el)};
A.add=el=>{const fly=flyToCart(el),n=cartCount();A.inc(el);if(cartCount()>n)fly()};
/* setQty refuses amounts above stock, so when stock fell below the cart, go straight down to what is left */
A.dec=el=>{const id=+el.dataset.id,q=Math.min(inCart(id),prod(id).stock+1);setQty(id,q-1,true);if(q===1)toast('Removed '+prod(id).brand+' '+prod(id).name,()=>setQty(id,1,true));redo(el)};
A.pq=el=>{PQ=Math.max(1,PQ+ +el.dataset.n);const p=prod(PAGE.slice(2));if(p&&PQ>p.stock-inCart(p.id))PQ=Math.max(1,p.stock-inCart(p.id));const had=document.activeElement===el;renderPage();if(had)$(`#spage [data-act=pq][data-n="${el.dataset.n}"]`).focus({preventScroll:true})};
A.addPQ=el=>{const id=+el.dataset.id,fly=flyToCart(el);if(setQty(id,inCart(id)+PQ,true)){toast(PQ+' × '+prod(id).brand+' '+prod(id).name+' added','cart');PQ=1;const had=document.activeElement===el;refresh();fly();const n=had&&$('#spage [data-act=addPQ]');if(n)n.focus({preventScroll:true})}};
A.fmode=el=>{S.fmode=el.dataset.m;if(CO)CO.method=S.fmode;save();renderHeader();renderCart();if(PAGE==='checkout')renderPage()};
function setF(open){const f=$('#filters');if(!f||f.classList.contains('open')===open)return;f.classList.toggle('open',open);$('#fopen').setAttribute('aria-expanded',open);if(open)f.querySelector('.x').focus();else if(f.contains(document.activeElement)||document.activeElement===document.body)$('#fopen').focus({preventScroll:true})}
A.openF=()=>setF(true);A.closeF=()=>setF(false);
const setPan=el=>$$('.fsum').forEach(b=>b.setAttribute('aria-expanded',b===el&&b.getAttribute('aria-expanded')!=='true'));
A.fpan=setPan;
A.clearF=el=>{
  Object.assign(F,{cats:[],price:'',inStock:false,deal:false,bonus:false,staff:false,fresh:false});if(el.dataset.all){F.q='';$('#q').value=''}
  const top=()=>$('#stitle').focus({preventScroll:true});
  if(location.hash!=='#shop'){addEventListener('hashchange',top,{once:true});location.hash='shop'}else{renderPage();top()}
};

/* ---------- checkout ---------- */
let CO=null;
function initCO(){
  const c=me();
  if(!CO)CO={step:1,method:S.fmode,slot:'',curbside:false,addr:'',zip:S.zip||'',state:S.settings.shipping.states[0]||'',tip:15,usePts:false,name:'',email:'',phone:'',dob:'',pay:'card',card:'',exp:'',cvc:'',cz:'',err:{},busy:false,who:null};
  /* fill in the member's details once, so a field they clear stays clear */
  if(CO.who!==S.session){
    CO.who=S.session;CO.pay=c&&c.card?'saved':'card';
    if(c){CO.name=CO.name||c.name;CO.email=CO.email||c.email;CO.phone=CO.phone||c.phone;CO.dob=CO.dob||c.dob||'';if(!CO.addr&&c.addr){CO.addr=c.addr.replace(/,?\s*([A-Z]{2}\s*)?\d{5}\s*$/,'');const z=c.addr.match(/\b\d{5}\b/);if(z)CO.zip=z[0]}}
  }
}
/* one field: its label, its input and, under it, what to fix */
const fMsg=(k,id)=>CO.err[k]?`<p class="err" id="${id}E">${esc(CO.err[k])}</p>`:'';
const fBad=(k,id)=>CO.err[k]?` aria-invalid="true" aria-describedby="${id}E"`:'';
const fld=(k,id,label,attrs,wide)=>`<div class="f${wide?' wide':''}"><label for="${id}">${label}</label><input id="${id}" value="${esc(CO[k])}" ${attrs}${fBad(k,id)}>${fMsg(k,id)}</div>`;
const pickBtn=(act,v,on,txt)=>`<button data-act="${act}" data-v="${esc(v)}" class="${on?'on':''}" aria-pressed="${on}">${txt}</button>`;
function checkoutPage(){
  initCO();
  const c=me(),ST=S.settings,m=CO.method;
  if(!S.cart.length)return `<div class="wrap empty" style="padding-block:80px"><h1>Your cart is empty</h1><p>Add something from the shelf first.</p><a class="btn" href="#shop">Shop now</a></div>`;
  const q=quote({lines:S.cart,method:m,usePts:CO.usePts,cid:c&&c.id,tip:CO.tip}),earn=c?q.earn:quote({lines:S.cart,method:m,usePts:false,cid:'c1',tip:0}).earn;
  const sl=slots(m);if(m!=='shipping'&&!sl.find(s=>s.id===CO.slot))CO.slot=sl[0]?sl[0].id:'';
  const go=(txt,dis)=>`<div class="cogo">${CO.step<3?`<span class="cot"><span>Total</span> <b>${money(q.total)}</b></span>`:''}<button class="btn gold" data-act="coNext" ${dis?'disabled':''}>${txt}</button></div>`;
  const box=(n,title,said,body)=>n===CO.step?`<section class="cobox"><h2 id="coH" tabindex="-1"><span class="n">${n}</span>${title}</h2>${body()}</section>`
    :`<section class="cobox ${n<CO.step?'done':'wait'}"><h2><span class="n">${n<CO.step?ICON.check:n}</span>${title}</h2>${n<CO.step?`<div class="cosay"><p>${said}</p><button class="link" data-act="coStep" data-v="${n}" aria-label="Change: ${title}">Change</button></div>`:''}</section>`;
  const how=()=>`
      <div class="seg">${[['pickup','Pickup','Free · ~'+ST.pickupMins+' min'],['delivery','Delivery',money(ST.delivery.fee)+' · free over $'+ST.delivery.free],['shipping','Shipping',money(ST.shipping.fee)+' · 1–2 days']].map(([k,t,s])=>`<button data-act="coM" data-v="${k}" class="${m===k?'on':''}" aria-pressed="${m===k}" ${(k==='delivery'&&!ST.delivery.on)||(k==='shipping'&&!ST.shipping.on)?'disabled':''}>${ICON[k]}${t}<small>${s}</small></button>`).join('')}</div>
      <div class="cosub">
      ${m==='pickup'?`<div class="cowhere">${ICON.pickup}<div><b>${esc(ST.name)}</b><br><span>${esc(ST.address)}</span><br><span>Open today ${hoursTxt()}</span></div></div>
        <div><b class="sm">Pickup time</b><div class="slots">${sl.map(s=>pickBtn('coSlot',s.id,CO.slot===s.id,esc(s.sub==='Today'?s.label:s.id==='ASAP'?'ASAP · '+s.sub.replace('Ready in ',''):s.id))).join('')}</div></div>
        ${ST.curbside?`<label class="chk"><input type="checkbox" id="coCurb" ${CO.curbside?'checked':''}>Curbside: bring it out to my car</label>`:''}`:''}
      ${m==='delivery'?`<div class="fg">${fld('addr','coAddr','Street address','autocomplete="street-address" placeholder="118 Palm Ridge Lane, Apt 4"',1)}${fld('zip','coZip','ZIP code','inputmode="numeric" maxlength="5" autocomplete="postal-code" placeholder="33463"')}<p class="zipsay">${ST.delivery.zips.includes(CO.zip)?`<b class="up">${ICON.check}<span>We deliver to ${esc(CO.zip)}</span></b>`:`<span class="muted">We deliver to ${ST.delivery.zips.join(', ')}</span>`}</p></div>
        ${q.sub<ST.delivery.min?`<p class="err" id="coMin" tabindex="-1">Delivery needs at least ${money(ST.delivery.min)} in items. Add ${money(ST.delivery.min-q.sub)} more, or choose pickup. <a href="#shop">Add bottles</a></p>`:''}
        <div><b class="sm">Delivery window</b><div class="slots">${sl.map(s=>pickBtn('coSlot',s.id,CO.slot===s.id,esc(s.sub==='Fastest'?s.label:s.id))).join('')}</div></div>
        <div><b class="sm">Driver tip</b><div class="slots">${[0,10,15,20].map(t=>pickBtn('coTip',t,CO.tip===t,t?t+'% · '+money(q.sub*t/100):'No tip')).join('')}</div></div>
        <p class="sm muted">The driver will check a valid ID for the person who signs. We can't leave alcohol at the door.</p>`:''}
      ${m==='shipping'?`<div class="fg">${fld('addr','coAddr','Shipping address','autocomplete="street-address" placeholder="Street, apartment, city"',1)}<div class="f"><label for="coState">State</label><select id="coState"${fBad('state','coState')}>${['FL','GA','AL','other'].map(s=>`<option value="${s}" ${CO.state===s?'selected':''} ${ST.shipping.states.includes(s)?'':'disabled'}>${s==='other'?'Other states':s}${ST.shipping.states.includes(s)?'':' · not available'}</option>`).join('')}</select>${fMsg('state','coState')}</div>${fld('zip','coZip','ZIP code','inputmode="numeric" maxlength="5" autocomplete="postal-code"')}</div>
        <p class="sm muted">Ships in 1 to 2 business days. An adult 21+ must sign with ID. We only ship where the law allows.</p>`:''}
      </div>${go('Continue')}`;
  const who=()=>`${c?`<p class="sm cointro">Signed in as <b>${esc(c.name)}</b> · ${tierOf(c).name} member · <button class="link" data-act="signOut">Not you?</button></p>`:`<div class="redeem cointro">${ICON.star}<span style="flex:1"><b>Sign in to earn ${earn} points</b> on this order, or continue as a guest.</span><button class="btn s" data-act="signInModal">Sign in</button></div>`}
      <div class="fg">${fld('name','coName','Full name','autocomplete="name"')}${fld('phone','coPhone','Mobile phone','type="tel" autocomplete="tel" placeholder="(561) 555-0100"')}${fld('email','coEmail','Email for receipt','type="email" autocomplete="email"')}${fld('dob','coDob','Date of birth',`type="date" autocomplete="bday" max="${today()}"`)}</div>
      <p class="sm muted">You must be 21 or older. Bring a valid photo ID that matches this name.</p>${go('Continue to payment')}`;
  const pay=()=>`<p class="demo"><b>This is a demo store.</b> <span>No payment is taken. Do not enter a real card.</span></p>
      <div class="paybtns"><button style="--plate:#000;color:#fff" data-act="quickPay" data-v="Apple Pay" ${CO.busy?'disabled':''}>Apple Pay</button><button data-act="quickPay" data-v="Google Pay" ${CO.busy?'disabled':''}>Google Pay</button></div>
      <p class="tiny muted" style="text-align:center;margin:12px 0">or pay with card</p>
      ${c&&c.card?`<label class="chk"><input type="radio" name="pay" data-act="coPay" value="saved" ${CO.pay==='saved'?'checked':''}><b>Visa ending ${esc(c.card)}</b><span class="muted sm">saved card</span></label><label class="chk"><input type="radio" name="pay" data-act="coPay" value="card" ${CO.pay==='card'?'checked':''}>Use a different card</label>`:''}
      ${CO.pay==='card'?`<div class="card-el">${fld('card','cNum','Card number','inputmode="numeric" autocomplete="off" placeholder="4242 4242 4242 4242"')}
        <div class="r3">${fld('exp','cExp','Expiry','inputmode="numeric" autocomplete="off" placeholder="MM / YY"')}${fld('cvc','cCvc','CVC','inputmode="numeric" autocomplete="off" maxlength="4" placeholder="123"')}${fld('cz','cZip','ZIP','inputmode="numeric" autocomplete="off" maxlength="5" placeholder="33463"')}</div>
        <p class="tiny muted">Test card: 4242 4242 4242 4242, any future date, any CVC and ZIP. Use 4000 0000 0000 0002 to see a decline.</p></div>`:''}
      ${CO.err.form?`<p class="err" id="coForm" tabindex="-1"><span>${esc(CO.err.form)}</span> <button class="link" data-act="openCart">Edit cart</button></p>`:''}
      ${go(CO.busy?'Processing payment…':'Place order · '+money(q.total),CO.busy)}`;
  return `<div class="wrap"><div class="crumb"><a href="#home">Home</a> / <a href="#" data-act="openCart">Cart</a> / <span>Checkout</span></div>
  <div class="co"><div><h1>Checkout</h1>
    ${box(1,'How would you like it?',`<b>${m==='pickup'?'Pickup':m==='delivery'?'Delivery':'Shipping'}</b><br>${m==='shipping'?'':`<span>${esc(CO.slot)}</span>`}${m==='pickup'?CO.curbside?'<br><span>Curbside</span>':'':`${m==='delivery'?'<br>':''}<span data-noi18n>${esc(CO.addr)}, ${esc(CO.zip)}</span>`}`,how)}
    ${box(2,'Your details',`<span data-noi18n><b>${esc(CO.name)}</b><br>${esc(CO.phone)}<br>${esc(CO.email)}</span>`,who)}
    ${box(3,'Payment','',pay)}</div>
  <aside class="cosum"><div class="cobox"><h2>Order summary <a class="link sm" href="#" data-act="openCart">Edit</a></h2>
    ${q.rows.map(r=>itemRow(r.p,r.p.brand+' '+r.p.name,r.qty,r.u*r.qty)).join('')}
    ${c?(q.maxPts||CO.usePts?`<label class="redeem"><input type="checkbox" id="coPts" ${CO.usePts?'checked':''}><span>Use <b>${q.maxPts.toLocaleString()} points</b> for <b>${money(ptsVal(q.maxPts))} off</b><br><span class="muted tiny">You have ${c.points.toLocaleString()} points</span></span></label>`:`<p class="sm muted">${c.points<S.loyalty.minRedeem?`You'll be able to redeem at ${S.loyalty.minRedeem} points. You have ${c.points}.`:`Points can cover up to ${S.loyalty.maxPct}% of an order.`}</p>`):''}
    <div class="sum"><div><span>Subtotal</span><span>${money(q.sub)}</span></div>${q.saved?`<div class="g"><span>Deal savings (included)</span><span>${money(q.saved)}</span></div>`:''}${q.pv?`<div class="g"><span>Points (${q.used.toLocaleString()})</span><span>−${money(q.pv)}</span></div>`:''}
    <div><span>${m==='pickup'?'Pickup':m==='delivery'?'Delivery':'Shipping'}</span><span>${q.fee?money(q.fee):'Free'}</span></div>${q.tip?`<div><span>Driver tip</span><span>${money(q.tip)}</span></div>`:''}<div><span>Sales tax (${ST.tax}%)</span><span>${money(q.tax)}</span></div>
    <div class="tot"><span>Total</span><span>${money(q.total)}</span></div></div>
    <p class="sm muted">${c?`You'll earn <b>${q.earn} points</b>${q.mult>1?` (${q.mult}× ${tierOf(c).name} rate)`:''} when this order is complete.`:`Members earn <b>${earn} points</b> on this order.`}</p>
  </div></aside></div></div>`;
}
const itemRow=(p,name,qty,amt)=>`<div class="li"><div class="th">${p?shelfBottle(p):''}</div><div class="tx"><b>${esc(name)}</b><br><span class="muted">Qty ${qty}${p?' · '+esc(p.size):''}</span></div><b>${money(amt)}</b></div>`;
function readCO(){
  const v=id=>{const el=$(id);return el?el.value.trim():null};
  [['#coAddr','addr'],['#coZip','zip'],['#coState','state'],['#coName','name'],['#coPhone','phone'],['#coEmail','email'],['#coDob','dob'],['#cNum','card'],['#cExp','exp'],['#cCvc','cvc'],['#cZip','cz']].forEach(([s,k])=>{const x=v(s);if(x!==null)CO[k]=x});
  const cb=$('#coCurb');if(cb)CO.curbside=cb.checked;
}
const ageOf=dob=>{const d=new Date(dob+'T00:00');if(isNaN(d))return -1;const t=new Date();let a=t.getFullYear()-d.getFullYear();if(t.getMonth()<d.getMonth()||(t.getMonth()===d.getMonth()&&t.getDate()<d.getDate()))a--;return a};
const luhn=n=>{let s=0,a=false;for(let i=n.length-1;i>=0;i--){let d=+n[i];if(a){d*=2;if(d>9)d-=9}s+=d;a=!a}return s%10===0};
/* what is wrong in one step, as {field: how to fix it} */
function checkCO(step,via){
  const ST=S.settings,m=CO.method,e={};
  if(step===1&&m!=='pickup'){
    if(CO.addr.length<6)e.addr=m==='delivery'?'Enter your street address.':'Enter your street, apartment and city.';
    if(!/^\d{5}$/.test(CO.zip))e.zip='Enter your 5-digit ZIP code.';
    else if(m==='delivery'&&!ST.delivery.zips.includes(CO.zip))e.zip='We don’t deliver to '+CO.zip+' yet. Choose pickup or shipping.';
    if(m==='shipping'&&!ST.shipping.states.includes(CO.state))e.state='We can’t ship to that state. Choose pickup.';
    if(m==='delivery'&&quote({lines:S.cart,method:m}).sub<ST.delivery.min)e.min=1;
  }
  if(step===2){
    const a=ageOf(CO.dob);
    if(!CO.name)e.name='Enter your full name, as it is on your ID.';
    if(CO.phone.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'').length!==10)e.phone='Enter a 10-digit phone number.';
    if(!/^\S+@\S+\.\S+$/.test(CO.email))e.email='Enter a full email, like name@example.com.';
    if(a<0||a>120)e.dob='Enter your date of birth.';else if(a<21)e.dob='You must be 21 or older to buy alcohol.';
  }
  if(step===3&&via==='card'&&!savedCard()){
    const n=CO.card.replace(/\D/g,''),x=CO.exp.replace(/\s/g,'').match(/^(\d{2})\/(\d{2})$/);
    if(!n)e.card='Enter a card number.';else if(n.length<15||!luhn(n))e.card='That card number doesn’t look right. Check each digit.';
    if(!x||+x[1]<1||+x[1]>12)e.exp='Enter the date as MM / YY.';else if(new Date(2000+ +x[2],+x[1])<new Date())e.exp='This card has expired. Use another card.';
    if(!/^\d{3,4}$/.test(CO.cvc))e.cvc='Enter the 3 or 4-digit code.';
    if(!/^\d{5}$/.test(CO.cz))e.cz='Enter the 5-digit ZIP for this card.';
    if(!Object.keys(e).length&&n==='4000000000000002')e.card='Your card was declined. Please try another card.';
  }
  return e;
}
/* a saved card counts only when the member really has one */
const savedCard=()=>{const c=me();return CO.pay==='saved'&&c&&c.card?c.card:''};
function showErr(e){
  CO.err=e;renderPage();
  const i=$('#spage [aria-invalid]')||$(e.min?'#coMin':'#coForm');if(!i)return;
  i.classList.add('shake');i.focus({preventScroll:true});i.scrollIntoView({block:'center',behavior:RM.matches?'auto':'smooth'});
}
function goStep(n){
  CO.step=n;CO.err={};renderPage();
  const h=$('#coH');h.focus({preventScroll:true});h.closest('.cobox').scrollIntoView({block:'start'});
}
/* draw the page again and keep the keyboard on the same button */
function again(el){const k=`#spage [data-act=${el.dataset.act}]`+(el.name?`[value="${el.value}"]`:`[data-v="${CSS.escape(el.dataset.v)}"]`);renderPage();const n=$(k);if(n)n.focus({preventScroll:true})}
A.coM=el=>{readCO();CO.method=S.fmode=el.dataset.v;CO.err={};save();again(el)};
A.coSlot=el=>{readCO();CO.slot=el.dataset.v;again(el)};
A.coTip=el=>{readCO();CO.tip=+el.dataset.v;again(el)};
A.coPay=el=>{readCO();CO.pay=el.value;CO.err={};again(el)};
A.coStep=el=>{readCO();goStep(+el.dataset.v)};
A.coNext=()=>{
  readCO();if(CO.step===3)return submitOrder('card');
  const e=checkCO(CO.step);if(Object.keys(e).length)showErr(e);else goStep(CO.step+1);
};
A.quickPay=el=>{readCO();submitOrder(el.dataset.v)};
function submitOrder(via){
  if(CO.busy)return;
  /* earlier steps are checked again: the cart, the clock or the store's rules may have changed */
  for(const s of[1,2,3]){const e=checkCO(s,via);if(Object.keys(e).length){CO.step=s;return showErr(e)}}
  const c=me(),m=CO.method,last4=savedCard()||CO.card.replace(/\D/g,'').slice(-4);
  CO.busy=true;CO.err={};renderPage();
  setTimeout(()=>{
    if(!CO||!CO.busy)return;
    if(c&&!c.dob)c.dob=CO.dob;
    const r=placeOrder({method:m,slot:m==='shipping'?'Ships in 1–2 business days':CO.slot,curbside:m==='pickup'&&CO.curbside,addr:m==='shipping'?CO.addr+', '+CO.state+' '+CO.zip:m==='delivery'?CO.addr+', '+CO.zip:'',zip:CO.zip,usePts:CO.usePts,tip:m==='delivery'?CO.tip:0,guest:{name:CO.name,email:CO.email,phone:CO.phone},channel:'web',card:via==='card'?last4:via});
    CO.busy=false;
    if(r.err)return showErr({form:r.err});
    r.order.just=true;CO=null;location.hash='order-'+r.order.id.slice(1);refresh();
  },900);
}

/* ---------- order tracking ---------- */
function orderPage(num){
  const o=S.orders.find(x=>x.id==='#'+num),ST=S.settings;
  if(!o)return `<div class="wrap empty" style="padding-block:80px"><h1>We couldn't find that order</h1><p>Check the order number, or call the store.</p><a class="btn" href="#account">Find an order</a> <a class="btn ghost" href="tel:${ST.phone.replace(/[^\d+]/g,'')}">Call the store</a></div>`;
  const off=o.status==='Cancelled',fl=FLOW[o.method],i=off?-1:fl.indexOf(o.status),c=o.cust?cust(o.cust):null,just=o.just;
  if(just){delete o.just;save()}
  const when=s=>{const h=o.history.find(x=>x.s===s);return h?clock(h.t):''};
  const blurb={'New':'We\'ve got your order. We\'ll start on it soon.','Preparing':'A team member is picking your bottles from the shelf.','Ready for pickup':o.curbside?'Park in a curbside spot and tap “I’m here”.':'Come to the pickup counter with your ID.','Out for delivery':'Your driver is on the way. Have your ID ready.','Shipped':'On its way. An adult must sign with ID.','Completed':o.method==='pickup'?'Picked up. Enjoy!':'Delivered. Enjoy!'};
  return `<div class="wrap order">
    ${just?`<div class="band"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="var(--ok)" stroke-width="2" aria-hidden="true"><circle class="draw" pathLength="1" cx="12" cy="12" r="10"/><path class="draw tick" pathLength="1" d="M7 12.5l3 3 7-7"/></svg><div><h2>Thanks${o.guest||c?', '+esc((c?c.name:o.guest.name).split(' ')[0]):''}! Your order is in.</h2><p>This is a demo. No card was charged, and no email or text was sent.</p></div></div>`:''}
    <div class="row between"><p class="muted">Order ${esc(o.id)} · placed ${clock(o.created)}</p><span class="pill">${ICON.live}Updates live</span></div>
    <h1>${off?'Order cancelled':esc(custStatus(o))}</h1><p class="now">${off?`This order was cancelled and refunded.${o.ptsUsed?` Your ${o.ptsUsed} points are back in your account.`:''}`:esc(blurb[o.status])}</p>
    ${o.method==='pickup'&&o.status==='Ready for pickup'&&o.curbside?`<button class="btn gold" data-act="here" data-id="${esc(o.id)}">I'm here</button>`:''}
    <div class="grid2">
      <section class="cobox"><h2>Status</h2>${off?'':`<div class="track">${fl.map((s,k)=>`<div class="${k<=i?'on':''} ${k===i?'cur':''}"><i>${k<=i?ICON.check:k+1}</i><span><b>${esc(custStatus(o,s))}</b>${k<=i?`<br><span class="sm muted">${when(s)}</span>`:''}</span></div>`).join('')}</div>`}
        <div class="cowhere">${ICON[o.method]}<div><b>${o.method==='pickup'?o.curbside?'Curbside pickup':'In-store pickup':o.method==='delivery'?'Delivery':'Shipping'}</b><br><span>${esc(o.slot)}</span><br><span data-noi18n>${esc(o.method==='pickup'?ST.address:o.addr)}</span></div></div>
        <p class="sm muted">Valid 21+ photo ID required at handover.</p></section>
      <section class="cobox"><h2>Items</h2>${o.items.map(it=>itemRow(prod(it.id),it.name,it.qty,it.price*it.qty)).join('')}
        <div class="sum"><div><span>Subtotal</span><span>${money(o.sub)}</span></div>${o.pv?`<div class="g"><span>Points (${o.ptsUsed})</span><span>−${money(o.pv)}</span></div>`:''}${o.fee?`<div><span>${o.method==='delivery'?'Delivery':'Shipping'}</span><span>${money(o.fee)}</span></div>`:''}${o.tip?`<div><span>Driver tip</span><span>${money(o.tip)}</span></div>`:''}<div><span>Tax</span><span>${money(o.tax)}</span></div><div class="tot"><span>Total</span><span>${money(o.total)}</span></div></div>
        <p class="sm muted">${/Pay$/.test(o.card)?'Paid with '+esc(o.card):'Paid with card ending '+esc(o.card||'4242')}</p>
        ${o.cust?`<p class="sm">${o.credited?`<b>${o.earn} points added</b> to your balance.`:off?'No points for cancelled orders.':`<b>${o.earn} points pending.</b> They're added once your order is ${o.method==='pickup'?'picked up':'delivered'}.`}</p>`:`<p class="sm">Create an account to earn points on future orders. <button class="link" data-act="signInModal" data-v="up">Join free</button></p>`}
      </section></div>
    <div class="row"><a class="btn ghost" href="#shop">Keep shopping</a>${c&&c===me()?'<a class="btn ghost" href="#account">All my orders</a>':''}</div></div>`;
}
A.here=el=>{const o=S.orders.find(x=>x.id===el.dataset.id);if(o){o.arrived=true;S.feed.unshift({t:now(),txt:'Curbside: customer arrived for '+o.id});save();toast('Thanks! We’re bringing it out now.')}};
/* shortcut: the lookup runs in the browser, move it to the server in Phase 11 */
function findOrder(f){
  const n='#'+f.elements.num.value.replace(/\D/g,''),mail=f.elements.email.value.trim().toLowerCase();
  const o=S.orders.find(x=>x.id===n&&((x.cust?(cust(x.cust)||{}).email:(x.guest||{}).email)||'').toLowerCase()===mail);
  if(o)location.hash='order-'+n.slice(1);else $('#findErr').textContent='No order matches that number and email. Check both, or call the store.';
}

/* ---------- account ---------- */
function authForms(mode){
  const up=mode==='up',tab=(v,t)=>`<button data-act="authTab" data-v="${v}" class="${up===(v==='up')?'on':''}" aria-pressed="${up===(v==='up')}">${t}</button>`;
  return `<div class="auth">
    <div class="fmode">${tab('in','Sign in')}${tab('up','Create account')}</div>
    ${up?`<form id="fUp"><label class="f">Full name<input name="name" required autocomplete="name"></label><label class="f">Email<input name="email" type="email" required autocomplete="email"></label><label class="f">Mobile phone<input name="phone" type="tel" required autocomplete="tel"></label><label class="f">Date of birth<input name="dob" type="date" required max="${today()}"></label><label class="f">Password<input name="pw" type="password" required minlength="4" autocomplete="off"></label><p class="demo"><b>This is a demo store.</b> <span>Do not use a real password.</span></p><p class="err" id="authErr" role="alert"></p><button class="btn gold block">Create account and get ${S.loyalty.welcome} points</button></form>`
    :`<form id="fIn"><label class="f">Email<input name="email" type="email" required autocomplete="email" placeholder="maria@example.com"></label><label class="f">Password<input name="pw" type="password" required autocomplete="off" placeholder="demo"></label><p class="err" id="authErr" role="alert"></p><button class="btn gold block">Sign in</button></form>
    <div class="demos"><b class="sm">Demo accounts</b> <span class="tiny muted">(password: demo)</span><div class="row">${S.customers.slice(0,4).map(c=>`<button class="chip" data-act="demoLogin" data-id="${c.id}">${esc(c.name)} · ${c.points} pts</button>`).join('')}</div></div>`}
  </div>`;
}
function accountPage(){
  const c=me();
  if(!c)return `<div class="wrap"><div class="acct"><div><h1>Your account</h1><p class="lead">Sign in to track orders, save your address and earn Store Rewards.</p><div class="loycard"><span>New members get</span><div class="big">${S.loyalty.welcome}</div><span>welcome points</span></div></div>
    <div><section class="cobox">${authForms(AUTH)}</section>
    <section class="cobox"><h2>Find an order</h2><form id="fFind" class="fg"><label class="f">Order number<input name="num" required inputmode="numeric" placeholder="1130"></label><label class="f">Email you used<input name="email" type="email" required autocomplete="email"></label><p class="err wide" id="findErr" role="alert"></p><button class="btn ghost">Find my order</button></form></section></div></div></div>`;
  const t=tierOf(c),nt=nextTier(c),pd=pending(c.id),os=S.orders.filter(o=>o.cust===c.id),hist=S.log.filter(l=>l.cust===c.id);
  return `<div class="wrap"><h1 class="hi">Hi ${esc(c.name.split(' ')[0])}</h1><div class="acct">
    <div><div class="loycard"><div class="row between"><span>Store Rewards · ${esc(t.name)}</span><span>${t.mult}× points</span></div><div class="big">${c.points.toLocaleString()}</div><span>points · worth ${money(ptsVal(c.points))}${pd?` · <b>${pd} pending</b>`:''}</span>
      ${nt?`<div class="bar"><i style="width:${Math.min(100,(c.lifetime-t.min)/(nt.min-t.min)*100)}%"></i></div><span class="sm">${(nt.min-c.lifetime).toLocaleString()} more points to ${esc(nt.name)} (${nt.mult}×)</span>`:'<p class="sm">You\'re at our top tier. Thank you!</p>'}
      ${memberCode(c)}<p class="tiny">Scan at the register to earn points in store too</p></div>
      <section class="cobox"><h2>My details <button class="link sm" data-act="editMe">Edit</button></h2><dl class="mine"><dt>Name</dt><dd data-noi18n>${esc(c.name)}</dd><dt>Email</dt><dd data-noi18n>${esc(c.email)}</dd><dt>Phone</dt><dd>${esc(c.phone)}</dd><dt>Address</dt><dd>${esc(c.addr||'No saved address')}</dd><dt>Saved card</dt><dd>${c.card?'Visa ending '+esc(c.card):'None saved'}</dd><dt>Member since</dt><dd>${new Date(c.joined).toLocaleDateString(LOC(),{month:'long',year:'numeric'})}</dd></dl><button class="btn ghost s" data-act="signOut">Sign out</button></section></div>
    <div><section class="cobox"><h2>Orders</h2>${os.length?os.slice(0,12).map(o=>{const n=o.items.reduce((a,x)=>a+x.qty,0);return `<a class="orow" href="#order-${o.id.slice(1)}"><span><b>${esc(o.id)}</b><br><span class="sm muted">${dayLbl(o.created)}</span></span><span class="sm muted">${n+(n===1?' item':' items')}</span><span class="st ${stCls(o.status)}">${esc(custStatus(o))}</span><b>${money(o.total)}</b></a>`}).join(''):'<p class="muted">No orders yet. <a href="#shop">Start shopping</a></p>'}</section>
      <section class="cobox"><h2>Points history</h2>${hist.length?hist.slice(0,12).map(l=>`<div class="prow"><span><span>${esc(l.note)}</span><br><span class="muted sm">${clock(l.t)}</span></span><b class="${l.d>0?'up':''}">${l.d>0?'+':'−'}${Math.abs(l.d)}</b></div>`).join(''):'<p class="muted">No activity yet.</p>'}</section>
    </div></div></div>`;
}
let AUTH='in';
const mHead=t=>`<div class="mhead"><h2>${t}</h2><button class="x" data-act="closeModal" aria-label="Close">×</button></div>`;
const authModal=()=>openModal(mHead(AUTH==='up'?'Join Store Rewards':'Welcome back')+authForms(AUTH));
A.authTab=el=>{AUTH=el.dataset.v;if(!$('#modal').hidden)authModal();else renderPage()};
A.signInModal=el=>{AUTH=el&&el.dataset.v==='up'?'up':'in';authModal()};
A.editMe=()=>{const c=me();openModal(mHead('My details')+`<form id="fMe" class="auth"><label class="f">Full name<input name="name" required autocomplete="name" value="${esc(c.name)}"></label><label class="f">Mobile phone<input name="phone" type="tel" required autocomplete="tel" value="${esc(c.phone)}"></label><label class="f">Street, city, state and ZIP code<input name="addr" autocomplete="off" value="${esc(c.addr)}" placeholder="118 Palm Ridge Lane, Lake Worth Beach, FL 33463"></label><p class="err" id="meErr" role="alert"></p><button class="btn gold block">Save details</button></form>`)};
function saveMe(f){
  const c=me(),v=n=>f.elements[n].value.trim(),err=t=>{$('#meErr').textContent=t};
  if(!c)return closeModal();
  if(!v('name'))return err('Enter your full name, as it is on your ID.');
  if(v('phone').replace(/\D/g,'').length<10)return err('Enter a 10-digit phone number.');
  if(v('addr')&&!/\b\d{5}$/.test(v('addr')))return err('End the address with your 5-digit ZIP code.');
  c.name=v('name');c.phone=v('phone');c.addr=v('addr');CO=null;save();closeModal();toast('Details saved');refresh();
}
A.demoLogin=el=>signIn(cust(el.dataset.id));
A.signOut=()=>{S.session=null;CO=null;save();toast('Signed out');refresh()};
function signIn(c){S.session=c.id;if(CO){CO.name='';CO.email='';CO.phone='';CO.addr='';CO.dob=''}save();closeModal();toast('Signed in as '+c.name);refresh()}
function authSubmit(f){
  const v=n=>(f.elements[n]?f.elements[n].value.trim():''),err=$('#authErr');
  if(f.id==='fIn'){const c=S.customers.find(x=>x.email.toLowerCase()===v('email').toLowerCase());if(!c||c.pw!==v('pw')){err.textContent='That email and password don’t match. Demo password is “demo”.';return}signIn(c)}
  else{if(S.customers.find(x=>x.email.toLowerCase()===v('email').toLowerCase())){err.textContent='An account with that email already exists.';return}if(v('phone').replace(/\D/g,'').length<10){err.textContent='Enter a 10-digit phone number.';return}if(ageOf(v('dob'))<21){err.textContent='You must be 21 or older to create an account.';return}
    const c={id:'c'+now(),name:v('name'),email:v('email'),phone:v('phone'),dob:v('dob'),pw:v('pw'),addr:'',points:S.loyalty.welcome,lifetime:S.loyalty.welcome,joined:now(),card:''};
    S.customers.push(c);S.log.unshift({cust:c.id,t:now(),d:c.points,note:'Welcome bonus'});S.feed.unshift({t:now(),txt:'New rewards member: '+c.name});signIn(c)}
}

/* ---------- page render ---------- */
function renderPage(){
  const el=$('#spage');let h='';
  if(PAGE==='home')h=homePage();
  else if(PAGE.startsWith('shop'))h=shopPage();
  else if(PAGE.startsWith('p-'))h=productPage(+PAGE.slice(2));
  else if(PAGE==='checkout')h=checkoutPage();
  else if(PAGE.startsWith('order-'))h=orderPage(PAGE.slice(6));
  else if(PAGE==='account')h=accountPage();
  else if(PAGE==='weekly-ad')h=weeklyAd();
  else if(INFO[PAGE])h=infoPage(PAGE);
  el.innerHTML=h;
  if(PAGE.startsWith('shop'))renderGrid();
  renderHeader();renderCart();
}
/* search drawer: this week's offers until someone types, then the bottles that match */
function searchSugg(){
  const t=$('#q').value.trim(),box=$('#sugg'),typed=t.length>1,r=typed?search(t.toLowerCase()):{list:shown().filter(p=>p.stock>0&&dealFor(p))},ps=r.list.slice(0,6);
  if(!typed&&!ps.length){box.hidden=true;return}
  box.innerHTML=ps.length?`<p class="sgh">${!typed?'On offer this week':r.guess?'Did you mean':'Bottles that match'}</p><div class="sgs">${ps.map(p=>`<button data-act="sugg" data-id="${p.id}"><span class="sga">${shelfBottle(p)}</span><b>${esc(p.brand)}</b><span class="sgn">${esc(p.name)}</span><span class="sgp">${money(unit(p))}</span>${stockCls(p)!=='ok'?`<span class="sgn">${stockTxt(p)}</span>`:''}</button>`).join('')}</div>${typed?`<button class="btn gold" data-act="searchAll">See all results</button>`:''}`
    :`<div class="nohit"><p>No matches for “${esc(t)}”</p><p>Try a kind of drink</p>${cats().map(c=>`<a href="#shop-${c.toLowerCase()}" data-act="find">${c}</a>`).join('')}</div>`;
  box.hidden=false;
}
A.sugg=el=>{setFind(false);$('#sugg').hidden=true;location.hash='p-'+el.dataset.id};
A.searchAll=()=>{setFind(false);F.q=$('#q').value.trim();$('#sugg').hidden=true;setShopFromRoute('shop');if(location.hash!=='#shop')location.hash='shop';else renderPage()};

/* ---------- deal labels + weekly ad ---------- */
function weeklyAd(){
  const t=today(),fmt=s=>new Date(s+'T12:00').toLocaleDateString(LOC(),{month:'short',day:'numeric'});
  const soon=S.deals.filter(d=>dealStatus(d)==='Scheduled'),L=S.loyalty,bon=shown().filter(p=>L.bonus[p.id]);
  /* bottles you can buy come first */
  const live=S.deals.filter(d=>dealStatus(d)==='Live').map(d=>({d,its:shown().filter(p=>dealFor(p)===d).sort((a,b)=>(b.stock>0)-(a.stock>0))})).filter(x=>x.its.length);
  const top=live.find(x=>x.d.banner)||live[0],five=top&&top.d.target.startsWith('cat:')&&top.its.filter(p=>p.stock>0).length>=5;
  const rest=live.filter(x=>!(five&&x===top)).sort((a,b)=>a.its.length-b.its.length);
  const pic=p=>`<a class="adimg" href="#p-${p.id}" tabindex="-1" aria-hidden="true">${shelfBottle(p)}</a>`;
  const info=(p,pts)=>{const d=dealFor(p);return `<h3><a href="#p-${p.id}">${esc(p.brand)}</a></h3><p>${esc(p.name)}</p><p>${esc(p.size)}</p><p class="adprice"><b>${money(unit(p))}</b>${d?` <span>Usually ${money(p.price)}</span>`:''}</p>${!pts&&L.bonus[p.id]?`<p class="ink">+${L.bonus[p.id]} bonus pts</p>`:''}${p.stock>0&&p.stock<=p.low?`<p class="ink">${stockTxt(p)}</p>`:''}`};
  const buy=(p,c)=>`<div class="bact">${p.stock<=0?'<button class="btn ghost" disabled>Sold out</button>':buyBtn(p,c,'Add')}</div>`;
  const when=d=>`<p class="adwhen"><span>${esc(d.name)}</span>. <span>Ends ${fmt(d.end)}</span></p>`;
  const grid=(l,pts)=>`<ul class="adgrid">${l.map(p=>`<li class="${p.shape==='can'?'can':''}">${pts?`<b class="adpts">+${L.bonus[p.id]} bonus pts</b>`:''}${pic(p)}${info(p,pts)}${buy(p,'ghost')}</li>`).join('')}</ul>`;
  const panel=({d,its})=>its.length===1?`<section class="adp one">${pic(its[0])}<div><h2>${dealTxt(d)}</h2>${when(d)}${info(its[0])}${buy(its[0],'gold')}</div></section>`
    :`<section class="adp"><div><h2><span>${dealTxt(d)}</span> <span>${esc(targetName(d.target))}</span></h2>${when(d)}</div>${grid(its)}</section>`;
  return `<div class="adpage"><header class="adtop"><div><h1>This week's ad</h1><p>Prices good ${fmt(t)} – ${fmt(addDays(t,6))}</p>${top?`<p class="adbig"><b>${dealTxt(top.d)}</b> <span>${esc(targetName(top.d.target))}</span></p><p>Ends ${fmt(top.d.end)}</p>`:''}</div>${top?`<div class="adline-up" aria-hidden="true">${top.its.slice(0,5).map(p=>`<span>${shelfBottle(p)}</span>`).join('')}</div>`:''}</header>
  ${five?shelf(esc(top.d.name),'The sale price is on the tag','#shop-'+top.d.target.slice(4).toLowerCase(),top.its.slice(0,5)):''}
  ${rest.length?`<div class="adps">${rest.map(panel).join('')}</div>`:''}
  ${bon.length?`<section class="adsec"><h2>Bonus points picks</h2><p>Extra points on top of your usual ${L.earn} point per $1</p>${grid(bon,1)}</section>`:''}
  ${soon.length?`<section class="adsec"><h2>Coming up</h2><ul class="soon">${soon.map(d=>`<li><b>${dealTxt(d)}</b><span>${esc(targetName(d.target))}</span><span>${fmt(d.start)} – ${fmt(d.end)}</span></li>`).join('')}</ul></section>`:''}
  <div class="adsec"><div class="band"><div><h2>Earn points on every deal</h2><p>Sale prices still earn Store Rewards points. ${L.redeemPts} points = ${money(L.redeemVal)} off.</p></div><div class="row"><a class="btn gold" href="#shop-deals">Shop all deals</a><a class="btn ghost" href="#account">My points</a></div></div></div></div>`;
}
