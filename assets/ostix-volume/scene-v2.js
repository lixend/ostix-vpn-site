import * as T from './three.module.min.js';

const size=3.12;
function outlineShape(){
  const s=new T.Shape();
  const x=v=>(v/100-.5)*size,y=v=>(.5-v/100)*size;
  const c=(a,b,d,e,f,g)=>s.bezierCurveTo(x(a),y(b),x(d),y(e),x(f),y(g));
  s.moveTo(x(50),y(10.7));
  c(57.4,17.1,70.2,22.9,80.3,24.5);
  c(81.3,24.7,81.7,25.3,81.9,26.8);
  c(85.3,51.2,80.2,70.7,51.5,89.0);
  c(50.6,89.6,49.4,89.6,48.5,89.0);
  c(19.8,70.7,14.7,51.2,18.1,26.8);
  c(18.3,25.3,18.7,24.7,19.7,24.5);
  c(29.8,22.9,42.6,17.1,50,10.7);
  s.closePath();return s;
}
export async function mount(stage,onLoss,{home=false}={}){
  let renderer=null;
  try {renderer=new T.WebGLRenderer({alpha:true,antialias:true,stencil:true,powerPreference:'low-power'})} catch {}
  renderer?.setClearColor(0,0);
  let pixelRatio=1;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2.2,2.2,2.2,-2.2,.1,30);
  camera.position.set(0,0,9);
  scene.add(new T.HemisphereLight(0xfff2e7,0x927c79,2.35));
  const light=(color,n,x,y,z)=>{let l=new T.DirectionalLight(color,n);l.position.set(x,y,z);scene.add(l)};
  light(0xfff6e8,2.5,-1.7,6,3.8);light(0xffca9f,.92,4,1,-1);
  let tex,steel,wordmark;
  try {const loader=new T.TextureLoader();[tex,steel,wordmark]=await Promise.all(['./shield-studio-640.webp','./steel-plate.svg','./ostix-wordmark-relief.png'].map(p=>loader.loadAsync(new URL(p,import.meta.url).href)))}
  catch(e){renderer?.dispose();throw e}
  tex.colorSpace=steel.colorSpace=wordmark.colorSpace=T.SRGBColorSpace;
  if(renderer)tex.anisotropy=wordmark.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const shape=outlineShape();
  const perimeter=shape.getPoints(10).slice(0,-1).map(p=>[p.x,p.y]);
  const solid=new T.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelSize:.024,bevelThickness:.029,bevelSegments:5,curveSegments:18,steps:1});
  const shieldMask={stencilWrite:true,stencilRef:2,stencilFunc:T.AlwaysStencilFunc,stencilZPass:T.ReplaceStencilOp};
  const edge=new T.MeshStandardMaterial({color:0xb1704d,metalness:.35,roughness:.25,...shieldMask});
  const gray=new T.MeshStandardMaterial({color:0x9b9ba3,metalness:.29,roughness:.31});
  const steelReflection={value:.34};
  const steelFaceGeo=new T.ShapeGeometry(shape,20);
  for(let i=0;i<steelFaceGeo.attributes.position.count;i++){
    const p=steelFaceGeo.attributes.position;steelFaceGeo.attributes.uv.setXY(i,p.getX(i)/size+.5,p.getY(i)/size+.5);
  }
  const steelSurface=new T.MeshBasicMaterial({map:steel});
  steelSurface.onBeforeCompile=shader=>{
    shader.uniforms.steelReflection=steelReflection;
    shader.fragmentShader='uniform float steelReflection;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float p=vMapUv.x+.32*vMapUv.y;
      float bright=exp(-pow((p-steelReflection)*14.,2.));
      float bloom=exp(-pow((p-steelReflection)*6.,2.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.94,1.),bright*.32+bloom*.115);`);
  };
  const back=new T.Group();
  for(const sign of [-1,1]){
    const p=new T.Mesh(solid,gray); p.position.set(sign*.76,.03,-.57); p.rotation.set(-.04,sign*.18,sign*-.16);p.scale.setScalar(.86);const face=new T.Mesh(steelFaceGeo,steelSurface);face.position.z=.192;p.add(face);back.add(p);
  }
  scene.add(back);
  const front=new T.Group();
  front.add(new T.Mesh(solid,edge));
  const faceGeo=new T.ShapeGeometry(shape,20);
  const pos=faceGeo.attributes.position,uv=faceGeo.attributes.uv;
  for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)*.976/size+.5,pos.getY(i)*.976/size+.5);
  const faceMat=new T.MeshBasicMaterial({map:tex,transparent:true,depthTest:false,...shieldMask});
  const gleam={value:.35},sweep={value:.31};
  faceMat.onBeforeCompile=shader=>{
    shader.uniforms.gleam=gleam;
    shader.fragmentShader='uniform float gleam;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float upper=smoothstep(.52,.91,vMapUv.y);
      float shoulder=vMapUv.x+(1.-vMapUv.y)*.57;
      float pool=exp(-pow((shoulder-gleam)*4.2,2.0)) * upper;
      float rail=exp(-pow((vMapUv.y - (.78+(.50-vMapUv.x)*.20 + (gleam-.48)*.14))*17.,2.0))*upper;
      float ink=smoothstep(.025,.25,diffuseColor.r-diffuseColor.b);
      float sheen=(pool*.19+rail*.075)*ink;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.94,.80),sheen);`);
  };
  const face=new T.Mesh(faceGeo,faceMat);face.position.z=.192;face.renderOrder=10;front.add(face);
  const lip=new T.BufferGeometry(),verts=[],colors=[],tri=[];
  const warmer=new T.Color('#b98762'),brighter=new T.Color('#fff5df'),deep=new T.Color('#503026');
  for(let i=0;i<perimeter.length;i++){
    const [x,y]=perimeter[i],next=(i+1)%perimeter.length;
    const k=T.MathUtils.clamp(.50+y*.29-x*.19,0,1);
    const outer=deep.clone().lerp(warmer,k),inner=warmer.clone().lerp(brighter,k);
    verts.push(x*1.019,y*1.019,.194,x*.977,y*.977,.194);
    colors.push(outer.r,outer.g,outer.b,inner.r,inner.g,inner.b);
    tri.push(i*2,next*2,i*2+1,next*2,next*2+1,i*2+1);
  }
  lip.setAttribute('position',new T.Float32BufferAttribute(verts,3));lip.setAttribute('color',new T.Float32BufferAttribute(colors,3));lip.setIndex(tri);
  const rim=new T.Mesh(lip,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthTest:false,transparent:true,...shieldMask}));rim.renderOrder=11;front.add(rim);
  // A wider, inset chamfer gives the front a second visible plane. Only
  // this narrow rail catches the traveling reflection, not the lettering.
  const facet=new T.BufferGeometry(),ff=[],weights=[];
  for(const [x,y] of perimeter){
    ff.push(x*.984,y*.984,.197,x*.907,y*.944,.209);
    weights.push(0,1);
  }
  facet.setAttribute('position',new T.Float32BufferAttribute(ff,3));
  facet.setAttribute('iEdge',new T.Float32BufferAttribute(weights,1));facet.setIndex(tri);
  const polish=new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
    uniforms:{uSweep:sweep},
    vertexShader:`attribute float iEdge;
      varying vec2 vFace; varying float vEdge;
      void main(){vFace=position.xy;vEdge=iEdge;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uSweep; varying vec2 vFace; varying float vEdge;
      void main(){
        float line=vFace.x*.48+vFace.y*.18+.50;
        float gate=exp(-pow((line-uSweep)*10.,2.));
        float crown=clamp(.42+vFace.y*.23,0.,.75);
        float rail=pow(1.-vEdge,2.);
        float lip=smoothstep(.86,1.,vEdge);
        vec3 amber=mix(vec3(.25,.095,.044),vec3(.92,.72,.48),crown+gate*.32);
        vec3 glint=mix(amber,vec3(1.,.86,.64),gate*.79);
        gl_FragColor=vec4(glint,.095+rail*.23+gate*(.16+rail*.33)+lip*.09);
      }`
  });
  const facets=new T.Mesh(facet,polish);facets.renderOrder=12;front.add(facets);
  const emblem=new T.Mesh(faceGeo,new T.MeshBasicMaterial({map:wordmark,transparent:true,depthWrite:false,depthTest:false}));
  emblem.position.z=.194;emblem.renderOrder=13;front.add(emblem);
  scene.add(front);
  const rings=[];
  const frontFrame=new T.Matrix4(),frontUniform={value:frontFrame};
  // Tilt each flat loop around its own long axis, then orient that axis
  // on screen. The point uses the exact same 3D plane as its tube.
  const orbitPlanes=[
    {axis:0,tilt:63,a:1.75,b:1.50,speed:.53},
    {axis:90,tilt:-66,a:1.65,b:1.52,speed:-.58},
    {axis:41,tilt:47,a:1.63,b:1.47,speed:.48},
    {axis:-43,tilt:-51,a:1.66,b:1.49,speed:-.62}
  ];
  const rad=T.MathUtils.degToRad;
  const depthPass=(near,color,opacity)=>{
    const mat=new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,depthTest:!near,
      ...(near?{stencilWrite:true,stencilRef:2,stencilFunc:T.NotEqualStencilFunc,stencilZPass:T.KeepStencilOp}:{})});
    mat.customProgramCacheKey=()=>near?'ostix-front-pass':'ostix-behind-pass';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uShieldFrame=frontUniform;
      shader.vertexShader='uniform mat4 uShieldFrame; varying vec3 vShield;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vShield=(uShieldFrame*modelMatrix*vec4(transformed,1.)).xyz;`);
      shader.fragmentShader='varying vec3 vShield;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        bool inFront=vShield.z>.25;
        if(${near?'!inFront':'inFront'})discard;`);
    };
    return mat;
  };
  const dotGeo=new T.SphereGeometry(.052,12,8),coreGeo=new T.SphereGeometry(.031,10,7);
  const goldNow=depthPass(true,0xc45c2b,1),goldThen=depthPass(false,0xbe562a,.91);
  const coreNow=depthPass(true,0xffe6bc,.97),coreThen=depthPass(false,0xffdba6,.88);
  orbitPlanes.forEach(({axis,tilt,a,b,speed},i)=>{
    const g=new T.Group();g.rotation.set(rad(tilt),0,rad(axis),'ZYX');
    const pts=[];
    for(let n=0;n<80;n++){const q=n/80*2*Math.PI;pts.push(new T.Vector3(a*Math.cos(q),b*Math.sin(q),0))}
    const tube=new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),112,i%2?.009:.011,5,true);
    g.add(new T.Mesh(tube,depthPass(false,0xa25434,i%2?.40:.49)));
    const lead=new T.Mesh(tube,depthPass(true,0xb36132,i%2?.65:.76));lead.renderOrder=14;g.add(lead);
    const dot=new T.Group();
    dot.add(new T.Mesh(dotGeo,goldThen),new T.Mesh(coreGeo,coreThen));
    const aDot=new T.Mesh(dotGeo,goldNow),aCore=new T.Mesh(coreGeo,coreNow);
    aDot.renderOrder=15;aCore.renderOrder=16;aCore.position.z=.044;
    dot.add(aDot,aCore);g.add(dot);
    scene.add(g);rings.push({g,dot,a,b,i,axis,tilt,speed});
  });
  const canvas=renderer?.domElement??document.createElement('canvas');
  const paint=renderer?null:canvas.getContext('2d');
  if(!renderer&&!paint)throw Error('Canvas unavailable');
  const project=(obj,x,y,z,orbital=false)=>{
    const w=new T.Vector3(x,y,z).applyMatrix4(obj.matrixWorld);
    const local=orbital?w.clone().applyMatrix4(frontFrame):null;
    const v=w.project(camera);
    return {x:(v.x+1)*canvas.width/2,y:(1-v.y)*canvas.height/2,z:v.z,
      forward:local&&local.z>.25};
  };
  function drawSoftware(){
    scene.updateMatrixWorld(true);
    paint.clearRect(0,0,canvas.width,canvas.height);paint.lineCap='round';
    const queue=[],over=[];
    function polygon(points){paint.beginPath();points.forEach((v,i)=>i?paint.lineTo(v.x,v.y):paint.moveTo(v.x,v.y));paint.closePath()}
    function plate(obj,main){
      const xy=perimeter;
      const near=xy.map(([x,y])=>project(obj,x,y,.192));
      const far=xy.map(([x,y])=>project(obj,x,y,-.029));
      for(let i=0;i<xy.length;i++){
        const j=(i+1)%xy.length,quad=[near[i],near[j],far[j],far[i]];
        const [ax,ay]=xy[i],[bx,by]=xy[j],vx=by-ay,vy=ax-bx;
        const normal=(vx*-.63+vy*.77)/Math.max(Math.hypot(vx,vy),.0001);
        const lum=main?37+normal*12:55+normal*12;
        queue.push([quad.reduce((z,p)=>z+p.z,0)/4,()=>{polygon(quad);paint.fillStyle=main?`hsl(18 64% ${lum}%)`:`hsl(225 5% ${lum}%)`;paint.fill()}]);
      }
      queue.push([main?-2:near.reduce((z,p)=>z+p.z,0)/near.length,()=>{
        polygon(near);
        if(!main){
          paint.save();paint.clip();
          const q=[project(obj,-size/2,size/2,.192),project(obj,size/2,size/2,.192),project(obj,-size/2,-size/2,.192)];
          const w=steel.image.width,h=steel.image.height;
          paint.setTransform((q[1].x-q[0].x)/w,(q[1].y-q[0].y)/w,(q[2].x-q[0].x)/h,(q[2].y-q[0].y)/h,q[0].x,q[0].y);
          paint.drawImage(steel.image,0,0);
          const beam=paint.createLinearGradient(w*.08,h*.15,w*.89,h*.70),p=Math.max(.15,Math.min(.84,steelReflection.value-.14));
          beam.addColorStop(0,'#fff7e400');beam.addColorStop(p-.145,'#fff7e400');beam.addColorStop(p-.066,'#fffae832');
          beam.addColorStop(p,'#fffff3a5');beam.addColorStop(p+.070,'#fffae824');beam.addColorStop(p+.145,'#fff7e400');
          paint.globalCompositeOperation='screen';paint.fillStyle=beam;paint.fillRect(0,0,w,h);
          paint.restore();
          return;
        }
        paint.save();paint.clip();
        const q=[project(obj,-size/2,size/2,.192),project(obj,size/2,size/2,.192),project(obj,-size/2,-size/2,.192)];
        const w=tex.image.width,h=tex.image.height;
        paint.setTransform((q[1].x-q[0].x)/w,(q[1].y-q[0].y)/w,(q[2].x-q[0].x)/h,(q[2].y-q[0].y)/h,q[0].x,q[0].y);
        paint.drawImage(tex.image,w*.012,h*.012,w*.976,h*.976,0,0,w,h);paint.restore();
        paint.save();polygon(near);paint.clip();
        const a=project(obj,-size*.33,size*.42,.193);
        const b=project(obj,size*.33,-size*.42,.193);
        const rad=Math.max(1,Math.abs(b.x-a.x)*.52);
        const glX=a.x+(b.x-a.x)*gleam.value, glY=a.y+(b.y-a.y)*.21;
        const gl=paint.createRadialGradient(glX,glY,0,glX,glY,rad);
        gl.addColorStop(0,'#fff6de50');gl.addColorStop(.38,'#fff2c627');gl.addColorStop(1,'#fff2c600');
        paint.globalCompositeOperation='screen';
        paint.fillStyle=gl;paint.fillRect(glX-rad,glY-rad,rad*2,rad*2);
        // Long, diffused softbox reflection across the upper shoulder.
        const key=paint.createLinearGradient(a.x,a.y,b.x,a.y+(b.y-a.y)*.62),focus=.25+gleam.value*.20;
        key.addColorStop(0,'#fff4d000');key.addColorStop(focus-.14,'#fff4d000');key.addColorStop(focus,'#fff4cf29');
        key.addColorStop(focus+.10,'#fff4d000');key.addColorStop(1,'#fff4d000');
        paint.fillStyle=key;paint.fillRect(a.x-2,a.y-2,b.x-a.x+4,(b.y-a.y)*.57);
        paint.restore();
        polygon(near);
        const tip=near[Math.floor(near.length/2)];
        const rim=paint.createLinearGradient(near[0].x-10,near[0].y,tip.x+12,tip.y);
        rim.addColorStop(0,'#fff1d8');rim.addColorStop(.25,'#d7ad86');rim.addColorStop(.48,'#654033');rim.addColorStop(.65,'#efcda3');rim.addColorStop(1,'#6d4031');
        paint.lineJoin='round';paint.strokeStyle=rim;paint.lineWidth=1.8*pixelRatio;paint.stroke();
        const outer=xy.map(([x,y])=>project(obj,x*.984,y*.984,.197));
        const inset=xy.map(([x,y])=>project(obj,x*.907,y*.944,.209));
        const path=ps=>{ps.forEach((v,i)=>i?paint.lineTo(v.x,v.y):paint.moveTo(v.x,v.y));paint.closePath()};
        const xs=outer.map(p=>p.x),ys=outer.map(p=>p.y);
        const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
        paint.save();paint.beginPath();path(outer);path(inset);paint.clip('evenodd');
        const base=paint.createLinearGradient(left,top,right,bottom);
        base.addColorStop(0,'#fedbaf67');base.addColorStop(.34,'#c38b5d4c');base.addColorStop(.56,'#5d352351');base.addColorStop(.76,'#e1a56d57');base.addColorStop(1,'#5d342453');
        paint.fillStyle=base;paint.fillRect(left-1,top-1,right-left+2,bottom-top+2);
        const spot=paint.createLinearGradient(left,bottom*.70+top*.30,right,bottom*.26+top*.74);
        const at=Math.min(.87,Math.max(.13,sweep.value));
        spot.addColorStop(0,'#fff0bf00');spot.addColorStop(at-.12,'#fff0bf00');
        spot.addColorStop(at,'#ffecb8b0');spot.addColorStop(at+.12,'#fff0bf00');spot.addColorStop(1,'#fff0bf00');
        paint.fillStyle=spot;paint.fillRect(left-1,top-1,right-left+2,bottom-top+2);
        paint.restore();
        polygon(inset);paint.strokeStyle='#7d342522';paint.lineWidth=.85*pixelRatio;paint.stroke();
        paint.save();polygon(near);paint.clip();
        paint.setTransform((q[1].x-q[0].x)/w,(q[1].y-q[0].y)/w,(q[2].x-q[0].x)/h,(q[2].y-q[0].y)/h,q[0].x,q[0].y);
        paint.drawImage(wordmark.image,w*.012,h*.012,w*.976,h*.976,0,0,w,h);
        paint.restore();
      }]);
    }
    for(const obj of back.children)plate(obj,false);
    plate(front,true);
    for(const {g,dot,a,b,i} of rings){
      const pts=[];
      for(let n=0;n<64;n++){const q=n/64*2*Math.PI;pts.push(project(g,a*Math.cos(q),b*Math.sin(q),0,true))}
      pts.forEach((p,n)=>{
        const end=pts[(n+1)%pts.length],near=p.forward&&end.forward;
        const paintSegment=()=>{paint.beginPath();paint.moveTo(p.x,p.y);paint.lineTo(end.x,end.y);
          paint.strokeStyle=near?(i%2?'#a95b37ac':'#a35a32c7'):(i%2?'#93503964':'#a95c3081');
          paint.lineWidth=(i%2?1.19:1.41)*pixelRatio;paint.stroke();};
        if(near)over.push(paintSegment);else queue.push([(p.z+end.z)/2,paintSegment]);
      });
      const p=project(g,dot.position.x,dot.position.y,dot.position.z,true);
      const beacon=()=>{const r=3.10*pixelRatio;paint.beginPath();paint.arc(p.x,p.y,r,0,Math.PI*2);
        paint.fillStyle='#b35a35';paint.fill();
        paint.beginPath();paint.arc(p.x-.25*pixelRatio,p.y-.30*pixelRatio,r*.59,0,Math.PI*2);
        paint.fillStyle='#ffd9a8';paint.fill();};
      if(p.forward)over.push(beacon);else queue.push([p.z,beacon]);
    }
    queue.sort((a,b)=>b[0]-a[0]).forEach(([,fn])=>fn());
    // Cut out the projected outline, including the edge seen at a tilt.
    // Forward orbit sections can still appear in front of the outer steel plates.
    paint.save();paint.beginPath();paint.rect(0,0,canvas.width,canvas.height);
    const center=project(front,0,0,.085);
    perimeter.forEach(([x,y],i)=>{
      const show=project(front,x*1.028,y*1.028,.193),back=project(front,x*1.028,y*1.028,-.027);
      const radial=(show.x-center.x)*(back.x-show.x)+(show.y-center.y)*(back.y-show.y);
      const p=radial>0?back:show;
      i?paint.lineTo(p.x,p.y):paint.moveTo(p.x,p.y);
    });
    paint.closePath();paint.clip('evenodd');
    over.forEach(fn=>fn());
    paint.restore();
  }
  stage.querySelector('.graphic').replaceChildren(canvas);
  const lifecycle=new AbortController(), options={signal:lifecycle.signal};
  let active=false,seen=true,raf=0,last=0,elapsed=0,px=0,py=0,spread=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=matchMedia('(hover: hover) and (pointer: fine)');
  const resize=()=>{
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    const a=w/h, half=Math.max(home?1.90:1.75, (home?2.16:2.08)/a); camera.left=-half*a;camera.right=half*a;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();pixelRatio=Math.max(1,Math.min(window.devicePixelRatio||1,renderer?1.75:1.35,Math.sqrt((renderer?900000:580000)/(w*h))));
    if(renderer){renderer.setPixelRatio(pixelRatio);renderer.setSize(w,h,false)}
    else{canvas.width=Math.round(w*pixelRatio);canvas.height=Math.round(h*pixelRatio)}if(active)draw(0);
  };
  function draw(dt){
    elapsed+=dt;
    const t=elapsed;
    const motion=!reduced.matches, p=motion?Math.min(t/.9,1):1;
    const arrive=(1-p)**3;
    const scroll=home&&motion?(Number(stage.style.getPropertyValue('--ox-open'))||0):0;
    spread+= (scroll-spread)*(dt?Math.min(1,dt*11):1);
    front.position.y=Math.sin(t*.72)*.052 + spread*.19 - arrive*.12; gleam.value=.46+Math.sin(t*.61+.38)*.23; sweep.value=.46+Math.sin(t*.70+.34)*.35; steelReflection.value=.54+Math.sin(t*.63+.52)*.30;
    front.rotation.y+=((.13+Math.sin(t*.58)*.38+px*.22)-front.rotation.y)*.16;
    front.rotation.x+=((-.10+Math.sin(t*.82)*.09-py*.13)-front.rotation.x)*.16;
    back.rotation.y=Math.sin(t*.73)*.125;
    back.position.y=-Math.sin(t*.92)*.032 - spread*.22;
    back.children.forEach((plate,i)=>{
      const sign=i===0?-1:1;
      plate.position.x=sign*(.76+arrive*.36+spread*.19);
      plate.position.y=.03-arrive*.18;
      plate.rotation.z=-sign*(.16+arrive*.14+spread*.07);
    });
    rings.forEach(({g,dot,a,b,axis,tilt,speed,i})=>{
      g.position.y=front.position.y*.86;
      g.rotation.set(rad(tilt)+Math.sin(t*.43+i*1.3)*.066,0,rad(axis)+Math.sin(t*.38+i*1.75)*.065,'ZYX');
      const q=t*speed+i*1.71+.27;
      dot.position.set(a*Math.cos(q),b*Math.sin(q),0);
    });
    front.updateWorldMatrix(true,false);frontFrame.copy(front.matrixWorld).invert();
    if(renderer)renderer.render(scene,camera);else drawSoftware();
  }
  function frame(now){
    raf=0;if(!active||!seen||document.hidden||reduced.matches)return;
    if(!last||now-last>=(renderer?15:31)){draw(last?Math.min((now-last)/1000,.065):0);last=now}
    raf=requestAnimationFrame(frame);
  }
  function resume(){last=0;if(active&&!raf&&seen&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(frame);}
  const observer=new IntersectionObserver(([e])=>{seen=e.isIntersecting;resume()},{threshold:.03});observer.observe(stage);
  const sizing=new ResizeObserver(resize);sizing.observe(stage);
  document.addEventListener('visibilitychange',resume,options);
  reduced.addEventListener('change',()=>{if(active)draw(0);resume()},options);
  stage.addEventListener('pointermove',e=>{if(!pointer.matches)return;const b=stage.getBoundingClientRect();px=(e.clientX-b.x)/b.width-.5;py=(e.clientY-b.y)/b.height-.5},options);
  stage.addEventListener('pointerleave',()=>{px=0;py=0},options);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;onLoss()},options);
  resize();draw(0);
  return {
    toggle(value){active=value;if(value){resize();resume()}else if(raf){cancelAnimationFrame(raf);raf=0}},
    snapshot(){
      const image=document.createElement('canvas');
      image.width=canvas.width;image.height=canvas.height;
      if(renderer)draw(0);
      image.getContext('2d').drawImage(canvas,0,0);
      return image;
    },
    dispose(){
      active=false;cancelAnimationFrame(raf);lifecycle.abort();observer.disconnect();sizing.disconnect();
      const geos=new Set(),mats=new Set();
      scene.traverse(obj=>{
        if(obj.geometry)geos.add(obj.geometry);
        if(obj.material)for(const m of [obj.material].flat())mats.add(m);
      });
      geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
      [tex,steel,wordmark].forEach(t=>t.dispose());
      if(renderer){renderer.dispose();renderer.forceContextLoss()}
      canvas.remove();
    }
  };
}
