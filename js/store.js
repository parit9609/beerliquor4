/* Customer website: home, shop, product, cart, checkout, order tracking, account. */
const F={cats:[],price:'',inStock:false,deal:false,bonus:false,q:'',sort:'feat'};
let PAGE='home';

/* ---------- header ---------- */
function renderHeader(){
  const c=me();
  $('#cartN').textContent=cartCount()||'';
  $$('.acctLbl').forEach(e=>e.textContent=c?c.name.split(' ')[0]:'Sign in');
  $('#ptsChip').textContent=c?c.points.toLocaleString()+' pts':'Rewards';
  $$('.fmode button').forEach(b=>b.classList.toggle('on',b.dataset.m===S.fmode));
  const ST=S.settings,f=S.fmode;
  $('#hrsTxt').textContent='Open today '+hoursTxt();
  $$('.catnav a').forEach(a=>a.setAttribute('aria-current',VIEW==='store'&&a.getAttribute('href')==='#'+PAGE?'page':'false'));
  $('#utilTxt').innerHTML=f==='pickup'?`Pickup at <b>${esc(ST.name)}</b>, ${esc(ST.address.split(',')[0])} · ${isOpen()?'Open now':'Closed now'}, ${hoursTxt()}`:f==='delivery'?`Delivery ${S.zip?'to <b>'+esc(S.zip)+'</b>':'in <b>about 1 hour</b>'} · free over ${money(ST.delivery.free)}`:`Shipping to <b>${ST.shipping.states.join(', ')}</b> · adult signature required`;
}

/* ---------- carved shelf ---------- */
/* One product in a bay. The picture behind each row is drawn in css/style.css. */
function bay(p){
  const d=dealFor(p),u=unit(p),q=inCart(p.id),n=esc(p.brand+' '+p.name);
  return `<li class="bay${p.stock<=0?' gone':''}${p.shape==='can'?' can':''}"><a class="niche" href="#p-${p.id}" tabindex="-1" aria-hidden="true">${shelfBottle(p)}</a>
  <h3><a href="#p-${p.id}">${esc(p.brand)}</a></h3><b class="plaque${d?' sale':''}">${money(u)}</b><p>${esc(p.name)}</p><p>${esc(p.size)}</p>
  ${d?`<p class="hot">Usually ${money(p.price)}</p>`:''}${p.stock<=0?'':p.stock<=p.low?`<p class="hot">${stockTxt(p)}</p>`:'<p>In stock</p>'}
  <div class="bact">${p.stock<=0?'<button class="btn ghost" disabled>Sold out</button>':q?`<div class="qtyc"><button data-act="dec" data-id="${p.id}" aria-label="One less">−</button><b>${q}</b><button data-act="inc" data-id="${p.id}" aria-label="One more">+</button></div>`:`<button class="btn ghost" data-act="add" data-id="${p.id}" aria-label="Add ${n}">Add</button>`}</div></li>`;
}
function shelf(title,sub,href,list){
  return `<section class="shelfsec"><div class="shead"><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}<a href="${href}">See all</a></div><ul class="shelf">${list.map(bay).join('')}</ul></section>`;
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
function search(q){
  const ts=plain(q),all=shown().map(p=>({p,name:plain(p.brand+' '+p.name+' '+p.cat+' '+(LOC()==='es-US'&&tr(p.cat)||'')),more:plain(p.origin+' '+p.notes.join(' '))}));
  if(!ts.length)return{list:[]};
  const near=(t,w)=>t.length>3&&w.length>2&&Math.min(typos(t,w),typos(t,w.slice(0,t.length)))<=(t.length>5?2:1);
  const run=hit=>all.map(x=>({p:x.p,ok:ts.every(t=>x.name.some(w=>hit(t,w))||x.more.some(w=>hit(t,w))),n:ts.filter(t=>x.name.some(w=>hit(t,w))).length})).filter(x=>x.ok).sort((a,b)=>b.n-a.n).map(x=>x.p);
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
  g.innerHTML=ps.length?`${s&&s.guess?`<p class="fnote">No exact match. These are the closest names.</p>`:''}<ul class="shelf">${ps.map(bay).join('')}</ul>`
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
  if(!CO)CO={method:S.fmode,slot:'',curbside:false,addr:'',zip:S.zip||'',state:'NY',tip:15,usePts:false,name:'',email:'',phone:'',dob:'',pay:'saved',card:'',exp:'',cvc:'',cz:'',err:{},busy:false};
  if(c){CO.name=CO.name||c.name;CO.email=CO.email||c.email;CO.phone=CO.phone||c.phone;CO.dob=CO.dob||c.dob||'';if(!CO.addr&&c.addr){CO.addr=c.addr;const z=c.addr.match(/\b\d{5}\b/);if(z)CO.zip=z[0]}}
  if(!c)CO.pay='card';
}
function checkoutPage(){
  initCO();
  const c=me(),ST=S.settings,m=CO.method;
  if(!S.cart.length)return `<div class="wrap empty" style="padding-block:80px"><h1 style="font-size:32px">Your cart is empty</h1><p>Add something from the shelf first.</p><a class="btn" href="#shop">Shop now</a></div>`;
  const q=quote({lines:S.cart,method:m,usePts:CO.usePts,cid:c&&c.id,tip:CO.tip});
  const sl=slots(m);if(m!=='shipping'&&!sl.find(s=>s.id===CO.slot))CO.slot=sl[0]?sl[0].id:'';
  const e=CO.err,er=k=>e[k]?`<p class="err">${esc(e[k])}</p>`:'';
  const zipOk=ST.delivery.zips.includes(CO.zip.trim());
  return `<div class="wrap"><div class="crumb"><a href="#home">Home</a> / <a href="#" data-act="openCart">Cart</a> / Checkout</div>
  <div class="co"><div>
    <h1 style="font-size:clamp(30px,3.6vw,40px);margin-bottom:18px">Checkout</h1>
    <div class="cobox"><h2><span class="n">1</span>How would you like it?</h2>
      <div class="seg">${[['pickup','Pickup','Free · ~'+ST.pickupMins+' min'],['delivery','Delivery',money(ST.delivery.fee)+' · free over $'+ST.delivery.free],['shipping','Shipping',money(ST.shipping.fee)+' · 1–2 days']].map(([k,t,s])=>`<button data-act="coM" data-m="${k}" class="${m===k?'on':''}" ${(k==='delivery'&&!ST.delivery.on)||(k==='shipping'&&!ST.shipping.on)?'disabled':''}>${ICON[k]}${t}<small>${s}</small></button>`).join('')}</div>
      <div style="margin-top:18px;display:grid;gap:14px">
      ${m==='pickup'?`<div class="row" style="background:var(--paper);border-radius:var(--r);padding:14px;align-items:flex-start;flex-wrap:nowrap">${ICON.pickup}<div><b>${esc(ST.name)}</b><br><span class="sm muted">${esc(ST.address)} · ${esc(ST.phone)}<br>Open today ${hoursTxt()}</span></div></div>
        <div><b class="sm">Pickup time</b><div class="slots" style="margin-top:8px">${sl.map(s=>`<button data-act="coSlot" data-v="${esc(s.id)}" class="${CO.slot===s.id?'on':''}">${esc(s.sub==='Today'?s.label:s.id==='ASAP'?'ASAP · '+s.sub.replace('Ready in ',''):s.id)}</button>`).join('')}</div></div>
        ${ST.curbside?`<label class="chk"><input type="checkbox" id="coCurb" ${CO.curbside?'checked':''}>Curbside: bring it out to my car</label>`:''}`:''}
      ${m==='delivery'?`<div class="fg"><label class="f" style="grid-column:1/-1">Street address<input id="coAddr" value="${esc(CO.addr)}" autocomplete="street-address" placeholder="118 Palm Ridge Lane"></label><label class="f">ZIP code<input id="coZip" value="${esc(CO.zip)}" inputmode="numeric" maxlength="5" placeholder="33463"></label><div style="align-self:end;padding-bottom:12px" class="sm">${CO.zip.length===5?(zipOk?`<b style="color:var(--ok)">${ICON.check} We deliver to ${esc(CO.zip)}</b>`:`<b style="color:var(--bad)">Sorry, we don't deliver to ${esc(CO.zip)} yet.</b> Try pickup or shipping.`):`<span class="muted">We deliver to ${ST.delivery.zips.join(', ')}</span>`}</div></div>${er('addr')}
        ${q.sub<ST.delivery.min?`<p class="err">Delivery orders need at least ${money(ST.delivery.min)} in items. Add ${money(ST.delivery.min-q.sub)} more.</p>`:''}
        <div><b class="sm">Delivery window</b><div class="slots" style="margin-top:8px">${sl.map(s=>`<button data-act="coSlot" data-v="${esc(s.id)}" class="${CO.slot===s.id?'on':''}">${esc(s.sub==='Fastest'?s.label:s.id)}</button>`).join('')}</div></div>
        <div><b class="sm">Driver tip</b><div class="slots" style="margin-top:8px">${[0,10,15,20].map(t=>`<button data-act="coTip" data-v="${t}" class="${CO.tip===t?'on':''}">${t?t+'% · '+money(q.sub*t/100):'No tip'}</button>`).join('')}</div></div>
        <p class="sm muted" style="margin:0">${ICON.id.replace('width="22" height="22"','width="16" height="16" style="display:inline;vertical-align:-3px"')} The driver will check a valid ID for the person who signs. We can't leave alcohol at the door.</p>`:''}
      ${m==='shipping'?`<div class="fg"><label class="f" style="grid-column:1/-1">Shipping address<input id="coAddr" value="${esc(CO.addr)}" autocomplete="street-address" placeholder="Street, apartment, city"></label><label class="f">State<select id="coState">${['FL','GA','AL','other'].map(s=>`<option value="${s}" ${CO.state===s?'selected':''} ${ST.shipping.states.includes(s)?'':'disabled'}>${s==='other'?'Other states':s}${ST.shipping.states.includes(s)?'':' · not available'}</option>`).join('')}</select></label><label class="f">ZIP code<input id="coZip" value="${esc(CO.zip)}" inputmode="numeric" maxlength="5"></label></div>${er('addr')}
        <p class="sm muted" style="margin:0">Ships in 1 to 2 business days. An adult 21+ must sign with ID. We only ship where the law allows.</p>`:''}
      </div></div>
    <div class="cobox"><h2><span class="n">2</span>Your details</h2>
      ${c?`<p class="sm" style="margin:-6px 0 14px">Signed in as <b>${esc(c.name)}</b> · ${tierOf(c).name} member · <button class="link" data-act="signOut">Not you?</button></p>`:`<div class="redeem" style="margin-bottom:14px">${ICON.star}<span style="flex:1"><b>Sign in to earn ${quote({lines:S.cart,method:m,usePts:false,cid:'c1',tip:0}).earn} points</b> on this order, or continue as a guest.</span><button class="btn s" data-act="signInModal">Sign in</button></div>`}
      <div class="fg"><label class="f">Full name<input id="coName" value="${esc(CO.name)}" autocomplete="name"></label><label class="f">Mobile phone<input id="coPhone" value="${esc(CO.phone)}" inputmode="tel" autocomplete="tel" placeholder="(561) 555-0100"></label><label class="f">Email for receipt<input id="coEmail" type="email" value="${esc(CO.email)}" autocomplete="email"></label><label class="f">Date of birth<input id="coDob" type="date" value="${esc(CO.dob)}" max="${today()}"></label></div>
      ${er('details')}<p class="sm muted" style="margin:10px 0 0">You must be 21 or older. Bring a valid photo ID that matches this name.</p></div>
    <div class="cobox"><h2><span class="n">3</span>Payment</h2>
      <div class="paybtns" style="margin-bottom:14px"><button style="--plate:#000;color:#fff" data-act="quickPay" data-v="Apple Pay">Apple Pay</button><button data-act="quickPay" data-v="Google Pay">Google Pay</button></div>
      <div class="row tiny muted" style="justify-content:center;margin-bottom:12px">or pay with card</div>
      ${c&&c.card?`<label class="chk" style="background:var(--paper);border-radius:var(--r);padding:10px 14px;margin-bottom:10px"><input type="radio" name="pay" data-act="coPay" value="saved" ${CO.pay==='saved'?'checked':''}><b>Visa ending ${c.card}</b><span class="muted sm">saved card</span></label><label class="chk" style="margin-bottom:10px;padding:0 14px"><input type="radio" name="pay" data-act="coPay" value="card" ${CO.pay==='card'?'checked':''}>Use a different card</label>`:''}
      ${CO.pay==='card'||!c?`<div class="card-el"><div class="row between"><b class="sm">Card details</b><span class="lock">${ICON.lock}Secured by Stripe · simulated</span></div>
        <label class="f">Card number<input id="cNum" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" value="${esc(CO.card)}"></label>
        <div class="r3"><label class="f">Expiry<input id="cExp" placeholder="MM / YY" autocomplete="cc-exp" value="${esc(CO.exp)}"></label><label class="f">CVC<input id="cCvc" inputmode="numeric" placeholder="123" value="${esc(CO.cvc)}"></label><label class="f">ZIP<input id="cZip" inputmode="numeric" placeholder="33463" value="${esc(CO.cz)}"></label></div>
        <span class="tiny muted">Test mode: 4242 4242 4242 4242, any future date, any CVC. Use 4000 0000 0000 0002 to see a decline.</span></div>`:''}
      ${er('pay')}
      <button class="btn gold block" style="min-height:56px;font-size:17px;margin-top:16px" data-act="placeOrder" ${CO.busy?'disabled':''}>${CO.busy?'Processing payment…':'Place order · '+money(q.total)}</button>
      <p class="tiny muted" style="text-align:center;margin:10px 0 0">${ICON.lock.replace('width="14"','width="12" style="display:inline;vertical-align:-1px"')} Card details go straight to Stripe and never touch our servers.</p></div>
  </div>
  <aside class="cosum"><div class="cobox"><h2 style="justify-content:space-between">Order summary <a class="link sm" href="#" data-act="openCart">Edit</a></h2>
    ${q.rows.map(r=>`<div class="li" style="padding:10px 0"><div class="th" style="width:50px;height:66px">${bottle(r.p,60)}</div><div class="tx"><b>${esc(r.p.brand)} ${esc(r.p.name)}</b><br><span class="muted">Qty ${r.qty} · ${esc(r.p.size)}</span></div><b>${money(r.u*r.qty)}</b></div>`).join('')}
    ${c?(q.maxPts||CO.usePts?`<label class="redeem" style="margin:14px 0"><input type="checkbox" id="coPts" ${CO.usePts?'checked':''}><span>Use <b>${q.maxPts.toLocaleString()} points</b> for <b>${money(ptsVal(q.maxPts))} off</b><br><span class="muted tiny">You have ${c.points.toLocaleString()} points</span></span></label>`:`<div class="redeem" style="margin:14px 0"><span class="muted">${c.points<S.loyalty.minRedeem?`You'll be able to redeem at ${S.loyalty.minRedeem} points. You have ${c.points}.`:`Points can cover up to ${S.loyalty.maxPct}% of an order.`}</span></div>`):''}
    <div class="sum" style="margin-top:12px"><div><span>Subtotal</span><span>${money(q.sub)}</span></div>${q.saved?`<div class="g"><span>Deal savings (included)</span><span>${money(q.saved)}</span></div>`:''}${q.pv?`<div class="g"><span>Points (${q.used.toLocaleString()})</span><span>−${money(q.pv)}</span></div>`:''}
    <div><span>${m==='pickup'?'Pickup':m==='delivery'?'Delivery':'Shipping'}</span><span>${q.fee?money(q.fee):'Free'}</span></div>${q.tip?`<div><span>Driver tip</span><span>${money(q.tip)}</span></div>`:''}<div><span>Sales tax (${ST.tax}%)</span><span>${money(q.tax)}</span></div>
    <div class="tot"><span>Total</span><span>${money(q.total)}</span></div></div>
    <div class="redeem" style="margin-top:14px;background:var(--paper)">${ICON.star}<span>${c?`You'll earn <b>${q.earn} points</b>${q.mult>1?` (${q.mult}× ${tierOf(c).name} rate)`:''} when this order is complete.`:`Members earn <b>${quote({lines:S.cart,method:m,usePts:false,cid:'c1',tip:0}).earn} points</b> on this order.`}</span></div>
  </div></aside></div></div>`;
}
function readCO(){
  const v=id=>{const el=$(id);return el?el.value.trim():null};
  [['#coAddr','addr'],['#coZip','zip'],['#coState','state'],['#coName','name'],['#coPhone','phone'],['#coEmail','email'],['#coDob','dob'],['#cNum','card'],['#cExp','exp'],['#cCvc','cvc'],['#cZip','cz']].forEach(([s,k])=>{const x=v(s);if(x!==null)CO[k]=x});
  const cb=$('#coCurb');if(cb)CO.curbside=cb.checked;
}
const ageOf=dob=>{const d=new Date(dob+'T00:00');if(isNaN(d))return -1;const t=new Date();let a=t.getFullYear()-d.getFullYear();if(t.getMonth()<d.getMonth()||(t.getMonth()===d.getMonth()&&t.getDate()<d.getDate()))a--;return a};
const luhn=n=>{let s=0,a=false;for(let i=n.length-1;i>=0;i--){let d=+n[i];if(a){d*=2;if(d>9)d-=9}s+=d;a=!a}return s%10===0};
A.coM=el=>{readCO();CO.method=el.dataset.m;S.fmode=CO.method;CO.err={};save();renderHeader();renderPage()};
A.coSlot=el=>{readCO();CO.slot=el.dataset.v;renderPage()};
A.coTip=el=>{readCO();CO.tip=+el.dataset.v;renderPage()};
A.coPay=el=>{readCO();CO.pay=el.value;renderPage()};
A.quickPay=el=>{readCO();submitOrder(el.dataset.v)};
A.placeOrder=()=>{readCO();submitOrder('card')};
/* the first field behind the first message, in the order submitOrder checks them */
function wrongField(e,m,ST){
  const exp=CO.exp.replace(/\s/g,'').match(/^(\d{2})\/(\d{2})$/),n=CO.card.replace(/\D/g,'');
  if(e.addr&&m==='delivery'&&CO.addr.length>5&&ST.delivery.zips.includes(CO.zip))return null; /* cart too small: no field is wrong */
  if(e.addr)return $(CO.addr.length<6?'#coAddr':m==='shipping'&&/^\d{5}$/.test(CO.zip)?'#coState':'#coZip');
  if(e.details)return $(!CO.name?'#coName':CO.phone.replace(/\D/g,'').length<10?'#coPhone':!/^\S+@\S+\.\S+$/.test(CO.email)?'#coEmail':'#coDob');
  return $(n.length<15||!luhn(n)?'#cNum':!exp||+exp[1]<1||+exp[1]>12||new Date(2000+ +exp[2],+exp[1])<new Date()?'#cExp':!/^\d{3,4}$/.test(CO.cvc)?'#cCvc':'#cNum');
}
function submitOrder(via){
  const c=me(),ST=S.settings,m=CO.method,e={};
  const q=quote({lines:S.cart,method:m,usePts:CO.usePts,cid:c&&c.id,tip:CO.tip});
  if(m==='delivery'){if(CO.addr.length<6)e.addr='Enter your street address.';else if(!ST.delivery.zips.includes(CO.zip))e.addr='Enter a ZIP code we deliver to: '+ST.delivery.zips.join(', ')+'.';else if(q.sub<ST.delivery.min)e.addr='Delivery needs at least '+money(ST.delivery.min)+' in items.'}
  if(m==='shipping'){if(CO.addr.length<6||!/^\d{5}$/.test(CO.zip))e.addr='Enter your full shipping address and ZIP code.';else if(!ST.shipping.states.includes(CO.state))e.addr='We can’t ship to that state.'}
  const a=ageOf(CO.dob);
  if(!CO.name)e.details='Enter your full name.';else if(CO.phone.replace(/\D/g,'').length<10)e.details='Enter a 10-digit mobile number so we can text you updates.';else if(!/^\S+@\S+\.\S+$/.test(CO.email))e.details='Enter a valid email for your receipt.';else if(a<0)e.details='Enter your date of birth.';else if(a<21)e.details='You must be 21 or older to buy alcohol.';
  let last4=c?c.card:'';
  if(via==='card'&&(CO.pay==='card'||!c)){
    const n=CO.card.replace(/\D/g,''),mm=CO.exp.replace(/\s/g,'').match(/^(\d{2})\/(\d{2})$/);
    if(n.length<15||!luhn(n))e.pay='That card number doesn’t look right.';else if(!mm||+mm[1]<1||+mm[1]>12||new Date(2000+ +mm[2],+mm[1])<new Date())e.pay='Check the expiry date (MM / YY).';else if(!/^\d{3,4}$/.test(CO.cvc))e.pay='Check the 3-digit security code.';else if(n==='4000000000000002')e.pay='Your card was declined. Please try another card.';
    last4=n.slice(-4);
  }
  CO.err=e;
  if(Object.keys(e).length){
    renderPage();const f=$('#spage .err'),i=wrongField(e,m,ST);if(f)f.classList.add('shake');
    if(i){i.setAttribute('aria-invalid','true');i.classList.add('shake');if(f){f.id='coErr';i.setAttribute('aria-describedby','coErr')}i.focus({preventScroll:true})}
    if(i||f)(i||f).scrollIntoView({block:'center',behavior:RM.matches?'auto':'smooth'});return}
  CO.busy=true;renderPage();
  setTimeout(()=>{
    if(c&&!c.dob)c.dob=CO.dob;
    const r=placeOrder({method:m,slot:m==='shipping'?'Ships in 1–2 business days':CO.slot,curbside:m==='pickup'&&CO.curbside,addr:m==='shipping'?CO.addr+', '+CO.state+' '+CO.zip:m==='delivery'?CO.addr+' '+CO.zip:'',zip:CO.zip,usePts:CO.usePts,tip:m==='delivery'?CO.tip:0,guest:{name:CO.name,email:CO.email,phone:CO.phone},channel:'web',card:via==='card'?last4:via});
    CO.busy=false;
    if(r.err){CO.err={pay:r.err};renderPage();return}
    r.order.just=true;CO=null;location.hash='order-'+r.order.id.slice(1);refresh();
  },900);
}

/* ---------- order tracking ---------- */
function orderPage(num){
  const o=S.orders.find(x=>x.id==='#'+num);
  if(!o)return `<div class="wrap empty" style="padding-block:80px"><h2>We couldn't find that order</h2><a class="btn" href="#account">My orders</a></div>`;
  const fl=FLOW[o.method],i=o.status==='Cancelled'?-1:fl.indexOf(o.status),c=o.cust?cust(o.cust):null,ST=S.settings,just=o.just;
  if(just){delete o.just;save()}
  const when=s=>{const h=o.history.find(x=>x.s===s);return h?clock(h.t):''};
  const blurb={'New':'We\'ve got your order and payment.','Preparing':'A team member is picking your bottles from the shelf.','Ready for pickup':o.curbside?'Park in a curbside spot and tap “I’m here”.':'Come to the pickup counter with your ID.','Out for delivery':'Your driver is on the way. Have your ID ready.','Shipped':'On its way. An adult must sign with ID.','Completed':o.method==='pickup'?'Picked up. Enjoy!':'Delivered. Enjoy!'};
  return `<div class="wrap" style="max-width:980px;padding-block:30px 60px">
    ${just?`<div class="band" style="grid-template-columns:auto 1fr;margin-bottom:24px;padding:24px"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="var(--ok)" stroke-width="2"><circle class="draw" pathLength="1" cx="12" cy="12" r="10"/><path class="draw tick" pathLength="1" d="M7 12.5l3 3 7-7"/></svg><div><h2 style="font-size:28px">Thanks${o.guest||c?', '+esc((c?c.name:o.guest.name).split(' ')[0]):''}! Your order is in.</h2><p style="margin:6px 0 0">Receipt sent to ${esc(c?c.email:o.guest.email)}. We'll text updates to ${esc(c?c.phone:o.guest.phone)}.</p></div></div>`:''}
    <div class="row between"><div><span class="muted sm">Order ${esc(o.id)} · placed ${clock(o.created)}</span><h1 style="font-size:clamp(28px,3.4vw,38px);margin-top:4px">${o.status==='Cancelled'?'Order cancelled':esc(custStatus(o))}</h1></div><span class="pill">${ICON.live}Updates live</span></div>
    <div class="grid2" style="margin-top:20px;align-items:start">
      <div class="cobox"><h2>Status</h2>${o.status==='Cancelled'?`<p>This order was cancelled and refunded${o.ptsUsed?'. Your '+o.ptsUsed+' points are back in your account':''}.</p>`:`<div class="track">${fl.map((s,k)=>`<div class="${k<=i?'on':''} ${k===i?'cur':''}"><i>${k<=i?ICON.check:k+1}</i><span><b>${esc(custStatus(o,s))}</b><br><span class="sm muted">${k<=i?when(s)+' · ':''}${k===i||k===i+1?esc(blurb[s]):''}</span></span></div>`).join('')}</div>`}
        ${o.method==='pickup'&&o.status==='Ready for pickup'&&o.curbside?`<button class="btn gold block" data-act="here" data-id="${esc(o.id)}">I'm here</button>`:''}
        <div class="row sm" style="background:var(--paper);border-radius:var(--r);padding:12px;flex-wrap:nowrap;margin-top:10px">${ICON[o.method]}<span>${o.method==='pickup'?`<b>${o.curbside?'Curbside pickup':'In-store pickup'}</b> · ${esc(o.slot)}<br>${esc(ST.address)}`:o.method==='delivery'?`<b>Delivery</b> · ${esc(o.slot)}<br>${esc(o.addr)}`:`<b>Shipping</b> · ${esc(o.slot)}<br>${esc(o.addr)}`}</span></div>
        <p class="sm muted" style="margin:12px 0 0">${ICON.id.replace('width="22" height="22"','width="16" height="16" style="display:inline;vertical-align:-3px"')} Valid 21+ photo ID required at handover.</p></div>
      <div class="cobox"><h2>Items</h2>${o.items.map(it=>{const p=prod(it.id);return `<div class="li" style="padding:10px 0"><div class="th" style="width:46px;height:60px">${p?bottle(p,56):''}</div><div class="tx"><b>${esc(it.name)}</b><br><span class="muted">Qty ${it.qty}</span></div><b>${money(it.price*it.qty)}</b></div>`}).join('')}
        <div class="sum" style="margin-top:12px"><div><span>Subtotal</span><span>${money(o.sub)}</span></div>${o.pv?`<div class="g"><span>Points (${o.ptsUsed})</span><span>−${money(o.pv)}</span></div>`:''}${o.fee?`<div><span>Fee</span><span>${money(o.fee)}</span></div>`:''}${o.tip?`<div><span>Tip</span><span>${money(o.tip)}</span></div>`:''}<div><span>Tax</span><span>${money(o.tax)}</span></div><div class="tot"><span>Paid</span><span>${money(o.total)}</span></div></div>
        <p class="sm muted" style="margin:10px 0 0">Paid with ${/Pay$/.test(o.card)?esc(o.card):'Visa ending '+esc(o.card||'4242')}</p>
        ${o.cust?`<div class="redeem" style="margin-top:12px">${ICON.star}<span>${o.credited?`<b>${o.earn} points added</b> to your balance.`:o.status==='Cancelled'?'No points for cancelled orders.':`<b>${o.earn} points pending.</b> They're added once your order is ${o.method==='pickup'?'picked up':'delivered'}.`}</span></div>`:`<div class="redeem" style="margin-top:12px">${ICON.star}<span>Create an account to earn points on future orders. <button class="link" data-act="signInModal" data-v="up">Join free</button></span></div>`}
      </div></div>
    <div class="row" style="margin-top:10px"><a class="btn ghost" href="#shop">Keep shopping</a>${c?'<a class="btn ghost" href="#account">All my orders</a>':''}</div></div>`;
}
A.here=el=>{const o=S.orders.find(x=>x.id===el.dataset.id);if(o){o.arrived=true;S.feed.unshift({t:now(),txt:'Curbside: customer arrived for '+o.id});save();toast('Thanks! We’re bringing it out now.')}};

/* ---------- account ---------- */
function authForms(mode){
  return `<div style="display:grid;gap:14px">
    <div class="seg" style="grid-template-columns:1fr 1fr"><button class="${mode!=='up'?'on':''}" data-act="authTab" data-v="in" style="min-height:48px">Sign in</button><button class="${mode==='up'?'on':''}" data-act="authTab" data-v="up" style="min-height:48px">Create account</button></div>
    ${mode==='up'?`<form id="fUp" style="display:grid;gap:12px"><label class="f">Full name<input name="name" required autocomplete="name"></label><label class="f">Email<input name="email" type="email" required autocomplete="email"></label><label class="f">Mobile phone<input name="phone" inputmode="tel" required></label><label class="f">Date of birth<input name="dob" type="date" required max="${today()}"></label><label class="f">Password<input name="pw" type="password" required minlength="4" autocomplete="new-password"></label><p class="err" id="authErr"></p><button class="btn gold block">Create account and get ${S.loyalty.welcome} points</button></form>`
    :`<form id="fIn" style="display:grid;gap:12px"><label class="f">Email<input name="email" type="email" required autocomplete="email" placeholder="maria@example.com"></label><label class="f">Password<input name="pw" type="password" required autocomplete="current-password" placeholder="demo"></label><p class="err" id="authErr"></p><button class="btn block">Sign in</button></form>
    <div style="border-top:1px solid var(--line);padding-top:14px"><b class="sm">Demo accounts</b> <span class="tiny muted">(password: demo)</span><div class="row" style="margin-top:8px;gap:8px">${S.customers.slice(0,4).map(c=>`<button class="chip" data-act="demoLogin" data-id="${c.id}">${esc(c.name)} · ${c.points} pts</button>`).join('')}</div></div>`}
  </div>`;
}
function accountPage(){
  const c=me();
  if(!c)return `<div class="wrap" style="max-width:1000px;padding-block:40px 70px"><div class="acct"><div><h1 style="font-size:clamp(32px,4vw,44px)">Your account</h1><p class="muted" style="font-size:17px">Sign in to track orders, save your address and card, and earn Store Rewards everywhere you shop with us.</p><div class="loycard" style="margin-top:20px"><span class="sm" style="opacity:.85">New members get</span><div class="big">${S.loyalty.welcome}</div><span>welcome points</span></div></div><div class="cobox">${authForms(AUTH)}</div></div></div>`;
  const t=tierOf(c),nt=nextTier(c),pd=pending(c.id),os=S.orders.filter(o=>o.cust===c.id),hist=S.log.filter(l=>l.cust===c.id);
  return `<div class="wrap"><div class="acct">
    <div><div class="loycard"><div class="row between"><span class="sm" style="opacity:.85">Store Rewards · ${esc(t.name)}</span><span class="tag gold">${t.mult}× points</span></div><div class="big" style="margin-top:12px">${c.points.toLocaleString()}</div><span>points · worth ${money(ptsVal(c.points))}${pd?` · <b style="color:var(--gold2)">${pd} pending</b>`:''}</span>
      ${nt?`<div class="bar"><i style="width:${Math.min(100,(c.lifetime-t.min)/(nt.min-t.min)*100)}%"></i></div><span class="sm">${(nt.min-c.lifetime).toLocaleString()} more points to ${esc(nt.name)} (${nt.mult}×)</span>`:'<p class="sm">You\'re at our top tier. Thank you!</p>'}
      <div class="barcode">${barcode(c.id.length*97+c.name.length)}<span>${c.id.toUpperCase().padStart(4,'0')}-${c.phone.replace(/\D/g,'').slice(-4)}</span></div><p class="tiny" style="margin:8px 0 0;opacity:.85;text-align:center">Scan at the register to earn points in store too</p></div>
      <div class="cobox" style="margin-top:16px"><h2>My details</h2><div class="sm" style="display:grid;gap:6px"><span><b>${esc(c.name)}</b></span><span>${esc(c.email)} · ${esc(c.phone)}</span><span class="muted">${esc(c.addr||'No saved address')}</span><span class="muted">Saved card: Visa ending ${esc(c.card||'none')}</span><span class="muted">Member since ${new Date(c.joined).toLocaleDateString(undefined,{month:'long',year:'numeric'})}</span></div><button class="btn ghost s" style="margin-top:14px" data-act="signOut">Sign out</button></div></div>
    <div><h1 style="font-size:clamp(28px,3.4vw,38px);margin-bottom:16px">Hi ${esc(c.name.split(' ')[0])}</h1>
      <div class="cobox"><h2>Orders</h2>${os.length?`<table class="stack"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>${os.slice(0,12).map(o=>`<tr class="click" data-act="goOrder" data-id="${o.id.slice(1)}"><td><b>${esc(o.id)}</b></td><td>${dayLbl(o.created)}</td><td>${o.items.reduce((a,x)=>a+x.qty,0)}</td><td>${money(o.total)}</td><td><span class="st ${stCls(o.status)}">${esc(custStatus(o))}</span></td></tr>`).join('')}</tbody></table>`:'<p class="muted">No orders yet. <a href="#shop">Start shopping</a></p>'}</div>
      <div class="cobox"><h2>Points history</h2>${hist.length?hist.slice(0,12).map(l=>`<div class="li" style="padding:10px 0"><div class="tx">${esc(l.note)}<br><span class="muted tiny">${clock(l.t)}</span></div><b style="color:${l.d>0?'var(--ok)':'var(--bad)'}">${l.d>0?'+':''}${l.d}</b></div>`).join(''):'<p class="muted">No activity yet.</p>'}</div>
    </div></div></div>`;
}
let AUTH='in';
A.authTab=el=>{AUTH=el.dataset.v;if(!$('#modal').hidden)openModal(`<div class="row between" style="margin-bottom:14px"><h2 style="font-size:24px">${AUTH==='up'?'Join Store Rewards':'Welcome back'}</h2><button class="x" data-act="closeModal" aria-label="Close">×</button></div>${authForms(AUTH)}`);else renderPage()};
A.signInModal=el=>{AUTH=el&&el.dataset.v==='up'?'up':'in';openModal(`<div class="row between" style="margin-bottom:14px"><h2 style="font-size:24px">${AUTH==='up'?'Join Store Rewards':'Welcome back'}</h2><button class="x" data-act="closeModal" aria-label="Close">×</button></div>${authForms(AUTH)}`)};
A.demoLogin=el=>signIn(cust(el.dataset.id));
A.signOut=()=>{S.session=null;CO=null;save();toast('Signed out');refresh()};
A.goOrder=el=>location.hash='order-'+el.dataset.id;
function signIn(c){S.session=c.id;if(CO){CO.name='';CO.email='';CO.phone='';CO.addr='';CO.dob=''}save();closeModal();toast('Signed in as '+c.name);refresh()}
function authSubmit(f){
  const v=n=>(f.elements[n]?f.elements[n].value.trim():''),err=$('#authErr');
  if(f.id==='fIn'){const c=S.customers.find(x=>x.email.toLowerCase()===v('email').toLowerCase());if(!c||c.pw!==v('pw')){err.textContent='That email and password don’t match. Demo password is “demo”.';return}signIn(c)}
  else{if(S.customers.find(x=>x.email.toLowerCase()===v('email').toLowerCase())){err.textContent='An account with that email already exists.';return}if(ageOf(v('dob'))<21){err.textContent='You must be 21 or older to create an account.';return}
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
  el.innerHTML=h;
  if(PAGE.startsWith('shop'))renderGrid();
  renderHeader();renderCart();
}
function searchSugg(){
  const q=$('#q').value.trim().toLowerCase(),box=$('#sugg');
  if(q.length<2){box.hidden=true;return}
  const r=search(q),ps=r.list.slice(0,6);
  box.innerHTML=ps.length?(r.guess?'<p class="fnote">Did you mean</p>':'')+ps.map(p=>`<button data-act="sugg" data-id="${p.id}"><span style="width:28px;display:grid;place-items:center">${shelfBottle(p)}</span><span style="flex:1"><b class="sm">${esc(p.brand)} ${esc(p.name)}</b><br><span class="tiny muted">${esc(p.size)} · ${money(unit(p))} · ${stockTxt(p)}</span></span></button>`).join('')+`<button data-act="searchAll"><span class="sm" style="font-weight:600;color:var(--accTxt)">See all results for “${esc($('#q').value.trim())}”</span></button>`:`<div class="nohit"><p>No matches for “${esc($('#q').value.trim())}”</p><p>Try a kind of drink</p>${cats().map(c=>`<a href="#shop-${c.toLowerCase()}" data-act="find">${c}</a>`).join('')}</div>`;
  box.hidden=false;
}
A.sugg=el=>{setFind(false);$('#sugg').hidden=true;location.hash='p-'+el.dataset.id};
A.searchAll=()=>{setFind(false);F.q=$('#q').value.trim();$('#sugg').hidden=true;setShopFromRoute('shop');if(location.hash!=='#shop')location.hash='shop';else renderPage()};

/* ---------- deal labels + weekly ad ---------- */
function weeklyAd(){
  const t=today(),wkEnd=addDays(t,6),fmt=s=>new Date(s+'T12:00').toLocaleDateString(LOC(),{month:'short',day:'numeric'});
  const live=S.deals.filter(d=>dealStatus(d)==='Live'),soon=S.deals.filter(d=>dealStatus(d)==='Scheduled');
  const items=d=>shown().filter(p=>dealFor(p)===d);
  const L=S.loyalty,bon=shown().filter(p=>L.bonus[p.id]);
  const tile=p=>{const d=dealFor(p),u=unit(p);return `<a class="adtile" href="#p-${p.id}"><span class="adimg">${bottle(p,p.shape==='can'?150:200)}</span><span class="adtxt"><span class="tiny muted" style="font-weight:700">${esc(p.brand)}</span><b>${esc(p.name)}</b><span class="tiny muted">${esc(p.size)}</span><span class="adprice"><span class="now">${money(u)}</span>${d?`<s>${money(p.price)}</s>`:''}</span>${d?`<span class="tag gold">Save ${money(p.price-u)}</span>`:''}<span class="stk ${stockCls(p)}">${stockTxt(p)}</span></span></a>`};
  return `<section class="adhero"><div class="wrap"><span class="pill" style="background:var(--card);box-shadow:var(--sh)">${ICON.live}<span>Prices good ${fmt(t)} – ${fmt(wkEnd)}</span></span><h1>This week at ${esc(S.settings.name)}</h1><p class="muted" style="font-size:17px;margin:10px 0 0">Every deal below comes off automatically online, in the app and at the register. While supplies last.</p></div></section>
  <div class="wrap" style="padding-block:10px 60px">
  ${live.map(d=>{const its=items(d);if(!its.length)return'';return `<section class="adsec"><div class="adhead"><span class="adbadge">${d.type==='pct'?d.val+'%<small>OFF</small>':'$'+d.val+'<small>OFF</small>'}</span><div><h2>${esc(d.name)}</h2><span class="muted">${esc(targetName(d.target))} · ends ${fmt(d.end)}</span></div></div><div class="adgrid">${its.map(tile).join('')}</div></section>`}).join('')}
  ${bon.length?`<section class="adsec"><div class="adhead"><span class="adbadge gold">+PTS</span><div><h2>Bonus points picks</h2><span class="muted">Extra points on top of your usual ${L.earn} point per $1</span></div></div><div class="adgrid">${bon.map(p=>tile(p).replace('<span class="stk','<span class="tag" style="background:var(--gold);color:#2E1A05">+'+L.bonus[p.id]+' bonus pts</span><span class="stk')).join('')}</div></section>`:''}
  ${soon.length?`<section class="adsec"><div class="adhead"><span class="adbadge soon">SOON</span><div><h2>Coming up</h2><span class="muted">Mark your calendar</span></div></div><div class="row" style="gap:12px">${soon.map(d=>`<div class="ocard" style="width:auto;margin:0"><b>${esc(d.name)}</b><br><span class="sm">${dealTxt(d)} · ${esc(targetName(d.target))}</span><br><span class="tiny muted">${fmt(d.start)} – ${fmt(d.end)}</span></div>`).join('')}</div></section>`:''}
  <div class="band" style="margin-top:20px"><div><h2>Earn points on every deal</h2><p>Sale prices still earn Store Rewards points. ${L.redeemPts} points = ${money(L.redeemVal)} off.</p></div><div class="row" style="justify-content:flex-end"><a class="btn gold" href="#shop-deals">Shop all deals</a><a class="btn light" href="#account">My points</a></div></div>
  <p class="tiny muted" style="margin-top:16px">Sample prices for this prototype. Must be 21+. Please drink responsibly.</p></div>`;
}
