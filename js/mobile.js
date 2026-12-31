/* Customer phone app: home, shop, orders, rewards, account, with product / cart / checkout / order sheets. */
let AT='home',AQ='',ACAT='All',ASH=null,APQ=1,ACO=null,asheet=null;
const greet=()=>{const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening'};
const TABI={home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',shop:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',orders:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',rewards:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/>',account:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>'};

function mini(p){const d=dealFor(p),bn=S.loyalty.bonus[p.id];return `<div class="mini"><button style="all:unset;cursor:pointer;display:grid;gap:4px" data-act="aProd" data-id="${p.id}"><div class="ph">${bottle(p,p.shape==='can'?96:118)}</div>${d?`<span class="tag" style="position:absolute;top:8px;left:8px">${dealTxt(d)}</span>`:bn?`<span class="tag gold" style="position:absolute;top:8px;left:8px">+${bn} pts</span>`:''}<span class="tiny muted" style="font-weight:700">${esc(p.brand)}</span><b>${esc(p.name)}</b><span><b style="font-size:15px">${money(unit(p))}</b> ${d?`<s class="muted">${money(p.price)}</s>`:''}</span><span class="stk ${stockCls(p)}" style="font-size:11px">${stockTxt(p)}</span></button><button class="madd" data-act="aAdd" data-id="${p.id}" ${p.stock<=inCart(p.id)?'disabled':''} aria-label="Add ${esc(p.name)}">${inCart(p.id)?inCart(p.id):'+'}</button></div>`}
function signInCard(why){return `<div class="ocard" style="text-align:center;padding:22px"><div style="color:var(--accTxt);display:grid;place-items:center">${ICON.star}</div><h3 style="font-size:20px;margin:8px 0">${why}</h3><p class="muted sm" style="margin:0 0 14px">Sign in with a demo account (password: demo)</p><div style="display:grid;gap:8px">${S.customers.slice(0,4).map(c=>`<button class="btn ghost" data-act="aLogin" data-id="${c.id}">${esc(c.name)} · ${c.points} pts</button>`).join('')}</div></div>`}

function renderApp(){
  if(!$('#aview'))return;
  const c=me(),L=S.loyalty,ps=shown();
  $$('#atabs button').forEach(b=>b.classList.toggle('on',b.dataset.at===AT));
  const oc=c?S.orders.filter(o=>o.cust===c.id&&!['Completed','Cancelled'].includes(o.status)).length:0;
  $('#atabN').innerHTML=oc?`<span class="n">${oc}</span>`:'';
  let head='',body='';
  if(AT==='home'){
    const open=c?S.orders.find(o=>o.cust===c.id&&!['Completed','Cancelled'].includes(o.status)):null;
    const again=c?[...new Set(S.orders.filter(o=>o.cust===c.id).flatMap(o=>o.items.map(i=>i.id)))].map(prod).filter(p=>p&&p.visible!==false).slice(0,8):[];
    head=`<div class="row between"><div><span class="sm" style="opacity:.8">${greet()}${c?',':''}</span><h3>${c?esc(c.name.split(' ')[0]):'Welcome'}</h3></div>${c?`<button class="pill" style="border:0;background:var(--tint);color:var(--wine)" data-act="aTab" data-v="rewards">${ICON.star.replace(/22/g,'16')}${c.points.toLocaleString()}</button>`:`<button class="btn s gold" data-act="aTab" data-v="account">Sign in</button>`}</div>
      <div class="fmode" style="margin:12px 0 0;display:grid;grid-template-columns:repeat(3,1fr)">${['pickup','delivery','shipping'].map(m=>`<button data-act="fmode" data-m="${m}" class="${S.fmode===m?'on':''}">${m[0].toUpperCase()+m.slice(1)}</button>`).join('')}</div>`;
    body=`${open?`<button class="ocard" style="background:var(--wine);color:var(--onWine)" data-act="aOrder" data-id="${esc(open.id)}"><div class="row between"><b>Order ${esc(open.id)}</b><span class="tag gold">${esc(custStatus(open))}</span></div><div class="psteps">${FLOW[open.method].map((s,k)=>`<i class="${k<=FLOW[open.method].indexOf(open.status)?'on':''}" style="${k<=FLOW[open.method].indexOf(open.status)?'':'background:rgba(255,255,255,.25)'}"></i>`).join('')}</div><span class="tiny" style="opacity:.85">${open.method==='pickup'?'Pickup · '+esc(open.slot):open.method==='delivery'?'Delivery · '+esc(open.slot):'Shipping'} · tap to track</span></button>`:''}
      ${c?`<button class="ocard" style="background:linear-gradient(140deg,#2E1A05,#5C3311 55%,#A66B2E);color:#fff;padding:16px" data-act="aTab" data-v="rewards"><div class="row between"><span class="sm" style="opacity:.85">${esc(tierOf(c).name)} member</span><span class="sm" style="opacity:.85">${pending(c.id)?pending(c.id)+' pending':''}</span></div><div style="font:800 38px/1.1 var(--fd)">${c.points.toLocaleString()} <span style="font-size:15px;font-weight:600">points</span></div><span class="sm">Worth ${money(ptsVal(c.points))} off your next order</span></button>`:`<button class="ocard" style="background:linear-gradient(140deg,#2E1A05,#5C3311 55%,#A66B2E);color:#fff;padding:16px" data-act="aTab" data-v="account"><b style="font-size:18px">Join Store Rewards</b><br><span class="sm">Get ${L.welcome} points free. Earn on every bottle.</span></button>`}
      <div class="ah">Shop by category</div><div class="mcats">${['Wine','Whiskey','Tequila','Vodka','Gin','Rum','Beer','Seltzer'].map(k=>{const p=ps.find(x=>x.cat===k);return `<button data-act="aCat" data-v="${k}">${p?bottle(p,p.shape==='can'?40:52):''}${k}</button>`}).join('')}</div>
      ${rowM("This week's deals",ps.filter(p=>dealFor(p)&&p.stock>0))}
      ${rowM('Bonus points',ps.filter(p=>L.bonus[p.id]&&p.stock>0))}
      ${again.length?rowM('Order again',again):rowM('Staff picks',ps.filter(p=>p.tags.includes('staff')))}<div style="height:90px"></div>`;
  }else if(AT==='shop'){
    const q=AQ.toLowerCase(),list=ps.filter(p=>(ACAT==='All'||p.cat===ACAT)&&(!q||(p.brand+' '+p.name+' '+p.cat).toLowerCase().includes(q)));
    head=`<h3 style="margin-bottom:10px">Shop</h3><div class="asearch">${ICON.search}<input id="aq" type="search" placeholder="Search ${ps.length} products" value="${esc(AQ)}" aria-label="Search products"></div>`;
    body=`<div class="mrow" style="grid-auto-columns:max-content;margin-bottom:12px">${['All',...cats()].map(k=>`<button class="chip ${ACAT===k?'on':''}" style="min-height:36px" data-act="aCat" data-v="${k}">${k}</button>`).join('')}</div><div class="mgrid" id="agrid">${list.map(mini).join('')||'<p class="muted">No matches.</p>'}</div><div style="height:90px"></div>`;
  }else if(AT==='orders'){
    head='<h3>Orders</h3>';
    const os=c?S.orders.filter(o=>o.cust===c.id):[];
    body=!c?signInCard('Sign in to see your orders'):os.length?os.slice(0,15).map(o=>{const fl=FLOW[o.method],i=fl.indexOf(o.status);return `<button class="ocard" data-act="aOrder" data-id="${esc(o.id)}"><div class="row between"><b>${esc(o.id)}</b><span class="st ${stCls(o.status)}">${esc(custStatus(o))}</span></div>${o.status!=='Cancelled'&&o.status!=='Completed'?`<div class="psteps">${fl.map((s,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div>`:''}<div class="row" style="gap:4px;margin:8px 0">${o.items.slice(0,4).map(it=>prod(it.id)?bottle(prod(it.id),46):'').join('')}</div><span class="muted tiny">${dayLbl(o.created)} · ${o.method} · ${money(o.total)}${o.cust?` · ${o.credited?'+'+o.earn+' pts':o.status==='Cancelled'?'':o.earn+' pts pending'}`:''}</span></button>`}).join(''):'<p class="muted">No orders yet.</p>';
    body+='<div style="height:90px"></div>';
  }else if(AT==='rewards'){
    head='<h3>Rewards</h3>';
    if(!c)body=signInCard('Sign in to earn points');
    else{const t=tierOf(c),nt=nextTier(c),hist=S.log.filter(l=>l.cust===c.id),bon=Object.entries(L.bonus).map(([id,pts])=>[prod(id),pts]).filter(x=>x[0]);
      body=`<div class="loycard" style="padding:18px"><div class="row between"><span class="sm" style="opacity:.85">${esc(t.name)} · ${t.mult}× points</span><span class="sm">${pending(c.id)?pending(c.id)+' pending':''}</span></div><div class="big" style="font-size:46px;margin-top:6px">${c.points.toLocaleString()}</div><span class="sm">Worth ${money(ptsVal(c.points))}</span>${nt?`<div class="bar"><i style="width:${Math.min(100,(c.lifetime-t.min)/(nt.min-t.min)*100)}%"></i></div><span class="tiny">${(nt.min-c.lifetime).toLocaleString()} to ${esc(nt.name)}</span>`:''}<div class="barcode">${barcode(c.id.length*97+c.name.length)}<span>${c.id.toUpperCase()}-${c.phone.replace(/\D/g,'').slice(-4)}</span></div><p class="tiny" style="text-align:center;margin:6px 0 0;opacity:.85">Show at the register to earn in store</p></div>
      <div class="ah">How it works</div><div class="ocard" style="display:grid;gap:8px"><span>Earn <b>${L.earn} point per $1</b>${t.mult>1?`, ×${t.mult} at ${esc(t.name)}`:''}</span><span><b>${L.redeemPts} points = ${money(L.redeemVal)}</b> off any order</span><span>Points arrive when your order is complete</span><span>Redeem from ${L.minRedeem} points, up to ${L.maxPct}% of an order</span></div>
      ${bon.length?`<div class="ah">Bonus points items</div>${bon.map(([p,pts])=>`<div class="li" style="padding:8px 0"><button class="th" style="border:0;width:48px;height:62px" data-act="aProd" data-id="${p.id}">${bottle(p,56)}</button><div class="tx"><b>${esc(p.brand)} ${esc(p.name)}</b><br><span style="color:var(--warn);font-weight:700">+${pts} extra points each</span></div><button class="madd" style="position:static" data-act="aAdd" data-id="${p.id}" ${p.stock<=inCart(p.id)?'disabled':''} aria-label="Add">+</button></div>`).join('')}`:''}
      <div class="ah">History</div>${hist.slice(0,12).map(l=>`<div class="li" style="padding:8px 0"><div class="tx">${esc(l.note)}<br><span class="muted tiny">${clock(l.t)}</span></div><b style="color:${l.d>0?'var(--ok)':'var(--bad)'}">${l.d>0?'+':''}${l.d}</b></div>`).join('')||'<p class="muted">No activity yet.</p>'}`;}
    body+='<div style="height:90px"></div>';
  }else{
    head='<h3>Account</h3>';
    body=!c?signInCard('Sign in or join'):`<div class="ocard row" style="flex-wrap:nowrap"><span class="av" style="width:48px;height:48px;border-radius:50%;background:var(--gold);display:grid;place-items:center;font-weight:800;color:#2E1A05;flex:none">${esc(c.name.split(' ').map(w=>w[0]).join(''))}</span><div><b>${esc(c.name)}</b><br><span class="muted sm">${esc(c.email)}</span></div></div>
      <div class="ocard" style="display:grid;gap:10px"><div class="row between"><span>Saved card</span><b>Visa •• ${esc(c.card||'none')}</b></div><div class="row between" style="flex-wrap:nowrap;gap:16px"><span>Address</span><span class="sm muted" style="text-align:end">${esc(c.addr||'None saved')}</span></div><div class="row between"><span>Phone</span><span class="sm">${esc(c.phone)}</span></div></div>
      <div class="ocard" style="display:grid;gap:10px"><div class="row between"><span>Order updates by text</span><button class="sw ${c.nText!==false?'on':''}" data-act="aPref" data-v="nText" aria-label="Order updates by text"></button></div><div class="row between"><span>Deals and new arrivals</span><button class="sw ${c.nDeals?'on':''}" data-act="aPref" data-v="nDeals" aria-label="Deals and new arrivals"></button></div></div>
      <div class="ocard sm"><b>${esc(S.settings.name)}</b><br>${esc(S.settings.address)}<br>${esc(S.settings.phone)} · open ${hoursTxt()}</div>
      <button class="btn ghost block" data-act="signOut">Sign out</button><div style="height:90px"></div>`;
  }
  const ab=$('#abody'),st=ab?ab.scrollTop:0,sameTab=$('#aview').dataset.tab===AT;
  $('#aview').innerHTML=`<div class="ahead">${head}</div><div class="abody" id="abody">${body}</div>`;$('#aview').dataset.tab=AT;
  if(sameTab)$('#abody').scrollTop=st;
  const n=cartCount(),q=quote({lines:S.cart,method:S.fmode,usePts:false,cid:c&&c.id});
  $('#abarSlot').innerHTML=n&&!ASH?`<button class="abar" data-act="aCart"><span>View cart · ${n} item${n>1?'s':''}</span><span>${money(q.sub)}</span></button>`:'';
  if(ASH)renderSheet();
}
function rowM(t,list){return list.length?`<div class="ah">${t}</div><div class="mrow">${list.map(mini).join('')}</div>`:''}

/* ---------- sheets ---------- */
function openSheet(s){ASH=s;APQ=1;renderSheet(true);asheet.show();renderApp()}
function closeSheet(){asheet.hide()}
function renderSheet(fresh){
  const el=$('#asheet'),c=me(),ST=S.settings;let h='',title='',foot='';
  const sb=el.querySelector('.sb'),st=sb&&!fresh?sb.scrollTop:0;
  if(ASH.t==='prod'){const p=prod(ASH.id);if(!p)return;const d=dealFor(p),bn=S.loyalty.bonus[p.id]||0,u=unit(p),earn=Math.floor(u*S.loyalty.earn*(c?tierOf(c).mult:1))+bn;title=p.brand;
    h=`<div style="background:radial-gradient(circle at 50% 75%,var(--paper2),var(--paper) 65%);border-radius:var(--r);display:grid;place-items:center;padding:20px 0">${bottle(p,p.shape==='can'?220:280)}</div>
    <div class="row" style="margin-top:12px">${d?`<span class="tag">${dealTxt(d)}</span>`:''}${bn?`<span class="tag gold">+${bn} bonus pts</span>`:''}</div><h2 style="font-size:26px;margin:8px 0 4px">${esc(p.name)}</h2><span class="muted sm">${esc(p.size)} · ${p.abv}% · ${esc(p.origin)}</span>
    <div class="price" style="margin:8px 0"><b style="font-size:26px">${money(u)}</b>${d?`<s>${money(p.price)}</s>`:''}</div><span class="stk ${stockCls(p)}">${stockTxt(p)} · live</span>
    <p class="sm" style="margin:14px 0">${esc(p.desc)}</p><div class="notes">${p.notes.map(n=>`<span class="chip" style="min-height:30px;font-size:13px">${esc(n)}</span>`).join('')}</div>${p.cocktail?`<div class="cocktail sm"><b>Mix it</b><br>${esc(p.cocktail)}</div>`:''}<p class="sm" style="margin-top:14px">${ICON.star.replace(/22/g,'15').replace('<svg','<svg style="display:inline;vertical-align:-2px"')} Earn <b>${earn*APQ} points</b></p>`;
    foot=p.stock>inCart(p.id)?`<div class="row" style="flex-wrap:nowrap"><div class="qty" style="min-height:52px"><button data-act="aPq" data-n="-1" aria-label="Fewer">−</button><b>${APQ}</b><button data-act="aPq" data-n="1" aria-label="More">+</button></div><button class="btn gold" style="flex:1;min-height:52px" data-act="aAddPq" data-id="${p.id}">Add · ${money(u*APQ)}</button></div>`:`<button class="btn ghost block" disabled>${p.stock?'All available stock is in your cart':'Sold out'}</button>`;
  }else if(ASH.t==='cart'){title='Your cart';const q=quote({lines:S.cart,method:S.fmode,usePts:false,cid:c&&c.id});
    h=q.rows.length?q.rows.map(r=>`<div class="li"><div class="th" style="width:52px;height:68px">${bottle(r.p,62)}</div><div class="tx"><b>${esc(r.p.brand)} ${esc(r.p.name)}</b><br><span class="muted">${money(r.u)} · ${esc(r.p.size)}</span><div style="margin-top:6px" class="qty"><button data-act="dec" data-id="${r.p.id}" aria-label="One less">−</button><b>${r.qty}</b><button data-act="inc" data-id="${r.p.id}" aria-label="One more">+</button></div></div><b>${money(r.u*r.qty)}</b></div>`).join('')+`<div class="sum" style="margin-top:14px"><div><span>Subtotal</span><b>${money(q.sub)}</b></div>${q.saved?`<div class="g"><span>You saved</span><span>${money(q.saved)}</span></div>`:''}<div class="muted sm"><span>${c?'Earn '+q.earn+' points':'Sign in to earn '+q.earn+' points'}</span></div></div>`:`<div class="empty"><h3>Your cart is empty</h3><button class="btn" data-act="aShopNow">Shop now</button></div>`;
    foot=q.rows.length?`<button class="btn gold block" style="min-height:54px" data-act="aCheckout">Checkout · ${money(q.sub)}</button>`:'';
  }else if(ASH.t==='co'){title='Checkout';
    if(!c){h=signInCard('Sign in to check out in the app');}
    else{if(!ACO)ACO={method:S.fmode,slot:'',usePts:false,pay:c.card?'card':'Apple Pay',addr:c.addr,zip:(c.addr.match(/\b\d{5}\b/)||[''])[0],err:''};
      const m=ACO.method,q=quote({lines:S.cart,method:m,usePts:ACO.usePts,cid:c.id,tip:m==='delivery'?15:0}),sl=slots(m);if(m!=='shipping'&&!sl.find(s=>s.id===ACO.slot))ACO.slot=sl[0]?sl[0].id:'';
      const zipOk=ST.delivery.zips.includes(ACO.zip);
      h=`<div class="fmode" style="background:var(--paper2);display:grid;grid-template-columns:repeat(3,1fr);margin:0">${['pickup','delivery','shipping'].map(k=>`<button data-act="aCoM" data-m="${k}" class="${m===k?'on':''}" style="color:var(--ink)">${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div>
      ${m==='pickup'?`<div class="ocard" style="margin-top:12px"><b>${esc(ST.name)}</b><br><span class="sm muted">${esc(ST.address)}</span></div>`:`<div class="ocard" style="margin-top:12px"><b>${m==='delivery'?'Deliver to':'Ship to'}</b><br><span class="sm">${esc(ACO.addr||'No saved address')}</span>${m==='delivery'?`<br><span class="sm" style="color:${zipOk?'var(--ok)':'var(--bad)'};font-weight:700">${zipOk?'In our delivery area':'Outside our delivery area'}</span>`:''}${m==='shipping'?`<br><span class="sm muted">Adult signature required · 1–2 business days</span>`:''}</div>`}
      ${m!=='shipping'?`<b class="sm">${m==='pickup'?'Pickup time':'Delivery window'}</b><div class="slots" style="margin:8px 0 14px">${sl.slice(0,6).map(s=>`<button data-act="aSlot" data-v="${esc(s.id)}" class="${ACO.slot===s.id?'on':''}">${esc(s.id==='ASAP'?'ASAP':s.label)}${s.sub==='Tomorrow'?' tmrw':''}</button>`).join('')}</div>`:''}
      <b class="sm">Pay with</b><div style="display:grid;gap:8px;margin:8px 0 14px">${[...(c.card?[['card','Visa •• '+c.card]]:[]),['Apple Pay','Apple Pay']].map(([k,t])=>`<label class="chk ocard" style="margin:0"><input type="radio" name="apay" data-act="aPay" value="${k}" ${ACO.pay===k?'checked':''}>${t}</label>`).join('')}</div>
      ${q.maxPts||ACO.usePts?`<label class="redeem" style="margin-bottom:14px"><input type="checkbox" id="aPts" ${ACO.usePts?'checked':''}><span>Use <b>${q.maxPts} pts</b> for <b>${money(ptsVal(q.maxPts))} off</b></span></label>`:''}
      <div class="sum"><div><span>Subtotal</span><span>${money(q.sub)}</span></div>${q.pv?`<div class="g"><span>Points</span><span>−${money(q.pv)}</span></div>`:''}<div><span>${m==='pickup'?'Pickup':m==='delivery'?'Delivery + 15% tip':'Shipping'}</span><span>${money(q.fee+q.tip)}</span></div><div><span>Tax</span><span>${money(q.tax)}</span></div><div class="tot"><span>Total</span><span>${money(q.total)}</span></div></div>
      <p class="sm" style="margin:12px 0 0">${ICON.star.replace(/22/g,'15').replace('<svg','<svg style="display:inline;vertical-align:-2px"')} You'll earn <b>${q.earn} points</b> · ID checked at handover</p>${ACO.err?`<p class="err" style="margin-top:10px">${esc(ACO.err)}</p>`:''}`;
      foot=`<button class="btn gold block" style="min-height:54px" data-act="aPlace" ${ACO.busy?'disabled':''}>${ACO.busy?'Paying…':(ACO.pay==='Apple Pay'?'Apple Pay · ':'Pay ')+money(q.total)}</button>`;}
  }else if(ASH.t==='order'){const o=S.orders.find(x=>x.id===ASH.id);if(!o)return;title='Order '+o.id;const fl=FLOW[o.method],i=fl.indexOf(o.status);
    h=`${ASH.fresh?`<div class="ocard" style="background:light-dark(#dff3e8,#173d29);color:var(--ok);font-weight:700">${ICON.check.replace('<svg','<svg style="display:inline;vertical-align:-3px"')} Order placed. We'll text you updates.</div>`:''}<h2 style="font-size:24px">${o.status==='Cancelled'?'Cancelled':esc(custStatus(o))}</h2><span class="muted sm">${clock(o.created)} · ${esc(o.slot||'')}</span>
    ${o.status==='Cancelled'?'<p>This order was cancelled and refunded.</p>':`<div class="track">${fl.map((s,k)=>{const hh=o.history.find(x=>x.s===s);return `<div class="${k<=i?'on':''} ${k===i?'cur':''}"><i>${k<=i?ICON.check:k+1}</i><span><b>${esc(custStatus(o,s))}</b><br><span class="tiny muted">${hh?clock(hh.t):''}</span></span></div>`}).join('')}</div>`}
    ${o.method==='pickup'&&o.status==='Ready for pickup'&&o.curbside?`<button class="btn gold block" data-act="here" data-id="${esc(o.id)}" style="margin-bottom:12px">I'm here</button>`:''}
    ${o.items.map(it=>{const p=prod(it.id);return `<div class="li" style="padding:8px 0"><div class="th" style="width:44px;height:58px">${p?bottle(p,52):''}</div><div class="tx"><b>${esc(it.name)}</b><br><span class="muted">Qty ${it.qty}</span></div><b>${money(it.price*it.qty)}</b></div>`}).join('')}
    <div class="sum" style="margin-top:10px"><div class="tot"><span>Paid</span><span>${money(o.total)}</span></div></div>${o.cust?`<div class="redeem" style="margin-top:12px">${o.credited?`<b>+${o.earn} points earned</b>`:o.status==='Cancelled'?'No points on cancelled orders':`<b>${o.earn} points</b>&nbsp;arrive when it's ${o.method==='pickup'?'picked up':'delivered'}`}</div>`:''}`;
  }
  el.innerHTML=`<div class="sh" style="cursor:grab;touch-action:none"><span style="position:absolute;top:40px;left:50%;transform:translateX(-50%);width:40px;height:5px;border-radius:var(--r);background:var(--line)"></span><button class="x" data-act="aClose" aria-label="Close">×</button><b style="flex:1;text-align:center;margin-right:44px">${esc(title)}</b></div><div class="sb">${h}</div>${foot?`<div class="sf">${foot}</div>`:''}`;
  el.querySelector('.sb').scrollTop=st;
}

/* ---------- app actions ---------- */
A.aTab=el=>{AT=el.dataset.at||el.dataset.v;if(ASH)closeSheet();renderApp()};
A.aCat=el=>{ACAT=el.dataset.v;AT='shop';renderApp()};
A.aProd=el=>openSheet({t:'prod',id:+el.dataset.id});
A.aAdd=el=>{const id=+el.dataset.id;if(setQty(id,inCart(id)+1,true)){refresh()}};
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
A.aLogin=el=>{signIn(cust(el.dataset.id));if(ASH&&ASH.t==='co')renderSheet()};
A.aPref=el=>{const c=me();const k=el.dataset.v;c[k]=k==='nText'?c[k]===false:!c[k];save();renderApp()};
A.aPlace=()=>{
  const c=me(),ST=S.settings,m=ACO.method;
  if(m==='delivery'&&!ST.delivery.zips.includes(ACO.zip)){ACO.err='Your saved address is outside our delivery area. Choose pickup or shipping.';return renderSheet()}
  if(m==='delivery'&&quote({lines:S.cart,method:m,cid:c.id}).sub<ST.delivery.min){ACO.err='Delivery needs at least '+money(ST.delivery.min)+' in items.';return renderSheet()}
  if(m==='shipping'&&!ST.shipping.states.some(s=>new RegExp('\\b'+s+'\\b').test(ACO.addr))){ACO.err='We can’t ship to your saved address’s state.';return renderSheet()}
  ACO.busy=true;renderSheet();
  setTimeout(()=>{
    const r=placeOrder({method:m,slot:m==='shipping'?'Ships in 1–2 business days':ACO.slot,curbside:false,addr:ACO.addr,zip:ACO.zip,usePts:ACO.usePts,tip:m==='delivery'?15:0,guest:null,channel:'app',card:ACO.pay==='card'?c.card:'Apple Pay'});
    if(r.err){ACO.busy=false;ACO.err=r.err;return renderSheet()}
    ACO=null;ASH={t:'order',id:r.order.id,fresh:true};renderSheet(true);refresh();
  },800);
};
