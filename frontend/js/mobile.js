/* Customer phone app: home, shop, orders, rewards, account, with product / cart / checkout / order sheets. */
let AT='home',AQ='',ACAT='All',ASH=null,APQ=1,ACO=null,asheet=null;
const greet=()=>{const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening'};
/* Re-drawing a screen keeps the keyboard on the same button. */
function redraw(root,fn){
  const a=document.activeElement,on=a&&a!==root&&root.contains(a)&&a.dataset.act?a.dataset:null;fn();if(!on)return;
  const all=[...root.querySelectorAll('[data-act]')],n=all.find(b=>b.dataset.act===on.act&&b.dataset.id===on.id&&b.dataset.v===on.v&&b.dataset.m===on.m&&b.dataset.n===on.n)||(on.id&&(all.find(b=>b.dataset.id===on.id&&b.dataset.act==='inc')||all.find(b=>b.dataset.id===on.id&&b.tagName==='BUTTON')));
  if(n)n.focus({preventScroll:true});
}
/* Member barcode in Code 39, so a normal store scanner can read it. Digits, C and - are all it needs. */
const C39={0:'nnnwwnwnn',1:'wnnwnnnnw',2:'nnwwnnnnw',3:'wnwwnnnnn',4:'nnnwwnnnw',5:'wnnwwnnnn',6:'nnwwwnnnn',7:'nnnwnnwnw',8:'wnnwnnwnn',9:'nnwwnnwnn',C:'wnwnnwnnn','-':'nwnnnnwnw','*':'nwnnwnwnn'};
const memberNo=c=>'C'+c.id.replace(/\D/g,'').slice(-6)+'-'+c.phone.replace(/\D/g,'').slice(-4);
function memberCode(c){
  let x=20,s='';
  for(const ch of '*'+memberNo(c)+'*'){[...C39[ch]].forEach((k,i)=>{const w=k==='w'?5:2;if(i%2===0)s+=`<rect x="${x}" width="${w}" height="40"/>`;x+=w});x+=2}
  return `<div class="barcode"><svg viewBox="0 0 ${x+18} 40" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Member barcode">${s}</svg><span data-noi18n>${memberNo(c)}</span></div>`;
}
const FACE={Wine:6,Whiskey:12,Tequila:18,Vodka:16,Gin:26,Rum:22,Beer:30};
const appShelf=l=>`<ul class="shelf">${l.map(p=>bay(p,true)).join('')}</ul>`;
const appRow=(t,l,all)=>l.length?`<div class="ah"><h2>${t}</h2>${all?`<button class="link" data-act="aCat" data-v="${all}">See all</button>`:''}</div>${appShelf(l)}`:'';
const inCat=p=>ACAT==='All'||(ACAT==='Deals'?!!dealFor(p):p.cat===ACAT);
function appGrid(){const r=AQ.trim()?search(AQ):{list:shown()},l=r.list.filter(inCat);return l.length?(r.guess?'<p class="muted">Nothing matches exactly. These are close.</p>':'')+appShelf(l):`<p>No matches.</p><button class="btn ghost" data-act="aAll">Show all products</button>`}
/* the same poster as the weekly ad: featured deal first */
function appPoster(){
  const on=shown().filter(p=>p.stock>0&&dealFor(p)),p=on.find(p=>dealFor(p).banner)||on[0];if(!p)return'';
  return `<button class="apost" data-act="aProd" data-id="${p.id}"><span class="adimg" aria-hidden="true">${shelfBottle(p)}</span><span><b class="off">${dealTxt(dealFor(p))}</b><b class="nm">${esc(p.brand)}</b><b class="pr">${money(unit(p))}</b><span>Usually ${money(p.price)}</span></span></button>`;
}
function signInCard(why){return `<div class="ocard" style="text-align:center;padding:22px"><div style="color:var(--accTxt);display:grid;place-items:center">${ICON.star}</div><h3 style="font-size:20px;margin:8px 0">${why}</h3><div style="display:grid;gap:8px;margin-top:16px"><button class="btn gold" data-act="signInModal">Sign in</button><button class="btn ghost" data-act="signInModal" data-v="up">Create account</button></div><p class="muted sm" style="margin:20px 0 10px">Or try a demo account</p><div style="display:grid;gap:8px">${S.demo.map(c=>`<button class="btn ghost" data-act="aLogin" data-email="${esc(c.email)}">${esc(c.name)} · ${c.points} pts</button>`).join('')}</div></div>`}

function renderApp(){
  if(!$('#aview'))return;
  const c=me(),L=S.loyalty,ps=shown();
  $$('#atabs button').forEach(b=>{b.classList.toggle('on',b.dataset.at===AT);b.setAttribute('aria-current',b.dataset.at===AT?'page':'false')});
  const oc=c?S.orders.filter(o=>o.cust===c.id&&!['Completed','Cancelled'].includes(o.status)).length:0;
  $('#atabN').innerHTML=oc?`<span class="n">${oc}</span>`:'';
  let head='',body='';
  if(AT==='home'){
    const open=c?S.orders.find(o=>o.cust===c.id&&!['Completed','Cancelled'].includes(o.status)):null;
    const again=c?[...new Set(S.orders.filter(o=>o.cust===c.id).flatMap(o=>o.items.map(i=>i.id)))].map(prod).filter(p=>p&&p.visible!==false).slice(0,8):[];
    head=`<div class="row between"><div><span class="sm muted">${greet()}</span><h1>${c?`<span data-noi18n>${esc(c.name.split(' ')[0])}</span>`:'Welcome'}</h1></div>${c?`<button class="btn s ghost" data-act="aTab" data-v="rewards">${c.points.toLocaleString()} pts</button>`:`<button class="btn s gold" data-act="signInModal">Sign in</button>`}</div>
      <div class="fmode" style="margin:12px 0 0;display:grid;grid-template-columns:repeat(3,1fr)">${['pickup','delivery','shipping'].map(m=>`<button data-act="fmode" data-m="${m}" class="${S.fmode===m?'on':''}">${m[0].toUpperCase()+m.slice(1)}</button>`).join('')}</div>`;
    const deals=ps.filter(p=>dealFor(p)&&p.stock>0),bon=ps.filter(p=>L.bonus[p.id]&&p.stock>0),star=(deals.find(p=>dealFor(p).banner)||deals[0]||{}).id,fl=open&&FLOW[open.method],at=open&&fl.indexOf(open.status);
    body=`${open?`<button class="ocard now" data-act="aOrder" data-id="${esc(open.id)}"><span class="row between"><b>Order ${esc(open.id)}</b><span>${esc(custStatus(open))}</span></span><span class="psteps">${fl.map((s,k)=>`<i class="${k<=at?'on':''}"></i>`).join('')}</span><span class="sm">${open.method==='pickup'?'Pickup':open.method==='delivery'?'Delivery':'Shipping'}${open.slot?`, <span>${esc(open.slot)}</span>`:''}</span></button>`:''}
      ${appPoster()}
      ${appRow("This week's deals",deals.filter(p=>p.id!==star).slice(0,4),'Deals')}
      <div class="ah"><h2>Shop by category</h2></div><div class="mcats">${['Wine','Whiskey','Tequila','Vodka','Gin','Rum','Beer','Seltzer'].map(k=>{const p=ps.find(x=>x.id===FACE[k])||ps.find(x=>x.cat===k);return p?`<button data-act="aCat" data-v="${k}"><span aria-hidden="true">${shelfBottle(p)}</span>${k}</button>`:''}).join('')}</div>
      ${c?`<button class="ocard pts" data-act="aTab" data-v="rewards"><span>${esc(tierOf(c).name)} member</span><b>${c.points.toLocaleString()} <small>points</small></b><span>Worth ${money(ptsVal(c.points))} off your next order</span></button>`:`<button class="ocard pts" data-act="signInModal" data-v="up"><b>Join Store Rewards</b><span>Get ${L.welcome} points free. Earn on every bottle.</span></button>`}
      ${again.length?appRow('Order again',again.slice(0,4)):appRow('Staff picks',ps.filter(p=>p.tags.includes('staff')&&p.stock>0).slice(0,4))}
      ${bon.length?`<div class="ah"><h2>Bonus points</h2></div>${bon.map(p=>bonusRow(p,L.bonus[p.id])).join('')}`:''}`;
  }else if(AT==='shop'){
    head=`<h1>Shop</h1><div class="asearch">${ICON.search}<input id="aq" type="search" placeholder="Search ${ps.length} products" value="${esc(AQ)}" aria-label="Search products"></div>`;
    body=`<div class="mrow">${['All','Deals',...cats()].map(k=>`<button class="chip ${ACAT===k?'on':''}" aria-pressed="${ACAT===k}" data-act="aCat" data-v="${k}">${k}</button>`).join('')}</div><div id="agrid">${appGrid()}</div>`;
  }else if(AT==='orders'){
    head='<h1>Orders</h1>';
    const os=c?S.orders.filter(o=>o.cust===c.id):[];
    body=!c?signInCard('Sign in to see your orders'):os.length?os.slice(0,15).map(o=>{const fl=FLOW[o.method],i=fl.indexOf(o.status);return `<button class="ocard" data-act="aOrder" data-id="${esc(o.id)}"><div class="row between"><b>${esc(o.id)}</b><span class="st ${stCls(o.status)}">${esc(custStatus(o))}</span></div>${o.status!=='Cancelled'&&o.status!=='Completed'?`<div class="psteps">${fl.map((s,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div>`:''}<div class="row" style="gap:10px;margin:12px 0">${o.items.slice(0,4).map(it=>prod(it.id)?`<span class="tb">${shelfBottle(prod(it.id))}</span>`:'').join('')}</div><span class="muted sm"><span>${dayLbl(o.created)}</span> · <span>${o.method[0].toUpperCase()+o.method.slice(1)}</span> · ${money(o.total)}${o.cust?` · ${o.credited?'+'+o.earn+' pts':o.status==='Cancelled'?'':o.earn+' pts pending'}`:''}</span></button>`}).join(''):'<p class="muted">No orders yet.</p>';
  }else if(AT==='rewards'){
    head='<h1>Rewards</h1>';
    if(!c)body=signInCard('Sign in to earn points');
    else{const t=tierOf(c),nt=nextTier(c),hist=S.log.filter(l=>l.cust===c.id),bon=Object.entries(L.bonus).map(([id,pts])=>[prod(id),pts]).filter(x=>x[0]);
      body=`<section class="member">${memberCode(c)}<p>Show at the register to earn in store</p></section>
      <div class="loycard"><div class="row between"><span>${esc(t.name)}</span><span>${t.mult}× points</span></div><div class="big">${c.points.toLocaleString()}</div><span>Worth ${money(ptsVal(c.points))}</span>${pending(c.id)?` · <b>${pending(c.id)} pending</b>`:''}${nt?`<div class="bar"><i style="width:${Math.min(100,(c.lifetime-t.min)/(nt.min-t.min)*100)}%"></i></div><span class="sm">${(nt.min-c.lifetime).toLocaleString()} to ${esc(nt.name)}</span>`:''}</div>
      <div class="ah"><h2>How it works</h2></div><div class="ocard" style="display:grid;gap:8px"><span>Earn <b>${L.earn} point per $1</b>${t.mult>1?`, ×${t.mult} at ${esc(t.name)}`:''}</span><span><b>${L.redeemPts} points = ${money(L.redeemVal)}</b> off any order</span><span>Points arrive when your order is complete</span><span>Redeem from ${L.minRedeem} points, up to ${L.maxPct}% of an order</span></div>
      ${bon.length?`<div class="ah"><h2>Bonus points items</h2></div>${bon.map(([p,pts])=>bonusRow(p,pts)).join('')}`:''}
      <div class="ah"><h2>History</h2></div>${hist.slice(0,12).map(l=>`<div class="li" style="padding:8px 0"><div class="tx">${esc(l.note)}<br><span class="muted sm">${clock(l.t)}</span></div><b style="color:${l.d>0?'var(--ok)':'var(--bad)'}">${l.d>0?'+':''}${l.d}</b></div>`).join('')||'<p class="muted">No activity yet.</p>'}`;}
  }else{
    head='<h1>Account</h1>';
    body=!c?signInCard('Sign in or join'):`<div class="ocard row" style="flex-wrap:nowrap"><span class="av" style="width:48px;height:48px;border-radius:50%;background:var(--gold);display:grid;place-items:center;font-weight:800;color:#2E1A05;flex:none">${esc(c.name.split(' ').map(w=>w[0]).join(''))}</span><div><b>${esc(c.name)}</b><br><span class="muted sm">${esc(c.email)}</span></div></div>
      <div class="ocard" style="display:grid;gap:10px"><div class="row between"><span>Saved card</span><b>${c.card?'Visa ending '+esc(c.card):'None saved'}</b></div><div class="row between" style="flex-wrap:nowrap;gap:16px"><span>Address</span><span class="sm muted" style="text-align:end">${esc(c.addr||'None saved')}</span></div><div class="row between"><span>Phone</span><span class="sm">${esc(c.phone)}</span></div><button class="btn ghost" data-act="editMe">Edit my details</button></div>
      <div class="ocard" style="display:grid;gap:10px"><div class="row between"><span>Order updates by text</span><button class="sw ${c.nText!==false?'on':''}" role="switch" aria-checked="${c.nText!==false}" data-act="aPref" data-v="nText" aria-label="Order updates by text"></button></div><div class="row between"><span>Deals and new arrivals</span><button class="sw ${c.nDeals?'on':''}" role="switch" aria-checked="${!!c.nDeals}" data-act="aPref" data-v="nDeals" aria-label="Deals and new arrivals"></button></div></div>
      <div class="ocard"><b>${esc(S.settings.name)}</b><br>${esc(S.settings.address)}<br><a href="tel:${S.settings.phone.replace(/[^\d+]/g,'')}">${esc(S.settings.phone)}</a><br><span>Open today ${hoursTxt()}</span></div>
      <button class="btn ghost block" data-act="signOut">Sign out</button>`;
  }
  const ab=$('#abody'),st=ab?ab.scrollTop:0,sameTab=$('#aview').dataset.tab===AT;
  redraw($('#aview'),()=>$('#aview').innerHTML=`<div class="ahead">${head}</div><div class="abody" id="abody">${body}</div>`);$('#aview').dataset.tab=AT;
  if(sameTab)$('#abody').scrollTop=st;
  const n=cartCount(),q=quote({lines:S.cart,method:S.fmode,usePts:false,cid:c&&c.id});
  $('#abarSlot').innerHTML=n&&!ASH?`<button class="abar" data-act="aCart"><span>View cart · ${n} item${n>1?'s':''}</span><span>${money(q.sub)}</span></button>`:'';
  if(ASH)renderSheet();
}
function bonusRow(p,pts){const n=esc(p.brand+' '+p.name);return `<div class="li"><button class="th" data-act="aProd" data-id="${p.id}" aria-label="${n}">${shelfBottle(p)}</button><div class="tx"><b>${n}</b><br><span class="ink">+${pts} extra points each</span></div>${buyBtn(p,'ghost s','Add')}</div>`}

/* ---------- sheets ---------- */
let sheetFrom=null;
function openSheet(s){if(!ASH)sheetFrom=document.activeElement&&{...document.activeElement.dataset};ASH=s;APQ=1;renderSheet(true);asheet.show();renderApp();sheetFocus()}
/* the screen behind an open sheet is out of reach; closing returns to where you were */
function sheetFocus(){$('#aview').inert=$('#atabs').inert=!!ASH;if(ASH)$('#asheet .x').focus({preventScroll:true});else if(sheetFrom){const b=$$('#aview [data-act],#abarSlot [data-act]').find(b=>b.dataset.act===sheetFrom.act&&b.dataset.id===sheetFrom.id);if(b)b.focus({preventScroll:true});sheetFrom=null}}
function closeSheet(){asheet.hide()}
function renderSheet(fresh){
  const el=$('#asheet'),c=me(),ST=S.settings;let h='',title='',foot='';
  const sb=el.querySelector('.sb'),st=sb&&!fresh?sb.scrollTop:0;
  if(ASH.t==='prod'){const p=prod(ASH.id);if(!p)return;const d=dealFor(p),bn=S.loyalty.bonus[p.id]||0,u=unit(p),earn=Math.floor(u*S.loyalty.earn*(c?tierOf(c).mult:1))+bn;title=p.brand;
    h=`<div class="astage${p.shape==='can'?' can':''}">${shelfBottle(p)}</div>
    <h2>${esc(p.name)}</h2><p class="muted">${esc(p.size)}, ${p.abv}%, <span>${esc(p.origin)}</span></p>
    <p class="aprice"><b>${money(u)}</b>${d?` <span class="hot">Usually ${money(p.price)}</span>`:''}</p><p class="${p.stock<=p.low?'hot':'muted'}">${p.stock<=0?'Sold out':p.stock<=p.low?stockTxt(p):'In stock'}</p>${bn?`<p><b>+${bn} bonus pts</b></p>`:''}
    <p>${esc(p.desc)}</p><p><b>Tastes like</b><br>${p.notes.map(n=>`<span>${esc(n)}</span>`).join(', ')}</p>${p.cocktail?`<div class="cocktail sm"><b>Mix it</b><br>${esc(p.cocktail)}</div>`:''}<p class="sm" style="margin-top:14px">${ICON.star.replace(/22/g,'15').replace('<svg','<svg style="display:inline;vertical-align:-2px"')} Earn <b>${earn*APQ} points</b></p>`;
    foot=p.stock>inCart(p.id)?`<div class="row" style="flex-wrap:nowrap"><div class="qty" style="min-height:52px"><button data-act="aPq" data-n="-1" aria-label="Fewer">−</button><b>${APQ}</b><button data-act="aPq" data-n="1" aria-label="More">+</button></div><button class="btn gold" style="flex:1;min-height:52px" data-act="aAddPq" data-id="${p.id}">Add · ${money(u*APQ)}</button></div>`:`<button class="btn ghost block" disabled>${p.stock?'All available stock is in your cart':'Sold out'}</button>`;
  }else if(ASH.t==='cart'){title='Your cart';const q=quote({lines:S.cart,method:S.fmode,usePts:false,cid:c&&c.id});
    h=q.rows.length?q.rows.map(r=>`<div class="li"><div class="th">${shelfBottle(r.p)}</div><div class="tx"><b>${esc(r.p.brand)} ${esc(r.p.name)}</b><br><span class="muted">${money(r.u)} · ${esc(r.p.size)}</span><div style="margin-top:6px" class="qty"><button data-act="dec" data-id="${r.p.id}" aria-label="One less">−</button><b>${r.qty}</b><button data-act="inc" data-id="${r.p.id}" aria-label="One more">+</button></div></div><b>${money(r.u*r.qty)}</b></div>`).join('')+`<div class="sum" style="margin-top:14px"><div><span>Subtotal</span><b>${money(q.sub)}</b></div>${q.saved?`<div class="g"><span>You saved</span><span>${money(q.saved)}</span></div>`:''}<div class="muted sm"><span>${c?'Earn '+q.earn+' points':'Sign in to earn '+q.earn+' points'}</span></div></div>`:`<div class="empty"><h3>Your cart is empty</h3><button class="btn" data-act="aShopNow">Shop now</button></div>`;
    foot=q.rows.length?`<button class="btn gold block" style="min-height:54px" data-act="aCheckout">Checkout · ${money(q.sub)}</button>`:'';
  }else if(ASH.t==='co'){title='Checkout';
    if(!c){h=signInCard('Sign in to check out in the app');}
    else{if(!ACO)ACO={method:S.fmode,slot:'',usePts:false,pay:c.card?'card':'Apple Pay',tip:15,curb:false,err:''};
      ACO.addr=c.addr;ACO.zip=(c.addr.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)||[''])[0];if(ACO.pay==='card'&&!c.card)ACO.pay='Apple Pay';
      const m=ACO.method,q=quote({lines:S.cart,method:m,usePts:ACO.usePts,cid:c.id,tip:m==='delivery'?ACO.tip:0}),sl=slots(m);if(m!=='shipping'&&!sl.find(s=>s.id===ACO.slot))ACO.slot=sl[0]?sl[0].id:'';
      const zipOk=ST.delivery.zips.includes(ACO.zip);
      h=`<div class="fmode" style="display:grid;grid-template-columns:repeat(3,1fr);margin:0">${['pickup','delivery','shipping'].map(k=>`<button data-act="aCoM" data-m="${k}" class="${m===k?'on':''}" aria-pressed="${m===k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div>
      ${m==='pickup'?`<div class="ocard" style="margin-top:12px"><b>${esc(ST.name)}</b><br><span class="sm muted">${esc(ST.address)}</span></div>`:`<div class="ocard" style="margin-top:12px"><b>${m==='delivery'?'Deliver to':'Ship to'}</b><br>${ACO.addr?`<span data-noi18n>${esc(ACO.addr)}</span>`:'<span>No saved address</span>'}${m==='delivery'&&ACO.addr?`<br><span class="sm" style="color:${zipOk?'var(--ok)':'var(--bad)'};font-weight:700">${zipOk?'In our delivery area':'Outside our delivery area'}</span>`:''}${m==='shipping'?`<br><span class="sm muted">Adult signature required · 1–2 business days</span>`:''}<br><button class="link" data-act="editMe">${ACO.addr?'Change address':'Add your address'}</button></div>`}
      ${m!=='shipping'?`<b class="sm">${m==='pickup'?'Pickup time':'Delivery window'}</b><div class="slots" style="margin:8px 0 14px">${sl.slice(0,6).map(s=>`<button data-act="aSlot" data-v="${esc(s.id)}" class="${ACO.slot===s.id?'on':''}" aria-pressed="${ACO.slot===s.id}">${esc(s.sub==='Today'||s.sub==='Fastest'?s.label:s.id)}</button>`).join('')}</div>`:''}
      ${m==='pickup'&&ST.curbside?`<label class="chk" style="margin-bottom:14px"><input type="checkbox" id="aCurb" ${ACO.curb?'checked':''}>Curbside: bring it out to my car</label>`:''}
      ${m==='delivery'?`<b class="sm">Driver tip</b><div class="slots" style="margin:8px 0 14px">${[0,10,15,20].map(t=>`<button data-act="aTip" data-v="${t}" class="${ACO.tip===t?'on':''}" aria-pressed="${ACO.tip===t}">${t?t+'%':'No tip'}</button>`).join('')}</div>`:''}
      <b class="sm">Pay with</b><div style="display:grid;gap:8px;margin:8px 0 14px">${[...(c.card?[['card','Visa ending '+c.card]]:[]),['Apple Pay','Apple Pay']].map(([k,t])=>`<label class="chk ocard" style="margin:0"><input type="radio" name="apay" data-act="aPay" value="${k}" ${ACO.pay===k?'checked':''}>${t}</label>`).join('')}</div>
      ${q.maxPts||ACO.usePts?`<label class="redeem" style="margin-bottom:14px"><input type="checkbox" id="aPts" ${ACO.usePts?'checked':''}><span>Use <b>${q.maxPts} pts</b> for <b>${money(ptsVal(q.maxPts))} off</b></span></label>`:''}
      <div class="sum"><div><span>Subtotal</span><span>${money(q.sub)}</span></div>${q.pv?`<div class="g"><span>Points</span><span>−${money(q.pv)}</span></div>`:''}<div><span>${m==='pickup'?'Pickup':m==='delivery'?'Delivery':'Shipping'}</span><span>${q.fee?money(q.fee):'Free'}</span></div>${q.tip?`<div><span>Driver tip</span><span>${money(q.tip)}</span></div>`:''}<div><span>Tax</span><span>${money(q.tax)}</span></div><div class="tot"><span>Total</span><span>${money(q.total)}</span></div></div>
      <p class="sm" style="margin:12px 0 0">${ICON.star.replace(/22/g,'15').replace('<svg','<svg style="display:inline;vertical-align:-2px"')} You'll earn <b>${q.earn} points</b></p><p class="sm">Valid 21+ photo ID required at handover.</p><p class="demo"><b>This is a demo store.</b> <span>No payment is taken.</span></p>`;
      foot=`${ACO.err?`<p class="err" role="alert" style="margin:0">${esc(ACO.err)}</p>`:''}<button class="btn gold block" style="min-height:54px" data-act="aPlace" ${ACO.busy?'disabled':''}>${ACO.busy?'Paying…':(ACO.pay==='Apple Pay'?'Apple Pay · ':'Pay ')+money(q.total)}</button>`;}
  }else if(ASH.t==='order'){const o=S.orders.find(x=>x.id===ASH.id);if(!o)return;title='Order '+o.id;const fl=FLOW[o.method],i=fl.indexOf(o.status);
    h=`${ASH.fresh?`<p class="demo"><b>Your order is in.</b> <span>This is a demo. No card was charged, and no email or text was sent.</span></p>`:''}<h2 style="font-size:24px">${o.status==='Cancelled'?'Cancelled':esc(custStatus(o))}</h2><span class="muted sm">${clock(o.created)}${o.slot?` · <span>${esc(o.slot)}</span>`:''}</span>
    ${o.status==='Cancelled'?'<p>This order was cancelled and refunded.</p>':`<div class="track">${fl.map((s,k)=>{const hh=o.history.find(x=>x.s===s);return `<div class="${k<=i?'on':''} ${k===i?'cur':''}"><i>${k<=i?ICON.check:k+1}</i><span><b>${esc(custStatus(o,s))}</b><br><span class="tiny muted">${hh?clock(hh.t):''}</span></span></div>`}).join('')}</div>`}
    ${o.method==='pickup'&&o.status==='Ready for pickup'&&o.curbside?`<button class="btn gold block" data-act="here" data-id="${esc(o.id)}" style="margin-bottom:12px">I'm here</button>`:''}
    ${o.items.map(it=>{const p=prod(it.id);return `<div class="li" style="padding:8px 0"><div class="th">${p?shelfBottle(p):''}</div><div class="tx"><b>${esc(it.name)}</b><br><span class="muted">Qty ${it.qty}</span></div><b>${money(it.price*it.qty)}</b></div>`}).join('')}
    <div class="sum" style="margin-top:10px"><div class="tot"><span>Paid</span><span>${money(o.total)}</span></div></div>${o.cust?`<div class="redeem" style="margin-top:12px">${o.credited?`<b>+${o.earn} points earned</b>`:o.status==='Cancelled'?'No points on cancelled orders':`<b>${o.earn} points</b>&nbsp;arrive when it's ${o.method==='pickup'?'picked up':'delivered'}`}</div>`:''}`;
  }
  redraw(el,()=>el.innerHTML=`<div class="sh"><span class="hnd"></span><button class="x" data-act="aClose" aria-label="Close">×</button><b class="ti">${esc(title)}</b></div><div class="sb">${h}</div>${foot?`<div class="sf">${foot}</div>`:''}`);
  el.querySelector('.sb').scrollTop=st;
}

/* ---------- app actions ---------- */
A.aTab=el=>{AT=el.dataset.at||el.dataset.v;if(ASH)closeSheet();renderApp()};
A.aCat=el=>{ACAT=el.dataset.v;AT='shop';renderApp();const on=$('#abody .chip.on');if(on)on.scrollIntoView({block:'nearest',inline:'center'})};
A.aAll=()=>{ACAT='All';AQ='';renderApp()};
A.aTip=el=>{ACO.tip=+el.dataset.v;renderSheet()};
A.aProd=el=>openSheet({t:'prod',id:+el.dataset.id});
A.aPq=el=>{const p=prod(ASH.id);APQ=Math.max(1,Math.min(p.stock-inCart(p.id),APQ+ +el.dataset.n));renderSheet()};
A.aAddPq=el=>{const id=+el.dataset.id;if(setQty(id,inCart(id)+APQ,true)){toast(APQ+' added to cart');closeSheet();refresh()}};
A.aCart=()=>openSheet({t:'cart'});
A.aShopNow=()=>{closeSheet();AT='shop';renderApp()};
A.aCheckout=()=>{ACO=null;ASH={t:'co'};renderSheet(true);renderApp()};
A.aCoM=el=>{ACO.method=el.dataset.m;ACO.err='';renderSheet()};
A.aSlot=el=>{ACO.slot=el.dataset.v;renderSheet()};
A.aPay=el=>{ACO.pay=el.value;renderSheet()};
A.aOrder=el=>openSheet({t:'order',id:el.dataset.id});
A.aClose=()=>closeSheet();
A.aLogin=async el=>{await signIn(el.dataset.email,'demo');if(ASH&&ASH.t==='co')renderSheet()};
A.aPref=el=>{const c=me(),k=el.dataset.v;act('/api/me',{[k]:k==='nText'?c[k]===false:!c[k]},'PATCH')};
A.aPlace=async()=>{
  if(ACO.busy)return;
  const c=me(),ST=S.settings,m=ACO.method;
  if(m!=='pickup'&&!ACO.addr){ACO.err='Add your address first.';return renderSheet()}
  if(m==='delivery'&&!ST.delivery.zips.includes(ACO.zip)){ACO.err="We don't deliver to this address. Change it, or choose pickup or shipping.";return renderSheet()}
  if(m==='delivery'&&quote({lines:S.cart,method:m,cid:c.id}).sub<ST.delivery.min){ACO.err='Delivery needs at least '+money(ST.delivery.min)+' in items.';return renderSheet()}
  if(m==='shipping'&&!ST.shipping.states.some(s=>new RegExp('\\b'+s+'\\b').test(ACO.addr))){ACO.err='We ship inside '+ST.shipping.states.join(', ')+' only. Change the address, or choose pickup.';return renderSheet()}
  ACO.busy=true;renderSheet();
  const r=await sendOrder({lines:S.cart,method:m,slot:ACO.slot,curbside:m==='pickup'&&!!ACO.curb,addr:ACO.addr,zip:ACO.zip,state:ST.shipping.states.find(s=>new RegExp('\\b'+s+'\\b').test(ACO.addr))||'',usePts:ACO.usePts,tip:m==='delivery'?ACO.tip||0:0,channel:'app',card:ACO.pay==='card'?(c.card||'4242'):'Apple Pay'});
  if(!ACO)return;
  if(r.err){ACO.busy=false;ACO.err=r.err;return renderSheet()}
  ACO=null;ASH={t:'order',id:r.order.id,fresh:true};renderSheet(true);refresh();
};
