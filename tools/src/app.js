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
function safeArea(){const b=box();let top=0,bottom=b.height;if(isMobile()){const p=$('#panel').getBoundingClientRect();bottom=Math.max(120,p.top-b.top);top=0}return {w:b.width,top,bottom}}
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

/* hit-testing */
const MK=[];NAMES.forEach(n=>ST[n].on.forEach(o=>MK.push({n,x:o.x,y:o.y})));
function nearest(p,rpx=20){const m=toMap(p.x,p.y),r=Math.max(9,rpx/V.s);let best=null,bd=r;
 for(const k of MK){const d=Math.hypot(k.x-m.x,k.y-m.y);if(d<bd){bd=d;best=k.n}}return best}
const tip=$('#tip');
function hover(p){if(matchMedia('(hover:none)').matches)return;const n=nearest(p,16);svg.classList.toggle('hot',!!n);
 if(n){const s=ST[n];tip.textContent=n;tip.style.left=(V.x+s.on[0].x*V.s)+'px';tip.style.top=(V.y+s.on[0].y*V.s-6)+'px';tip.style.display='block'}else tip.style.display='none'}
svg.addEventListener('pointerleave',()=>{tip.style.display='none'});
function tap(p){const n=nearest(p);if(n)selectStation(n,false)}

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
function tab(t){document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));['route','lines','info'].forEach(x=>$('#t-'+x).hidden=x!==t);
 if(t==='lines'&&!cur.route)drawLines(cur.lines);if(t==='route'&&cur.route)drawRoute(cur.route)}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab(b.dataset.t);sheet(true)});

function ac(fieldId,onPick){const f=$(fieldId),inp=f.querySelector('input'),box=f.querySelector('.ac'),clr=f.querySelector('.clr');let items=[],sel=0;
 const render=()=>{items=searchSt(inp.value);if(!items.length&&inp.value.trim()){box.innerHTML='<div class="empty">No station found</div>';box.classList.add('open');return}
  box.innerHTML=items.map((n,i)=>`<div class="o${i===sel?' sel':''}" data-n="${esc(n)}"><span class="nm">${esc(n)}${ST[n].links.length?`<small>Linked to ${ST[n].links.map(esc).join(', ')}</small>`:''}</span>${badges(n)}</div>`).join('');box.classList.toggle('open',items.length>0)};
 inp.addEventListener('input',()=>{sel=0;f.classList.toggle('has',!!inp.value);render()});
 inp.addEventListener('focus',()=>{sheet(true);if(inp.value)render()});
 inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){sel=Math.min(items.length-1,sel+1);render();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);render();e.preventDefault()}
  else if(e.key==='Enter'&&items[sel]){pick(items[sel])}else if(e.key==='Escape'){box.classList.remove('open')}});
 box.addEventListener('pointerdown',e=>{const o=e.target.closest('.o');if(o){e.preventDefault();pick(o.dataset.n)}});
 inp.addEventListener('blur',()=>setTimeout(()=>box.classList.remove('open'),120));
 clr.onclick=()=>{inp.value='';f.classList.remove('has');box.classList.remove('open');onPick(null);inp.focus()};
 const pick=n=>{inp.value=n;f.classList.add('has');box.classList.remove('open');inp.blur();onPick(n)};
 return {set:n=>{inp.value=n||'';f.classList.toggle('has',!!n)}}}
const acQ=ac('#searchF',n=>{if(n){selectStation(n,true)}});
const acF=ac('#fromF',n=>{cur.from=n;plan()});
const acT=ac('#toF',n=>{cur.to=n;plan()});
$('#swap').onclick=()=>{[cur.from,cur.to]=[cur.to,cur.from];acF.set(cur.from);acT.set(cur.to);plan()};

function selectStation(n,center){cur.sel=n;drawSel(n);showInfo(n);tab('info');sheet(true);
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
 if(!cur.from||!cur.to){cur.route=null;clearOv();drawSel(cur.sel);out.innerHTML='<p class="hint">Choose a start and destination, or tap any station on the map and pick <b>From here</b> / <b>To here</b>.</p>';return}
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
 drawRoute(r);drawSel(null);fitRoute(r)}
function updateHash(){try{const h=cur.from&&cur.to?'#from='+encodeURIComponent(cur.from)+'&to='+encodeURIComponent(cur.to)+'&mode='+cur.mode:'';history.replaceState(null,'',location.pathname+location.search+h)}catch(e){}}

/* mobile sheet */
const panel=$('#panel');function sheet(open){if(!isMobile())return;panel.classList.toggle('min',!open);$('#sheetBtn').textContent=open?'Hide':'Show'}
$('#sheetBtn').onclick=()=>{sheet(panel.classList.contains('min'))};
svg.addEventListener('pointerdown',()=>{if(isMobile()&&!panel.classList.contains('min')&&document.activeElement&&document.activeElement.tagName==='INPUT')document.activeElement.blur()});

/* init */
lineList();
requestAnimationFrame(()=>{fitAll(false);
 const h=new URLSearchParams(location.hash.slice(1));const f=h.get('from'),t=h.get('to'),m=h.get('mode');
 if(m&&MODES[m])cur.mode=m;
 if(f&&ST[f]&&t&&ST[t]){cur.from=f;cur.to=t;acF.set(f);acT.set(t);plan()}
 else if(isMobile())sheet(false)});
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}
window.__KL={ST,LINES,route};
})();
