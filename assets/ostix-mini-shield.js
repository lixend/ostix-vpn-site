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
  f.dest.classList.remove('mini-mark-in-flight');
  f.ghost.remove();
  f.anim?.cancel();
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
  const ghost=mark('mini-motion-flight');
  document.body.append(ghost);
  const transform=(x,y,s,a)=>`translate3d(${x-64}px,${y-64}px,0) scale(${s/128}) rotate(${a}deg)`;
  const bend=key==='devices'?9:-9;
  const fx=start.x+(end.x-start.x)*.58-14,fy=start.y+(end.y-start.y)*.58-12;
  const first=transform(start.x,start.y,start.size,0);
  const lastFrame=transform(end.x,end.y,end.size,0);
  let anim;
  try {
    anim=ghost.animate([
      {transform:first,easing:'cubic-bezier(.27,.12,.43,1)'},
      {transform:transform(fx,fy,(start.size+end.size)/2*1.07,bend),offset:.57,easing:'cubic-bezier(.2,.72,.25,1)'},
      {transform:lastFrame}
    ],{duration:480,fill:'both'});
  } catch {
    ghost.remove();return;
  }
  dest.classList.add('mini-mark-in-flight');
  const current=flight={dest,ghost,anim};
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
    const start=point(flight?.ghost??root.querySelector('.mini-motion-mark'));
    pending=start?{to,start}:undefined;
    settle();
  },true);
  addEventListener('resize',()=>{pending=undefined;settle()},{passive:true});
  reduced.addEventListener?.('change',()=>{pending=undefined;settle()});
}
