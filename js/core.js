/* Shared state, pricing, points and orders used by the website, app and admin. */
const KEY='bls-v2';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=xe;
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const money=n=>'$'+(+n||0).toFixed(2);
const pad=n=>String(n).padStart(2,'0');
const now=()=>Date.now();
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return dstr(d)};
const ago=t=>{const s=Math.max(0,Math.round((now()-t)/1000));if(s<60)return s+'s ago';const m=Math.round(s/60);if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' hr ago';const d=Math.round(h/24);return d+' day'+(d>1?'s':'')+' ago'};
const clock=t=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const dayLbl=t=>new Date(t).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const A={};/* action handlers: data-act="name" */

function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- seed ---------- */
function seed(){
  const R=rng(42),pick=a=>a[Math.floor(R()*a.length)];
  const t0=today();
  S={v:3,
    products:CATALOG.map(p=>({...p,notes:[...p.notes],tags:[...p.tags]})),
    deals:[
      {id:'d1',name:'Whiskey Wednesday',target:'cat:Whiskey',type:'pct',val:15,start:addDays(t0,-3),end:addDays(t0,4),active:true,banner:true},
      {id:'d2',name:'Rosé all day',target:'p:3',type:'pct',val:20,start:addDays(t0,-10),end:addDays(t0,20),active:true,banner:false},
      {id:'d3',name:'Local beer weekend',target:'cat:Beer',type:'amt',val:2,start:addDays(t0,-1),end:addDays(t0,5),active:true,banner:false},
      {id:'d4',name:'Margarita month',target:'p:18',type:'pct',val:12,start:addDays(t0,-5),end:addDays(t0,25),active:true,banner:false},
      {id:'d5',name:'New Year bubbles',target:'p:8',type:'amt',val:10,start:addDays(t0,8),end:addDays(t0,18),active:true,banner:false}
    ],
    loyalty:{earn:1,redeemPts:100,redeemVal:5,minRedeem:100,maxPct:50,welcome:100,bonus:{10:75,30:20,25:40,13:100},
      tiers:[{name:'Classic',min:0,mult:1},{name:'Gold',min:1000,mult:1.25},{name:'Reserve',min:2500,mult:1.5}]},
    settings:{name:'Beer & Liquor Store',address:'4622 Hypoluxo Road, Lake Worth Beach, FL 33463',phone:'(561) 555-0100',open:9,close:22,tax:6.5,pickupMins:30,curbside:true,
      delivery:{on:true,zips:['33463','33467','33461','33462','33460','33436'],fee:5.99,free:75,min:25},
      shipping:{on:true,states:['FL'],fee:14.99,free:150}},
    customers:SAMPLE_CUSTOMERS.map(([id,name,email,phone,addr],i)=>({id,name,email,phone,addr,pw:'demo',points:0,lifetime:0,joined:now()-(400-i*30)*864e5,card:'4242',dob:(1975+i*2)+'-0'+(1+i%9)+'-1'+(i%9)})),
    orders:[],log:[],feed:[],cart:[],session:null,fmode:'pickup',zip:'',synced:now(),ageOk:false,seq:1000};
  // a month of order history
  const methods=['pickup','pickup','pickup','delivery','delivery','shipping'];
  for(let d=30;d>=0;d--){
    const n=d===0?6:2+Math.floor(R()*5);
    for(let k=0;k<n;k++){
      const c=pick(S.customers),method=pick(methods),lines=[];
      const ni=1+Math.floor(R()*3);
      for(let j=0;j<ni;j++){const p=pick(S.products);if(!lines.find(l=>l.id===p.id))lines.push({id:p.id,qty:p.cat==='Beer'||p.cat==='Seltzer'?1:1+Math.floor(R()*2)})}
      const use=c.points>=200&&R()<.3;
      const q=quote({lines,method,usePts:use,cid:c.id,tip:method==='delivery'?15:0});
      const t=new Date();t.setDate(t.getDate()-d);t.setHours(d===0?Math.max(10,t.getHours()-6+k):11+Math.floor(R()*10),Math.floor(R()*60),0,0);
      let status='Completed';
      if(d===0)status=['Completed','Completed','Ready for pickup','Preparing','New','New'][k]||'New';
      if(d===0&&status==='Ready for pickup'&&method!=='pickup')status=method==='delivery'?'Out for delivery':'Shipped';
      if(d>0&&R()<.04)status='Cancelled';
      if(status==='Cancelled'&&use)continue;
      const o=mkOrder(q,{cust:c.id,method,status,created:Math.min(t.getTime(),now()-60000*(6-k)),slot:method==='pickup'?'ASAP':method==='delivery'?'2–4 pm':'',addr:method==='pickup'?'':c.addr,channel:R()<.45?'app':'web',card:'4242'});
      if(q.used){c.points-=q.used;S.log.push({cust:c.id,t:o.created,d:-q.used,note:'Redeemed on order '+o.id})}
      if(status==='Completed')credit(o,o.created+3*3600e3,true);
    }
  }
  S.customers.forEach(c=>{if(c.lifetime<300){c.points+=S.loyalty.welcome;c.lifetime+=S.loyalty.welcome;S.log.push({cust:c.id,t:c.joined,d:S.loyalty.welcome,note:'Welcome bonus'})}});
  S.orders.sort((a,b)=>b.created-a.created);S.log.sort((a,b)=>b.t-a.t);
  S.feed=[{t:now()-180000,txt:'In-store sale: 2 × Brick Lane West Coast IPA'},{t:now()-420000,txt:'In-store sale: 1 × Old Harbor Kentucky Straight Bourbon'},{t:now()-900000,txt:'Delivery received: 24 × Northfrost Vodka'}];
  return S;
}
let S=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};

/* ---------- lookups ---------- */
const prod=id=>S.products.find(p=>p.id==id);
const cust=id=>S.customers.find(c=>c.id==id);
const me=()=>S.session?cust(S.session):null;
const cats=()=>[...new Set(S.products.map(p=>p.cat))];
const groupOf=cat=>Object.keys(GROUPS).find(g=>GROUPS[g].includes(cat))||'Spirits';
const shown=()=>S.products.filter(p=>p.visible!==false);

/* ---------- deals + pricing ---------- */
function dealStatus(d){const t=today();if(!d.active)return'Off';if(t<d.start)return'Scheduled';if(t>d.end)return'Ended';return'Live'}
const dealOff=(d,p)=>d.type==='pct'?p.price*d.val/100:Math.min(p.price,d.val);
function dealFor(p){let b=null;for(const d of S.deals)if(dealStatus(d)==='Live'&&(d.target==='p:'+p.id||d.target==='cat:'+p.cat)&&(!b||dealOff(d,p)>dealOff(b,p)))b=d;return b}
const unit=p=>{const d=dealFor(p);return d?r2(p.price-dealOff(d,p)):p.price};
const dealTxt=d=>d.type==='pct'?d.val+'% off':'$'+d.val+' off';
const targetName=t=>{const[k,v]=t.split(':');return k==='cat'?'All '+v:(prod(v)?prod(v).brand+' '+prod(v).name:'Removed item')};
const stockCls=p=>p.stock<=0?'out':p.stock<=p.low?'low':'ok';
const stockTxt=p=>p.stock<=0?'Out of stock':p.stock<=p.low?'Only '+p.stock+' left':p.stock+' in stock';

/* ---------- points ---------- */
const ptsVal=pts=>r2(pts/S.loyalty.redeemPts*S.loyalty.redeemVal);
function tierOf(c){const T=[...S.loyalty.tiers].sort((a,b)=>a.min-b.min);let t=T[0];for(const x of T)if((c?c.lifetime:0)>=x.min)t=x;return t}
function nextTier(c){const T=[...S.loyalty.tiers].sort((a,b)=>a.min-b.min);return T.find(x=>x.min>(c?c.lifetime:0))||null}
const pending=cid=>S.orders.filter(o=>o.cust===cid&&!o.credited&&o.status!=='Cancelled').reduce((a,o)=>a+o.earn,0);
function credit(o,t,silent){
  if(o.credited||!o.cust)return;const c=cust(o.cust);if(!c)return;
  c.points+=o.earn;c.lifetime+=o.earn;o.credited=true;
  S.log.unshift({cust:c.id,t:t||now(),d:o.earn,note:'Earned on order '+o.id});
}

/* ---------- quote ---------- */
function quote({lines,method,usePts,cid,tip}){
  const L=S.loyalty,ST=S.settings,c=cid?cust(cid):null;
  const rows=lines.map(l=>{const p=prod(l.id);return p?{p,qty:l.qty,u:unit(p)}:null}).filter(Boolean);
  const orig=r2(rows.reduce((a,r)=>a+r.p.price*r.qty,0)),sub=r2(rows.reduce((a,r)=>a+r.u*r.qty,0));
  let fee=0;
  if(method==='delivery')fee=sub>=ST.delivery.free||!sub?0:ST.delivery.fee;
  if(method==='shipping')fee=sub>=ST.shipping.free||!sub?0:ST.shipping.fee;
  let maxPts=0;
  if(c&&L.redeemPts>0&&L.redeemVal>0){const steps=Math.floor(Math.min(c.points/L.redeemPts,(sub*L.maxPct/100)/L.redeemVal));maxPts=steps*L.redeemPts;if(maxPts<L.minRedeem)maxPts=0}
  const used=usePts?maxPts:0,pv=ptsVal(used),tax=r2((sub-pv)*ST.tax/100),tipAmt=method==='delivery'?r2(sub*(tip||0)/100):0;
  const total=r2(sub-pv+tax+fee+tipAmt);
  const mult=c?tierOf(c).mult:1;
  const bonus=rows.reduce((a,r)=>a+(L.bonus[r.p.id]||0)*r.qty,0);
  const earn=Math.floor((sub-pv)*L.earn*mult)+bonus;
  return{rows,orig,sub,saved:r2(orig-sub),fee,maxPts,used,pv,tax,tip:tipAmt,total,earn,bonus,mult,count:rows.reduce((a,r)=>a+r.qty,0)};
}

/* ---------- orders ---------- */
const FLOW={pickup:['New','Preparing','Ready for pickup','Completed'],delivery:['New','Preparing','Out for delivery','Completed'],shipping:['New','Preparing','Shipped','Completed']};
const custStatus=(o,s=o.status)=>s==='Completed'?(o.method==='pickup'?'Picked up':'Delivered'):s==='New'?'Order placed':s;
const stCls=s=>s.split(' ')[0];
function mkOrder(q,o){
  const order={id:'#'+(++S.seq),items:q.rows.map(r=>({id:r.p.id,name:r.p.brand+' '+r.p.name,qty:r.qty,price:r.u,orig:r.p.price})),
    sub:q.sub,saved:q.saved,ptsUsed:q.used,pv:q.pv,tax:q.tax,fee:q.fee,tip:q.tip,total:q.total,earn:o.cust?q.earn:0,credited:false,idChecked:o.status==='Completed',
    history:[{s:'New',t:o.created}],picked:[],...o};
  if(o.status!=='New'){const fl=FLOW[o.method];const i=fl.indexOf(o.status);for(let k=1;k<=Math.max(i,0);k++)order.history.push({s:fl[k],t:o.created+k*25*60000});if(o.status==='Cancelled')order.history.push({s:'Cancelled',t:o.created+20*60000})}
  S.orders.unshift(order);return order;
}
function placeOrder({method,slot,curbside,addr,zip,usePts,tip,guest,channel,card}){
  for(const l of S.cart){const p=prod(l.id);if(!p||p.stock<l.qty)return{err:(p?p.brand+' '+p.name:'An item')+' just sold out in the store. Please update your cart.'}}
  const c=me(),q=quote({lines:S.cart,method,usePts,cid:c&&c.id,tip});
  q.rows.forEach(r=>r.p.stock-=r.qty);
  const o=mkOrder(q,{cust:c?c.id:null,guest:c?null:guest,method,status:'New',created:now(),slot,curbside:!!curbside,addr:method==='pickup'?'':addr,zip,channel,card});
  if(q.used){c.points-=q.used;S.log.unshift({cust:c.id,t:now(),d:-q.used,note:'Redeemed on order '+o.id})}
  S.cart=[];S.feed.unshift({t:now(),txt:'New '+channel+' order '+o.id+' · '+money(o.total)});
  save();return{order:o};
}
function advance(o){
  const fl=FLOW[o.method],nx=fl[fl.indexOf(o.status)+1];if(!nx)return;
  o.status=nx;o.history.push({s:nx,t:now()});
  if(nx==='Completed')credit(o);
  save();return nx;
}
function cancelOrder(o){
  if(['Completed','Cancelled'].includes(o.status))return;
  o.status='Cancelled';o.history.push({s:'Cancelled',t:now()});
  o.items.forEach(i=>{const p=prod(i.id);if(p)p.stock+=i.qty});
  if(o.ptsUsed&&o.cust){const c=cust(o.cust);if(c){c.points+=o.ptsUsed;S.log.unshift({cust:c.id,t:now(),d:o.ptsUsed,note:'Returned from cancelled order '+o.id})}}
  S.feed.unshift({t:now(),txt:'Order '+o.id+' cancelled · stock returned'});save();
}

/* ---------- time slots ---------- */
const hr=h=>{const x=h%12||12;return x+(h<12||h===24?' am':' pm')};
function slots(method){
  const ST=S.settings,d=new Date(),h=d.getHours()+d.getMinutes()/60,out=[];
  const open=h>=ST.open&&h<ST.close-.5;
  if(method==='pickup'){
    if(open)out.push({id:'ASAP',label:'ASAP',sub:'Ready in ~'+ST.pickupMins+' min'});
    for(let x=Math.max(ST.open,Math.ceil(h+1));x<ST.close;x++)out.push({id:'Today '+hr(x),label:hr(x),sub:'Today'});
    if(out.length<5)for(let x=ST.open+1;x<ST.close&&out.length<8;x+=2)out.push({id:'Tomorrow '+hr(x),label:hr(x),sub:'Tomorrow'});
  }else if(method==='delivery'){
    if(open&&h<ST.close-1.5)out.push({id:'Within 1 hour',label:'Within 1 hr',sub:'Fastest'});
    for(let x=Math.max(ST.open+1,Math.ceil(h+1));x+2<=ST.close;x+=2)out.push({id:'Today '+hr(x)+'–'+hr(x+2),label:hr(x)+'–'+hr(x+2),sub:'Today'});
    if(out.length<4)for(let x=ST.open+2;x+2<=ST.close&&out.length<7;x+=2)out.push({id:'Tomorrow '+hr(x)+'–'+hr(x+2),label:hr(x)+'–'+hr(x+2),sub:'Tomorrow'});
  }
  return out;
}
const isOpen=()=>{const h=new Date().getHours();return h>=S.settings.open&&h<S.settings.close};
const hoursTxt=()=>hr(S.settings.open)+'–'+hr(S.settings.close);

/* ---------- cart ---------- */
const inCart=id=>(S.cart.find(l=>l.id==id)||{qty:0}).qty;
const cartCount=()=>S.cart.reduce((a,l)=>a+l.qty,0);
function setQty(id,q,quiet){
  const p=prod(id);if(!p)return false;
  if(q>p.stock){toast('Only '+p.stock+' of '+p.brand+' '+p.name+' in stock right now');return false}
  const l=S.cart.find(x=>x.id==id);
  if(q<=0)S.cart=S.cart.filter(x=>x.id!=id);else if(l)l.qty=q;else S.cart.push({id:p.id,qty:q});
  save();if(!quiet&&q>0&&(!l||q>l.qty))toast('Added to cart: '+p.brand+' '+p.name,'cart');
  return true;
}

/* ---------- ui helpers ---------- */
let _tt,_undo=null;
A.undo=()=>{const f=_undo;_undo=null;$('#toast').hidden=true;if(f){f();save();refresh()}};
function toast(m,act){
  let t=$('#toast');t.hidden=false;_undo=typeof act==='function'?act:null;
  t.innerHTML=`<span>${esc(m)}</span>${act==='cart'&&!$('#v-store').hidden?'<button class="link" style="color:var(--gold2)" data-act="openCart">View cart</button>':''}${_undo?'<button class="link" style="color:var(--gold2)" data-act="undo">Undo</button>':''}`;
  t.style.animation='none';void t.offsetWidth;t.style.animation='';
  clearTimeout(_tt);_tt=setTimeout(()=>t.hidden=true,3400);
}
function openModal(html,w){$('#mbox').innerHTML=html;$('#mbox').style.width=w?`min(${w}px,100%)`:'';$('#modal').hidden=false;const f=$('#mbox').querySelector('input,button');if(f)setTimeout(()=>f.focus(),30)}
function closeModal(){$('#modal').hidden=true}
const ICON={
  pickup:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l1.5-5h15L21 9M3 9h18v11H3zM9 20v-6h6v6"/></svg>',
  delivery:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6h11v10H2zM13 10h4l4 4v2h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
  shipping:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/></svg>',
  id:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2.5"/><path d="M13 10h5M13 14h4"/></svg>',
  star:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
  lock:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  search:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  check:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  live:'<span class="dot"></span>'
};
function barcode(seed){let x=0,s='';const R=rng(seed);for(let i=0;i<46;i++){const w=1+Math.floor(R()*3);if(i%2===0)s+=`<rect x="${x}" y="0" width="${w}" height="40" fill="#201a1b"/>`;x+=w}return`<svg viewBox="0 0 ${x} 40" width="100%" height="44" preserveAspectRatio="none">${s}</svg>`}

/* ---------- load ---------- */
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){S=null}
if(!S||S.v!==3||!Array.isArray(S.products))S=seed();
