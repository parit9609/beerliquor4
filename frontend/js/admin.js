/* Store admin portal: dashboard, orders, inventory, deals, rewards, customers, reports, settings. */
let AD='dashboard',OTAB='open',OQ='',IQ='',ICAT='',ISHOW='all',RANGE=14,ODET=null,CDET=null,EDIT=null,CONFIRM='';
const SECS=[['dashboard','Today','<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>'],['orders','Orders','<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'],['inventory','Inventory','<path d="M10 2h4v5l2 3v12H8V10l2-3z"/>'],['deals','Deals','<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'],['rewards','Rewards','<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/>'],['customers','Customers','<circle cx="9" cy="8" r="4"/><path d="M2 21c1-4 4-6 7-6s6 2 7 6M17 11a3 3 0 1 0 0-6M22 21c-.5-3-2-5-4-5.5"/>'],['reports','Reports','<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],['settings','Settings','<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>']];
const live=()=>S.orders.filter(o=>o.status!=='Cancelled');
const dayKey=t=>dstr(new Date(t));
const custName=o=>o.cust?(cust(o.cust)||{name:'Customer'}).name:(o.guest?o.guest.name+' (guest)':'Guest');
function sinceDays(n){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(n-1));return d.getTime()}
const usd=n=>money(n).replace(/\B(?=(\d{3})+\.)/g,','),usd0=n=>'$'+Math.round(n).toLocaleString('en-US');
const pic=p=>`<span class="apic">${p?shelfBottle(p):''}</span>`;
const pname=p=>esc(p.brand+' '+p.name);
const needsWork=o=>!['Completed','Cancelled'].includes(o.status);
const HOW={pickup:'Pickup',delivery:'Delivery',shipping:'Shipping'};
/* what to handle first: a customer waiting outside, then new orders, then the oldest */
const urgent=o=>o.arrived&&o.status==='Ready for pickup'?0:o.status==='New'?1:o.status==='Preparing'?2:3;
const todo=()=>S.orders.filter(needsWork).sort((a,b)=>urgent(a)-urgent(b)||a.created-b.created);
const lowStock=()=>S.products.filter(p=>p.stock<=p.low).sort((a,b)=>a.stock-b.stock);
/* the one next thing to do. "open" means it needs the order open first */
function nextStep(o){
  const nx=needsWork(o)&&FLOW[o.method][FLOW[o.method].indexOf(o.status)+1];if(!nx)return null;
  const left=o.items.filter(i=>!o.picked.includes(i.id)).length;
  if(o.status==='Preparing'&&left)return{t:'Pick '+left+(left===1?' item':' items'),open:1,why:'Tick every item on the list first.'};
  if(nx==='Completed'&&!o.idChecked)return{t:'Check ID',open:1,why:'Tick the ID check first.'};
  return{t:{Preparing:'Start preparing','Ready for pickup':'Mark ready for pickup','Out for delivery':'Hand to driver',Shipped:'Mark shipped',Completed:o.method==='pickup'?'Complete pickup':'Mark delivered'}[nx]};
}

function renderSide(){
  const nNew=S.orders.filter(o=>o.status==='New').length,nLow=lowStock().length;
  $('#side').innerHTML=`<div class="who"><b>${esc(S.settings.name)}</b><span>Store manager</span></div>`+SECS.map(([k,t,ic])=>`<button data-act="adGo" data-v="${k}" class="${AD===k?'on':''}" ${AD===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg><span>${t}</span>${k==='orders'&&nNew?`<span class="n">${nNew} <span>new</span></span>`:''}${k==='inventory'&&nLow?`<span class="n r">${nLow} <span>low</span></span>`:''}</button>`).join('')+`<div class="sync"><span>Register synced</span> <span data-sync>${ago(S.synced)}</span><button class="link" data-act="adminOut">Sign out of admin</button></div>`;
}

/* ---------- find anything: one box for orders, bottles, customers and settings ---------- */
const PLACES=[['settings','sStore','Store hours','open close time hours'],['settings','sStore','Store phone and address','phone address name'],['settings','sStore','Sales tax','tax'],['settings','sStore','Curbside pickup','curbside pickup ready minutes'],['settings','sDel','Delivery area and fees','zip delivery fee minimum driver'],['settings','sShip','Shipping states and fees','shipping ship fee states'],['settings','sCon','Card payments and register','stripe payments card pos register text messages'],['deals','','Deals and weekly ad','deal sale discount coupon promotion ad'],['rewards','rRules','Points rules','points rewards earn redeem loyalty'],['rewards','rTiers','Member tiers','tier gold level members'],['rewards','rBonus','Bonus points bottles','bonus extra points'],['reports','','Sales reports','report sales money revenue best sellers csv export'],['inventory','','Low stock','low out stock inventory']];
const digits=s=>String(s||'').replace(/\D/g,'');
const hits=(q,...f)=>{const w=plain(f.join(' '));return plain(q).every(t=>w.some(x=>x.startsWith(t)))};
const hitsPhone=(q,p)=>/^[\d\s()+.-]+$/.test(q)&&digits(q).length>2&&digits(p).includes(digits(q));
const findO=q=>S.orders.filter(o=>{const c=o.cust&&cust(o.cust)||o.guest||{};return hits(q,o.id,custName(o),o.status,HOW[o.method])||hitsPhone(q,c.phone)});
const findP=q=>{const s=S.products.filter(p=>/\d/.test(q)&&p.sku.toLowerCase().includes(q.trim().toLowerCase()));return s.length?s:search(q,S.products).list};
const findC=q=>S.customers.filter(c=>hits(q,c.name,c.email)||hitsPhone(q,c.phone));
function renderFind(){
  const q=$('#af').value.trim(),box=$('#afr');
  if(!plain(q).length){box.hidden=true;$('#afn').textContent='';return}
  const os=findO(q),ps=findP(q),cs=findC(q),pl=PLACES.filter(x=>hits(q,x[2],x[3],LOC()==='es-US'?tr(x[2])||'':''));
  const n=os.length+ps.length+cs.length+pl.length;
  const grp=(t,l,row,k)=>l.length?`<h3>${t}</h3>${l.slice(0,4).map(row).join('')}${l.length>4?`<button class="more" data-act="afAll" data-v="${k}">See all ${l.length}</button>`:''}`:'';
  box.innerHTML=grp('Go to',pl,x=>`<button data-act="afGo" data-v="${x[0]}" data-to="${x[1]}"><b>${x[2]}</b></button>`)
    +grp('Orders',os,o=>`<button data-act="odOpen" data-id="${esc(o.id)}"><b>${esc(o.id)}</b><span>${esc(custName(o))}</span><span class="st ${stCls(o.status)}">${esc(o.status)}</span><span class="e">${usd(o.total)}</span></button>`,'orders')
    +grp('Products',ps,p=>`<button data-act="pEdit" data-id="${p.id}">${pic(p)}<b>${pname(p)}</b><span class="stk ${stockCls(p)}">${stockTxt(p)}</span><span class="e">${money(unit(p))}</span></button>`,'inventory')
    +grp('Customers',cs,c=>`<button data-act="cOpen" data-id="${c.id}"><b>${esc(c.name)}</b><span>${esc(c.phone)}</span></button>`,'customers')
    ||`<p>Nothing found. Try an order number, a name, a phone number or a bottle.</p>`;
  box.hidden=false;$('#afn').textContent=n+(n===1?' result':' results');
}
function closeFind(){$('#afr').hidden=true}
A.afGo=el=>{const to=el.dataset.to;$('#af').value='';closeFind();location.hash='admin-'+el.dataset.v;if(!to)return;setTimeout(()=>{const t=$('#'+to);if(t){t.scrollIntoView({block:'start'});t.focus({preventScroll:true})}},80)};
A.afAll=el=>{const q=$('#af').value.trim(),v=el.dataset.v;$('#af').value='';closeFind();OQ=IQ=CQ='';if(v==='orders'){OQ=q;OTAB='all'}else if(v==='inventory'){IQ=q;ICAT='';ISHOW='all'}else CQ=q;if(AD===v)renderAdmin();else location.hash='admin-'+v};
A.noQ=()=>{OQ=IQ=CQ='';renderAdmin()};
const qChip=q=>q?`<button class="chip on" data-act="noQ"><span data-noi18n>“${esc(q)}”</span> <span>Clear</span></button>`:'';

/* ---------- today ---------- */
function orderRow(o){
  const n=nextStep(o),lead=o===todo()[0];
  return `<li class="adrow"><button class="omain" data-act="odOpen" data-id="${esc(o.id)}"><span class="o1"><b class="oid">${esc(o.id)}</b><span class="st ${stCls(o.status)}">${esc(o.status)}</span>${o.arrived&&o.status==='Ready for pickup'?'<span class="tag gold">Customer is here</span>':''}</span>
    <span class="o2"><b>${esc(custName(o))}</b><span class="oit">${o.items.map(i=>i.qty+' × '+esc(i.name)).join(', ')}</span></span>
    <span class="o3"><b>${HOW[o.method]}</b><span>${esc(o.slot||'')}</span>${o.curbside?'<span>Curbside</span>':''}</span>
    <span class="o4"><b>${usd(o.total)}</b><span>${needsWork(o)?ago(o.created):clock(o.created)}</span></span></button>
    ${n?`<button class="btn ${lead?'':'ghost'}" data-act="${n.open?'odOpen':'odAdv'}" data-id="${esc(o.id)}" data-row="1" aria-label="${n.t}, ${esc(o.id)}">${n.t}</button>`:''}</li>`;
}
const updown=(a,b,f)=>{if(!b)return '<span class="muted">None yesterday</span>';const d=a-b;return `<span class="${d>=0?'up':'down'}">${d>=0?'Up':'Down'} ${f(Math.abs(d))} from yesterday</span>`};
const bars=(days,label,all)=>{const mx=Math.max(...days.map(d=>d.v),1),top=days.find(d=>d.v===mx);return `<div class="vbars ${all?'all':''}" role="img" aria-label="Sales by day. ${top?`Highest: ${usd0(top.v)}`:''}">${days.map((d,i)=>`<div class="${i===days.length-1?'today':''}" title="${usd(d.v)}">${all||d.v===mx?`<b class="${d.v===mx?'mx':''}">${usd0(d.v)}</b>`:''}<i style="height:calc((100% - 64px)*${(d.v/mx).toFixed(4)})"></i><span>${label(d,i)}</span></div>`).join('')}</div>`};
const daySales=(n,L)=>[...Array(n)].map((_,i)=>{const k=addDays(today(),i-n+1);return{k,v:L.filter(o=>dayKey(o.created)===k).reduce((s,o)=>s+o.total,0)}});
function dashboard(){
  const L=live(),t0=sinceDays(1),y0=sinceDays(2),td=L.filter(o=>o.created>=t0),yd=L.filter(o=>o.created>=y0&&o.created<t0);
  const sum=a=>a.reduce((s,o)=>s+o.total,0),sT=sum(td),sY=sum(yd),open=todo(),low=lowStock();
  return `<div class="ahd"><h1>Today</h1><p>${new Date().toLocaleDateString(LOC(),{weekday:'long',month:'long',day:'numeric'})}</p></div>
  <div class="today"><div class="panel tnow"><div class="kpi tsum"><span>Online sales today</span><b class="v">${usd(sT)}</b>${updown(sT,sY,usd)}</div><div class="kpi"><span>Orders today</span><b class="v">${td.length}</b>${updown(td.length,yd.length,n=>n)}</div><div class="kpi"><span>Average order</span><b class="v">${usd(td.length?sT/td.length:0)}</b><span class="muted">Yesterday ${usd(yd.length?sY/yd.length:0)}</span></div></div>
  <div class="panel tord"><h2><span>${open.length} ${open.length===1?'order':'orders'} to handle</span><button class="link" data-act="adGo" data-v="orders">All orders</button></h2>${open.length?`<ul class="olist inner">${open.map(orderRow).join('')}</ul>`:'<p class="muted">All caught up. New orders appear here right away.</p>'}</div>
  <div class="panel tlow"><h2><span>${low.length} low on stock</span><button class="link" data-act="lowInv">All low stock</button></h2>${low.length?`<ul class="lowl fit">${low.slice(0,10).map(p=>`<li>${pic(p)}<span><b title="${pname(p)}">${pname(p)}</b><br><span class="stk ${stockCls(p)}">${stockTxt(p)}</span></span><input type="number" min="0" value="${p.stock}" data-inv="stock" data-id="${p.id}" id="lw${p.id}" aria-label="New count, ${pname(p)}"></li>`).join('')}</ul>`:'<p class="muted">Everything is well stocked.</p>'}</div>
  <div class="panel treg"><h2>Register activity</h2><ul class="feed fit">${S.feed.slice(0,6).map(f=>`<li><span>${esc(f.txt)}</span><span class="muted">${ago(f.t)}</span></li>`).join('')}</ul></div>
  <div class="panel week"><h2><span>Online sales, last 7 days</span><button class="link" data-act="adGo" data-v="reports">All reports</button></h2>${bars(daySales(7,L),d=>new Date(d.k+'T12:00').toLocaleDateString(LOC(),{weekday:'short'}),true)}</div></div>`;
}
/* on one-screen layouts a short list shows only the rows that fit whole; the full list is one link away */
function fitRows(){$$('#amain .fit').forEach(u=>{const k=[...u.children];k.forEach(l=>l.hidden=false);const end=u.getBoundingClientRect().bottom+1;k.map((l,i)=>i>0&&l.getBoundingClientRect().bottom>end).forEach((over,i)=>k[i].hidden=over)})}
window.addEventListener('resize',fitRows);document.fonts.ready.then(fitRows);

/* ---------- orders ---------- */
const OTABS=[['open','To do',needsWork],['New','New'],['Preparing','Preparing'],['ready','Ready or on the way',o=>['Ready for pickup','Out for delivery','Shipped'].includes(o.status)],['Completed','Completed'],['Cancelled','Cancelled'],['all','All',()=>true]];
function ordersSec(){
  const is=([k,,f])=>f||(o=>o.status===k),src=OQ?findO(OQ):S.orders,list=OTAB==='open'?todo().filter(o=>src.includes(o)):src.filter(is(OTABS.find(t=>t[0]===OTAB)));
  return `<div class="ahd"><h1>Orders</h1><p>Tap an order to see everything in it.</p></div>
  <div class="tabs">${qChip(OQ)}${OTABS.map(t=>`<button class="chip ${OTAB===t[0]?'on':''}" data-act="oTab" data-v="${t[0]}" aria-pressed="${OTAB===t[0]}"><span>${t[1]}</span> <span>${src.filter(is(t)).length}</span></button>`).join('')}</div>
  <div class="panel grow">${list.length?`<ul class="olist">${list.slice(0,80).map(orderRow).join('')}</ul>`:'<p class="muted">No orders here.</p>'}${list.length>80?'<p class="muted">Showing the newest 80. Use the search box to find older ones.</p>':''}</div>`;
}
function orderDetail(){
  const o=S.orders.find(x=>x.id===ODET);if(!o)return'';
  const c=o.cust?cust(o.cust):null,g=c||o.guest||{},n=nextStep(o),shut=!needsWork(o),ship=o.method==='shipping',ask=CONFIRM==='cancel'+o.id;
  return `<div class="dh"><div><h2>${esc(o.id)} <span class="st ${stCls(o.status)}">${esc(o.status)}</span></h2><span class="muted">${o.channel==='app'?'App':'Website'}, ${clock(o.created)}</span></div><button class="x" data-act="odClose" aria-label="Close">×</button></div>
  <div class="db">
    ${o.arrived&&o.status==='Ready for pickup'?`<div class="redeem"><b>Customer is here for curbside pickup.</b></div>`:''}
    <div class="grid2"><div><b>${esc(custName(o))}</b>${g.phone?`<br><a href="tel:${esc(digits(g.phone))}">${esc(g.phone)}</a>`:''}${g.email?`<br><span>${esc(g.email)}</span>`:''}</div>
    <div><b>${HOW[o.method]}</b>${o.curbside?', <span>Curbside</span>':''}<br><span>${esc(o.slot||'')}</span>${o.addr?`<br><span>${esc(o.addr)}</span>`:''}</div></div>
    <h3>Items to pick</h3>
    ${o.items.map(it=>{const p=prod(it.id),done=shut||o.picked.includes(it.id);return `<label class="pick ${done?'done':''}"><input type="checkbox" data-act="pickIt" data-o="${esc(o.id)}" data-id="${it.id}" ${done?'checked':''} ${shut?'disabled':''}>${pic(p)}<span class="tx"><b>${it.qty} × ${esc(it.name)}</b>${p?`<br><span class="muted">${esc(p.size)}, ${esc(p.sku)}</span>`:''}</span><b>${usd(it.price*it.qty)}</b></label>`}).join('')}
    ${o.status!=='Cancelled'&&(!ship||['Shipped','Completed'].includes(o.status))?`<h3>ID check</h3><label class="pick"><input type="checkbox" data-act="idChk" data-o="${esc(o.id)}" ${o.idChecked?'checked':''} ${shut?'disabled':''}><span class="tx"><b>${ship?'Carrier checked a 21+ photo ID':'Valid 21+ photo ID checked'}</b><br><span class="muted">${o.idAt?clock(o.idAt):ship?'Needed before you mark it delivered. Check the carrier’s delivery record.':'Required before handing over. Name must match the order.'}</span></span></label>`:''}
    <h3>Payment</h3><div class="sum"><div><span>Subtotal</span><span>${usd(o.sub)}</span></div>${o.saved?`<div class="g"><span>Deal savings</span><span>${usd(o.saved)}</span></div>`:''}${o.pv?`<div class="g"><span>Points redeemed (${o.ptsUsed})</span><span>−${usd(o.pv)}</span></div>`:''}${o.fee?`<div><span>Fee</span><span>${usd(o.fee)}</span></div>`:''}${o.tip?`<div><span>Tip</span><span>${usd(o.tip)}</span></div>`:''}<div><span>Tax</span><span>${usd(o.tax)}</span></div><div class="tot"><span>Total paid</span><span>${usd(o.total)}</span></div><div class="muted"><span>${/Pay$/.test(o.card||'')?esc(o.card):'Visa ending '+esc(o.card||'4242')}</span></div></div>
    ${c?`<p class="muted">${o.credited?`${o.earn} points added for ${esc(c.name)}.`:o.status==='Cancelled'?'No points (cancelled).':`${o.earn} points will be added when this order is completed.`}</p>`:''}
    <h3>History</h3><ul class="feed">${o.history.map(h=>`<li><b>${esc(h.s)}</b><span class="muted">${clock(h.t)}</span></li>`).join('')}</ul>
  </div>
  ${shut?'':`<div class="df">${ask?`<b>Cancel this order and refund ${usd(o.total)}?</b><div class="two"><button class="btn ghost" data-act="cfNo">Keep order</button><button class="btn bad" data-act="odCancel" data-id="${esc(o.id)}">Yes, cancel and refund</button></div>`:`${n.why?`<p>${n.why}</p>`:''}<div class="two"><button class="btn ghost" data-act="cfAsk" data-v="cancel${esc(o.id)}">Cancel order…</button><button class="btn gold" data-act="odAdv" data-id="${esc(o.id)}" ${n.open?'disabled':''}>${n.t}</button></div>`}</div>`}`;
}

/* ---------- inventory ---------- */
function inventorySec(){
  const F3={all:()=>true,low:p=>p.stock<=p.low,hidden:p=>p.visible===false},src=(IQ?findP(IQ):S.products).filter(p=>!ICAT||p.cat===ICAT),list=src.filter(F3[ISHOW]);
  if(ISHOW==='low')list.sort((a,b)=>a.stock-b.stock);
  const val=S.products.reduce((s,p)=>s+p.price*Math.max(0,p.stock),0),units=S.products.reduce((s,p)=>s+Math.max(0,p.stock),0);
  return `<div class="ahd"><h1>Inventory</h1><p>${units.toLocaleString('en-US')} units in the store, worth ${usd0(val)} at full price.</p></div>
  <div class="tabs">${qChip(IQ)}${[['all','All'],['low','Low or out'],['hidden','Hidden']].map(([k,t])=>`<button class="chip ${ISHOW===k?'on':''}" data-act="iShow" data-v="${k}" aria-pressed="${ISHOW===k}"><span>${t}</span> <span>${src.filter(F3[k]).length}</span></button>`).join('')}<select id="icat" aria-label="Category"><option value="">All categories</option>${cats().map(c=>`<option ${ICAT===c?'selected':''}>${c}</option>`).join('')}</select><span class="acts"><button class="btn ghost s" data-act="syncPos">Sync with register</button><button class="btn s" data-act="pEdit" data-id="new">Add product</button></span></div>
  <div class="panel grow">${list.length?`<table class="inv"><thead><tr><th colspan="2">Product</th><th>Price</th><th>In stock</th><th>Shown online</th><th></th></tr></thead><tbody>${list.map(p=>{const d=dealFor(p),on=p.visible!==false;return `<tr><td>${pic(p)}</td><td><b>${pname(p)}</b><br><span class="muted"><span>${esc(p.cat)}</span>, ${esc(p.size)}</span></td><td><b>${money(unit(p))}</b>${d?`<br><span class="muted">Usually ${money(p.price)}</span>`:''}</td><td><input type="number" min="0" value="${p.stock}" data-inv="stock" data-id="${p.id}" id="iv${p.id}" aria-label="In stock, ${pname(p)}">${p.stock<=p.low?`<span class="stk ${stockCls(p)}">${p.stock<=0?'Out':'Low'}</span>`:''}</td><td><button class="sw ${on?'on':''}" role="switch" aria-checked="${on}" data-act="pVis" data-id="${p.id}" aria-label="Show online, ${pname(p)}"></button></td><td><button class="btn s ghost" data-act="pEdit" data-id="${p.id}" aria-label="Edit ${pname(p)}">Edit</button></td></tr>`}).join('')}</tbody></table>`:'<p class="muted">No products here.</p>'}</div>`;
}
function editorHtml(){
  const p=EDIT;
  const f=(k,l,t='text',x='')=>`<label class="f">${l}<input data-ed="${k}" type="${t}" value="${esc(p[k]??'')}" ${x}></label>`;
  return `<div class="row between" style="margin-bottom:16px"><h2 style="font-size:24px">${p.id?'Edit product':'Add product'}</h2><button class="x" data-act="closeModal" aria-label="Close">×</button></div>
  <div class="editor"><div class="pv" id="edPv">${bottle(p,280)}</div><div style="display:grid;gap:12px">
    <div class="fg">${f('brand','Brand')}${f('name','Product name')}</div>
    <div class="fg"><label class="f">Category<select data-ed="cat">${['Wine','Whiskey','Vodka','Tequila','Rum','Gin','Liqueur','Beer','Seltzer'].map(c=>`<option ${p.cat===c?'selected':''}>${c}</option>`).join('')}</select></label>${f('size','Size')}</div>
    <div class="fg">${f('price','Price ($)','number','step="0.01" min="0"')}${f('stock','In stock','number','min="0"')}${f('low','Warn me when stock is at','number','min="0"')}${f('abv','ABV %','number','step="0.1" min="0"')}</div>
    ${f('origin','Origin')}
    <label class="f">Description<textarea data-ed="desc">${esc(p.desc||'')}</textarea></label>
    <label class="f">Tasting notes (comma separated)<input data-ed="notesTxt" value="${esc((p.notes||[]).join(', '))}"></label>
    <label class="f">Cocktail idea (optional)<input data-ed="cocktail" value="${esc(p.cocktail||'')}"></label>
    <h3 style="font-size:16px;margin-top:6px">Product photo</h3><div class="row"><label class="btn ghost s" style="cursor:pointer">Upload photo<input type="file" accept="image/*" data-edimg hidden></label>${p.img?'<button class="btn ghost s" data-act="pImgDel">Remove photo</button>':''}<span class="tiny muted">A photo replaces the drawing everywhere. PNG with a transparent or white background looks best.</span></div>
    <h3 style="font-size:16px;margin-top:6px">Bottle look (used when there's no photo)</h3>
    <div class="fg"><label class="f">Shape<select data-ed="shape">${Object.keys(SHAPES).map(s=>`<option value="${s}" ${p.shape===s?'selected':''}>${{bordeaux:'Wine (Bordeaux)',burgundy:'Wine (Burgundy)',sparkling:'Sparkling',square:'Square spirits',decanter:'Round decanter',vodka:'Tall slim',tequila:'Squat with wood cap',gin:'Gin',flask:'Flask',can:'Can'}[s]}</option>`).join('')}</select></label></div>
    <div class="row">${[['glass','Glass / liquid'],['label','Label'],['ink','Label text'],['cap','Cap']].map(([k,l])=>`<label class="f" style="font-weight:500">${l}<input type="color" data-ed="${k}" value="${esc(p[k]||'#222222')}"></label>`).join('')}</div>
    <div class="row">${[['staff','Staff pick'],['new','New'],['local','Local']].map(([k,l])=>`<label class="chk"><input type="checkbox" data-edtag="${k}" ${(p.tags||[]).includes(k)?'checked':''}>${l}</label>`).join('')}</div>
    <p class="err" id="edErr"></p>
    <div class="row"><button class="btn gold" data-act="pSave">${p.id?'Save changes':'Add product'}</button><button class="btn ghost" data-act="closeModal">Cancel</button></div>
  </div></div>`;
}

/* ---------- deals ---------- */
function dealsSec(){
  const ds=S.deals.slice().sort((a,b)=>['Live','Scheduled','Off','Ended'].indexOf(dealStatus(a))-['Live','Scheduled','Off','Ended'].indexOf(dealStatus(b)));
  return `<div class="ahd"><h1>Deals</h1><p>If two cover one item, the bigger discount wins.</p></div>
  <div class="dealbar"><a class="btn ghost s" href="#weekly-ad">Preview weekly ad</a><details class="panel"><summary class="btn">New deal</summary><form id="fDeal" class="fg" style="align-items:end"><label class="f">Name<input name="name" required placeholder="Friday wine night"></label><label class="f">Applies to<select name="target">${cats().map(c=>`<option value="cat:${c}">All ${c}</option>`).join('')}${S.products.map(p=>`<option value="p:${p.id}">${esc(p.brand+' '+p.name)}</option>`).join('')}</select></label><label class="f">Discount<select name="type"><option value="pct">Percent off</option><option value="amt">Dollars off each</option></select></label><label class="f">Amount<input name="val" type="number" min="0.5" step="0.5" value="10" required></label><label class="f">Starts<input name="start" type="date" value="${today()}" required></label><label class="f">Ends<input name="end" type="date" value="${addDays(today(),7)}" required></label><label class="chk"><input type="checkbox" name="banner">Feature on homepage</label><button class="btn gold">Create deal</button></form></details></div>
  <div class="panel grow"><div class="scroll"><table class="stack"><thead><tr><th>Deal</th><th>Applies to</th><th>Discount</th><th>Dates</th><th>Status</th><th>On</th><th>On homepage</th><th></th></tr></thead><tbody>${ds.map(d=>{const st=dealStatus(d),n=S.products.filter(p=>d.target==='p:'+p.id||d.target==='cat:'+p.cat).length;return `<tr><td><b>${esc(d.name)}</b></td><td><span>${esc(targetName(d.target))}</span>${d.target.startsWith('cat:')?` <span class="muted">(${n})</span>`:''}</td><td>${dealTxt(d)}</td><td class="sm">${new Date(d.start+'T12:00').toLocaleDateString(LOC(),{month:'short',day:'numeric'})} – ${new Date(d.end+'T12:00').toLocaleDateString(LOC(),{month:'short',day:'numeric'})}</td><td><span class="st ${st}">${st}</span></td><td><button class="sw ${d.active?'on':''}" role="switch" aria-checked="${!!d.active}" data-act="dTog" data-id="${d.id}" aria-label="Deal on, ${esc(d.name)}"></button></td><td><button class="sw ${d.banner?'on':''}" role="switch" aria-checked="${!!d.banner}" data-act="dBan" data-id="${d.id}" aria-label="On homepage, ${esc(d.name)}"></button></td><td>${CONFIRM==='del'+d.id?`<b>Delete this deal?</b><div class="row"><button class="btn s ghost" data-act="cfNo">Keep</button><button class="btn s bad" data-act="dDel" data-id="${d.id}">Yes, delete</button></div>`:`<button class="btn s ghost" data-act="cfAsk" data-v="del${d.id}" aria-label="Delete ${esc(d.name)}">Delete</button>`}</td></tr>`}).join('')||'<tr><td colspan="8" class="muted">No deals yet.</td></tr>'}</tbody></table></div></div>`;
}

/* ---------- rewards ---------- */
function rewardsSec(){
  const L=S.loyalty,t30=sinceDays(30),issued=S.log.filter(l=>l.t>=t30&&l.d>0).reduce((s,l)=>s+l.d,0),red=S.log.filter(l=>l.t>=t30&&l.d<0&&/Redeemed/.test(l.note)).reduce((s,l)=>s-l.d,0),out=S.customers.reduce((s,c)=>s+c.points,0);
  const tiers=[...L.tiers].sort((a,b)=>a.min-b.min);
  return `<div class="ahd"><h1>Rewards</h1><p>Changes apply right away.</p></div>
  <div class="kpis"><div class="kpi"><span class="muted sm">Members</span><span class="v">${S.customers.length}</span></div><div class="kpi"><span class="muted sm">Points given, 30 days</span><span class="v">${issued.toLocaleString()}</span></div><div class="kpi"><span class="muted sm">Points used, 30 days</span><span class="v">${red.toLocaleString()}</span><span class="tiny muted">${money(ptsVal(red))} in discounts</span></div><div class="kpi"><span class="muted sm">Points not used yet</span><span class="v">${out.toLocaleString()}</span><span class="tiny muted">worth ${money(ptsVal(out))}</span></div></div>
  <div class="cols3"><div class="panel" id="rRules" tabindex="-1"><h2>Points rules</h2><form id="fLoy" class="fg" style="align-items:end">
    <label class="f">Points for each $1 spent<input name="earn" type="number" min="0" step="0.5" value="${L.earn}"></label><label class="f">Points needed for a reward<input name="redeemPts" type="number" min="1" value="${L.redeemPts}"></label><label class="f">A reward is worth ($)<input name="redeemVal" type="number" min="0.5" step="0.5" value="${L.redeemVal}"></label><label class="f">Fewest points to use<input name="minRedeem" type="number" min="0" value="${L.minRedeem}"></label><label class="f">Most paid by points (%)<input name="maxPct" type="number" min="1" max="100" value="${L.maxPct}"></label><label class="f">Points for joining<input name="welcome" type="number" min="0" value="${L.welcome}"></label>
    <button class="btn">Save rules</button></form>
    <div class="redeem" style="margin-top:16px">${ICON.star}<span><span>A $60 order earns <b>${Math.floor(60*L.earn)} points</b> at the first tier.</span> <span>Customers get back about <b>${(L.earn/L.redeemPts*L.redeemVal*100).toFixed(1)}%</b> of what they spend.</span></span></div></div>
    <div class="panel" id="rTiers" tabindex="-1"><h2>Member tiers</h2><p class="sm muted" >Based on lifetime points. Higher tiers earn points faster.</p><form id="fTier" style="display:grid;gap:14px"><div class="row thd" style="flex-wrap:nowrap"><span style="flex:2">Name</span><span style="flex:1.2">Points needed</span><span style="flex:1">Points ×</span></div>${tiers.map((t,i)=>`<div class="row" style="flex-wrap:nowrap"><input name="n${i}" value="${esc(t.name)}" aria-label="Tier name" style="flex:2"><input name="m${i}" type="number" min="0" value="${t.min}" aria-label="Lifetime points needed" style="flex:1.2" ${i===0?'readonly':''}><input name="x${i}" type="number" min="1" step="0.05" value="${t.mult}" aria-label="Multiplier" style="flex:1"></div>`).join('')}<button class="btn ghost">Save tiers</button></form>
    <div class="hbars" style="margin-top:16px">${tiers.map(t=>{const n=S.customers.filter(c=>tierOf(c).name===t.name).length;return `<div><span>${esc(t.name)}</span><span class="t"><i style="width:${n/S.customers.length*100}%"></i></span><b>${n}</b></div>`}).join('')}</div></div>
  <div class="panel" id="rBonus" tabindex="-1"><h2>Bonus points bottles</h2><p class="sm muted" >Extra points per unit on top of the normal rate. Customers see a gold badge on these.</p>
    <form id="fBonus" class="row" style="margin-bottom:14px"><select name="id" style="flex:2;min-width:220px" aria-label="Product">${S.products.map(p=>`<option value="${p.id}">${esc(p.brand+' '+p.name)}</option>`).join('')}</select><input name="pts" type="number" min="1" value="25" style="flex:1;max-width:140px" aria-label="Extra points"><button class="btn">Add bonus</button></form>
    <div class="row" style="gap:12px">${Object.entries(L.bonus).filter(([id])=>prod(id)).map(([id,pts])=>{const p=prod(id);return `<div class="ocard row" style="width:auto;margin:0;flex-wrap:nowrap">${pic(p)}<div><b class="sm">${esc(p.brand)} ${esc(p.name)}</b><br><span style="color:var(--warn);font-weight:700">+${pts} pts each</span></div>${CONFIRM==='bon'+id?`<button class="btn s ghost" data-act="cfNo">Keep</button><button class="btn s bad" data-act="bDel" data-id="${id}">Yes, remove</button>`:`<button class="btn s ghost" data-act="cfAsk" data-v="bon${id}" aria-label="Remove bonus, ${pname(p)}">Remove</button>`}</div>`}).join('')||'<span class="muted">No bonus items yet.</span>'}</div></div></div>`;
}

/* ---------- customers ---------- */
let CQ='';
function customersSec(){
  const found=CQ?findC(CQ):S.customers,list=S.customers.filter(c=>found.includes(c)).map(c=>{const os=live().filter(o=>o.cust===c.id);return{c,n:os.length,spend:os.reduce((s,o)=>s+o.total,0),last:os.length?Math.max(...os.map(o=>o.created)):0}}).sort((a,b)=>b.spend-a.spend);
  return `<div class="ahd"><h1>Customers</h1><p>${list.length} members, biggest spenders first</p></div>
  ${CQ?`<div class="tabs">${qChip(CQ)}</div>`:''}<div class="panel grow"><div class="scroll"><table class="stack"><thead><tr><th>Customer</th><th>Tier</th><th>Points</th><th>Orders</th><th>Spent online</th><th>Last order</th></tr></thead><tbody>${list.map(({c,n,spend,last})=>`<tr class="click" data-act="cOpen" data-id="${c.id}"><td><button class="link" data-act="cOpen" data-id="${c.id}">${esc(c.name)}</button><br><span class="tiny muted">${esc(c.phone)}</span></td><td>${esc(tierOf(c).name)}</td><td><b>${c.points.toLocaleString()}</b>${pending(c.id)?`<br><span class="tiny muted">+${pending(c.id)} pending</span>`:''}</td><td>${n}</td><td>${usd(spend)}</td><td>${last?ago(last):'—'}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function custDetail(){
  const c=cust(CDET);if(!c)return'';const os=S.orders.filter(o=>o.cust===c.id),hist=S.log.filter(l=>l.cust===c.id);
  return `<div class="dh"><div><span class="muted tiny">${esc(tierOf(c).name)} member since ${new Date(c.joined).toLocaleDateString(LOC(),{month:'short',year:'numeric'})}</span><h2 style="font-size:24px">${esc(c.name)}</h2></div><button class="x" data-act="cClose" aria-label="Close">×</button></div>
  <div class="db" style="padding-top:14px"><div class="ocard sm">${esc(c.email)} · ${esc(c.phone)}<br><span class="muted">${esc(c.addr||'No address')}</span></div>
    <div class="kpis" style="grid-template-columns:repeat(3,1fr);margin:12px 0"><div class="kpi"><span class="tiny muted">Points</span><span class="v" style="font-size:24px">${c.points.toLocaleString()}</span></div><div class="kpi"><span class="tiny muted">Lifetime</span><span class="v" style="font-size:24px">${c.lifetime.toLocaleString()}</span></div><div class="kpi"><span class="tiny muted">Orders</span><span class="v" style="font-size:24px">${os.length}</span></div></div>
    <h3 style="font-size:17px;margin-bottom:8px">Adjust points</h3><form id="fAdj" class="row" style="flex-wrap:nowrap"><input name="d" type="number" placeholder="+50 or -50" required style="max-width:130px" aria-label="Points change"><input name="why" placeholder="Reason (shown to customer)" required aria-label="Reason"><button class="btn">Apply</button></form>
    <h3 style="font-size:17px;margin:18px 0 6px">Points history</h3>${hist.slice(0,10).map(l=>`<div class="li" style="padding:8px 0"><div class="tx">${esc(l.note)}<br><span class="muted tiny">${clock(l.t)}</span></div><b style="color:${l.d>0?'var(--ok)':'var(--bad)'}">${l.d>0?'+':''}${l.d}</b></div>`).join('')}
    <h3 style="font-size:17px;margin:18px 0 6px">Recent orders</h3>${os.slice(0,8).map(o=>`<div class="li" style="padding:8px 0;cursor:pointer" data-act="odOpen" data-id="${esc(o.id)}"><div class="tx"><b>${esc(o.id)}</b> · ${o.method}<br><span class="muted tiny">${clock(o.created)}</span></div><span class="st ${stCls(o.status)}">${esc(o.status)}</span><b style="margin-left:8px">${money(o.total)}</b></div>`).join('')||'<p class="muted">No orders.</p>'}</div>`;
}

/* ---------- reports ---------- */
function reportsSec(){
  const from=sinceDays(RANGE),pf=sinceDays(RANGE*2),L=live(),cur=L.filter(o=>o.created>=from),prev=L.filter(o=>o.created>=pf&&o.created<from);
  const rev=cur.reduce((s,o)=>s+o.total,0),prv=prev.reduce((s,o)=>s+o.total,0),pct=prv?Math.round((rev-prv)/prv*100):0;
  const days=[...Array(RANGE)].map((_,i)=>{const k=addDays(today(),i-RANGE+1);return{k,v:cur.filter(o=>dayKey(o.created)===k).reduce((s,o)=>s+o.total,0)}}),byM={Pickup:0,Delivery:0,Shipping:0};cur.forEach(o=>byM[HOW[o.method]]+=o.total);const mm=Math.max(...Object.values(byM),1);
  const byCat={},byProd={};cur.forEach(o=>o.items.forEach(i=>{const p=prod(i.id);const k=p?p.cat:'Other';byCat[k]=(byCat[k]||0)+i.price*i.qty;const b=byProd[i.id]||(byProd[i.id]={q:0,v:0});b.q+=i.qty;b.v+=i.price*i.qty}));
  const cs=Object.entries(byCat).sort((a,b)=>b[1]-a[1]),cm=cs.length?cs[0][1]:1;
  const ch={Website:cur.filter(o=>o.channel!=='app').reduce((s,o)=>s+o.total,0),App:cur.filter(o=>o.channel==='app').reduce((s,o)=>s+o.total,0)};
  const issued=S.log.filter(l=>l.t>=from&&l.d>0).reduce((s,l)=>s+l.d,0),red=cur.reduce((s,o)=>s+o.pv,0);
  const tp=Object.entries(byProd).sort((a,b)=>b[1].v-a[1].v).slice(0,10);
  return `<div class="ahd"><h1>Reports</h1><p>Online sales from the website and app.</p></div>
  <div class="tabs">${[7,14,30].map(n=>`<button class="chip ${RANGE===n?'on':''}" data-act="rRange" data-v="${n}" aria-pressed="${RANGE===n}">Last ${n} days</button>`).join('')}<span class="acts"><button class="btn ghost s" data-act="csv">Copy as CSV</button></span></div>
  <div class="rep"><div class="kpis"><div class="kpi"><span class="muted sm">Sales</span><span class="v">${usd(rev)}</span><span class="${pct>=0?'up':'down'}">${pct>=0?'Up':'Down'} ${Math.abs(pct)}% from the ${RANGE} days before</span></div><div class="kpi"><span class="muted sm">Orders</span><span class="v">${cur.length}</span><span class="tiny muted">${prev.length} in the ${RANGE} days before</span></div><div class="kpi"><span class="muted sm">Average order</span><span class="v">${money(cur.length?rev/cur.length:0)}</span></div><div class="kpi"><span class="muted sm">Points given</span><span class="v">${issued.toLocaleString()}</span><span class="tiny muted">${usd(red)} used as discounts</span></div></div>
  <div class="panel days"><h2>Sales by day</h2>${bars(days,(d,i)=>RANGE<=7||i%(RANGE>14?5:2)===0?new Date(d.k+'T12:00').toLocaleDateString(LOC(),{month:'numeric',day:'numeric'}):'',RANGE<=14)}</div>
  <div class="panel drinks"><h2>Sales by type of drink</h2><div class="hbars">${cs.map(([k,v])=>`<div><span>${esc(k)}</span><span class="t"><i style="width:${v/cm*100}%"></i></span><b>${usd0(v)}</b></div>`).join('')}</div></div>
  <div class="panel chan"><h2>Website or app</h2><div class="hbars">${Object.entries(ch).map(([k,v])=>`<div><span>${k}</span><span class="t"><i style="width:${v/Math.max(1,rev)*100}%"></i></span><b>${Math.round(v/Math.max(1,rev)*100)}%</b></div>`).join('')}</div><h2 class="next">Pickup, delivery or shipping</h2><div class="hbars">${Object.entries(byM).map(([k,v])=>`<div><span>${k}</span><span class="t"><i style="width:${v/mm*100}%"></i></span><b>${usd0(v)}</b></div>`).join('')}</div></div>
  <div class="panel best"><h2>Best sellers</h2><div class="scroll"><table class="stack"><thead><tr><th>Product</th><th>Sold</th><th>Sales</th><th>In stock</th></tr></thead><tbody>${tp.map(([id,b])=>{const p=prod(id);return `<tr><td><b>${p?esc(p.brand+' '+p.name):'Removed'}</b></td><td>${b.q}</td><td>${usd(b.v)}</td><td>${p?`<span class="stk ${stockCls(p)}">${p.stock}</span>`:''}</td></tr>`}).join('')}</tbody></table></div></div></div>`;
}

/* ---------- settings ---------- */
function settingsSec(){
  const ST=S.settings,hrs=(a,b,v)=>[...Array(b-a+1)].map((_,i)=>{const h=a+i;return `<option value="${h}" ${h===v?'selected':''}>${h%24===0?'Midnight':h===12?'Noon':h%12+(h<12?' am':' pm')}</option>`}).join('');
  return `<div class="ahd"><h1>Settings</h1><p>Hours, tax, delivery and shipping.</p></div>
  <form id="fSet"><div class="cols3"><div class="panel" id="sStore" tabindex="-1"><h2>Store</h2><div class="fg"><label class="f">Store name<input name="name" value="${esc(ST.name)}"></label><label class="f">Phone<input name="phone" value="${esc(ST.phone)}"></label><label class="f" style="grid-column:1/-1">Address<input name="address" value="${esc(ST.address)}"></label><label class="f">Opens<select name="open">${hrs(0,23,ST.open)}</select></label><label class="f">Closes<select name="close">${hrs(1,24,ST.close)}</select></label><label class="f">Sales tax %<input name="tax" type="number" step="0.001" min="0" value="${ST.tax}"></label><label class="f">Pickup ready in (min)<input name="pickupMins" type="number" min="5" value="${ST.pickupMins}"></label></div><label class="chk"><input type="checkbox" name="curbside" ${ST.curbside?'checked':''}>Offer curbside pickup</label></div>
  <div><div class="panel" id="sDel" tabindex="-1"><h2>Local delivery <label class="chk" style="font-size:14px;font-weight:600"><input type="checkbox" name="dOn" ${ST.delivery.on?'checked':''}>On</label></h2><div class="fg"><label class="f" style="grid-column:1/-1">ZIP codes we deliver to<input name="zips" value="${esc(ST.delivery.zips.join(', '))}"></label><label class="f">Fee ($)<input name="dFee" type="number" step="0.01" min="0" value="${ST.delivery.fee}"></label><label class="f">Free over ($)<input name="dFree" type="number" min="0" value="${ST.delivery.free}"></label><label class="f">Minimum ($)<input name="dMin" type="number" min="0" value="${ST.delivery.min}"></label></div></div>
    <div class="panel" id="sShip" tabindex="-1"><h2>Shipping <label class="chk" style="font-size:14px;font-weight:600"><input type="checkbox" name="sOn" ${ST.shipping.on?'checked':''}>On</label></h2><div class="fg"><label class="f" style="grid-column:1/-1">States we can legally ship to<input name="states" value="${esc(ST.shipping.states.join(', '))}"></label><label class="f">Fee ($)<input name="sFee" type="number" step="0.01" min="0" value="${ST.shipping.fee}"></label><label class="f">Free over ($)<input name="sFree" type="number" min="0" value="${ST.shipping.free}"></label></div><p class="tiny muted" style="margin:10px 0 0">Sample list only. Confirm the states with your licensing lawyer.</p></div></div>
  <div><div class="panel" id="sCon" tabindex="-1"><h2>Connections</h2><div class="ocard row between"><div><b>Stripe payments</b><br><span class="sm muted">Cards, Apple Pay and Google Pay</span></div><span class="tag ok">Connected · test mode</span></div><div class="ocard row between"><div><b>Point of sale</b><br><span class="sm muted">Live stock and in-store points</span></div><span class="tag ok">Connected · simulated</span></div><div class="ocard row between"><div><b>Text messages</b><br><span class="sm muted">Order status updates to customers</span></div><span class="tag soft">Not set up</span></div></div>
    <div class="panel"><h2>Demo data</h2><p class="sm muted" >Puts the sample catalog, orders and customers back the way they started.</p>${CONFIRM==='reset'?`<div class="row"><button type="button" class="btn" style="--plate:var(--bad)" data-act="resetDemo">Yes, reset everything</button><button type="button" class="btn ghost" data-act="cfNo">Keep my changes</button></div>`:'<button type="button" class="btn ghost" data-act="cfAsk" data-v="reset">Reset demo data…</button>'}</div></div>
  <div class="savebar"><button class="btn gold">Save settings</button></div></div></form>`;
}

/* ---------- render ---------- */
function adminLoginHtml(){return `<div class="panel" style="max-width:420px;margin:60px auto"><h1>Admin portal</h1><p class="muted">Staff sign-in. Local default: admin@store.local / admin</p><form id="fAdm" class="auth"><label class="f">Email<input name="email" type="email" required autocomplete="username"></label><label class="f">Password<input name="pw" type="password" required autocomplete="current-password"></label><p class="err" id="admErr" role="alert"></p><button class="btn gold block">Sign in</button></form></div>`}
function renderAdmin(){
  if($('#v-admin').hidden)return;
  if(!S.admin){$('#side').innerHTML='';$('#amain').innerHTML=adminLoginHtml();delete $('#amain').dataset.sec;return}
  renderSide();
  const m=$('#amain'),at=m.dataset.sec===AD?$$('#amain :is(.grow,.inner,.best .scroll)').map(e=>e.scrollTop):[];
  redraw(m,()=>m.innerHTML=({dashboard,orders:ordersSec,inventory:inventorySec,deals:dealsSec,rewards:rewardsSec,customers:customersSec,reports:reportsSec,settings:settingsSec}[AD]||dashboard)());
  if(m.dataset.sec!==AD){m.dataset.sec=AD;m.scrollTop=0}
  $$('#amain :is(.grow,.inner,.best .scroll)').forEach((e,i)=>e.scrollTop=at[i]||0);
  fitRows();
  /* on a phone each table row becomes a card, so every cell carries its column name */
  $$('#amain .stack').forEach(t=>{const h=[...t.tHead.rows[0].cells].map(c=>c.textContent);[...t.tBodies[0].rows].forEach(r=>[...r.cells].forEach((c,i)=>{if(i&&h[i])c.dataset.l=LOC()==='es-US'&&tr(h[i])||h[i]}))});
  for(const[on,id,fn]of[[ODET&&odSheet.open,'#odet',orderDetail],[CDET&&cdSheet.open,'#cdet',custDetail]])if(on){const el=$(id),y=(el.querySelector('.db')||{}).scrollTop;redraw(el,()=>el.innerHTML=fn());const b=el.querySelector('.db');if(b)b.scrollTop=y}
}
A.adGo=el=>{OQ=IQ=CQ='';location.hash=el.dataset.v==='dashboard'?'admin':'admin-'+el.dataset.v};
A.iShow=el=>{ISHOW=el.dataset.v;renderAdmin()};
A.lowInv=()=>{ISHOW='low';IQ=ICAT='';location.hash='admin-inventory'};
A.oTab=el=>{OTAB=el.dataset.v;renderAdmin()};
A.odOpen=el=>{closeFind();ODET=el.dataset.id;CONFIRM='';$('#odet').innerHTML=orderDetail();if(cdSheet.open)cdSheet.hide();drawerIn(el,'#odet');odSheet.show()};
A.odClose=()=>odSheet.hide();
const oUrl=(id,what)=>'/api/admin/orders/'+id.slice(1)+'/'+what;
A.pickIt=el=>act(oUrl(el.dataset.o,'pick'),{item:+el.dataset.id,checked:el.checked});
A.idChk=el=>act(oUrl(el.dataset.o,'id-check'),{checked:el.checked});
A.odAdv=async el=>{const o=S.orders.find(x=>x.id===el.dataset.id);if((nextStep(o)||{open:1}).open)return;const r=await act(oUrl(o.id,'advance'),{},'POST',({status:nx,order:o})=>nx==='Completed'&&o.cust?o.earn+' points credited to '+cust(o.cust).name:o.id+': '+nx);if(r&&el.dataset.row&&r.status==='Preparing')A.odOpen(el)};
A.cfAsk=el=>{CONFIRM=el.dataset.v;refresh();const b=$('[data-act=cfNo]');if(b)b.focus()};A.cfNo=()=>{CONFIRM='';refresh()};
A.odCancel=el=>{CONFIRM='';act(oUrl(el.dataset.id,'cancel'),{},'POST',({order:o})=>o.id+' cancelled. '+money(o.total)+' refunded (simulated).')};
A.syncPos=()=>act('/api/admin/pos-sync',{},'POST','Synced with the POS');
A.pVis=el=>act('/api/admin/products/'+el.dataset.id,{visible:prod(el.dataset.id).visible===false},'PATCH');
A.pEdit=el=>{closeFind();const id=el.dataset.id;EDIT=id==='new'?{id:0,brand:'',name:'',cat:'Wine',size:'750 ml',price:19.99,stock:12,low:6,abv:13,origin:'',desc:'',notes:[],cocktail:'',shape:'bordeaux',glass:'#2a3320',label:'#f4ecdc',ink:'#3d2416',cap:'#6b1229',tags:[]}:JSON.parse(JSON.stringify(prod(id)));openModal(editorHtml(),860)};
function readEditor(){$$('[data-ed]').forEach(i=>{const k=i.dataset.ed;let v=i.value;if(['price','stock','low','abv'].includes(k))v=+v;if(k==='notesTxt')EDIT.notes=v.split(',').map(s=>s.trim()).filter(Boolean);else EDIT[k]=v});EDIT.tags=$$('[data-edtag]').filter(i=>i.checked).map(i=>i.dataset.edtag)}
A.pSave=async()=>{readEditor();const e=EDIT;if(!e.brand||!e.name){$('#edErr').textContent='Add a brand and a product name.';return}if(!(e.price>0)){$('#edErr').textContent='Enter a price.';return}
  const body={...e,stock:Math.max(0,Math.round(e.stock||0)),low:Math.max(0,Math.round(e.low||0)),cocktail:e.cocktail||null,img:e.img||null};
  try{await api(e.id?'/api/admin/products/'+e.id:'/api/admin/products',body,e.id?'PATCH':'POST')}catch(x){$('#edErr').textContent=x.message;return}
  closeModal();await load().catch(()=>{});toast(e.id?'Saved '+e.brand+' '+e.name:'Added '+e.brand+' '+e.name+'. It’s live on the website and app.');refresh()};
const dUrl=id=>'/api/admin/deals/'+encodeURIComponent(id),dealOf=id=>S.deals.find(x=>x.id===id);
A.dTog=el=>act(dUrl(el.dataset.id),{active:!dealOf(el.dataset.id).active},'PATCH');
A.dBan=el=>act(dUrl(el.dataset.id),{banner:!dealOf(el.dataset.id).banner},'PATCH');
A.dDel=el=>{const d=dealOf(el.dataset.id);CONFIRM='';act(dUrl(d.id),{},'DELETE').then(r=>r&&toast('Deleted “'+d.name+'”',()=>act('/api/admin/deals',d)))};
/* rewards rules are saved as one object: copy, change, send */
const putLoy=(fn,msg)=>{const L=structuredClone(S.loyalty);fn(L);return act('/api/admin/loyalty',L,'PUT',msg)};
A.bDel=el=>{const id=el.dataset.id,v=S.loyalty.bonus[id];CONFIRM='';putLoy(L=>delete L.bonus[id]).then(r=>r&&toast('Bonus removed',()=>putLoy(L=>L.bonus[id]=v)))};
A.cOpen=el=>{closeFind();CDET=el.dataset.id;$('#cdet').innerHTML=custDetail();if(odSheet.open)odSheet.hide();drawerIn(el,'#cdet');cdSheet.show()};
A.cClose=()=>cdSheet.hide();
A.rRange=el=>{RANGE=+el.dataset.v;renderAdmin()};
A.csv=()=>{const from=sinceDays(RANGE),rows=[['order','date','customer','channel','fulfillment','items','subtotal','tax','fees','total','status']].concat(S.orders.filter(o=>o.created>=from).map(o=>[o.id,new Date(o.created).toISOString(),custName(o),o.channel,o.method,o.items.reduce((a,x)=>a+x.qty,0),o.sub,o.tax,r2(o.fee+o.tip),o.total,o.status]));const txt=rows.map(r=>r.map(v=>/[,"]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':v).join(',')).join('\n');navigator.clipboard.writeText(txt).then(()=>toast('Copied '+(rows.length-1)+' orders as CSV')).catch(()=>toast('Your browser blocked copying here'))};
A.resetDemo=()=>{CONFIRM='';CO=null;act('/api/admin/reset',{},'POST','Demo data reset')};
A.adminOut=async()=>{await api('/api/admin/logout',{}).catch(()=>{});S.atok='';save();try{await load()}catch(e){}refresh()};
function adminSubmit(f){
  const v=n=>f.elements[n]?f.elements[n].value.trim():'',num=n=>+v(n);
  if(f.id==='fAdm'){api('/api/admin/login',{email:v('email'),pw:v('pw')}).then(async r=>{S.atok=r.token;save();await load();refresh()},e=>$('#admErr').textContent=e.message);return}
  if(f.id==='fDeal'){if(v('end')<v('start')){toast('End date must be after the start date');return}const type=v('type'),val=Math.max(.5,num('val'));act('/api/admin/deals',{name:v('name'),target:v('target'),type,val:type==='pct'?Math.min(90,val):val,start:v('start'),end:v('end'),banner:f.elements.banner.checked},'POST',d=>dealStatus(d)==='Live'?'“'+d.name+'” is live now':'“'+d.name+'” is scheduled')}
  else if(f.id==='fLoy')putLoy(L=>{['earn','redeemPts','redeemVal','minRedeem','maxPct','welcome'].forEach(k=>{const n=num(k);if(!isNaN(n)&&n>=0)L[k]=n});L.redeemPts=Math.max(1,L.redeemPts);L.maxPct=Math.min(100,Math.max(1,L.maxPct))},'Rewards rules saved');
  else if(f.id==='fTier')putLoy(L=>{const T=[...L.tiers].sort((a,b)=>a.min-b.min);T.forEach((t,i)=>{t.name=v('n'+i)||t.name;t.min=i?Math.max(1,num('m'+i)):0;t.mult=Math.max(1,num('x'+i)||1)});L.tiers=T},'Tiers saved');
  else if(f.id==='fBonus')putLoy(L=>L.bonus[v('id')]=Math.max(1,Math.round(num('pts'))),'Bonus points added');
  else if(f.id==='fAdj'){const c=cust(CDET),d=Math.round(num('d'));if(!d)return;act('/api/admin/customers/'+encodeURIComponent(c.id)+'/points',{d,why:v('why')},'POST','Points updated for '+c.name)}
  else if(f.id==='fSet'){const ST=structuredClone(S.settings);ST.name=v('name')||ST.name;ST.phone=v('phone');ST.address=v('address');ST.open=Math.min(23,Math.max(0,num('open')));ST.close=Math.min(24,Math.max(ST.open+1,num('close')));ST.tax=Math.max(0,num('tax'));ST.pickupMins=Math.max(5,num('pickupMins'));ST.curbside=f.elements.curbside.checked;
    ST.delivery={on:f.elements.dOn.checked,zips:v('zips').split(/[\s,]+/).filter(z=>/^\d{5}$/.test(z)),fee:num('dFee'),free:num('dFree'),min:num('dMin')};
    ST.shipping={on:f.elements.sOn.checked,states:v('states').toUpperCase().split(/[\s,]+/).filter(s=>/^[A-Z]{2}$/.test(s)),fee:num('sFee'),free:num('sFree')};act('/api/admin/settings',ST,'PUT','Settings saved')}
}

A.pImgDel=()=>{readEditor();delete EDIT.img;openModal(editorHtml(),860)};
function loadPhoto(file){
  if(!file||!/^image\//.test(file.type)){toast('Choose an image file');return}
  const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const H=640,s=Math.min(1,H/im.height),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);
    let url;try{url=c.toDataURL('image/webp',.85)}catch(e){}if(!url||!url.startsWith('data:image/webp'))url=c.toDataURL('image/jpeg',.85);
    readEditor();EDIT.img=url;openModal(editorHtml(),860);toast('Photo added. Save to apply it.')};im.onerror=()=>toast('That image could not be read');im.src=r.result};r.readAsDataURL(file);
}
document.addEventListener('change',e=>{if(e.target.matches('[data-edimg]'))loadPhoto(e.target.files[0])});
