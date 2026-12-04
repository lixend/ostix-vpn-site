const root=document.getElementById('root');
let stage=null, scene=null, observer=null, generation=0, pending=false;
const artwork='.ox-stage,.oa-art';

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
      target.classList.remove('ostix-volume-ready');
      const current=scene;scene=null;current?.dispose();host.remove();
    };
    void import('./scene.js').then(({mount})=>{
      if(stamp!==generation)return null;
      return mount(target,cancel,{home:target.classList.contains('ox-stage')});
    }).then(app=>{
      if(!app)return;
      if(stamp!==generation){app.dispose();return}
      scene=app;
      app.toggle(true);
      target.classList.add('ostix-volume-ready');
    }).catch(cancel);
  },{rootMargin:'40px'});
  observer.observe(stage);
}
new MutationObserver(()=>{
  if(pending)return;
  pending=true;queueMicrotask(()=>{pending=false;sync()});
}).observe(root,{childList:true,subtree:true});
sync();
