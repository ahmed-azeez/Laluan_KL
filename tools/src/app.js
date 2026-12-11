(()=>{
'use strict';
const NS='http://www.w3.org/2000/svg';
const MAP={x:15,y:225,w:1165,h:1240};
const $=s=>document.querySelector(s);
const svg=$('#map'),vp=$('#vp'),ov=$('#ov'),lbl=$('#lbl'),veil=$('#veil'),wrap=$('#mapwrap');
const el=(t,a={},p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- network model ---------- */
const LBY={};LINES.forEach(L=>LBY[L.id]=L);
const ST={};
LINES.forEach(L=>L.st.forEach(([n,x,y],i)=>{(ST[n]||(ST[n]={name:n,on:[],links:[]})).on.push({L,i,x,y})}));
LINKS.forEach(([a,b])=>{ST[a].links.push(b);ST[b].links.push(a)});
const NAMES=Object.keys(ST).sort((a,b)=>a.localeCompare(b));
for(const n of NAMES){const s=ST[n];s.x=s.on.reduce((a,o)=>a+o.x,0)/s.on.length;s.y=s.on.reduce((a,o)=>a+o.y,0)/s.on.length;
 s.on.sort((a,b)=>LINES.indexOf(a.L)-LINES.indexOf(b.L))}
const ALIAS={'KLCC':'petronas twin towers suria','Tun Razak Exchange (TRX)':'trx exchange 106','Bukit Bintang':'pavilion','KLIA T1':'klia airport terminal 1','KLIA T2':'klia2 airport terminal 2','Terminal Skypark':'subang airport sultan abdul aziz shah','Mid Valley':'megamall','Pasar Seni':'central market','Hospital Kuala Lumpur':'hkl','Merdeka':'merdeka 118','Muzium Negara':'national museum','Bukit Jalil':'national stadium','Putrajaya Sentral':'putrajaya','Kuala Lumpur':'old railway station','SS 15':'ss15','SS 18':'ss18','USJ 7':'usj7','USJ 21':'usj21','Batu 11 Cheras':'cheras','Kinrara BK5':'bk5'};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const IDX=NAMES.map(n=>({n,k:norm(n),a:norm(ALIAS[n]||'')}));
function searchSt(q){q=norm(q);if(!q)return [];const r=[];
 for(const it of IDX){let sc=-1;
  if(it.k===q)sc=0;else if(it.k.startsWith(q))sc=1;else if((' '+it.k).includes(' '+q))sc=2;else if(it.k.includes(q))sc=3;else if(it.a&&(' '+it.a).includes(' '+q))sc=4;else if(it.k.replace(/ /g,'').includes(q.replace(/ /g,'')))sc=5;
  if(sc>=0)r.push([sc,it.n])}
 return r.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])).slice(0,8).map(x=>x[1])}

/* ---------- routing graph ---------- */
const XFER=5,WALK=8;
const G=new Map();const key=(n,l)=>n+'|'+l;
const addE=(a,b,e)=>{(G.get(a)||G.set(a,[]).get(a)).push(Object.assign({to:b},e))};
LINES.forEach(L=>{for(let i=0;i<L.st.length-1;i++){const a=key(L.st[i][0],L.id),b=key(L.st[i+1][0],L.id);
 addE(a,b,{k:'ride',L:L.id,i,t:L.t[i]});addE(b,a,{k:'ride',L:L.id,i,t:L.t[i]})}});
for(const n of NAMES){const s=ST[n];
 for(const a of s.on)for(const b of s.on)if(a.L!==b.L)addE(key(n,a.L.id),key(n,b.L.id),{k:'xfer',t:XFER});
 for(const m of s.links)for(const a of s.on)for(const b of ST[m].on)addE(key(n,a.L.id),key(m,b.L.id),{k:'walk',t:WALK})}
const MODES={fast:{label:'Fastest',f:c=>[c.t,c.x,c.s]},stops:{label:'Fewest stops',f:c=>[c.s,c.x,c.t]},xfer:{label:'Fewest changes',f:c=>[c.x,c.t,c.s]}};
const cmp=(a,b)=>{for(let i=0;i<a.length;i++){if(a[i]<b[i]-1e-9)return -1;if(a[i]>b[i]+1e-9)return 1}return 0};
function route(from,to,mode){
 if(!ST[from]||!ST[to]||from===to)return null;
 const f=MODES[mode].f,best=new Map(),prev=new Map(),pq=[];
 const push=(k,c)=>{pq.push([f(c),k,c]);let i=pq.length-1;while(i>0){const p=(i-1)>>1;if(cmp(pq[p][0],pq[i][0])<=0)break;[pq[p],pq[i]]=[pq[i],pq[p]];i=p}};
 const pop=()=>{const top=pq[0],last=pq.pop();if(pq.length){pq[0]=last;let i=0;for(;;){let l=2*i+1,r=l+1,m=i;if(l<pq.length&&cmp(pq[l][0],pq[m][0])<0)m=l;if(r<pq.length&&cmp(pq[r][0],pq[m][0])<0)m=r;if(m===i)break;[pq[m],pq[i]]=[pq[i],pq[m]];i=m}}return top};
 for(const o of ST[from].on){const k=key(from,o.L.id),c={t:0,s:0,x:0};best.set(k,f(c));push(k,c)}
 let end=null;
 while(pq.length){const [fc,k,c]=pop();if(cmp(fc,best.get(k))>0)continue;
  if(k.split('|')[0]===to){end=k;break}
  for(const e of G.get(k)||[]){const nc={t:c.t+e.t,s:c.s+(e.k==='ride'?1:0),x:c.x+(e.k==='ride'?0:1)},nf=f(nc),ob=best.get(e.to);
   if(!ob||cmp(nf,ob)<0){best.set(e.to,nf);prev.set(e.to,[k,e]);push(e.to,nc)}}}
 if(!end)return null;
 const edges=[];let k=end;while(prev.has(k)){const [p,e]=prev.get(k);edges.unshift({from:p,...e});k=p}
 // legs
 const legs=[];let t=0,stops=0,xf=0;
 for(const e of edges){const fromN=e.from.split('|')[0],toN=e.to.split('|')[0];t+=e.t;
  if(e.k==='ride'){stops++;const last=legs[legs.length-1];
   if(last&&last.k==='ride'&&last.L===e.L){last.st.push(toN);last.t+=e.t}else legs.push({k:'ride',L:e.L,st:[fromN,toN],t:e.t})}
  else{xf++;legs.push({k:e.k,from:fromN,to:toN,t:e.t})}}
 return {legs,t:Math.round(t),stops,xf,from,to}}

/* ---------- view (pan / zoom) ---------- */
let V={s:1,x:0,y:0},anim=null,raf=0;
const apply=()=>{raf=0;vp.setAttribute('transform',`translate(${V.x.toFixed(2)} ${V.y.toFixed(2)}) scale(${V.s.toFixed(5)})`)};
const req=()=>{if(!raf)raf=requestAnimationFrame(apply)};
const box=()=>wrap.getBoundingClientRect();
const isMobile=()=>matchMedia('(max-width:860px)').matches;
function safeArea(){const b=box();let top=0,bottom=b.height;if(isMobile()){const n=$('#nav').getBoundingClientRect();bottom=n.top+24-b.top;if(!panel.classList.contains('off'))bottom-=SH.h;if(pick)bottom-=110;bottom=Math.max(120,bottom);top=0}return {w:b.width,top,bottom}}
let fitS=1;
function viewFor(x0,y0,x1,y1,pad=40,maxS){const a=safeArea(),h=a.bottom-a.top,w=a.w;
 let s=Math.min((w-2*pad)/(x1-x0),(h-2*pad)/(y1-y0));if(maxS)s=Math.min(s,maxS);s=clampS(s);
 return {s,x:w/2-s*(x0+x1)/2,y:a.top+h/2-s*(y0+y1)/2}}
const clampS=s=>Math.max(fitS*0.7,Math.min(fitS*14,s));
function fitAll(animate=true){const b=box();fitS=Math.min(b.width/MAP.w,b.height/MAP.h);const v=viewFor(MAP.x,MAP.y,MAP.x+MAP.w,MAP.y+MAP.h,isMobile()?8:20);animate?go(v):(V=v,apply())}
function go(t,ms=420){cancelAnimationFrame(anim);const s0={...V},t0=performance.now();
 const step=n=>{let p=Math.min(1,(n-t0)/ms);p=1-Math.pow(1-p,3);
  // interpolate in log scale for smoothness
  const ls=Math.log(s0.s)+(Math.log(t.s)-Math.log(s0.s))*p;V.s=Math.exp(ls);
  V.x=s0.x+(t.x-s0.x)*p;V.y=s0.y+(t.y-s0.y)*p;apply();if(p<1)anim=requestAnimationFrame(step)};
 anim=requestAnimationFrame(step)}
function zoomAt(f,cx,cy){const ns=clampS(V.s*f);f=ns/V.s;V.x=cx-(cx-V.x)*f;V.y=cy-(cy-V.y)*f;V.s=ns;req()}
const toMap=(px,py)=>({x:(px-V.x)/V.s,y:(py-V.y)/V.s});
function focusOn(x,y,s){const a=safeArea();s=clampS(s||Math.max(V.s,fitS*3.2));go({s,x:a.w/2-s*x,y:a.top+(a.bottom-a.top)/2-s*y})}

const ptrs=new Map();let gest=null,moved=0,downT=0;
svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);cancelAnimationFrame(anim);const r=box();ptrs.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top});
 if(ptrs.size===1){moved=0;downT=performance.now()}gest=null;svg.classList.add('dragging')});
svg.addEventListener('pointermove',e=>{const r=box(),p={x:e.clientX-r.left,y:e.clientY-r.top};
 if(!ptrs.has(e.pointerId)){hover(p);return}
 const o=ptrs.get(e.pointerId);
 if(ptrs.size===1){V.x+=p.x-o.x;V.y+=p.y-o.y;moved+=Math.abs(p.x-o.x)+Math.abs(p.y-o.y);req()}
 else if(ptrs.size===2){const [a,b]=[...ptrs.entries()].map(([id,q])=>id===e.pointerId?p:q);const [a0,b0]=[...ptrs.values()];
  const d0=Math.hypot(a0.x-b0.x,a0.y-b0.y),d1=Math.hypot(a.x-b.x,a.y-b.y);const m0={x:(a0.x+b0.x)/2,y:(a0.y+b0.y)/2},m1={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  V.x+=m1.x-m0.x;V.y+=m1.y-m0.y;if(d0>0)zoomAt(d1/d0,m1.x,m1.y);moved+=99;req()}
 ptrs.set(e.pointerId,p)});
const up=e=>{const p=ptrs.get(e.pointerId);ptrs.delete(e.pointerId);if(!ptrs.size)svg.classList.remove('dragging');
 if(p&&!ptrs.size&&moved<8&&performance.now()-downT<500)tap(p)};
svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);svg.classList.remove('dragging')});
svg.addEventListener('wheel',e=>{e.preventDefault();const r=box();const d=e.deltaMode===1?e.deltaY*16:e.deltaY;zoomAt(Math.exp(-d*(e.ctrlKey?0.01:0.0022)),e.clientX-r.left,e.clientY-r.top)},{passive:false});
svg.addEventListener('dblclick',e=>{const r=box();const cx=e.clientX-r.left,cy=e.clientY-r.top;const ns=clampS(V.s*2),f=ns/V.s;go({s:ns,x:cx-(cx-V.x)*f,y:cy-(cy-V.y)*f},260)});
$('#zin').onclick=()=>{const a=safeArea();const ns=clampS(V.s*1.6),f=ns/V.s,cx=a.w/2,cy=(a.top+a.bottom)/2;go({s:ns,x:cx-(cx-V.x)*f,y:cy-(cy-V.y)*f},250)};
$('#zout').onclick=()=>{const a=safeArea();const ns=clampS(V.s/1.6),f=ns/V.s,cx=a.w/2,cy=(a.top+a.bottom)/2;go({s:ns,x:cx-(cx-V.x)*f,y:cy-(cy-V.y)*f},250)};
$('#zfit').onclick=()=>{if(cur.route)fitRoute(cur.route);else fitAll()};
addEventListener('resize',()=>{const b=box();fitS=Math.min(b.width/MAP.w,b.height/MAP.h)});

['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
/* hit-testing */
const MK=[];NAMES.forEach(n=>ST[n].on.forEach(o=>MK.push({n,x:o.x,y:o.y})));
function nearest(p,rpx=20){const m=toMap(p.x,p.y),r=Math.max(9,rpx/V.s);let best=null,bd=r;
 for(const k of MK){const d=Math.hypot(k.x-m.x,k.y-m.y);if(d<bd){bd=d;best=k.n}}return best}
const tip=$('#tip');
function hover(p){if(matchMedia('(hover:none)').matches)return;const n=nearest(p,16);svg.classList.toggle('hot',!!n);
 if(n){const s=ST[n];tip.textContent=n;tip.style.left=(V.x+s.on[0].x*V.s)+'px';tip.style.top=(V.y+s.on[0].y*V.s-6)+'px';tip.style.display='block'}else tip.style.display='none'}
svg.addEventListener('pointerleave',()=>{tip.style.display='none'});

/* ---------- overlay drawing ---------- */
const TW=4.6;
const lum=h=>{const n=parseInt(h.slice(1),16);return (0.299*(n>>16)+0.587*((n>>8)&255)+0.114*(n&255))/255};
function clearOv(){ov.textContent='';lbl.textContent='';veil.setAttribute('opacity','0')}
function poly(pts,stroke,w,extra={}){return el('polyline',Object.assign({points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'},extra),ov)}
function marker(x,y,c,big){el('circle',{cx:x,cy:y,r:big?5.2:4.3,fill:big?'#fff':c,stroke:big?c:'#fff','stroke-width':big?2.6:0.9},ov);if(!big)el('circle',{cx:x,cy:y,r:1.5,fill:'#fff'},ov)}
function pill(x,y,text,c,side=1){const g=el('g',{},lbl);const fs=9.5;const t=el('text',{x:0,y:0,'font-size':fs,'font-weight':700,fill:lum(c)>0.6?'#2e2e2e':'#fff','font-family':'var(--font)'},g);t.textContent=text;
 let w;try{w=t.getComputedTextLength()}catch(e){w=text.length*fs*.55}w=w||text.length*fs*.55;
 const pw=w+10,ph=15,ox=side>0?9:-9-pw;el('rect',{x:ox,y:-ph/2,width:pw,height:ph,rx:7.5,fill:c,stroke:'#fff','stroke-width':1.2},g).parentNode.appendChild(t);
 t.setAttribute('x',ox+5);t.setAttribute('y',fs*.36);g.setAttribute('transform',`translate(${x} ${y})`);return g}
function pos(n,lid){const o=ST[n].on.find(o=>o.L.id===lid)||ST[n].on[0];return [o.x,o.y]}
function drawLeg(L,ia,ib){const a=Math.min(ia,ib),b=Math.max(ia,ib);for(let i=a;i<b;i++)poly(L.seg[i],L.color,TW+.4)}
function drawRoute(r){clearOv();veil.setAttribute('opacity','.78');
 const pts=[];
 for(const g of r.legs){if(g.k!=='ride'){const a=ST[g.from],b=ST[g.to];if(g.k==='walk'){poly([[a.x,a.y],[b.x,b.y]],'#555',2.2,{'stroke-dasharray':'2.5 3.5'})}continue}
  const L=LBY[g.L];const ia=L.st.findIndex(s=>s[0]===g.st[0]),ib=L.st.findIndex(s=>s[0]===g.st[g.st.length-1]);
  // halo
  const a=Math.min(ia,ib),b=Math.max(ia,ib);for(let i=a;i<b;i++)poly(L.seg[i],'#fff',TW+3.4)}
 for(const g of r.legs){if(g.k!=='ride')continue;const L=LBY[g.L];const ia=L.st.findIndex(s=>s[0]===g.st[0]),ib=L.st.findIndex(s=>s[0]===g.st[g.st.length-1]);drawLeg(L,ia,ib)}
 for(const g of r.legs){if(g.k!=='ride')continue;const L=LBY[g.L];g.st.forEach(n=>{const [x,y]=pos(n,g.L);pts.push([x,y]);marker(x,y,L.color)})}
 // endpoints + transfers
 const ends=[];r.legs.forEach((g,i)=>{if(g.k==='ride'){const L=LBY[g.L];const f=g.st[0],t=g.st[g.st.length-1];
  if(i===0)ends.push([f,g.L,'#1f9d55',true]);else ends.push([f,g.L,L.color,false]);if(i===r.legs.length-1)ends.push([t,g.L,'#dc1e36',true])}});
 const seen=new Set();
 for(const [n,lid,c,isEnd] of ends){if(seen.has(n)&&!isEnd)continue;seen.add(n);const [x,y]=pos(n,lid);marker(x,y,c,true);
  if(isEnd){const pc=el('circle',{cx:x,cy:y,r:6,fill:'none',stroke:c,'stroke-width':2,class:'pulse'},ov)}
  pill(x,y,n,isEnd?c:'#2e2e2e',x>1000?-1:1)}
 return pts}
function fitRoute(r){const pts=[];r.legs.forEach(g=>{(g.st||[g.from,g.to]).forEach(n=>{pts.push([ST[n].x,ST[n].y])})});
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);go(viewFor(Math.min(...xs)-30,Math.min(...ys)-20,Math.max(...xs)+90,Math.max(...ys)+20,isMobile()?14:40,fitS*7))}
function drawLines(ids){clearOv();if(!ids.size)return;veil.setAttribute('opacity','.8');
 for(const id of ids){const L=LBY[id];L.seg.forEach(s=>poly(s,'#fff',TW+3.4))}
 for(const id of ids){const L=LBY[id];L.seg.forEach(s=>poly(s,L.color,TW+.4))}
 for(const id of ids){const L=LBY[id];L.st.forEach(([n,x,y])=>marker(x,y,L.color))}
 for(const id of ids){const L=LBY[id];[L.st[0],L.st[L.st.length-1]].forEach(([n,x,y])=>pill(x,y,n,L.color,x>1000?-1:1))}}
function drawSel(n){lbl.querySelectorAll('.sel').forEach(e=>e.remove());if(!n)return;const s=ST[n];const g=el('g',{class:'sel'},lbl);
 for(const o of s.on){el('circle',{cx:o.x,cy:o.y,r:7,fill:'none',stroke:'#2a3890','stroke-width':2.2},g);el('circle',{cx:o.x,cy:o.y,r:7,fill:'none',stroke:'#2a3890','stroke-width':2,class:'pulse'},g)}}

/* ---------- UI ---------- */
const cur={from:null,to:null,mode:'fast',route:null,lines:new Set(),sel:null};
const badge=L=>`<span class="bd${L.id==='PY'?' dk':''}" style="background:${L.color}" title="${esc(L.name)}">${L.no}</span>`;
const badges=n=>`<span class="badges">${[...new Set(ST[n].on.map(o=>o.L))].map(badge).join('')}</span>`;
/* ---------- bottom navigation ---------- */
// Order is right-to-left: index 0 sits at the right edge. «Map» is the home tab (Android back returns to it).
const ICONS={
 route:['M5 20a2 2 0 1 0 0-4a2 2 0 1 0 0 4z','M19 8a2 2 0 1 0 0-4a2 2 0 1 0 0 4z','M7 18h8.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H17'],
 stations:['M7 3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z','M4 10h16','M8.5 13.5h.01M15.5 13.5h.01','M8 17l-2 4M16 17l2 4'],
 map:['M9 4L3 6v14l6-2l6 2l6-2V4l-6 2l-6-2z','M9 4v14','M15 6v14'],
 lines:['M3 6h5l3 4h10','M3 12h18','M3 18h10l3-4h5'],
 settings:['M6 4v5M6 13v7M12 4v2M12 10v10M18 4v10M18 18v2','M6 9a2 2 0 1 0 0 4a2 2 0 1 0 0-4z','M12 6a2 2 0 1 0 0 4a2 2 0 1 0 0-4z','M18 14a2 2 0 1 0 0 4a2 2 0 1 0 0-4z']};
const TABS=[['route','Route'],['stations','Stations'],['map','Map'],['lines','Lines'],['settings','Settings']];
const HOME=2;
const NATIVE_=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());let histPushed=false,fromPop=false;
addEventListener('popstate',()=>{if(NATIVE_||!histPushed)return;histPushed=false;fromPop=true;if(pick){pick=null;pickEl.hidden=true}tab('map');fromPop=false});
const icon=k=>ICONS[k].map(d=>`<path d="${d}"/>`).join('');
const navrow=$('#navrow'),navpath=$('#navpath'),bubble=$('#bubble'),bubbleIc=$('#bubbleIc');
navrow.innerHTML=TABS.map(([k,l],i)=>`<button role="tab" data-i="${i}" aria-label="${l}"><svg viewBox="0 0 24 24">${icon(k)}</svg><span>${l}</span></button>`).join('');
const navBtns=[...navrow.children];
let tabI=HOME;
const SP={p:HOME,v:0,raf:0,t:0,near:-1};
const NAV={top:24,side:12,r:25,gap:6,sink:8,corner:22};
function navCenter(w,p){const tw=(w-2*NAV.side)/TABS.length;return w-NAV.side-(p+.5)*tw}
function navDraw(){const nav=$('#nav'),w=nav.clientWidth,h=nav.clientHeight;if(!w)return;
 const p=SP.p,t=Math.min(1,Math.abs(SP.v)/9),top=NAV.top;
 const cx=navCenter(w,p),cy=top+NAV.sink-t*3,r=NAV.r*(1-.1*t),rn=r+NAV.gap,dy=top-cy,dx=Math.sqrt(Math.max(1,rn*rn-dy*dy)),sh=12;
 const lip=Math.asin(dy/rn)*180/Math.PI,inD=24,aL=180-lip-inD,aR=lip+inD,rad=d=>d*Math.PI/180;
 const px=d=>cx+rn*Math.cos(rad(d)),py=d=>cy+rn*Math.sin(rad(d));
 const x0=cx-dx-sh,x1=cx+dx+sh,cl=Math.min(Math.max(x0,0),NAV.corner),cr=Math.min(Math.max(w-x1,0),NAV.corner);
 const f=n=>n.toFixed(2);
 navpath.setAttribute('d',`M0 ${f(top+cl)}Q0 ${top} ${f(cl)} ${top}L${f(Math.max(x0,cl))} ${top}Q${f(cx-dx)} ${top} ${f(px(aL))} ${f(py(aL))}`+
  `A${f(rn)} ${f(rn)} 0 0 0 ${f(px(aR))} ${f(py(aR))}Q${f(cx+dx)} ${top} ${f(Math.min(x1,w-cr))} ${top}L${f(w-cr)} ${top}Q${w} ${top} ${w} ${f(top+cr)}L${w} ${h}L0 ${h}Z`);
 bubble.style.transform=`translate(${f(cx)}px,${f(cy)}px) scale(${f(r/NAV.r)})`;
 // icon in the round button: nearest tab, cross-faded and turned while it travels
 const near=Math.max(0,Math.min(TABS.length-1,Math.round(p)));if(near!==SP.near){SP.near=near;bubbleIc.innerHTML=icon(TABS[near][0])}
 const fa=Math.max(0,Math.min(1,1-Math.abs(p-near)*2));
 bubbleIc.style.opacity=fa;bubbleIc.style.transform=`scale(${f(.6+.4*fa)}) rotate(${f((p-near)*60)}deg)`;
 // grey icons fade out as the button passes over them
 navBtns.forEach((b,i)=>{const d=Math.abs(p-i),a=Math.max(0,Math.min(1,(d-.15)/.5));const s=b.firstChild.style;s.opacity=a;s.transform=`translateY(${f((1-a)*10)}px)`})}
function navAnimate(){cancelAnimationFrame(SP.raf);SP.t=performance.now();
 const k=320,c=2*.78*Math.sqrt(k);
 const step=now=>{let dt=Math.min(.05,(now-SP.t)/1000);SP.t=now;
  for(let n=0;n<4;n++){const h=dt/4,a=-k*(SP.p-tabI)-c*SP.v;SP.v+=a*h;SP.p+=SP.v*h}
  if(Math.abs(SP.p-tabI)<.001&&Math.abs(SP.v)<.01){SP.p=tabI;SP.v=0;navDraw();return}
  navDraw();SP.raf=requestAnimationFrame(step)};
 SP.raf=requestAnimationFrame(step)}
const SUBS={route:'Plan a journey',stations:'Find a station',map:'Klang Valley Integrated Rail Map',lines:'Highlight lines',settings:'Settings'};
function tab(t,snap){const i=TABS.findIndex(x=>x[0]===t);if(i<0)return;const changed=i!==tabI;tabI=i;
 navBtns.forEach((b,j)=>{b.classList.toggle('on',j===i);b.setAttribute('aria-selected',j===i)});
 TABS.forEach(([k])=>$('#t-'+k).hidden=k!==t);
 if(changed)navAnimate();
 if(changed&&!NATIVE_){try{if(i!==HOME&&!histPushed){history.pushState({klTab:1},'',location.href);histPushed=true}else if(i===HOME&&histPushed&&!fromPop){histPushed=false;history.back()}}catch(e){}}
 if(t==='lines'&&!cur.route)drawLines(cur.lines);if(t==='route'&&cur.route)drawRoute(cur.route);
 if(t==='stations')renderStations();if(t==='map')renderMe();
 $('#pbody').scrollTop=0;hdrUpdate();
 if(!snap)snap=t==='route'?(cur.route?'peek':'half'):t==='settings'?'full':'half';layoutSheet(snap)}
navBtns.forEach((b,i)=>b.onclick=()=>{if(i===tabI){if(isMobile()&&TABS[i][0]!=='map')toggleSheet();return}tab(TABS[i][0])});
addEventListener('resize',navDraw);

function ac(fieldId,onPick){const f=$(fieldId),inp=f.querySelector('input'),box=f.querySelector('.ac'),clr=f.querySelector('.clr');let items=[],sel=0;
 const render=()=>{items=searchSt(inp.value);if(!items.length&&inp.value.trim()){box.innerHTML='<div class="empty">No station found</div>';box.classList.add('open');return}
  box.innerHTML=items.map((n,i)=>`<div class="o${i===sel?' sel':''}" data-n="${esc(n)}"><span class="nm">${esc(n)}${ST[n].links.length?`<small>Linked to ${ST[n].links.map(esc).join(', ')}</small>`:''}</span>${badges(n)}</div>`).join('');box.classList.toggle('open',items.length>0)};
 inp.addEventListener('input',()=>{sel=0;f.classList.toggle('has',!!inp.value);render()});
 inp.addEventListener('focus',()=>{if(isMobile())snapTo('full');if(inp.value)render()});
 inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){sel=Math.min(items.length-1,sel+1);render();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);render();e.preventDefault()}
  else if(e.key==='Enter'&&items[sel]){pick(items[sel])}else if(e.key==='Escape'){box.classList.remove('open')}});
 box.addEventListener('pointerdown',e=>{const o=e.target.closest('.o');if(o){e.preventDefault();pick(o.dataset.n)}});
 inp.addEventListener('blur',()=>setTimeout(()=>box.classList.remove('open'),120));
 clr.onclick=()=>{inp.value='';f.classList.remove('has');box.classList.remove('open');onPick(null);inp.focus()};
 const pick=n=>{inp.value=n;f.classList.add('has');box.classList.remove('open');inp.blur();onPick(n)};
 return {set:n=>{inp.value=n||'';f.classList.toggle('has',!!n)}}}
const acQ=ac('#searchF',n=>{if(n){selectStation(n,true)}else{cur.sel=null;drawSel(null);$('#info').innerHTML='';renderStations()}});
const acF=ac('#fromF',n=>{cur.from=n;plan()});
const acT=ac('#toF',n=>{cur.to=n;plan()});
$('#swap').onclick=()=>{[cur.from,cur.to]=[cur.to,cur.from];acF.set(cur.from);acT.set(cur.to);plan()};

function selectStation(n,center){if(pick){pick=null;pickEl.hidden=true}cur.sel=n;drawSel(n);tab('stations','half');showInfo(n);hdrUpdate();
 if(center){const s=ST[n];focusOn(s.x,s.y)}}
function showInfo(n){const s=ST[n];
 const rows=s.on.map(o=>{const L=o.L,p=L.st[o.i-1],q=L.st[o.i+1];
  return `<div class="lnrow">${badge(L)}<span>${esc(L.name)}</span><span class="nb">${p?`<button data-go="${esc(p[0])}" title="Previous: ${esc(p[0])}">‹ ${esc(p[0])}</button>`:''}${q?`<button data-go="${esc(q[0])}" title="Next: ${esc(q[0])}">${esc(q[0])} ›</button>`:''}</span></div>`}).join('');
 const lines=[...new Set(s.on.map(o=>o.L.id))];
 const kind=lines.length>1?`Interchange · ${lines.length} lines`:(s.links.length?'Connecting station':'Station');
 $('#info').innerHTML=`<div class="st"><h2>${esc(n)}</h2><p class="muted" style="margin:0 0 10px">${kind}</p>
  <div class="row" style="margin-bottom:12px"><button class="btn pri" id="bFrom">From here</button><button class="btn pri" id="bTo" style="background:#dc1e36">To here</button><button class="btn sec" id="bCtr">Show on map</button></div>
  ${rows}
  ${s.links.length?`<p class="muted" style="margin:12px 0 4px">Walking link (paid-area or pedestrian connection):</p>`+s.links.map(m=>`<div class="lnrow"><span>🚶</span><a href="#" data-go="${esc(m)}" style="color:var(--navy);font-weight:600">${esc(m)}</a><span class="nb">${badges(m)}</span></div>`).join(''):''}</div>`;
 $('#bFrom').onclick=()=>{cur.from=n;acF.set(n);tab('route');plan()};
 $('#bTo').onclick=()=>{cur.to=n;acT.set(n);tab('route');plan()};
 $('#bCtr').onclick=()=>focusOn(s.x,s.y);
 $('#info').querySelectorAll('[data-go]').forEach(b=>b.onclick=e=>{e.preventDefault();selectStation(b.dataset.go,true)})}

function lineList(){$('#lineList').innerHTML=LINES.map(L=>`<div class="ln${cur.lines.has(L.id)?' on':''}" data-l="${L.id}">${badge(L)}<span class="sw" style="background:${L.color}"></span><span class="t">${esc(L.name)}<small>${esc(L.st[0][0])} – ${esc(L.st[L.st.length-1][0])} · ${L.st.length} stations</small></span></div>`).join('');
 $('#lineList').querySelectorAll('.ln').forEach(d=>d.onclick=()=>{const id=d.dataset.l;cur.lines.has(id)?cur.lines.delete(id):cur.lines.add(id);if(cur.route){cur.route=null}lineList();drawLines(cur.lines);
  if(cur.lines.size){const pts=[...cur.lines].flatMap(id=>LBY[id].st.map(s=>[s[1],s[2]]));const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);go(viewFor(Math.min(...xs)-20,Math.min(...ys)-20,Math.max(...xs)+80,Math.max(...ys)+20,isMobile()?14:30))}})}
$('#clearLines').onclick=()=>{cur.lines.clear();lineList();clearOv();drawSel(cur.sel)};

const fmtT=m=>m>=60?`${Math.floor(m/60)} h ${m%60} min`:`${m} min`;
function plan(){updateHash();const out=$('#routeOut');
 if(!cur.from||!cur.to){cur.route=null;hdrUpdate();clearOv();drawSel(cur.sel);out.innerHTML='<p class="hint">Choose a start and destination, or tap any station on the map and pick <b>From here</b> / <b>To here</b>.</p>';return}
 if(cur.from===cur.to){cur.route=null;clearOv();out.innerHTML='<p class="hint">Start and destination are the same station.</p>';return}
 const R={};for(const m in MODES)R[m]=route(cur.from,cur.to,m);
 const r=R[cur.mode];if(!r){out.innerHTML='<p class="hint">No route found.</p>';return}
 cur.route=r;cur.lines.clear();lineList();
 const modeBtns=Object.entries(MODES).map(([m,o])=>{const x=R[m];return `<button data-m="${m}" class="${m===cur.mode?'on':''}"><b>${m==='fast'?'~'+fmtT(x.t):m==='stops'?x.stops+' stops':x.xf+(x.xf===1?' change':' changes')}</b><span>${o.label}</span></button>`}).join('');
 let html=`<div class="modes">${modeBtns}</div><div class="sum"><span><b>~${fmtT(r.t)}</b> est.</span><span><b>${r.stops}</b> stops</span><span><b>${r.xf}</b> ${r.xf===1?'change':'changes'}</span></div><div class="steps">`;
 r.legs.forEach((g,i)=>{if(g.k==='ride'){const L=LBY[g.L];const ia=L.st.findIndex(s=>s[0]===g.st[0]),ib=L.st.findIndex(s=>s[0]===g.st[g.st.length-1]);
   const towards=ib>ia?L.st[L.st.length-1][0]:L.st[0][0];const mid=g.st.slice(1,-1);
   html+=`<div class="leg"><span class="bar" style="background:${L.color}"></span><span class="dot" style="border-color:${i===0?'#1f9d55':L.color};top:4px"></span>
    <h4 data-go="${esc(g.st[0])}">${esc(g.st[0])}</h4><div class="meta">${badge(L)}<span>${esc(L.name)}</span></div>
    <div class="meta" style="margin-top:-2px">Towards <b style="color:var(--ink)">${esc(towards)}</b> · ${g.st.length-1} ${g.st.length===2?'stop':'stops'} · ~${Math.round(g.t)} min</div>
    ${mid.length?`<details><summary>Show ${mid.length} intermediate ${mid.length===1?'stop':'stops'}</summary><ol>${mid.map(n=>`<li data-go="${esc(n)}">• ${esc(n)}</li>`).join('')}</ol></details>`:''}</div>`}
  else{const nx=r.legs[i+1];const L=nx&&LBY[nx.L];
   html+=`<div class="xfer">${g.k==='walk'?`🚶 Walk from <b>${esc(g.from)}</b> to <b>${esc(g.to)}</b> via the linked walkway`:`↔ Change at <b>${esc(g.from)}</b>`}${L?` for ${badge(L)} ${esc(L.name)}`:''} · ~${g.t} min</div>`}});
 html+=`<div class="endst"><h4><span class="dot"></span>${esc(r.to)}</h4></div></div><div class="row" style="margin-top:14px"><button class="btn sec" id="clrRoute">Clear route</button><button class="btn sec" id="share">Copy link</button></div>`;
 out.innerHTML=html;
 out.querySelectorAll('.modes button').forEach(b=>b.onclick=()=>{cur.mode=b.dataset.m;plan()});
 out.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const s=ST[b.dataset.go];focusOn(s.x,s.y)});
 $('#clrRoute').onclick=()=>{cur.from=cur.to=null;acF.set('');acT.set('');plan();fitAll()};
 $('#share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('#share').textContent='Copied ✓'}catch(e){$('#share').textContent='Copy failed'}};
 hdrUpdate();if(isMobile()&&SH.snap==='full'&&TABS[tabI][0]==='route')snapTo('half');drawRoute(r);drawSel(null);fitRoute(r)}
function updateHash(){try{const h=cur.from&&cur.to?'#from='+encodeURIComponent(cur.from)+'&to='+encodeURIComponent(cur.to)+'&mode='+cur.mode:'';history.replaceState(null,'',location.pathname+location.search+h)}catch(e){}}

/* ---------- mobile bottom sheet: drag it, or tap its header, between peek / half / full ---------- */
const panel=$('#panel'),pbody=$('#pbody'),hdr=panel.querySelector('.hdr');
const SH={h:0,snap:'off',max:0,peek:0,half:0};
function sheetDims(){const W=wrap.getBoundingClientRect(),N=$('#nav').getBoundingClientRect();
 const avail=N.top+24-W.top;SH.max=Math.max(240,Math.round(avail-56));SH.peek=Math.min(SH.max,hdr.offsetHeight+82);SH.half=Math.max(SH.peek,Math.min(SH.max,Math.round(avail*.5)));return avail}
function cardH(){const c=$('#t-map');return Math.min(SH.max,c.scrollHeight+26)}
function sheetApply(anim=true){
 if(!isMobile()){panel.style.height=panel.style.transform='';pbody.style.paddingBottom='';panel.classList.remove('off','compact');posPick();return}
 const onMap=TABS[tabI][0]==='map';
 panel.classList.toggle('compact',onMap);
 if(onMap)SH.snap=(loc.on&&loc.fix)?'card':'off';
 const off=SH.snap==='off';panel.classList.toggle('off',off);sheetDims();
 SH.h=off?0:SH.snap==='card'?cardH():SH.snap==='full'?SH.max:SH[SH.snap]||SH.peek;
 panel.classList.toggle('anim',anim);panel.style.height=SH.max+'px';panel.style.transform=`translateY(${SH.max-SH.h}px)`;
 pbody.style.paddingBottom=(SH.max-SH.h+30)+'px';
 $('#sheetBtn').classList.toggle('up',SH.snap==='peek');posPick()}
function snapTo(s,anim=true){if(TABS[tabI][0]==='map')return sheetApply(anim);SH.snap=s;sheetApply(anim)}
function sheet(open){if(isMobile())snapTo(open?(SH.snap==='full'?'full':'half'):'peek')}
const toggleSheet=()=>snapTo(SH.snap==='peek'?'half':'peek');
$('#sheetBtn').onclick=e=>{e.stopPropagation();toggleSheet()};
// drag: from the header any time, from the content only when it is scrolled to the top and pulled down
let DR=null;
function dStart(y,fromBody){if(!isMobile()||panel.classList.contains('compact'))return;DR={y0:y,h0:SH.h,fromBody,on:false,moved:0,pts:[[performance.now(),y]]}}
function dMove(y,e){if(!DR)return;const dy=y-DR.y0;DR.moved=Math.max(DR.moved,Math.abs(dy));
 if(!DR.on){if(!DR.fromBody){if(Math.abs(dy)<5)return;DR.on=true}else if(pbody.scrollTop<=0&&dy>8){DR.on=true;DR.y0=y;DR.h0=SH.h}else{if(Math.abs(dy)>8)DR=null;return}}
 if(e&&e.cancelable)e.preventDefault();panel.classList.remove('anim');
 let h=DR.h0-(y-DR.y0);if(h>SH.max)h=SH.max+(h-SH.max)*.25;if(h<SH.peek)h=SH.peek-(SH.peek-h)*.35;
 SH.h=h;panel.style.transform=`translateY(${SH.max-h}px)`;DR.pts.push([performance.now(),y]);if(DR.pts.length>6)DR.pts.shift()}
function dEnd(){if(!DR)return;const d=DR;DR=null;
 if(!d.on){if(!d.fromBody&&d.moved<6)toggleSheet();return}
 const a=d.pts[0],b=d.pts[d.pts.length-1],v=(a[1]-b[1])/Math.max(1,b[0]-a[0]);// px/ms, + = up
 const S=[['peek',SH.peek],['half',SH.half],['full',SH.max]],h=SH.h+Math.max(-1.5,Math.min(1.5,v))*220;
 snapTo(S.reduce((b,s)=>Math.abs(s[1]-h)<Math.abs(b[1]-h)?s:b)[0])}
let lastTouch=0;
hdr.addEventListener('touchstart',e=>{lastTouch=Date.now();if(e.target.closest('button'))return;dStart(e.touches[0].clientY,false)},{passive:true});
pbody.addEventListener('touchstart',e=>(lastTouch=Date.now(),dStart)(e.touches[0].clientY,true),{passive:true});
addEventListener('touchmove',e=>{if(DR)dMove(e.touches[0].clientY,e)},{passive:false});
addEventListener('touchend',dEnd);addEventListener('touchcancel',dEnd);
hdr.addEventListener('mousedown',e=>{if(e.target.closest('button')||Date.now()-lastTouch<800)return;dStart(e.clientY,false);
 const mm=ev=>dMove(ev.clientY,ev),mu=()=>{removeEventListener('mousemove',mm);removeEventListener('mouseup',mu);dEnd()};addEventListener('mousemove',mm);addEventListener('mouseup',mu)});
addEventListener('resize',()=>sheetApply(false));
function layoutSheet(snap){if(snap)SH.snap=snap;sheetApply()}
svg.addEventListener('pointerdown',()=>{if(document.activeElement&&document.activeElement.tagName==='INPUT')document.activeElement.blur()});
function hdrUpdate(){const t=TABS[tabI][0];let title=SUBS[t],sub='';
 if(t==='route'){if(cur.route){title=`${cur.route.from} → ${cur.route.to}`;sub=`~${fmtT(cur.route.t)} · ${cur.route.stops} stops · ${cur.route.xf} ${cur.route.xf===1?'change':'changes'}`}else sub='Tap a station, then another, to plan a route'}
 else if(t==='stations')sub=cur.sel?cur.sel:'Search or pick from the list';
 else if(t==='lines')sub=cur.lines.size?`${cur.lines.size} highlighted`:'Tap a line to highlight it';
 else if(t==='settings')sub='Location, routes and map';
 const mob=isMobile();$('#hdrTitle').textContent=mob?title:'Laluan KL';$('#hdrSub').textContent=mob?sub:(t==='map'?'Klang Valley Integrated Rail Map':SUBS[t])}

/* ---------- tap a station, then another, to see the route ---------- */
let pick=null;const pickEl=$('#pick');
function posPick(){if(!pickEl)return;pickEl.style.bottom=isMobile()?(($('#nav').offsetHeight-24)+(panel.classList.contains('off')?0:SH.h)+10)+'px':''}
function clearPick(){pick=null;pickEl.hidden=true;if(cur.sel&&!$('#t-stations').hidden){}else{cur.sel=null;drawSel(null)}}
function showPick(n){pick=n;cur.sel=n;drawSel(n);const s=ST[n];
 pickEl.innerHTML=`<div class="pk-top"><div class="pk-n"><b>${esc(n)}</b><small>Tap another station to see the route</small></div>${badges(n)}<button class="pk-x" aria-label="Close">×</button></div>
 <div class="row"><button class="btn pri" data-a="from">From here</button><button class="btn pri" data-a="to" style="background:#dc1e36">To here</button><button class="btn sec" data-a="info">Details</button></div>`;
 pickEl.hidden=false;if(isMobile()&&SH.snap!=='peek'&&TABS[tabI][0]!=='map')snapTo('peek');posPick()}
pickEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const n=pick;
 if(b.classList.contains('pk-x')){clearPick();return}
 const a=b.dataset.a;pickEl.hidden=true;pick=null;
 if(a==='info'){selectStation(n,false);return}
 if(a==='from'){cur.from=n;acF.set(n)}else{cur.to=n;acT.set(n)}
 tab('route',cur.from&&cur.to?'peek':'half');plan()});
function tap(p){const n=nearest(p);
 if(!n){if(pick)clearPick();return}
 if(pick&&pick!==n){const a=pick;pick=null;pickEl.hidden=true;cur.sel=null;cur.from=a;cur.to=n;acF.set(a);acT.set(n);tab('route','peek');plan();return}
 if(pick===n){clearPick();return}
 showPick(n)}

/* ---------- station lists ---------- */
const fmtD=m=>m<950?`${Math.round(m/10)*10} m`:`${(m/1000).toFixed(m<9500?1:0)} km`;
const walk=m=>Math.max(1,Math.round(m*1.3/80));
const stRow=(n,extra='')=>`<div class="stl" data-go="${esc(n)}"><span class="nm">${esc(n)}${ST[n].links.length?`<small>Linked to ${ST[n].links.map(esc).join(', ')}</small>`:''}</span>${extra}${badges(n)}</div>`;
let allDone=false;
function renderStations(){
 if(!allDone){allDone=true;$('#allList').innerHTML=NAMES.map(n=>stRow(n)).join('')}
 const nl=$('#nearList');
 if(loc.on&&loc.near.length){nl.innerHTML=`<h3 class="sub">Near you</h3>`+loc.near.slice(0,5).map(o=>stRow(o.n,`<span class="dist">${fmtD(o.d)}</span>`)).join('')}
 else nl.innerHTML=cur.sel?'':`<button class="btn sec gpsbtn" id="nearOn"><span class="gpsic"></span>Show stations near me</button>`;
 const b=$('#nearOn');if(b)b.onclick=()=>setGps(true,true);
 if(!cur.sel)$('#info').innerHTML=''}
$('#t-stations').addEventListener('click',e=>{const r=e.target.closest('.stl');if(r)selectStation(r.dataset.go,true)});

/* ---------- GPS ---------- */
// Station positions (WGS84) → schematic map: a local weighted affine fit around the nearest stations, regularised
// towards a network-wide fit, plus inverse-distance residuals so a phone standing at a station lands on it exactly.
const GEOS=NAMES.filter(n=>GEO[n]);
const LAT0=3.1,LON0=101.65,KX=111.32*Math.cos(LAT0*Math.PI/180),KY=110.57;
const km=(lat,lon)=>[(lon-LON0)*KX,(lat-LAT0)*KY];
const GP=GEOS.map(n=>{const [X,Y]=km(GEO[n][0],GEO[n][1]);return {n,X,Y,x:ST[n].x,y:ST[n].y}});
function solve3(M,b){// Gaussian elimination, 3x3
 const A=M.map((r,i)=>[...r,b[i]]);for(let i=0;i<3;i++){let p=i;for(let j=i+1;j<3;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];
  if(Math.abs(A[i][i])<1e-12)return null;for(let j=0;j<3;j++)if(j!==i){const f=A[j][i]/A[i][i];for(let k=i;k<4;k++)A[j][k]-=f*A[i][k]}}
 return A.map((r,i)=>r[3]/r[i])}
function fitAff(pts,ws,prior,lam){const M=[[0,0,0],[0,0,0],[0,0,0]],bx=[0,0,0],by=[0,0,0];
 pts.forEach((p,k)=>{const v=[p.X,p.Y,1],w=ws[k];for(let i=0;i<3;i++){for(let j=0;j<3;j++)M[i][j]+=w*v[i]*v[j];bx[i]+=w*v[i]*p.x;by[i]+=w*v[i]*p.y}});
 if(prior)for(let i=0;i<3;i++){M[i][i]+=lam;bx[i]+=lam*prior[0][i];by[i]+=lam*prior[1][i]}
 const ax=solve3(M,bx),ay=solve3(M,by);return ax&&ay?[ax,ay]:prior}
const GLOB=fitAff(GP,GP.map(()=>1));
const ap=(a,X,Y)=>[a[0][0]*X+a[0][1]*Y+a[0][2],a[1][0]*X+a[1][1]*Y+a[1][2]];
function project(lat,lon){const [X,Y]=km(lat,lon);
 const nb=GP.map(p=>({p,d:Math.hypot(p.X-X,p.Y-Y)})).sort((a,b)=>a.d-b.d).slice(0,6);
 const ws=nb.map(o=>1/(o.d*o.d+.09)),sw=ws.reduce((a,b)=>a+b,0);
 const A=fitAff(nb.map(o=>o.p),ws,GLOB,sw*.02);let [x,y]=ap(A,X,Y);
 let rx=0,ry=0,rw=0;nb.forEach((o,k)=>{const [ex,ey]=ap(A,o.p.X,o.p.Y),w=1/(o.d*o.d+1e-6)**1;rx+=w*(o.p.x-ex);ry+=w*(o.p.y-ey);rw+=w});
 x+=rx/rw;y+=ry/rw;const sc=Math.sqrt(Math.abs(A[0][0]*A[1][1]-A[0][1]*A[1][0]));// map units per km
 return {x,y,sc}}
const hav=(a,b,c,d)=>{const R=6371e3,r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
const SET=Object.assign({gps:false,follow:false,mode:'fast',legend:true},(()=>{try{return JSON.parse(localStorage.getItem('kl-set')||'{}')}catch(e){return {}}})());
const saveSet=()=>{try{localStorage.setItem('kl-set',JSON.stringify(SET))}catch(e){}};
const loc={on:false,fix:null,near:[],err:'',watch:null,wait:false,centerNext:false,onFix:null};
const CAP=window.Capacitor,NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
const plug=name=>{try{return NATIVE&&CAP.registerPlugin?CAP.registerPlugin(name):null}catch(e){return null}};
const GeoP=plug('Geolocation'),AppP=plug('App');
const meG=$('#me');
function drawMe(){meG.textContent='';const f=loc.fix;if(!loc.on||!f||!f.inArea)return;
 const near=loc.near[0];if(near&&near.d<3000){const s=ST[near.n];el('line',{x1:f.x,y1:f.y,x2:s.x,y2:s.y,stroke:'#1a73e8','stroke-width':1.4,'stroke-dasharray':'2 2.5','stroke-linecap':'round',opacity:.8},meG);
  el('circle',{cx:s.x,cy:s.y,r:7.5,fill:'none',stroke:'#1a73e8','stroke-width':2},meG)}
 const ar=Math.min(60,Math.max(0,f.acc/1000*f.sc));if(ar>6)el('circle',{cx:f.x,cy:f.y,r:ar,fill:'#1a73e8','fill-opacity':.12,stroke:'#1a73e8','stroke-opacity':.35,'stroke-width':.8},meG);
 el('circle',{cx:f.x,cy:f.y,r:6,fill:'none',stroke:'#1a73e8','stroke-width':1.6,class:'pulse'},meG);
 el('circle',{cx:f.x,cy:f.y,r:5.4,fill:'#fff'},meG);el('circle',{cx:f.x,cy:f.y,r:3.8,fill:'#1a73e8'},meG)}
function renderMe(){const c=$('#meCard');const f=loc.fix,n=loc.near[0];
 if(!loc.on){c.innerHTML=`<p class="hint">${loc.err?esc(loc.err)+' ':''}Turn on location to see where you are on the map and which station is closest.</p><button class="btn pri gpsbtn" id="meOn"><span class="gpsic"></span>Show my location</button>`;$('#meOn').onclick=()=>setGps(true,true)}
 else if(!f||!n)c.innerHTML=`<p class="hint">${esc(loc.err||'Finding your location…')}</p>`;
 else if(!f.inArea)c.innerHTML=`<p class="hint">You're about ${fmtD(n.d)} from the nearest station (<b>${esc(n.n)}</b>), outside the area covered by this map.</p>`;
 else{c.innerHTML=`<div class="me-card"><div class="t"><small>Nearest station</small><b>${esc(n.n)}</b><small>${fmtD(n.d)} · about ${walk(n.d)} min walk${f.acc>150?` · GPS ±${fmtD(f.acc)}`:''}</small></div>${badges(n.n)}</div>
  <div class="row" style="margin-top:10px"><button class="btn pri" id="meFrom">Route from here</button><button class="btn sec" id="meInfo">Station info</button><button class="btn sec" id="meCtr">Centre</button></div>`;
  $('#meFrom').onclick=()=>{cur.from=n.n;acF.set(n.n);tab('route');plan()};$('#meInfo').onclick=()=>selectStation(n.n,true);$('#meCtr').onclick=()=>focusOn(f.x,f.y)}
 layoutSheet()}
function gpsUI(){const b=$('#locate');b.classList.toggle('on',loc.on&&!!loc.fix);b.classList.toggle('wait',loc.on&&!loc.fix&&!loc.err);
 $('#setGps').checked=loc.on;$('#setFollow').checked=SET.follow;
 $('#gpsState').textContent=!loc.on?loc.err||(NATIVE||navigator.geolocation?'Location is off.':'Location is not available in this browser.'):loc.err?loc.err:loc.fix?`Last fix ${new Date(loc.fix.t).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'})}, accuracy ±${fmtD(loc.fix.acc)}.`:'Waiting for GPS…';
 if(TABS[tabI][0]==='map')renderMe();if(TABS[tabI][0]==='stations')renderStations()}
function onPos(c){if(!loc.on)return;const lat=c.latitude,lon=c.longitude,acc=c.accuracy||0;
 loc.near=GEOS.map(n=>({n,d:hav(lat,lon,GEO[n][0],GEO[n][1])})).sort((a,b)=>a.d-b.d).slice(0,8);
 const p=project(lat,lon),first=!loc.fix;loc.fix={lat,lon,acc,x:p.x,y:p.y,sc:p.sc,t:Date.now(),inArea:loc.near[0].d<15000};loc.err='';
 drawMe();gpsUI();
 if(loc.fix.inArea&&(loc.centerNext||SET.follow)){loc.centerNext=false;focusOn(p.x,p.y,first?Math.max(V.s,fitS*4):V.s)}
 if(loc.onFix){const f=loc.onFix;loc.onFix=null;f()}}
function onErr(e){const m=String(e&&(e.message||e)||'');const code=e&&e.code;
 loc.err=code===1||/denied|permission/i.test(m)?'Location permission was denied. Allow location for Laluan KL in your phone settings, then try again.':code===3||/timeout/i.test(m)?'Still looking for a GPS signal…':'Could not get your location'+(m?` (${m})`:'')+'.';
 if(code===1||/denied|permission/i.test(m))stopWatch(),loc.on=false,SET.gps=false,saveSet();gpsUI()}
async function startWatch(){if(loc.watch!==null)return;
 const opt={enableHighAccuracy:true,timeout:20000,maximumAge:5000};
 try{
  if(GeoP){let st=await GeoP.checkPermissions().catch(()=>null);
   if(!st||(st.location!=='granted'&&st.coarseLocation!=='granted'))st=await GeoP.requestPermissions();
   if(st&&st.location!=='granted'&&st.coarseLocation!=='granted')throw {code:1,message:'denied'};
   loc.watch='pending';const id=await GeoP.watchPosition(opt,(pos,err)=>{if(err)onErr(err);else if(pos)onPos(pos.coords)});
   if(loc.watch==='pending')loc.watch={cap:id};else GeoP.clearWatch({id})}
  else if(navigator.geolocation){loc.watch={web:navigator.geolocation.watchPosition(p=>onPos(p.coords),onErr,opt)}}
  else throw {message:'not available on this device'}
 }catch(e){loc.watch=null;onErr(e)}}
function stopWatch(){const w=loc.watch;loc.watch=null;if(!w||w==='pending')return;
 if(w.cap&&GeoP)GeoP.clearWatch({id:w.cap}).catch(()=>{});if(w.web!==undefined&&navigator.geolocation)navigator.geolocation.clearWatch(w.web)}
function setGps(on,center){SET.gps=on;saveSet();loc.on=on;loc.err='';
 if(on){loc.centerNext=!!center;startWatch()}else{stopWatch();loc.fix=null;loc.near=[];loc.onFix=null;drawMe()}gpsUI()}
document.addEventListener('visibilitychange',()=>{if(!loc.on)return;if(document.hidden)stopWatch();else startWatch()});
$('#locate').onclick=()=>{if(!loc.on)setGps(true,true);else if(loc.fix&&loc.fix.inArea)focusOn(loc.fix.x,loc.fix.y,Math.max(V.s,fitS*4));else{loc.centerNext=true;if(loc.err)setGps(true,true)}
 if(TABS[tabI][0]!=='map')tab('map')};
$('#fromMe').onclick=()=>{const go=()=>{const n=loc.near[0];if(n&&loc.fix.inArea){cur.from=n.n;acF.set(n.n);plan()}else gpsUI()};
 if(loc.on&&loc.fix)go();else{loc.onFix=go;if(!loc.on)setGps(true,false);$('#fromMe').lastChild.textContent='Finding your location…';
  const reset=()=>{$('#fromMe').lastChild.textContent='Start from nearest station'};setTimeout(reset,15000);const f=loc.onFix;loc.onFix=()=>{reset();f()}}};

/* ---------- settings ---------- */
$('#setGps').onchange=e=>setGps(e.target.checked,true);
$('#setFollow').onchange=e=>{SET.follow=e.target.checked;saveSet();if(SET.follow&&!loc.on)setGps(true,true)};
const segMode=()=>$('#setMode').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.m===SET.mode));
$('#setMode').onclick=e=>{const b=e.target.closest('button');if(!b)return;SET.mode=b.dataset.m;saveSet();segMode();cur.mode=SET.mode;if(cur.route)plan()};
$('#setLegend').onchange=e=>{SET.legend=e.target.checked;saveSet();document.body.classList.toggle('nolegend',!SET.legend)};
$('#setFit').onclick=()=>{fitAll();if(isMobile())tab('map')};
$('#setClear').onclick=()=>{cur.from=cur.to=null;acF.set('');acT.set('');cur.lines.clear();lineList();cur.sel=null;plan();clearOv();drawSel(null);$('#info').innerHTML='';fitAll()};
cur.mode=SET.mode;segMode();$('#setLegend').checked=SET.legend;document.body.classList.toggle('nolegend',!SET.legend);
if(AppP&&AppP.getInfo)AppP.getInfo().then(i=>{$('#appVer').textContent=i.version+' (Android)'}).catch(()=>{});

/* Android back button: close the open list, then go back to «Map», then leave the app (same as the AttendanceQR shell) */
if(AppP&&AppP.addListener)AppP.addListener('backButton',()=>{
 const open=document.querySelector('.ac.open');if(open){open.classList.remove('open');return}
 if(document.activeElement&&document.activeElement.tagName==='INPUT'){document.activeElement.blur();return}
 if(TABS[tabI][0]==='stations'&&cur.sel){cur.sel=null;drawSel(null);$('#info').innerHTML='';renderStations();return}
 if(tabI!==HOME){tab('map');return}
 AppP.exitApp()});

/* init */
lineList();
tab('map');navDraw();
requestAnimationFrame(()=>{navDraw();fitAll(false);
 const h=new URLSearchParams(location.hash.slice(1));const f=h.get('from'),t=h.get('to'),m=h.get('mode');
 if(m&&MODES[m])cur.mode=m;
 if(f&&ST[f]&&t&&ST[t]){cur.from=f;cur.to=t;acF.set(f);acT.set(t);tab('route');plan()}
 if(SET.gps)setGps(true,false);else gpsUI()});
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}
window.__KL={ST,LINES,route,project,onPos,tab,loc,SH};
})();
