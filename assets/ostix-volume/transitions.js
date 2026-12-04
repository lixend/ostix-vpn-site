import {shotFor} from './boot-v2.js';

const root=document.querySelector('#root');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const seats={
  home:'.ox-stage',devices:'.oa-art',
  plans:'[data-otr-seat="plans"]',support:'[data-otr-seat="support"]',account:'.ot-account-mark'
};
const isArt=route=>route==='home'||route==='devices';
const hold='ostix-stage-in-transit';
let active=null;

function measure(node,route){
  if(!node)return null;
  if(isArt(route)){
    const canvas=node.querySelector('.ostix-volume-ready canvas');
    const r=(canvas||node).getBoundingClientRect();
    const art=Math.min(r.width,r.height*1.12)*.83;
    return {r,size:art,x:r.left+r.width/2,y:r.top+r.height/2,model:!!canvas};
  }
  const r=node.getBoundingClientRect();
  return {r,size:Math.min(r.width,r.height),x:r.left+r.width/2,y:r.top+r.height/2,model:false};
}
function visual(node,route,at){
  if(at.model){
    const pic=shotFor(node);
    if(pic){
      pic.className='ostix-journey-still';
      pic.style.width=160*at.r.width/at.size+'px';
      pic.style.height=160*at.r.height/at.size+'px';
      return pic;
    }
  }
  if(isArt(route))return null;
  const pic=node.querySelector('img.ostix-logo')?.cloneNode()||node.querySelector('.icon')?.cloneNode(true);
  if(!pic)return null;
  const face=document.createElement('div');
  face.className=route==='account'?'ostix-journey-icon':'otr-face';
  face.append(pic);return face;
}
function clean(s=active){
  if(!s||s!==active)return;
  active=null;s.watch.disconnect();clearTimeout(s.timeout);
  if(s.frame)cancelAnimationFrame(s.frame);
  s.layer.remove();s.effects.forEach(a=>a.cancel());
  s.source.classList.remove(hold);s.dest?.classList.remove(hold);
  s.plan?.classList.remove('otr-plan-beat');
}
const move=(dx,dy,size)=>'translate3d('+dx+'px,'+dy+'px,0) scale('+size/160+')';

function tryArrive(s,now){
  if(s!==active)return;
  const dest=root.querySelector(seats[s.route]);
  if(!dest||dest===s.source)return;
  if(!s.dest){
    s.dest=dest;dest.classList.add(hold);
    s.keyboard&&root.querySelector('h1')?.focus({preventScroll:true});
  }
  const b=measure(dest,s.route);
  if(!b?.size){clean(s);return}
  // Give the already-loaded scene one frame or two to initialize at its new seat.
  if(isArt(s.route)&&!b.model&&now-s.start<145)return;
  s.watch.disconnect();
  const a=s.at,dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx,dy);
  if(b.r.bottom<0||b.r.top>innerHeight){clean(s);return}
  const direct=s.from==='home'&&s.route==='devices';
  const duration=direct?510:Math.round(390+120*Math.min(distance/420,1));
  const easing=direct?'cubic-bezier(.37,0,.24,1)':'cubic-bezier(.33,.04,.22,1)';
  const frames=Array.from({length:21},(_,i)=>{
    const t=i/20,sign=dx<0?-1:1,nx=dy/Math.max(distance,1)*sign,ny=-dx/Math.max(distance,1)*sign;
    const x=a.x+dx*t,y=a.y+dy*t;
    const arch=direct?0:4*t*(1-t)*Math.min(26,distance*.15);
    const bow=Math.max(0,Math.min(arch,nx>=0?(innerWidth-24-x)/Math.max(nx,.001):(x-24)/-nx,ny>=0?(innerHeight-24-y)/Math.max(ny,.001):(y-24)/-ny));
    const size=a.size*Math.pow(b.size/a.size,t);
    return {offset:t,transform:move(dx*t+nx*bow,dy*t+ny*bow,size)};
  });
  const travel=s.seal.animate(frames,{duration,easing,fill:'both'});
  s.effects.push(travel);
  const target=visual(dest,s.route,b);
  if(target){
    s.seal.append(target);
    // Swap matching artwork at the seat, not two visible shields on the page.
    const flip=a.model===b.model?.78:.62;
    s.effects.push(s.pic.animate([{opacity:1,offset:0},{opacity:1,offset:flip},{opacity:0}],{duration,easing,fill:'both'}));
    s.effects.push(target.animate([{opacity:0,offset:0},{opacity:0,offset:flip},{opacity:1}],{duration,easing,fill:'both'}));
  }
  if(s.route==='plans'){
    s.plan=root.querySelector('.web-plans');
    s.plan?.classList.add('otr-plan-beat');
  }
  travel.finished.then(()=>clean(s),()=>{});
}
function queue(s){
  if(s!==active||s.frame)return;
  s.frame=requestAnimationFrame(now=>{
    s.frame=0;tryArrive(s,now);
    if(s===active&&!s.effects.length)queue(s);
  });
}
document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||!(event.target instanceof Element))return;
  if(reduced.matches||!Element.prototype.animate)return;
  const link=event.target.closest('.web-header a[href^="#"],.web-main a[href^="#"]');
  if(!link||link.hasAttribute('download')||link.target)return;
  const route=link.hash.slice(1);
  if(!Object.hasOwn(seats,route))return;
  const from=Object.keys(seats).find(r=>root.querySelector(seats[r]));
  if(!from||from===route)return;
  clean();
  const source=root.querySelector(seats[from]),at=measure(source,from);
  if(!at?.size||Math.min(at.r.bottom,innerHeight)-Math.max(at.r.top,0)<Math.min(32,at.r.height*.3))return;
  const pic=visual(source,from,at);
  if(!pic)return;
  const layer=document.createElement('div');layer.className='otr-flight-layer';layer.setAttribute('aria-hidden','true');
  const seal=document.createElement('div');seal.className='otr-flight';
  seal.style.left=at.x-80+'px';seal.style.top=at.y-80+'px';seal.style.transform=move(0,0,at.size);
  seal.append(pic);layer.append(seal);document.body.append(layer);
  source.classList.add(hold);
  event.preventDefault();
  const s=active={from,route,source,at,layer,seal,pic,effects:[],keyboard:event.detail===0,start:performance.now()};
  s.watch=new MutationObserver(()=>queue(s));s.watch.observe(root,{childList:true,subtree:true});
  s.timeout=setTimeout(()=>clean(s),1050);
  location.hash=route;queue(s);
});
addEventListener('hashchange',()=>{if(active&&location.hash!=='#'+active.route)clean()});
addEventListener('resize',()=>clean(),{passive:true});
reduced.addEventListener('change',()=>clean());
