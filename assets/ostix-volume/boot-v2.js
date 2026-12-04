const root=document.getElementById('root');
let stage=null, scene=null, observer=null, generation=0, pending=false;
const artwork='.ox-stage,.oa-art';
const legacy='.ox-rig,.oa-dock,.oa-orbits';
function showModel(node,ready){
  node.querySelectorAll(legacy).forEach(layer=>{layer.hidden=ready});
  node.classList.toggle('ostix-volume-ready',ready);
}
export function shotFor(node){
  if(node!==stage||!scene||!node.classList.contains('ostix-volume-ready'))return null;
  try {return scene.snapshot()} catch {return null}
}

function sync(){
  const target=root.querySelector(artwork);
  if(target===stage)return;
  generation++;
  observer?.disconnect();
  scene?.dispose();scene=null;
  stage=target;
  if(!stage)return;
  const stamp=generation;
  observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting||stamp!==generation)return;
    observer.disconnect();
    const host=document.createElement('div');
    host.className='graphic ostix-volume-art';
    host.setAttribute('aria-hidden','true');
    target.append(host);
    const cancel=()=>{
      if(generation!==stamp)return;
      showModel(target,false);
      const current=scene;scene=null;current?.dispose();host.remove();
    };
    void import('./scene-v2.js').then(({mount})=>{
      if(stamp!==generation)return null;
      return mount(target,cancel,{home:target.classList.contains('ox-stage')});
    }).then(app=>{
      if(!app)return;
      if(stamp!==generation){app.dispose();return}
      scene=app;
      app.toggle(true);
      showModel(target,true);
    }).catch(cancel);
  },{rootMargin:'40px'});
  observer.observe(stage);
}
new MutationObserver(()=>{
  if(pending)return;
  pending=true;queueMicrotask(()=>{pending=false;sync()});
}).observe(root,{childList:true,subtree:true});
sync();
