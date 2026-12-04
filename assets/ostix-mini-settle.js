const root=document.querySelector('#root');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const logo=new URL('./logo-edeea9c94220.png',import.meta.url).href;
const routes=new Set(['home','plans','devices','profile']);
const route=()=>location.hash.slice(1)||'home';
let last=route(),pending,flight;
function mark(cls) {
  const img=new Image();
  img.className=cls;
  img.src=logo;
  img.alt='';
  img.setAttribute('aria-hidden','true');
  img.draggable=false;
  return img;
}
function settle(f=flight) {
  if(!f||f!==flight)return;
  flight=undefined;
  f.header.classList.remove('mini-motion-landing-active');
  f.anim.cancel();
}
function point(el) {
  const r=el?.getBoundingClientRect();
  if(!r?.width||r.bottom<0||r.top>innerHeight)return null;
  return {x:r.x+r.width/2,y:r.y+r.height/2,size:r.width};
}
function refresh() {
  const intro=root.querySelector('.shell main .intro');
  if(!intro)return;
  const key=route(),changed=key!==last;
  last=key;
  const armed=pending;
  if(changed)pending=undefined;
  let dest=intro.querySelector('.mini-motion-mark');
  if(!dest){
    intro.classList.add('mini-motion-header');
    dest=mark('mini-motion-mark');
    intro.append(dest);
  }
  intro.classList.toggle('mini-motion-orbital',key==='home'||key==='devices');
  if(!changed||!armed||armed.to!==key||!routes.has(key)||reduced.matches)return;
  settle();
  const end=point(dest),start=armed.start;
  if(!end||!start)return;
  // Animate the actual destination from the inverse offset, so there is no
  // separate flying element to snap to the destination after layout settles.
  const dx=start.x-end.x, dy=start.y-end.y, scale=start.size/end.size;
  if(Math.hypot(dx,dy)<.75&&Math.abs(1-scale)<.01)return;
  let anim;
  try {
    anim=dest.animate([
      {transform:`translate3d(${dx}px,calc(-50% + ${dy}px),0) scale(${scale})`},
      {transform:'translate3d(0,-50%,0) scale(1)'}
    ],{duration:480,easing:'cubic-bezier(.27,.18,.23,1)',fill:'both'});
  } catch {return;}
  intro.classList.add('mini-motion-landing-active');
  const current=flight={dest,header:intro,anim};
  anim.finished.then(()=>settle(current),()=>settle(current));
}
if(root){
  new MutationObserver(refresh).observe(root,{childList:true,subtree:true});
  refresh();
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||reduced.matches||!Element.prototype.animate)return;
    const link=e.target instanceof Element&&e.target.closest('.shell a[href^="#"]');
    const to=link?.hash.slice(1);
    if(!routes.has(to)||to===route())return;
    const start=point(flight?.dest??root.querySelector('.mini-motion-mark'));
    pending=start?{to,start}:undefined;
    settle();
  },true);
  reduced.addEventListener?.('change',()=>{pending=undefined;settle()});
}
