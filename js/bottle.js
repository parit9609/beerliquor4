/* Draws a product as an illustrated bottle or can (SVG). */
let _bid=0;
const hx=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255]};
const mix=(a,b,t)=>{const A=hx(a),B=hx(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const lum=h=>{const[r,g,b]=hx(h);return(0.299*r+0.587*g+0.114*b)/255};
const xe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const SHAPES={
  bordeaux:{d:'M43 16H57V92C57 108 74 112 74 132V284Q74 292 66 292H34Q26 292 26 284V132C26 112 43 108 43 92Z',cap:['foil',42,12,16,56],lab:[28,168,44,74],hl:[31,130,5,150]},
  burgundy:{d:'M43 16H57V68C57 108 77 124 77 160V284Q77 292 69 292H31Q23 292 23 284V160C23 124 43 108 43 68Z',cap:['foil',42,12,16,52],lab:[26,180,48,70],hl:[28,150,5,132]},
  sparkling:{d:'M42 10H58V64C58 104 79 120 79 156V284Q79 292 71 292H29Q21 292 21 284V156C21 120 42 104 42 64Z',cap:['bubbly',40,6,20,96],lab:[24,186,52,62],hl:[26,150,5,132]},
  square:{d:'M40 44H60V88Q60 100 72 104Q82 108 82 120V284Q82 292 74 292H26Q18 292 18 284V120Q18 108 28 104Q40 100 40 88Z',cap:['screw',37,24,26,30],lab:[23,146,54,86],hl:[22,118,6,166]},
  decanter:{d:'M42 54H58V84C58 96 86 104 86 150V274Q86 292 68 292H32Q14 292 14 274V150C14 104 42 96 42 84Z',cap:['cork',37,26,26,34],lab:[22,168,56,66],hl:[20,132,6,140]},
  vodka:{d:'M44 12H56V96C56 110 70 112 70 128V284Q70 292 62 292H38Q30 292 30 284V128C30 112 44 110 44 96Z',cap:['screw',43,6,14,42],lab:[32,156,36,96],hl:[33,126,4,160]},
  tequila:{d:'M42 74H58V112C58 124 84 128 84 150V282Q84 292 74 292H26Q16 292 16 282V150C16 128 42 124 42 112Z',cap:['wood',31,32,38,46],lab:[21,172,58,74],hl:[20,148,6,134]},
  gin:{d:'M42 42H58V92L75 112V284Q75 292 67 292H33Q25 292 25 284V112L42 92Z',cap:['screw',38,22,24,28],lab:[29,148,42,94],hl:[29,116,5,168]},
  flask:{d:'M42 48H58V88C58 98 83 104 83 140V268Q83 292 60 292H40Q17 292 17 268V140C17 104 42 98 42 88Z',cap:['screw',39,26,22,30],lab:[23,158,54,72],hl:[22,128,6,146]},
  can:{d:'M27 126Q27 118 34 116H66Q73 118 73 126V284Q73 292 65 292H35Q27 292 27 284Z',lab:[27,150,46,112],hl:[31,124,4,160]}
};

function capSVG(kind,x,y,w,h,col,id){
  const g=`<linearGradient id="c${id}" x1="0" x2="1"><stop offset="0" stop-color="${mix(col,'#000000',.45)}"/><stop offset=".35" stop-color="${mix(col,'#ffffff',.25)}"/><stop offset=".6" stop-color="${col}"/><stop offset="1" stop-color="${mix(col,'#000000',.5)}"/></linearGradient>`;
  if(kind==='foil')return g+`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="url(#c${id})"/><rect x="${x}" y="${y+h-8}" width="${w}" height="2" fill="#000" opacity=".18"/><rect x="${x}" y="${y+6}" width="${w}" height="1.5" fill="#fff" opacity=".25"/>`;
  if(kind==='bubbly')return g+`<path d="M${x+2} ${y}H${x+w-2}Q${x+w} ${y} ${x+w} ${y+4}V${y+58}C${x+w} ${y+80} ${x+w+10} ${y+86} ${x+w+12} ${y+h}H${x-12}C${x-10} ${y+86} ${x} ${y+80} ${x} ${y+58}V${y+4}Q${x} ${y} ${x+2} ${y}Z" fill="url(#c${id})"/><rect x="${x}" y="${y+14}" width="${w}" height="10" fill="#000" opacity=".12"/>`;
  if(kind==='cork'||kind==='wood'){const wood=kind==='cork'?col:col;return g+`<rect x="${x+w*.2}" y="${y+h-6}" width="${w*.6}" height="10" fill="${mix(wood,'#000000',.3)}"/><rect x="${x}" y="${y}" width="${w}" height="${h-4}" rx="${kind==='wood'?10:6}" fill="url(#c${id})"/><rect x="${x+3}" y="${y+4}" width="${w-6}" height="2" rx="1" fill="#fff" opacity=".22"/>`}
  let r='';for(let i=1;i<6;i++)r+=`<rect x="${x+(w/6)*i-.4}" y="${y+2}" width=".8" height="${h-4}" fill="#000" opacity=".22"/>`;
  return g+`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="url(#c${id})"/>${r}`;
}
function wrapName(s,max){const w=s.split(' '),L=[];let c='';for(const x of w){if((c+' '+x).trim().length>max&&c){L.push(c);c=x}else c=(c+' '+x).trim()}if(c)L.push(c);return L.slice(0,3)}

function bottle(p,h=200,cls=''){
  if(p.img)return `<img fetchpriority="low" class="bt ${cls}" src="${p.img}" alt="${xe(p.brand+' '+p.name)}" style="height:${h}px;width:${Math.round(h*.45)}px">`;
  const S=SHAPES[p.shape]||SHAPES.bordeaux,id=++_bid,gl=p.glass,clear=lum(gl)>.82;
  const edge=clear?mix(gl,'#7d8c95',.55):mix(gl,'#000000',.55);
  let out=`<defs><linearGradient id="g${id}" x1="0" x2="1"><stop offset="0" stop-color="${edge}"/><stop offset=".16" stop-color="${mix(gl,'#000000',clear?.04:.18)}"/><stop offset=".3" stop-color="${mix(gl,'#ffffff',clear?.5:.28)}"/><stop offset=".45" stop-color="${gl}"/><stop offset=".82" stop-color="${mix(gl,'#000000',clear?.08:.28)}"/><stop offset="1" stop-color="${edge}"/></linearGradient></defs>`;
  out+=`<ellipse cx="50" cy="294" rx="${p.shape==='can'?26:32}" ry="4.5" fill="#000" opacity=".18"/>`;
  out+=`<path d="${S.d}" fill="url(#g${id})"/>`;
  const [lx,ly,lw,lh]=S.lab;
  if(p.shape==='can'){
    out+=`<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" fill="${p.label}"/><rect x="${lx}" y="${ly+lh-16}" width="${lw}" height="16" fill="${p.glass}" opacity=".9"/>`;
    out+=`<path d="M27 126Q27 118 34 116H66Q73 118 73 126Z" fill="#cfd4d8"/><rect x="27" y="124" width="46" height="4" fill="#9aa1a6"/><ellipse cx="50" cy="118" rx="13" ry="2" fill="#aab0b5"/>`;
    const b=p.brand.toUpperCase(),fs=Math.min(9.5,(lw-6)/(b.length*.72));
    out+=`<text x="50" y="${ly+28}" text-anchor="middle" font-family="-apple-system,system-ui,Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs.toFixed(1)}" fill="${p.ink}" letter-spacing=".3">${xe(b)}</text>`;
    wrapName(p.name,11).forEach((l,i)=>out+=`<text x="50" y="${ly+46+i*10}" text-anchor="middle" font-family="-apple-system,system-ui,Helvetica,Arial,sans-serif" font-weight="700" font-size="7.5" fill="${p.ink}">${xe(l)}</text>`);
    out+=`<text x="50" y="${ly+lh-5}" text-anchor="middle" font-family="-apple-system,system-ui,Helvetica,Arial,sans-serif" font-weight="700" font-size="6" fill="#fff">${xe((p.size.split('·')[0]||'').trim().toUpperCase())}</text>`;
    out+=`<rect x="${S.hl[0]}" y="${S.hl[1]}" width="${S.hl[2]}" height="${S.hl[3]}" rx="2" fill="#fff" opacity=".35"/>`;
  }else{
    const [k,cx,cy,cw,ch]=S.cap;
    out+=capSVG(k,cx,cy,cw,ch,p.cap||'#222222',id);
    out+=`<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="2" fill="${p.label}"/><rect x="${lx+2.5}" y="${ly+2.5}" width="${lw-5}" height="${lh-5}" rx="1" fill="none" stroke="${p.ink}" stroke-width=".6" opacity=".55"/>`;
    const b=p.brand.toUpperCase(),bfs=Math.min(8.5,(lw-8)/(b.length*.66));
    out+=`<text x="50" y="${ly+lh*.24}" text-anchor="middle" font-family="-apple-system,system-ui,Helvetica,Arial,sans-serif" font-weight="700" font-size="${bfs.toFixed(1)}" fill="${p.ink}" letter-spacing=".4">${xe(b)}</text>`;
    out+=`<rect x="${50-lw*.18}" y="${ly+lh*.33}" width="${lw*.36}" height=".7" fill="${p.ink}" opacity=".6"/>`;
    const lines=wrapName(p.name,Math.max(8,Math.round(lw/4.4))),longest=Math.max(...lines.map(l=>l.length)),nfs=Math.max(4.6,Math.min(8,(lw-6)/(longest*.55)));
    const top=ly+lh*.33+nfs*1.5;
    lines.forEach((l,i)=>out+=`<text x="50" y="${(top+i*nfs*1.2).toFixed(1)}" text-anchor="middle" font-family="-apple-system,system-ui,Helvetica,Arial,sans-serif" font-weight="600" font-size="${nfs.toFixed(1)}" fill="${p.ink}">${xe(l)}</text>`);
    out+=`<text x="50" y="${ly+lh-6}" text-anchor="middle" font-family="-apple-system,system-ui,Helvetica,Arial,sans-serif" font-size="4.6" font-weight="600" fill="${p.ink}" opacity=".8" letter-spacing=".3">${xe(p.size.toUpperCase())} · ${p.abv}% ALC</text>`;
    out+=`<rect x="${S.hl[0]}" y="${S.hl[1]}" width="${S.hl[2]}" height="${S.hl[3]}" rx="2.5" fill="#fff" opacity="${clear?.6:.28}"/>`;
    out+=`<rect x="${S.hl[0]+S.hl[2]+2}" y="${S.hl[1]+20}" width="1.4" height="${S.hl[3]-50}" rx=".7" fill="#fff" opacity=".18"/>`;
  }
  return `<svg class="bt ${cls}" viewBox="0 0 100 300" width="${Math.round(h/3)}" height="${h}" role="img" aria-label="${xe(p.brand+' '+p.name)}">${out}</svg>`;
}

/* Bottle for the carved shelf: admin photo, then assets/bottles, then the drawn bottle. */
function shelfBottle(p){
  const src=p.img||(CATALOG.some(c=>c.id===p.id)?`assets/bottles/${String(p.id).padStart(2,'0')}.webp`:'');
  if(!src)return bottle(p,300);
  return `<img fetchpriority="low" src="${src}" alt=""><span class="refl"><img fetchpriority="low" src="${src}" alt=""></span>`;
}
