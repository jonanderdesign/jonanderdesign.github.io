gio.disconnect();
const caseEl=document.getElementById('case'),cmain=document.getElementById('cmain'),pageEl=document.querySelector('.page');
const focusBack=()=>{const b=cmain.querySelector('.back');if(b)b.focus({preventScroll:true})};
let isOpen=false;
function sched(){const i=energy();if(!OFF&&document.visibilityState==='visible'){
 const pool=isOpen?[...cmain.querySelectorAll('.gx')].filter(onScreen):(onScreen(rl)?[rl,rl,nm].concat(rl2?[rl2,rl2]:[]):GX.filter(g=>g!==nm&&g!==rl&&g!==rl2&&onScreen(g)));
 if(pool.length){const strong=Math.random()<(.04+.2*i),k=strong?1:Math.min(.99,(.3+.7*i)*rnd(.85,1.1));burst(pick(pool),k,i);if(Math.random()<i*.45){const e2=pick(pool);setTimeout(()=>burst(e2,Math.min(.99,k*.8),i),rnd(90,200))}}}
 if(!OFF)schedT=setTimeout(sched,Math.max(450,(6000-5300*i)*rnd(.6,1.4)))}
window.__hlUntil=performance.now()+2600;
document.fonts.ready.then(()=>{window.__hlUntil=Math.max(window.__hlUntil,performance.now()+2200)});
window.__queue=(dur,fn)=>{const now=performance.now(),start=Math.max(now,window.__hlUntil||0);window.__hlUntil=start+dur;setTimeout(fn,start-now)};
const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting&&!OFF){const pr=e.target;charge(.6);
 window.__queue(500,()=>{burst(pr.querySelector('.kxt .gx'),1)});io.unobserve(pr)}})},{threshold:.3});
document.querySelectorAll('.proj').forEach(p=>io.observe(p));
const fio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting&&!OFF){charge(.6);burst(e.target,1);fio.unobserve(e.target)}}),{threshold:.6});
document.querySelectorAll('.contact .gx').forEach(g=>fio.observe(g));
const navLinks=[...document.querySelectorAll('.top nav a')];
navLinks.forEach(a=>a.addEventListener('pointerenter',()=>burst(a.querySelector('.gx'),.9)));
const nWork=document.getElementById('nWork'),nContact=document.getElementById('nContact');
function whereAmI(){const line=innerHeight*.45,w=document.getElementById('work').getBoundingClientRect(),c=document.getElementById('contact').getBoundingClientRect();
 const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
 const cur=(atEnd||c.top<line)?nContact:(w.top<line&&w.bottom>line)?nWork:null;
 [nWork,nContact].forEach(a=>a===cur?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));if(cur!==whereAmI.last){whereAmI.last=cur;if(cur===nWork&&!whereAmI.seen){whereAmI.seen=true;return}if(cur&&!OFF&&!(window.__wkLanding>performance.now()))burst(cur.querySelector('.gx'),.9)}}
addEventListener('scroll',whereAmI,{passive:true});addEventListener('resize',whereAmI);
document.querySelectorAll('.contact a.big').forEach(a=>a.addEventListener('pointerenter',()=>burst(a.querySelector('.gx'),1)));
const namesBox=document.getElementById('names'),nm=document.getElementById('nm'),rl=document.getElementById('rl'),rl2=document.getElementById('rl2');
function fitRole(){const wide=innerWidth>=768;namesBox.style.width='';const W=namesBox.clientWidth;
 const sc=(namesBox.getBoundingClientRect().width/W)||1;
 const wAt=(el,fs)=>{el.style.fontSize=fs+'px';el.style.fontStretch='62%';return el.getBoundingClientRect().width/sc};
 let fs=100*W/Math.max(wAt(rl,100),wAt(rl2,100));
 if(wide){const hdr=document.querySelector('.top').offsetHeight,ic=getComputedStyle(document.querySelector('.intro')),sg=document.querySelector('.names .sign');
  const sgH=sg.getBoundingClientRect().height/sc+parseFloat(getComputedStyle(sg).marginTop||0);const avail=innerHeight-hdr-parseFloat(ic.paddingTop)-parseFloat(ic.paddingBottom)-sgH-24;const fsH=avail/(2*.84);if(fsH<fs)fs=fsH}
 [rl,rl2].forEach(el=>wAt(el,fs))}
let rzn,rzw=innerWidth;addEventListener('resize',()=>{if(innerWidth===rzw&&innerWidth<768)return;rzw=innerWidth;clearTimeout(rzn);rzn=setTimeout(fitRole,80)});
let photoUntil=0,photoStr=0;
const _burst=burst;burst=function(el,str=1,i=.72){if((el===nm||el===rl||(rl2&&el===rl2))&&!OFF){photoUntil=performance.now()+220;photoStr=Math.max(.45,str)}return _burst(el,str,i)};
(()=>{const cv=document.getElementById('pcv'),cx=cv.getContext('2d'),img=new Image();let S=0,R,G,B,tmp,lv=0,lt=0;
 function make(){S=Math.round(cv.clientWidth*Math.min(2,devicePixelRatio||1));if(!S)return;cv.width=cv.height=S;
  const o=document.createElement('canvas');o.width=o.height=S;const ox=o.getContext('2d');ox.drawImage(img,0,0,S,S);const d=ox.getImageData(0,0,S,S).data;
  const mk=ch=>{const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),id=x.createImageData(S,S),a=id.data;
   for(let i=0;i<d.length;i+=4){const l=Math.max(0,Math.min(255,(d[i]*.3+d[i+1]*.59+d[i+2]*.11-128)*1.12+128));a[i]=ch===0?l:0;a[i+1]=ch===1?l:0;a[i+2]=ch===2?l:0;a[i+3]=255}
   x.putImageData(id,0,0);return c};
  R=mk(0);G=mk(1);B=mk(2);tmp=document.createElement('canvas');tmp.width=tmp.height=S;draw(0)}
 function draw(v){cx.globalCompositeOperation='source-over';cx.fillStyle='#000';cx.fillRect(0,0,S,S);cx.globalCompositeOperation='lighter';
  const d=Math.round(v*S*.03);if(v>.6)cx.filter='blur('+(v*1.6).toFixed(1)+'px)';cx.drawImage(R,-d,0);cx.filter='none';cx.drawImage(G,0,0);if(v>.6)cx.filter='blur('+(v*1.2).toFixed(1)+'px)';cx.drawImage(B,d,0);cx.filter='none';cx.globalCompositeOperation='source-over';
  if(v>.35){const t=tmp.getContext('2d');t.clearRect(0,0,S,S);t.drawImage(cv,0,0);const n=2+Math.floor(v*5);for(let k=0;k<n;k++){const y=Math.random()*S,h=S*(.006+Math.random()*.028),dx=(Math.random()-.5)*S*.16*v;cx.drawImage(tmp,0,y,S,h,dx,y,S,h)}}}
 function loop(t){if(S&&t-lt>70){lt=t;const target=(!OFF&&performance.now()<photoUntil)?photoStr:0;if(target>0||lv>0){lv+=(target-lv)*(target>lv?.7:.25);if(lv<.01&&target===0)lv=0;draw(lv)}}requestAnimationFrame(loop)}
 img.onload=()=>{make();requestAnimationFrame(loop)};img.src='../img/jon-square.webp';
 let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(img.complete)make()},120)})})();
const rows=[...document.querySelectorAll('.kb a.kbr')];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const abs=(u,b)=>new URL(u,b||location.href).href;
const rowOf=url=>rows.find(r=>abs(r.getAttribute('href'))===url);
const cache=new Map();
function getCase(url){if(!cache.has(url))cache.set(url,fetch(url).then(r=>{if(!r.ok)throw new Error(r.status);return r.text()}).then(t=>{
  const d=new DOMParser().parseFromString(t,'text/html');const m=d.querySelector('main');if(!m)throw new Error('no main');
  m.querySelectorAll('[src]').forEach(e=>e.setAttribute('src',abs(e.getAttribute('src'),url)));
  m.querySelectorAll('a[href]').forEach(e=>{const h=e.getAttribute('href');if(!/^(mailto:|#)/.test(h))e.setAttribute('href',abs(h,url))});
  m.querySelectorAll('[srcset],[data-zoom]').forEach(e=>['srcset','data-zoom'].forEach(k=>{const v=e.getAttribute(k);if(v)e.setAttribute(k,v.split(',').map(s=>{const [u,...r]=s.trim().split(/\s+/);return [abs(u,url),...r].join(' ')}).join(', '))}));
  m.querySelectorAll('[data-nav]').forEach(a=>a.removeAttribute('data-nav'));
  const h=m.querySelector('.hero-art .heroshot img');if(h){h.removeAttribute('loading');h.setAttribute('decoding','sync');const pre=new Image(),so=matchMedia('(max-width:46rem)').matches&&h.parentNode.querySelector('source');if(so){pre.sizes=so.getAttribute('sizes');pre.srcset=so.getAttribute('srcset')}else{if(h.srcset){pre.sizes=h.sizes;pre.srcset=h.srcset}pre.src=h.src}
   return Promise.race([pre.decode().catch(()=>{}),wait(900)]).then(()=>m)}
  return m}));return cache.get(url)}
function lock(on){root.classList.toggle('lock',on);document.querySelector('.page > main').inert=on;document.getElementById('contact').inert=on}
let busy=false,cur=null;
function fill(m,url){cmain.replaceChildren(...m.cloneNode(true).childNodes);
 const cf=document.getElementById('contact').cloneNode(true);cf.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));cf.id='ccontact';cmain.append(cf);
 cmain.querySelectorAll('.gx').forEach(build);if(window.__motionScan)window.__motionScan(cmain);
 const h=cmain.querySelector('.ctitle');caseEl.setAttribute('aria-label',h?h.textContent.trim():'Project');cur={url,row:rowOf(url)}}
const N=12,EASE='cubic-bezier(.7,0,.16,1)';
const vtx=document.createElement('div');vtx.className='vtx';vtx.setAttribute('aria-hidden','true');vtx.hidden=true;
const strips=Array.from({length:N},()=>vtx.appendChild(document.createElement('i')));
const rayas=vtx.appendChild(document.createElement('b'));
document.body.append(vtx);
let savedY=null;
const heroOf=()=>cmain.querySelector('.hero-art .heroshot');
const toneOf=r=>(r&&r.style.getPropertyValue('--tone'))||'#6D125A';
function rectOf(el){const a=vtx.getBoundingClientRect();if(!el)return {l:0,r:a.width,t:a.height,b:a.height};
 const e=el.getBoundingClientRect(),c=(v,m)=>Math.min(m,Math.max(0,v));
 return {l:c(e.left-a.left,a.width),r:c(e.right-a.left,a.width),t:c(e.top-a.top,a.height),b:c(e.bottom-a.top,a.height)}}
const seen=R=>R.b-R.t>=2;
function show(tone){root.classList.add('vtx-on');vtx.style.setProperty('--tone',tone);vtx.hidden=false;
 const a=vtx.getBoundingClientRect(),h=a.height/N;
 strips.forEach((s,k)=>{const t=Math.round(k*h),b=k===N-1?Math.ceil(a.height):Math.round((k+1)*h);s._t=t;s._h=b-t;s._w=a.width;s.style.cssText=`top:${t}px;height:${b-t}px;visibility:hidden`})}
function hide(){strips.forEach(s=>{s.getAnimations().forEach(x=>x.cancel());s.classList.remove('j')});rayas.style.cssText='';
 vtx.querySelectorAll('.vtxt').forEach(g=>g.remove());vtx.hidden=true;root.classList.remove('vtx-on')}
const clipOf=(s,R)=>{const t=Math.min(s._h,Math.max(0,R.t-s._t)),b=Math.min(s._h,Math.max(0,R.b-s._t));return `inset(${t}px ${s._w-R.r}px ${s._h-b}px ${R.l}px)`};
const FULL='inset(0px 0px 0px 0px)';
function dist(R){let hit=strips.map((s,k)=>k).filter(k=>strips[k]._t<R.b&&strips[k]._t+strips[k]._h>R.t);
 if(!hit.length)hit=[R.t<=0?0:N-1];return strips.map((s,k)=>Math.min(...hit.map(h=>Math.abs(h-k))))}
function jitter(ms){[...strips].sort(()=>Math.random()-.5).slice(0,4).forEach(s=>{const x=()=>((Math.random()<.5?-1:1)*(4+Math.random()*6)).toFixed(2)+'%';
 s.classList.add('j');s.animate([{transform:`translateX(${x()})`},{transform:`translateX(${x()})`},{transform:`translateX(${x()})`},{transform:'none'}],{duration:ms,easing:'steps(4,end)',composite:'replace'}).finished.then(()=>s.classList.remove('j'),()=>{})})}
function cover(R,ms,g){const d=dist(R),m=Math.max(...d),dur=ms-m*8;rayas.style.cssText='';
 if(g&&d[g._band]){g.style.visibility='hidden';setTimeout(()=>g.style.visibility='',d[g._band]*8+dur*.7)}
 strips.forEach((s,k)=>{s.style.visibility='';s.animate([{clipPath:clipOf(s,R)},{clipPath:FULL}],{duration:dur,delay:d[k]*8,easing:EASE,fill:'both'})});jitter(ms)}
function uncover(R,ms){const d=dist(R),m=Math.max(...d),dur=ms-m*8,delay=d.map(x=>(m-x)*8);
 strips.forEach((s,k)=>s.animate([{clipPath:FULL},{clipPath:clipOf(s,R)}],{duration:dur,delay:delay[k],easing:EASE,fill:'both'}));jitter(ms);return delay}
async function stripes(el,dir){const R=rectOf(el);if(!el||!seen(R))return;
 rayas.style.cssText=`display:block;left:${R.l}px;top:${R.t}px;width:${R.r-R.l}px;height:${R.b-R.t}px`;
 for(const w of dir>0?[1,2,3,4]:[3,2,1,0]){rayas.style.setProperty('--w',w+'px');await wait(dir>0?42:25)}}
const shake=el=>el&&el.animate([{transform:'translateX(-1.2%)'},{transform:'translateX(1.6%)'},{transform:'translateX(-.5%)'},{transform:'translateX(.4%)'},{transform:'none'}],{duration:320,easing:'steps(4,end)'});
const PROPS=['fontFamily','fontSize','fontWeight','fontStretch','fontStyle','lineHeight','letterSpacing','wordSpacing','textTransform','textAlign','whiteSpace','fontVariationSettings','textWrap'];
function ghost(h){if(!h)return null;const a=vtx.getBoundingClientRect(),r=h.getBoundingClientRect();if(r.bottom<a.top||r.top>a.bottom)return null;
 const g=document.createElement('div'),cs=getComputedStyle(h);g.className=h.className+' vtxt';g.innerHTML=h.innerHTML;
 PROPS.forEach(p=>g.style[p]=cs[p]);Object.assign(g.style,{position:'absolute',margin:'0',padding:'0',left:(r.left-a.left)+'px',top:(r.top-a.top)+'px',width:r.width+'px',maxInlineSize:'none'});
 vtx.append(g);const x=g.querySelector('.gx');if(x){x.classList.remove('hard','vt-travel','busy');reset(x)}g._x=x;g._band=Math.min(N-1,Math.max(0,strips.findIndex(s=>s._t+s._h>r.top-a.top+r.height/2)));return g}
function out(g){if(!g)return;if(g._x)FX.interlace(parts(g._x),1);setTimeout(()=>g.remove(),60)}
const dropWith=(g,delay)=>{if(g)setTimeout(()=>g.remove(),delay[g._band])};
async function flash(){rayas.style.cssText='display:block;left:0;top:0;width:100%;height:100%';
 for(const w of [1,2,1,0]){rayas.style.setProperty('--w',w+'px');strips.forEach(s=>s.style.opacity=w?String(1-w*.3):'');await wait(25)}rayas.style.cssText=''}
function aterriza(el){el.querySelectorAll('.base i').forEach(l=>{l._entering=true;const dx=Math.random()*2.6-1.3,dy=Math.random()*1.5-.85,t0=Math.random()*120,at=k=>`translate(${(dx*k).toFixed(2)}em,${(dy*k).toFixed(2)}em)`;
  l.style.transform=at(1);l.style.opacity=0;
  setTimeout(()=>{l.style.opacity=1;if(Math.random()<.5)l.className=pick(['fm','fa'])},t0);setTimeout(()=>l.style.transform=at(.35),t0+60);
  setTimeout(()=>{l.className='';l.style.transform=at(.08)},t0+110);setTimeout(()=>{l.style.cssText='';l.className='';l._entering=false},t0+170)});return 290}
async function reveal(g0,swap){
 swap();jitter(160);const golpe=flash();out(g0);await wait(30);
 const h=cmain.querySelector('.ctitle'),g=ghost(h);const t=g&&g._x?aterriza(g._x):0;
 await golpe;await wait(Math.max(0,t-70)+120);
 const hero=heroOf(),R=rectOf(hero),delay=uncover(R,280);dropWith(g,delay);
 await wait(285);
 if(hero&&seen(R)){rayas.style.cssText=`display:block;left:${R.l}px;top:${R.t}px;width:${R.r-R.l}px;height:${R.b-R.t}px;--w:4px`;strips.forEach(s=>s.style.visibility='hidden');await stripes(hero,-1);shake(hero)}}
function landed(){const x=cmain.querySelector('.ctitle .gx');focusBack();if(!OFF){if(x)burst(x,.9);charge(1)}}
async function openCase(row,{push=true,instant=false}={}){
 if(busy||isOpen)return;busy=true;const url=abs(row.getAttribute('href')),slug=row.dataset.slug,p=getCase(url);
 const quiet=OFF||instant;savedY=instant?null:scrollY;
 const head=row.querySelector('.kxt'),shot=row.querySelector('.kbshot');let m;
 const swap=()=>{try{if(push)history.pushState({c6:slug,pushed:true},'','#'+slug);else history.replaceState({c6:slug,pushed:false},'','#'+slug)}catch(e){}
  fill(m,url);caseEl.hidden=false;caseEl.classList.add('open');caseEl.scrollTop=0;isOpen=true;lock(true)};
 try{
  if(quiet){try{m=await p}catch(e){location.href=url;return}swap();focusBack();return}
  show(toneOf(row));const x=head.querySelector('.gx');if(x)burst(x,1);
  const eat=stripes(shot,1);shake(shot);const fade=setTimeout(()=>row.classList.add('vt-out'),120);
  try{m=(await Promise.all([p,eat,wait(170)]))[0]}catch(e){clearTimeout(fade);location.href=url;return}
  const g=ghost(head);head.style.visibility='hidden';cover(rectOf(row),140,g);if(g&&g._x)burst(g._x,1);
  await wait(145);
  await reveal(g,swap);
  hide();landed();
 }finally{if(!vtx.hidden)hide();row.classList.remove('vt-out');if(head)head.style.visibility='';busy=false}}
async function closeCase({instant=false,top=false}={}){
 if(!isOpen||busy)return;busy=true;const row=cur&&cur.row,quiet=OFF||instant||!row;
 const head=row&&row.querySelector('.kxt'),shot=row&&row.querySelector('.kbshot'),hdr=document.querySelector('.top').offsetHeight;
 const swap=()=>{caseEl.classList.remove('open');caseEl.hidden=true;isOpen=false;lock(false);
  if(top){scrollTo({top:0,behavior:'instant'});return}
  if(!row)return;if(savedY!=null)scrollTo({top:savedY,behavior:'instant'});
  const r=row.getBoundingClientRect();if(r.bottom<hdr+80||r.top>innerHeight*.8)scrollTo({top:scrollY+r.top-hdr-24,behavior:'instant'})};
 try{
  if(quiet){swap()}else{
   show(toneOf(row));const hero=heroOf(),from=rectOf(hero);if(hero&&seen(from))await stripes(hero,1);
   const g0=ghost(cmain.querySelector('.ctitle'));cover(from,220,g0);if(g0&&g0._x)burst(g0._x,1);
   await wait(225);
   swap();out(g0);await wait(30);
   if(top){uncover(rectOf(null),190);await wait(195)}else{
    if(head)head.style.visibility='hidden';const g=ghost(head);if(g&&g._x)land(g._x,0,.55);
    await wait(170);
    const R=rectOf(row),delay=uncover(R,190);dropWith(g,delay);
    await wait(g?delay[g._band]:0);if(head)head.style.visibility='';
    await wait(195-(g?delay[g._band]:0));
    if(shot&&seen(rectOf(shot))){const S=rectOf(shot);rayas.style.cssText=`display:block;left:${S.l}px;top:${S.t}px;width:${S.r-S.l}px;height:${S.b-S.t}px;--w:4px`;strips.forEach(s=>s.style.visibility='hidden');await stripes(shot,-1);shake(shot)}}
   hide()}
  cmain.replaceChildren();
  if(top){const b=document.querySelector('.top .brand');if(b)b.focus({preventScroll:true});requestAnimationFrame(()=>scrollTo({top:0,behavior:'instant'}));if(!OFF)charge(1)}
  else if(row){row.focus({preventScroll:true});if(!OFF){const x=head&&head.querySelector('.gx');if(x)setTimeout(()=>burst(x,1),60);charge(1)}}
 }finally{if(!vtx.hidden)hide();if(head)head.style.visibility='';busy=false}}
async function nextCase(a){
 if(busy)return;busy=true;const url=a.href,row=rowOf(url),p=getCase(url);let m;
 const swap=()=>{try{history.replaceState({c6:row&&row.dataset.slug,pushed:!!(history.state&&history.state.pushed)},'','#'+(row?row.dataset.slug:''))}catch(e){}fill(m,url);caseEl.scrollTop=0;savedY=null};
 try{
  const x=a.querySelector('.nt .gx');if(!OFF&&x)burst(x,1);
  try{m=(await Promise.all([p,OFF?0:wait(170)]))[0]}catch(e){location.href=url;return}
  if(OFF){swap();focusBack();return}
  show(toneOf(row));const g0=ghost(a.querySelector('.nt'));cover(rectOf(a.querySelector('.nt')||a),140,g0);
  await wait(145);
  await reveal(g0,swap);
  hide();landed();
 }finally{if(!vtx.hidden)hide();busy=false}}
function goHomeTop(){if(!isOpen||busy)return;try{history.pushState(null,'',location.pathname+location.search)}catch(e){}closeCase({top:true})}
function requestClose(){if(!isOpen)return;if(history.state&&history.state.pushed)history.back();else{closeCase();try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}}
rows.forEach(r=>{const warm=()=>getCase(abs(r.getAttribute('href'))).catch(()=>{});r.addEventListener('pointerenter',warm);r.addEventListener('focus',warm);
 r.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0)return;e.preventDefault();openCase(r)})});
document.querySelector('.top').addEventListener('click',e=>{if(!isOpen)return;const a=e.target.closest('a');if(!a)return;const h=a.getAttribute('href');
 if(h==='#contact'){e.preventDefault();const c=document.getElementById('ccontact');if(c)caseEl.scrollTo({top:c.offsetTop,behavior:OFF?'auto':'smooth'});return}
 if(h==='#'){e.preventDefault();goHomeTop();return}
 if(h==='#work'){e.preventDefault();requestClose()}});
addEventListener('popstate',()=>{const s=(location.hash||'').slice(1),r=rows.find(x=>x.dataset.slug===s);if(isOpen&&!r)closeCase();else if(!isOpen&&r)openCase(r,{push:false})});
const zoomDlg=document.createElement('dialog');zoomDlg.className='zoombox';zoomDlg.setAttribute('aria-label',(document.documentElement.lang==='es'?'Imagen ampliada':'Enlarged image'));
zoomDlg.innerHTML='<button type="button" class="zoomclose" aria-label="'+(document.documentElement.lang==='es'?'Cerrar':'Close')+'">×</button><div class="zoomscroll"></div>';document.body.append(zoomDlg);
zoomDlg.addEventListener('click',e=>{if(zoomDlg.classList.contains('pan')&&e.target.tagName==='IMG')return;zoomDlg.close()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen&&!zoomDlg.open){e.preventDefault();requestClose()}});
caseEl.addEventListener('pointerover',e=>{const a=e.target.closest('#ccontact a.big');if(a&&!a.contains(e.relatedTarget))burst(a.querySelector('.gx'),1)});
caseEl.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;
 if(a.classList.contains('zoom')){e.preventDefault();const im=new Image(),inner=a.querySelector('img');if(a.dataset.zoom)im.srcset=a.dataset.zoom;im.src=a.href;im.alt=inner?inner.alt:'';
  const w=+(a.dataset.w||0),narrow=matchMedia('(max-width: 48rem)').matches;if(w&&(!narrow||w>innerWidth))im.style.inlineSize=w+'px';zoomDlg.classList.toggle('pan',narrow&&w>innerWidth);
  zoomDlg.querySelector('.zoomscroll').replaceChildren(im);zoomDlg.showModal();return}
 const hh=a.getAttribute('href')||'';if(hh.startsWith('#')&&hh.length>1){const tg=cmain.querySelector(hh);if(tg){e.preventDefault();e.stopPropagation();caseEl.scrollTo({top:caseEl.scrollTop+tg.getBoundingClientRect().top-caseEl.getBoundingClientRect().top-24,behavior:OFF?'auto':'smooth'});return}}
 if(a.classList.contains('next')){e.preventDefault();e.stopPropagation();nextCase(a);return}
 if(a.classList.contains('back')){e.preventDefault();e.stopPropagation();requestClose()}});
document.fonts.ready.then(()=>{fitRole();whereAmI();
 const s=(location.hash||'').slice(1),r=rows.find(x=>x.dataset.slug===s);if(r)openCase(r,{push:false,instant:true});
 if(OFF)return;if(document.documentElement.dataset.arrived==='blocks'){charge(1);return}E=1;land(rl,0);if(rl2)land(rl2,1);land(nm,rl2?2:1,.5);photoUntil=performance.now()+1400;photoStr=1;setTimeout(()=>burst(rl,1),1500);if(rl2)setTimeout(()=>burst(rl2,1),1580);setTimeout(()=>burst(nm,1),1650);setTimeout(()=>charge(1),1850)});
(()=>{const wk=document.querySelector('#h-work .gx'),rl=document.getElementById('rl');if(!wk||!rl)return;
  let done=false;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting||done)return;done=true;io.disconnect();
  if(OFF||reduce)return;window.__wkLanding=performance.now()+1600;window.__queue(500,()=>{cbHit(wk,1)})}),{threshold:.6});
 io.observe(wk.closest('.wk'))})();
(()=>{const al=()=>{const band=document.querySelector('.intro .band'),cue=document.querySelector('.intro .cue'),rl=document.getElementById('rl'),nm=document.getElementById('nm');if(!band||!rl)return;
 band.style.marginTop='';if(cue)cue.style.transform='';if(innerWidth<768)return;
 const cap=rl.getBoundingClientRect().top+parseFloat(getComputedStyle(rl).fontSize)*.127;band.style.marginTop=Math.max(0,cap-band.getBoundingClientRect().top).toFixed(1)+'px';
};
 document.fonts.ready.then(()=>setTimeout(al,120));addEventListener('resize',()=>setTimeout(al,160))})();
(()=>{const rows=[...document.querySelectorAll('.kb a.kbr')];if(!rows.length)return;
const fine=()=>matchMedia('(min-width: 62.01rem) and (hover: hover)').matches;
const still=()=>document.documentElement.classList.contains('rm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
const hdr=document.querySelector('.top'),h=hdr?hdr.offsetHeight:0;
const zap=a=>{try{if(typeof burst==='function'&&!still())burst(a.querySelector('.gx'),1)}catch(e){}};
const reveal=a=>{if(!a.classList.contains('kbpre'))return;a.classList.remove('kbpre');a.classList.add('kbhit');zap(a);setTimeout(()=>a.classList.remove('kbhit'),700)};
if(!still()){rows.forEach(a=>a.classList.add('kbpre'));
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);reveal(e.target.closest('a.kbr'))}}),{threshold:.25});
 rows.forEach(a=>io.observe(a.querySelector('.kbstrip')))}
let t=0,c=0,raf=0,until=0,px=0,py=0;
const release=()=>cancelAnimationFrame(raf);
['wheel','touchstart','keydown','mousedown'].forEach(e=>addEventListener(e,release,{passive:true}));
const open=a=>{if(a.classList.contains('open'))return;reveal(a);
 const top=a.getBoundingClientRect().top,full=a.offsetHeight+a.querySelector('.kbinfo').offsetHeight-a.querySelector('.kbclip').offsetHeight,end=Math.min(top,Math.max(h+8,innerHeight-full-8));
 rows.forEach(x=>x.classList.toggle('open',x===a));zap(a);
 cancelAnimationFrame(raf);const t0=performance.now(),d=still()?1:700;until=t0+800;
 const keep=now=>{const p=Math.min(1,Math.max(0,(now-t0)/d)),q=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,dy=a.getBoundingClientRect().top-(top+(end-top)*q);if(Math.abs(dy)>.5)scrollBy({top:dy,behavior:'instant'});if(p<1)raf=requestAnimationFrame(keep)};
 raf=requestAnimationFrame(keep)};
const close=()=>{c=0;const a=rows.find(x=>x.classList.contains('open'));if(!a)return;const u=px<0?null:document.elementFromPoint(px,py);if(u&&a.contains(u))return;
 const ref=u&&u!==document.documentElement&&u!==document.body&&!u.closest('.top')?u:null,top=ref?ref.getBoundingClientRect().top:0;
 rows.forEach(x=>x.classList.remove('open'));cancelAnimationFrame(raf);
 if(ref){const t0=performance.now();const keep=now=>{const dy=ref.getBoundingClientRect().top-top;if(Math.abs(dy)>.5)scrollBy({top:dy,behavior:'instant'});if(now-t0<600)raf=requestAnimationFrame(keep)};raf=requestAnimationFrame(keep)}};
rows.forEach(a=>{a.addEventListener('pointermove',()=>{if(!fine()||a.classList.contains('open')||t||performance.now()<until)return;t=setTimeout(()=>{t=0;if(a.matches(':hover'))open(a)},110)});
 a.addEventListener('focus',()=>{if(fine()&&a.matches(':focus-visible'))open(a)});
 a.addEventListener('blur',()=>setTimeout(()=>{if(fine()&&!rows.includes(document.activeElement))a.classList.remove('open')},50))});
addEventListener('pointermove',e=>{if(!fine())return;px=e.clientX;py=e.clientY;const inside=e.target.closest&&e.target.closest('.kb a.kbr');
 if(inside){clearTimeout(c);c=0}else if(!c&&performance.now()>=until&&rows.some(x=>x.classList.contains('open')))c=setTimeout(close,220)},{passive:true});
document.documentElement.addEventListener('mouseleave',()=>{if(!fine())return;clearTimeout(c);c=0;px=-1;close()});
})();
