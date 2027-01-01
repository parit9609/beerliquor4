/* Shared state, pricing, points and orders used by the website, app and admin. */
const KEY='bls-local';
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

/* ---------- server ---------- */
// local dev serves the site on :3000 and the API on :8001; the Docker image serves both from one origin
const API=location.port==='3000'?location.protocol+'//'+location.hostname+':8001':'';
const GROUPS={Wine:['Wine'],Spirits:['Whiskey','Vodka','Tequila','Rum','Gin','Liqueur'],'Beer & Seltzer':['Beer','Seltzer']};
const LOCAL=['cart','fmode','zip','ageOk','tok','atok','keys'];/* kept in this browser; everything else comes from the server */
let S={cart:[],fmode:'pickup',zip:'',ageOk:false,tok:'',atok:'',keys:{},products:[],deals:[],customers:[],orders:[],log:[],feed:[],demo:[],session:null,admin:false,loyalty:{bonus:{},tiers:[]},settings:null,synced:0};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(LOCAL.map(k=>[k,S[k]]))))}catch(e){}};
async function api(path,body,method){
  const h={'Content-Type':'application/json'};if(S.tok)h.Authorization='Bearer '+S.tok;if(S.atok)h['X-Admin-Token']=S.atok;
  let r;
  try{r=await fetch(API+path,{method:method||(body===undefined?'GET':'POST'),headers:h,body:body===undefined?undefined:JSON.stringify(body)})}
  catch(e){throw new Error('Can’t reach the store server. Is the backend running on port 8001?')}
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||'Something went wrong. Please try again.');
  return j;
}
async function load(){
  Object.assign(S,await api('/api/state?keys='+encodeURIComponent(Object.values(S.keys).join(','))));
  if(S.tok&&!S.session){S.tok='';save()}if(S.atok&&!S.admin){S.atok='';save()}/* expired sign-ins */
}
/* run a change on the server, then reload and redraw. msg: toast text, or a function of the reply */
async function act(path,body,method,msg){
  try{const r=await api(path,body===undefined?{}:body,method);await load();if(msg)toast(typeof msg==='function'?msg(r):msg);refresh();return r}
  catch(e){toast(e.message);try{await load()}catch(_){}refresh();return null}
}
let JUST=null;/* order placed in this visit, for the thank-you banner */
async function sendOrder(body){
  try{const r=await api('/api/orders',body);if(!S.session)S.keys[r.order.id]=r.key;S.cart=[];JUST=r.order.id;save();await load();return r}
  catch(e){return{err:e.message}}
}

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
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
try{localStorage.removeItem('bls-v2')}catch(e){}/* the prototype's browser-only data */
