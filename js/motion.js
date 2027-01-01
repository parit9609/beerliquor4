/* Interruptible springs and draggable sheets (Apple-style: respond 1:1, hand off velocity, project momentum). */
const RM=matchMedia('(prefers-reduced-motion: reduce)');
function Spring(apply){
  let x=0,v=0,target=0,raf=0,last=0,opt={},done=null;
  const step=t=>{
    let dt=Math.min(.032,(t-last)/1000||.016);last=t;
    const k=Math.pow(2*Math.PI/opt.response,2),c=4*Math.PI*opt.damping/opt.response;
    for(let i=0;i<4;i++){const h=dt/4,a=-k*(x-target)-c*v;v+=a*h;x+=v*h}
    apply(x);
    if(Math.abs(x-target)<.4&&Math.abs(v)<8){x=target;v=0;apply(x);raf=0;const d=done;done=null;d&&d();return}
    raf=requestAnimationFrame(step);
  };
  return{
    get value(){return x},
    set(val){cancelAnimationFrame(raf);raf=0;x=val;v=0;apply(x)},
    stop(){cancelAnimationFrame(raf);raf=0},
    to(t,o={}){
      target=t;opt={response:o.response||.35,damping:o.damping==null?1:o.damping};done=o.done||null;
      if(o.velocity!=null)v=o.velocity;
      if(RM.matches){cancelAnimationFrame(raf);raf=0;x=t;v=0;apply(x);const d=done;done=null;d&&d();return}
      if(!raf){last=performance.now();raf=requestAnimationFrame(step)}
    }
  };
}
const project=(v,d=.998)=>(v/1000)*d/(1-d);
const rubber=(o,dim,c=.55)=>(o*dim*c)/(dim+c*Math.abs(o));

/* A panel that slides in along one axis and can be dragged or flicked away the same way it came. */
function Sheet(panel,{axis='x',scrim,grab,onClosed}){
  const size=()=>axis==='x'?panel.offsetWidth:panel.offsetHeight;
  const apply=x=>{panel.style.transform=axis==='x'?`translate3d(${x}px,0,0)`:`translate3d(0,${x}px,0)`;if(scrim){const p=1-Math.min(1,Math.max(0,x/size()));scrim.style.opacity=p}};
  const sp=Spring(apply);let open=false,drag=null;
  const api={
    get open(){return open},
    show(){panel.hidden=false;if(scrim)scrim.hidden=false;if(!open){sp.set(sp.value>0?sp.value:size())}open=true;if(RM.matches){panel.style.transition='opacity .2s';panel.style.opacity=1}sp.to(0,{response:.38})},
    hide(velocity){if(!open&&panel.hidden)return;open=false;sp.to(size(),{response:.32,velocity,done:()=>{panel.hidden=true;if(scrim)scrim.hidden=true;onClosed&&onClosed()}})}
  };
  panel.addEventListener('pointerdown',e=>{
    if(!open||e.button>0)return;
    const area=grab?e.target.closest(grab):panel;if(!area)return;
    if(e.target.closest('input,select,textarea,button,a,label')&&axis==='y')return;
    drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,base:sp.value,hist:[],live:false};
  });
  panel.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x0,dy=e.clientY-drag.y0,d=axis==='x'?dx:dy,o=axis==='x'?dy:dx;
    if(!drag.live){if(Math.abs(d)<10)return;if(Math.abs(o)>Math.abs(d)){drag=null;return}drag.live=true;drag.x0+=Math.sign(d)*10;drag.y0+=axis==='y'?Math.sign(d)*10:0;sp.stop();drag.base=sp.value;try{panel.setPointerCapture(e.pointerId)}catch(_){}}
    let pos=drag.base+(axis==='x'?e.clientX-drag.x0:e.clientY-drag.y0);
    if(pos<0)pos=-rubber(-pos,size());
    sp.set(pos);drag.hist.push([performance.now(),pos]);if(drag.hist.length>6)drag.hist.shift();
    e.preventDefault();
  });
  const end=e=>{
    if(!drag||e.pointerId!==drag.id)return;const dd=drag;drag=null;if(!dd.live)return;
    const h=dd.hist,a=h[0],b=h[h.length-1];const vel=a&&b&&b[0]>a[0]?(b[1]-a[1])/((b[0]-a[0])/1000):0;
    const land=sp.value+project(vel);
    if(land>size()*.45)api.hide(vel);else sp.to(0,{velocity:vel,damping:.8,response:.3});
    const block=ev=>{ev.stopPropagation();ev.preventDefault()};panel.addEventListener('click',block,{capture:true,once:true});setTimeout(()=>panel.removeEventListener('click',block,{capture:true}),50);
  };
  panel.addEventListener('pointerup',end);panel.addEventListener('pointercancel',end);
  return api;
}

/* The bottle flies to the cart in a curve: x and y run on different easings. The cart itself has already changed, so nothing waits for this. */
function flyToCart(from){
  const box=from&&from.closest('.bay,.deal,.pdp'),pic=box&&box.querySelector('.niche>img,.niche>svg'),cart=$(VIEW==='app'?'#abarSlot':'#cartBtn');
  if(!pic||RM.matches||!cart.animate)return()=>{};
  const a=pic.getBoundingClientRect(),b=cart.getBoundingClientRect(),h=Math.min(a.height,150),w=a.width*h/a.height;
  const x=document.createElement('div'),y=pic.cloneNode(true);
  x.className='fly';x.setAttribute('aria-hidden','true');
  x.style.cssText=`left:${a.left+(a.width-w)/2}px;top:${a.bottom-h}px;width:${w}px;height:${h}px`;x.append(y);
  const dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.bottom-h/2),t=400;
  return()=>{
    document.body.append(x);
    x.animate([{transform:'none'},{transform:`translateX(${dx}px)`}],{duration:t,easing:'cubic-bezier(.4,0,.9,.6)',fill:'forwards'});
    y.animate([{scale:1,opacity:1},{scale:.16,opacity:.3}],{duration:t,easing:'cubic-bezier(.6,0,.9,.5)',fill:'forwards'});
    y.animate([{translate:'0 0'},{translate:`0 ${dy}px`}],{duration:t,easing:'cubic-bezier(.1,.6,.4,1)',fill:'forwards'}).onfinish=()=>{
      x.remove();$('#cartN').animate([{transform:'translateY(5px)',opacity:.3},{transform:'none',opacity:1}],{duration:200,easing:'cubic-bezier(.2,0,0,1)'});
    };
  };
}
