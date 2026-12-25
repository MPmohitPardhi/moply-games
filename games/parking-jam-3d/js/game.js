(()=>{
const $=id=>document.getElementById(id),TOTAL=200,T=THREE;
let save={v:2,coins:350,done:{},cur:1,mute:0,daily:''};
try{const s=JSON.parse(localStorage.getItem('pj3d2')||'null');if(s&&s.v===2)save=s}catch(e){}
const persist=()=>{try{localStorage.setItem('pj3d2',JSON.stringify(save))}catch(e){}};
let AC;const tone=(f,d,t='sine',v=.14,to)=>{if(save.mute)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=t;o.frequency.setValueAtTime(f,AC.currentTime);if(to)o.frequency.exponentialRampToValueAtTime(to,AC.currentTime+d);g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}};
// LOGIC START
const COL=[0xe8312f,0x1e6fe8,0xffc81e,0x3bc43a,0xf4f4f4,0xff7a0f,0x8a3ee0];
const SIZES=[[5,4],[6,4],[7,5],[8,5],[9,5],[9,6],[10,6],[11,6],[11,7],[12,7],[13,8],[14,8]];
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hd=c=>c.h?(c.f>0?[c.c+c.len-1,c.r]:[c.c,c.r]):(c.f>0?[c.c,c.r+c.len-1]:[c.c,c.r]);
const dv=c=>c.h?[c.f,0]:[0,c.f];
function cellsOf(c){const a=[];for(let i=0;i<c.len;i++)a.push(c.h?[c.c+i,c.r]:[c.c,c.r+i]);return a}
function grid(cars,cones,W,H){const g=Array.from({length:H},()=>Array(W).fill(0));cones.forEach(([c,r])=>g[r][c]=1);cars.forEach(k=>cellsOf(k).forEach(([c,r])=>g[r][c]=1));return g}
// a car drives forward off its head, then may turn through free cells to the exit gate on the right wall
function pathFor(car,g,W,H,re){const[hc,hr]=hd(car),[dx,dy]=dv(car),sc=hc+dx,sr=hr+dy;
 if(sc===W&&sr===re)return[[W,re]];
 if(sc<0||sr<0||sc>=W||sr>=H||g[sr][sc])return null;
 const key=(c,r)=>r*64+c,par=new Map(),q=[[sc,sr]];par.set(key(sc,sr),null);
 for(let i=0;i<q.length;i++){const[c,r]=q[i];
  if(c===W-1&&r===re){const arr=[];let cur=[c,r];while(cur){arr.push(cur);cur=par.get(key(cur[0],cur[1]))}arr.reverse();arr.push([W,re]);return arr}
  for(const[ax,ay]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+ax,nr=r+ay;if(nc>=0&&nr>=0&&nc<W&&nr<H&&!g[nr][nc]&&!par.has(key(nc,nr))){par.set(key(nc,nr),[c,r]);q.push([nc,nr])}}}
 return null}
// removing a car only frees space, so greedy layer removal proves solvability
function solve(c0,cones,W,H,re){let cars=c0.slice(),order=[],layers=0,first=0;
 for(;;){const g=grid(cars,cones,W,H),out=cars.filter(c=>pathFor(c,g,W,H,re));if(!out.length)break;if(!layers)first=out.length;layers++;order.push(...out);cars=cars.filter(c=>!out.includes(c))}
 return{order,stuck:cars,layers,first}}
const GEN={};
function gen(L){if(GEN[L])return GEN[L];
 const boss=L%15===0,want0=Math.min(32,L<=10?2*L:20+Math.round((L-10)*.35))+(boss?3:0);
 let si=0;while(si<SIZES.length-1&&want0*2.5>SIZES[si][0]*SIZES[si][1]*.72)si++;
 const[W,H]=SIZES[si],re=H>>1,want=Math.min(want0,Math.floor(W*H*.72/2.5)),K=Math.min(6,2+(L/30|0));let best=null,bs=-1e9;
 const lens=L<8?[2]:L<25?[2,2,2,3]:L<60?[2,2,3,3,4]:[2,3,3,4,4];
 for(let k=0;k<K;k++){const R=rng(L*7919+13+k*104729),cones=[],cars=[],g=Array.from({length:H},()=>Array(W).fill(0));
  const nc=L>=20?Math.min(6,(L-10)/20|0):0;
  for(let i=0;i<nc;i++){const c=R()*W|0,r=R()*H|0;if(!g[r][c]&&!(r===re&&c===W-1)){g[r][c]=1;cones.push([c,r])}}
  for(let t=0;t<400&&cars.length<want;t++){const len=lens[R()*lens.length|0],h=R()<.5,c=h?R()*(W-len+1)|0:R()*W|0,r=h?R()*H|0:R()*(H-len+1)|0;
   const car={id:cars.length,len,h,c,r,f:R()<.5?1:-1,col:COL[R()*COL.length|0],ty:len===2?(R()<.5?'sedan':'hatch'):len===3?'suv':'bus'};
   const cl=cellsOf(car);if(!cl.every(([a,b])=>!g[b][a]))continue;
   let ok=0;for(const f of[car.f,-car.f]){car.f=f;cars.push(car);if(!solve(cars,cones,W,H,re).stuck.length){ok=1;break}cars.pop()}
   if(ok)cl.forEach(([a,b])=>g[b][a]=1)}
  const s=solve(cars,cones,W,H,re),sc=s.layers*8-s.first*2+cars.length*2;
  if(cars.length&&sc>bs){bs=sc;best={W,H,re,cars,cones,layers:s.layers,boss}}}
 return GEN[L]=best}
// LOGIC END
// ---------- 3D scene ----------
let ren;try{ren=new T.WebGLRenderer({antialias:true})}catch(e){document.body.innerHTML='<p style="padding:30px;color:#fff">WebGL is not available in this browser, so the game can’t start.</p>';return}
ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;document.body.prepend(ren.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x8fc8ee);
const cam=new T.PerspectiveCamera(38,1,.1,300);
scene.add(new T.HemisphereLight(0xeaf4ff,0x6b8f55,.85));
const sun=new T.DirectionalLight(0xfff2dc,.95);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;scene.add(sun,sun.target);
const M=(c,r=.8,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
let W,H,re,cars,cones,world,L=1,wrong=0,won=false,chev=[];
const bx=(w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;world.add(o);return o};
const pl=(x0,z0,x1,z1,m,y)=>{const o=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2),m);o.position.set((x0+x1)/2,y,(z0+z1)/2);o.receiveShadow=true;world.add(o);return o};
const mkc=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
const tx=(c,rx,ry)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t};
const PAVC=mkc(256,256,(x,w,h)=>{x.fillStyle='#bdbab3';x.fillRect(0,0,w,h);x.strokeStyle='#9d9a94';x.lineWidth=4;for(let i=0;i<=4;i++){x.beginPath();x.moveTo(i*w/4,0);x.lineTo(i*w/4,h);x.stroke();x.beginPath();x.moveTo(0,i*h/4);x.lineTo(w,i*h/4);x.stroke()}for(let i=0;i<500;i++){x.fillStyle='rgba(0,0,0,.05)';x.fillRect(Math.random()*w,Math.random()*h,3,3)}});
const ROADC=mkc(128,128,(x,w,h)=>{x.fillStyle='#3e4046';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){x.fillStyle=Math.random()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.1)';x.fillRect(Math.random()*w,Math.random()*h,2,2)}});
const STRC=mkc(64,64,(x,w,h)=>{x.fillStyle='#f2c200';x.fillRect(0,0,w,h);x.fillStyle='#16161a';for(let i=-2;i<4;i++){x.beginPath();x.moveTo(i*24,0);x.lineTo(i*24+12,0);x.lineTo(i*24+12+64,64);x.lineTo(i*24+64,64);x.fill()}});
function tree(x,z,s){const g=new T.Group(),tr=new T.Mesh(new T.CylinderGeometry(.07*s,.1*s,.5*s,6),M(0x7a4a2a));tr.position.y=.25*s;tr.castShadow=true;g.add(tr);
 const cs=[0x4fc42e,0x3fae25,0x6ad53c];[[0,.8,0,.5],[.28,.65,.1,.38],[-.26,.7,-.12,.4],[.05,1.05,.05,.38]].forEach(([a,b,c,r],i)=>{const m=new T.Mesh(new T.SphereGeometry(r*s,10,8),M(cs[i%3],.8));m.position.set(a*s,b*s,c*s);m.castShadow=true;g.add(m)});g.position.set(x,0,z);world.add(g)}
function wall(x0,z0,x1,z1){const hz=(x1-x0)>(z1-z0),len=hz?x1-x0:z1-z0,n=Math.max(1,Math.round(len/1.6)),s=len/n;
 for(let i=0;i<n;i++){const hh=.55+(i%3)*.03,m=M(i%2?0xc9cace:0xb9bbc1,.9),a=hz?[x0+s*(i+.5),z0+.2]:[x0+.2,z0+s*(i+.5)];
  bx(hz?s-.05:.4,hh,hz?.4:s-.05,m,a[0],hh/2,a[1]);bx(hz?s+.02:.5,.08,hz?.5:s+.02,M(0xdedfe3,.9),a[0],hh+.04,a[1])}}
function env(){
 const pavM=(w,h)=>new T.MeshStandardMaterial({map:tx(PAVC,w/1.6,h/1.6),roughness:.95}),roadM=(w,h)=>new T.MeshStandardMaterial({map:tx(ROADC,w/3,h/3),roughness:.95});
 pl(-40,-40,60,60,M(0x68bf49,1),-.02);
 pl(-1.3,-3.4,W+4.5,-.35,pavM(W+5.8,3),.005);pl(-1.3,-.35,-.35,H+.35,pavM(1,H),.005);pl(W+.35,-.35,W+4.5,H+.35,pavM(4,H),.005);pl(-1.3,H+.35,W+4.5,H+1.2,pavM(W+6,1),.005);
 pl(-6.5,-3.4,-1.3,H+5,roadM(5,H+8),.005);pl(-1.3,H+1.2,W+10,H+5,roadM(W+11,4),.005);
 const ye=M(0xe8b800,.9),wh=M(0xf2f2f2,.9);pl(-1.38,-3.4,-1.3,H+1.2,ye,.008);pl(-1.3,H+1.2,W+10,H+1.28,ye,.008);
 for(let z=-3;z<H+4;z+=1.4)pl(-3.96,z,-3.84,z+.7,wh,.009);for(let x=-1;x<W+9;x+=1.4)pl(x,H+3.04,x+.7,H+3.16,wh,.009);
 const fc=mkc(W*64,H*64,(x,w,h)=>{x.fillStyle='#4b4e57';x.fillRect(0,0,w,h);for(let i=0;i<W*H*60;i++){x.fillStyle=Math.random()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.08)';x.fillRect(Math.random()*w,Math.random()*h,2,2)}
  x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=4;cars.forEach(k=>{x.strokeRect(k.c*64+6,k.r*64+6,(k.h?k.len:1)*64-12,(k.h?1:k.len)*64-12)})});
 pl(0,0,W,H,new T.MeshStandardMaterial({map:new T.CanvasTexture(fc),roughness:.95}),.01);
 wall(-.4,-.4,W+.4,0);wall(-.4,H,W+.4,H+.4);wall(-.4,0,0,H);wall(W,0,W+.4,re);wall(W,re+1,W+.4,H);
 const sm=new T.MeshStandardMaterial({map:tx(STRC,2,.5),roughness:.8});
 pl(W,re,W+4.5,re+1,roadM(4.5,1),.012);pl(W,re,W+.3,re+1,new T.MeshStandardMaterial({map:tx(STRC,.5,2),roughness:.8}),.02);
 bx(2.4,.3,.36,sm,W+1.5,.15,re-.2);bx(2.4,.3,.36,sm,W+1.5,.15,re+1.2);
 chev=[];const cs=new T.Shape();cs.moveTo(0,-.35);cs.lineTo(.2,-.35);cs.lineTo(.5,0);cs.lineTo(.2,.35);cs.lineTo(0,.35);cs.lineTo(.3,0);cs.closePath();
 for(let i=0;i<3;i++){const m=new T.Mesh(new T.ShapeGeometry(cs).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x2dff4d,transparent:true}));m.position.set(W+1.2+i*.75,.03,re+.5);world.add(m);chev.push(m)}
 const R=rng(L*31+5);for(let i=0;i<16;i++){const x=W+4.8+R()*5,z=-3+R()*(H+4);tree(x,z,.9+R()*.5)}
 for(let i=0;i<5;i++)tree(W+.5+i*1.5,-2.6+R()*.8,.9+R()*.3);for(let i=0;i<3;i++)tree(W+5,H+1.5+R()*2,1);
 for(let z=1;z<H-.5;z+=1.9)bx(.55,.5,.55,M(0x4cae3a,.9),-.8,.25,z);
 const lm=M(0x6b7078,.5,.4),pole=new T.Mesh(new T.CylinderGeometry(.05,.06,2.8,8),lm);pole.position.set(W+3.2,1.4,-2.3);pole.castShadow=true;world.add(pole);
 bx(.9,.06,.08,lm,W+2.8,2.75,-2.3);bx(.3,.1,.16,M(0xf6f2c8,.4),W+2.35,2.7,-2.3);
 cones.forEach(([c,r])=>{const k=new T.Mesh(new T.ConeGeometry(.28,.6,12),M(0xff7a1f,.6));k.position.set(c+.5,.3,r+.5);k.castShadow=true;world.add(k);const b=bx(.5,.05,.5,M(0xff7a1f,.6),c+.5,.03,r+.5)})}
// ---------- cars ----------
const GC={},TIRE=M(0x15161a,.9),RIM=M(0xd5dae2,.3,.8),GLS=new T.MeshStandardMaterial({color:0x182433,roughness:.12,metalness:.55}),HLM=new T.MeshBasicMaterial({color:0xfff6cc}),TLM=new T.MeshBasicMaterial({color:0xff2a2a});
const PAR={sedan:{L:1.8,bt:.36,ch:.27,cb:[-.34,.24],ct:[-.22,.05],wr:.16},hatch:{L:1.7,bt:.38,ch:.3,cb:[-.38,.22],ct:[-.35,.03],wr:.16},suv:{L:2.7,bt:.42,ch:.36,cb:[-.42,.28],ct:[-.4,.12],wr:.19},bus:{L:3.7,bt:.5,ch:.42,cb:[-.46,.45],ct:[-.45,.43],wr:.2}};
const ext=(s,d,b)=>{const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:8});g.translate(0,0,-(d-2*b)/2);return g};
function geo(ty){if(GC[ty])return GC[ty];const P=PAR[ty],l=P.L-.16,bt=P.bt,x0=-l/2,x1=l/2,h=.12,ch=P.ch;
 const b=new T.Shape();b.moveTo(x0+.12,h);b.lineTo(x1-.12,h);b.quadraticCurveTo(x1,h,x1,h+.1);b.lineTo(x1,bt-.1);b.quadraticCurveTo(x1,bt-.02,x1-.14,bt-.03);b.lineTo(P.cb[1]*l+.05,bt);b.lineTo(x0+.16,bt+.03);b.quadraticCurveTo(x0,bt+.03,x0,bt-.1);b.lineTo(x0,h+.1);b.quadraticCurveTo(x0,h,x0+.12,h);
 const c=new T.Shape();c.moveTo(P.cb[0]*l,bt-.02);c.lineTo(P.cb[1]*l,bt-.02);c.lineTo(P.ct[1]*l,bt+ch);c.lineTo(P.ct[0]*l,bt+ch);c.closePath();
 const r=new T.Shape();r.moveTo(P.ct[0]*l,bt+ch-.05);r.lineTo(P.ct[1]*l,bt+ch-.05);r.lineTo(P.ct[1]*l-.01,bt+ch+.02);r.lineTo(P.ct[0]*l+.01,bt+ch+.02);r.closePath();
 const wr=P.wr;return GC[ty]={body:ext(b,.84,.08),cab:ext(c,.68,.03),roof:ext(r,.6,.035),tire:new T.CylinderGeometry(wr,wr,.14,16).rotateX(Math.PI/2),rim:new T.CylinderGeometry(wr*.62,wr*.62,.15,12).rotateX(Math.PI/2),hl:new T.BoxGeometry(.05,.07,.18),tl:new T.BoxGeometry(.05,.07,.22),mir:new T.BoxGeometry(.07,.05,.1)}}
function mkCar(c){const P=PAR[c.ty],G=geo(c.ty),g=new T.Group(),l=P.L-.16,bt=P.bt;
 const mat=new T.MeshPhysicalMaterial({color:c.col,roughness:.28,metalness:.3,clearcoat:1,clearcoatRoughness:.1});
 const add=(ge,m,x,y,z)=>{const o=new T.Mesh(ge,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};
 add(G.body,mat,0,0,0);add(G.cab,GLS,0,0,0);add(G.roof,mat,0,0,0);
 c.wheels=[];const xs=c.ty==='bus'?[-1,0,1].map(k=>k*(P.L/2-.55)):[-1,1].map(k=>k*(P.L/2-.42));
 for(const x of xs)for(const z of[-.4,.4]){const w=add(G.tire,TIRE,x,P.wr,z);w.add(new T.Mesh(G.rim,RIM));c.wheels.push(w)}
 for(const z of[-.27,.27]){add(G.hl,HLM,P.L/2-.02,bt-.1,z);add(G.tl,TLM,-P.L/2+.02,bt-.1,z*.9)}
 for(const z of[-.42,.42])add(G.mir,mat,(P.ct[1]+P.cb[1])/2*l,bt+.08,z);
 g.traverse(o=>o.userData.car=c);c.g=g;c.body=mat;c.gone=false;c.moving=false;c.bump=0;place(c);world.add(g)}
const ctr=c=>c.h?[c.c+c.len/2,c.r+.5]:[c.c+.5,c.r+c.len/2];
function place(c,off=0){const[x,z]=ctr(c),hx=c.h?c.f:0,hz=c.h?0:c.f;c.g.position.set(x+hx*off,0,z+hz*off);c.g.rotation.y=Math.atan2(-hz,hx)}
function prep(c){const[hc,hr]=hd(c),pts=[ctr(c),[hc+.5,hr+.5],...c.path.map(([a,b])=>[a+.5,b+.5])];pts.push([W+4.3,pts[pts.length-1][1]]);
 const o=[pts[0]];for(let i=1;i<pts.length-1;i++){const a=pts[i-1],p=pts[i],b=pts[i+1],cr=(p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]);
  if(Math.abs(cr)<1e-6){o.push(p);continue}const A=[(a[0]+p[0])/2,(a[1]+p[1])/2],B=[(p[0]+b[0])/2,(p[1]+b[1])/2];
  for(let k=0;k<=8;k++){const t=k/8,u=1-t;o.push([u*u*A[0]+2*u*t*p[0]+t*t*B[0],u*u*A[1]+2*u*t*p[1]+t*t*B[1]])}}
 o.push(pts[pts.length-1]);c.pts=o;c.cum=[0];for(let i=1;i<o.length;i++)c.cum.push(c.cum[i-1]+Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]));c.tot=c.cum[c.cum.length-1]}
function at(c,s){const n=c.cum.length;let i=1;while(i<n-1&&c.cum[i]<s)i++;const t=Math.min(1,Math.max(0,(s-c.cum[i-1])/((c.cum[i]-c.cum[i-1])||1))),a=c.pts[i-1],b=c.pts[i];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function drive(c,s){const p=at(c,s),q=at(c,Math.min(c.tot,s+.25)),r=at(c,Math.max(0,s-.25));let hx=q[0]-r[0],hz=q[1]-r[1];if(Math.hypot(hx,hz)<1e-4){hx=c.h?c.f:0;hz=c.h?0:c.f}c.g.position.set(p[0],0,p[1]);c.g.rotation.y=Math.atan2(-hz,hx)}
function tap(c){if(c.gone)return;const live=cars.filter(k=>!k.gone),p=pathFor(c,grid(live,cones,W,H),W,H,re);
 if(!p){c.bump=1;wrong++;tone(190,.12,'square',.08,130);setTimeout(()=>tone(160,.14,'square',.08,110),130);return}
 c.gone=true;c.moving=true;c.path=p;prep(c);c.s=0;c.v=1.2;tone(110,.9,'sawtooth',.06,420)}
// ---------- level flow ----------
function ui(){$('lvt').textContent='Level '+L;$('cot').textContent=save.coins}
function msg(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(msg.t);msg.t=setTimeout(()=>e.classList.remove('on'),2200)}
function fit(){if(!W)return;const w=innerWidth,h=innerHeight;ren.setSize(w,h);cam.aspect=w/h;
 const minX=-5.5,maxX=W+5.5,minZ=-3.2,maxZ=H+3.6,cx=(minX+maxX)/2,cz=(minZ+maxZ)/2,el=1.08,tv=Math.tan(cam.fov*Math.PI/360),th=tv*cam.aspect;
 const d=Math.max((maxX-minX)/2/th,(maxZ-minZ)/2*Math.sin(el)/tv)*1.04;
 cam.position.set(cx,Math.sin(el)*d,cz+Math.cos(el)*d);cam.lookAt(cx,0,cz+.4);cam.updateProjectionMatrix();
 sun.position.set(cx-6,16,cz+5);sun.target.position.set(cx,0,cz);const s=sun.shadow.camera;s.left=-(W/2+8);s.right=W/2+8;s.top=H/2+7;s.bottom=-(H/2+7);s.near=1;s.far=50;s.updateProjectionMatrix()}
addEventListener('resize',fit);
function build(lv){if(world)scene.remove(world);world=new T.Group();scene.add(world);L=Math.max(1,Math.min(TOTAL,lv));
 const d=gen(L);W=d.W;H=d.H;re=d.re;cones=d.cones;cars=d.cars.map(c=>Object.assign({},c));wrong=0;won=false;env();cars.forEach(mkCar);fit();ui();$('win').classList.remove('on')}
function win(){const st=wrong===0?3:wrong<=2?2:1,prev=save.done[L]||0;save.done[L]=Math.max(prev,st);const gain=10*st;save.coins+=gain;save.cur=Math.min(TOTAL,L+1);persist();
 $('stars').textContent='★'.repeat(st)+'☆'.repeat(3-st);$('wt').textContent='Wrong taps: '+wrong+'  ·  +'+gain+' coins';$('win').classList.add('on');ui();[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.3,'triangle',.15),i*140))}
function levels(){const g=$('grid');g.innerHTML='';const mx=Math.max(0,...Object.keys(save.done).map(Number));
 for(let i=1;i<=TOTAL;i++){const b=document.createElement('button');b.disabled=i>mx+1;b.innerHTML=(i%15===0?'★ ':'')+i+'<br>'+(save.done[i]?'★'.repeat(save.done[i]):'·');b.onclick=()=>{$('lvls').classList.remove('on');build(i)};g.appendChild(b)}$('lvls').classList.add('on')}
// ---------- input ----------
const ray=new T.Raycaster();
ren.domElement.addEventListener('pointerdown',e=>{if(!world)return;ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1),cam);
 const h=ray.intersectObjects(world.children,true).find(x=>x.object.userData.car);if(h)tap(h.object.userData.car)});
$('rst').onclick=()=>{build(L);tone(300,.2,'triangle',.1,500)};
const snd=()=>{$('snd').textContent='Sound: '+(save.mute?'OFF':'ON')};
$('pause').onclick=$('gear').onclick=()=>{snd();$('menu').classList.add('on')};
$('resume').onclick=()=>$('menu').classList.remove('on');$('snd').onclick=()=>{save.mute=save.mute?0:1;persist();snd()};
$('mlv').onclick=()=>{$('menu').classList.remove('on');levels()};$('lvp').onclick=levels;$('cl').onclick=()=>$('lvls').classList.remove('on');
$('rp').onclick=()=>build(L);$('nx').onclick=()=>build(L+1);
$('plus').onclick=()=>{const d=new Date().toDateString();if(save.daily===d){msg('Daily bonus already claimed. Come back tomorrow!');return}save.daily=d;save.coins+=100;persist();ui();msg('+100 coins daily bonus!');tone(880,.2,'triangle',.12)};
addEventListener('keydown',e=>{if(e.key==='r'||e.key==='R')build(L);if(e.key==='Escape')$('menu').classList.toggle('on')});
// ---------- loop ----------
let last=performance.now(),tm=0;
function frame(t){const dt=Math.min(.05,(t-last)/1000);last=t;tm+=dt;
 chev.forEach((m,i)=>{m.material.opacity=.35+.65*Math.max(0,Math.sin(tm*5-i*1.2))});
 let mv=0,live=0;for(const c of cars||[]){if(!c.g)continue;if(!c.gone)live++;
  if(c.moving){mv++;c.v=Math.min(7.5,c.v+dt*9);c.s+=c.v*dt;c.wheels.forEach(w=>w.rotation.z-=c.v*dt/.17);drive(c,Math.min(c.s,c.tot));if(c.s>=c.tot){c.moving=false;world.remove(c.g)}}
  else if(!c.gone&&c.bump>0){c.bump=Math.max(0,c.bump-dt*3);place(c,Math.sin((1-c.bump)*Math.PI)*.2);c.body.emissive.setRGB(c.bump*.7,0,0)}}
 if(cars&&cars.length&&!live&&!mv&&!won){won=true;setTimeout(win,350)}
 ren.render(scene,cam);requestAnimationFrame(frame)}
build(Math.min(TOTAL,save.cur||1));requestAnimationFrame(frame);
window.pjVerify=()=>{let bad=0;for(let i=1;i<=TOTAL;i++){const d=gen(i);if(solve(d.cars,d.cones,d.W,d.H,d.re).stuck.length||!d.cars.length)bad++}return bad+' unsolvable of '+TOTAL};
})();
