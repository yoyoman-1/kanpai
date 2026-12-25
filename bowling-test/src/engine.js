// 引擎：渲染、材質、合併網格、音效、音樂、泡泡、特效（多數抽自撞球 kanpai/pool）
import * as T from 'three';
const $=id=>document.getElementById(id),V=(x,y,z)=>new T.Vector3(x,y,z),{PI,sin,cos,abs,min,max,hypot,atan2,random}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)),pick=a=>a[random()*a.length|0],wrap=a=>atan2(sin(a),cos(a));
// ===== 常數與共用狀態 =====
const RX=5.4,ZF=-13.6,ZB=8,LW=.53,PZ=-12,BR=.108;
const G=window.__g={mode:'aim',ev:'',bill:{},hp:100,ko:0,shake:0,stop:0,wait:0,et:0,throws:0,strikes:0};
const P={x:0,z:1.2,yaw:0,pitch:-.08};
// ===== 渲染 =====
const ren=new T.WebGLRenderer({canvas:$('cv'),antialias:true});ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;let frame=0;ren.toneMapping=T.ACESFilmicToneMapping;
const sc=new T.Scene();sc.background=new T.Color('#0b0d16');const cam=new T.PerspectiveCamera(60,1,.03,40);cam.rotation.order='YXZ';sc.add(cam);
function size(){ren.setPixelRatio(min(devicePixelRatio,2));ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?72:58;cam.updateProjectionMatrix()}addEventListener('resize',size);size();
const mat=(c,r=.75,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,...o});
function mesh(g,m,x=0,y=0,z=0,p=sc){const o=new T.Mesh(g,typeof m==='string'?mat(m):m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const box=(w,h,d,m,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p),cyl=(a,b,h,m,x,y,z,p,s=16)=>mesh(new T.CylinderGeometry(a,b,h,s),m,x,y,z,p);
const cap=(r,l,m,x,y,z,p)=>mesh(new T.CapsuleGeometry(r,l,4,12),m,x,y,z,p),sph=(r,m,x,y,z,p)=>mesh(new T.SphereGeometry(r,20,14),m,x,y,z,p);
function tex(w,h,f,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return t}
function sign(txt,w,h,bg,fg,x,y,z,ry=0,glow=0){const t=tex(512,512*h/w|0,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=10;c.strokeRect(12,12,W-24,H-24);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';const L=txt.split('\n'),s=min(H*.72/L.length,W*.82/max(...L.map(l=>l.length)));c.font=`900 ${s}px "Microsoft JhengHei","Noto Sans TC",sans-serif`;L.forEach((l,i)=>c.fillText(l,W/2,H/2+(i-(L.length-1)/2)*s*1.15))});
 const m=mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:glow}),x,y,z);m.rotation.y=ry;m.castShadow=false}
const solids=[]; // {x,z,w,d} 半寬
// 合併：把 root 底下的零件併成每種材質一個 mesh。純色零件共用同一材質：顏色放頂點色，粗糙度/金屬度用 uv 查 2x2 小貼圖。
// 有給 bones 時改成 SkinnedMesh：零件跟著最近的骨頭；零件的 userData.w(x,y,z) 可回傳 [骨A,骨B,B 的權重] 讓關節平滑
const RM=new T.DataTexture(new Uint8Array([0,0,0,255, 0,255,0,255, 0,0,255,255, 0,255,255,255]),2,2);RM.magFilter=RM.minFilter=T.LinearFilter;RM.needsUpdate=true;
const VC=mat('#fff',1,{vertexColors:true,metalness:1,roughnessMap:RM,metalnessMap:RM}),VT=mat('#fff',1,{vertexColors:true,metalness:1,roughnessMap:RM,metalnessMap:RM,transparent:true,opacity:.85}),VB=new T.MeshBasicMaterial({vertexColors:true});
function merge(root,bones){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),M=new T.Matrix4(),N=new T.Matrix3(),v=V(),sets=new Map(),all=[];root.traverse(o=>{if(o.isMesh)all.push(o)});
 for(const o of all){const m=o.material,flat=!m.map&&!(m.emissive&&m.emissive.getHex()),k=!flat?m:m.isMeshBasicMaterial?VB:m.transparent?VT:VC;let a=sets.get(k);if(!a)sets.set(k,a={p:[],n:[],c:[],u:[],i:[],si:[],sw:[],cast:false});a.cast||=o.castShadow&&k!==VB;
  const g=o.geometry,P=g.attributes.position,Q=g.attributes.normal,C=g.attributes.color,U=g.attributes.uv,b0=a.p.length/3;M.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(M);let b=0;if(bones){let q=o;while(q&&(b=bones.indexOf(q))<0)q=q.parent;b=max(0,b)}
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const w=bones&&(o.userData.w?o.userData.w(v.x,v.y,v.z):[b,0,0]);if(w){a.si.push(w[0],w[1],0,0);a.sw.push(1-w[2],w[2],0,0)}v.applyMatrix4(M);a.p.push(v.x,v.y,v.z);v.fromBufferAttribute(Q,i).applyMatrix3(N).normalize();a.n.push(v.x,v.y,v.z);
   if(flat){a.u.push(.25+.5*(m.roughness??1),.25+.5*(m.metalness??0));C?a.c.push(C.getX(i),C.getY(i),C.getZ(i)):a.c.push(m.color.r,m.color.g,m.color.b)}else a.u.push(U.getX(i),U.getY(i))}
  for(let i=0;i<g.index.count;i++)a.i.push(b0+g.index.getX(i));o.removeFromParent()}
 return[...sets].map(([k,a])=>{const g=new T.BufferGeometry(),f=(n,d,s)=>d.length&&g.setAttribute(n,new T.Float32BufferAttribute(d,s));f('position',a.p,3);f('normal',a.n,3);f('uv',a.u,2);f('color',a.c,3);g.setIndex(a.i);if(bones){g.setAttribute('skinIndex',new T.Uint16BufferAttribute(a.si,4));f('skinWeight',a.sw,4)}
  const m=bones?new T.SkinnedMesh(g,k):new T.Mesh(g,k);m.castShadow=a.cast;m.receiveShadow=k!==VB;root.add(m);if(bones){m.bind(new T.Skeleton(bones));m.frustumCulled=false}return m})}
// 陰影隔幀更新，省手機效能
function render(){ren.shadowMap.needsUpdate=frame++%2===0;ren.render(sc,cam)}
const cl=V(0,.6,-6);function camGo(p,l,k,dt){const a=1-Math.exp(-k*dt);cam.position.lerp(p,a);cl.lerp(l,a);cam.lookAt(cl)}
// ===== 聲音 =====
let ac;const audio=()=>{ac??=new AudioContext();if(ac.state==='suspended')ac.resume()};
function snd(f,d,v=.3,type='sine',f2=f,noise=0){if(!ac)return;const t=ac.currentTime,g=ac.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);g.connect(ac.destination);let s;
 if(noise){const b=ac.createBuffer(1,ac.sampleRate*d|0,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=random()*2-1;s=ac.createBufferSource();s.buffer=b;const q=ac.createBiquadFilter();q.type=type;q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(f2,t+d);s.connect(q);q.connect(g)}
 else{s=ac.createOscillator();s.type=type;s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(f2,t+d);s.connect(g)}s.start(t);s.stop(t+d)}
const S={ball:v=>snd(2100,.05,clamp(v*.12,.02,.4),'triangle',1500),rail:()=>snd(160,.08,.15,'sine',90),pocket:()=>{snd(220,.2,.35,'sine',70);snd(900,.12,.1,'lowpass',200,1)},cue:()=>snd(1300,.06,.35,'square',500),swing:()=>snd(500,.18,.3,'bandpass',2200,1),hit:()=>{snd(150,.22,.8,'sine',45);snd(1800,.14,.6,'lowpass',300,1);snd(900,.05,.3,'square',400)},smack:()=>{snd(110,.35,.9,'sine',38);snd(2600,.09,.7,'lowpass',500,1)},thud:()=>snd(85,.2,.6,'sine',38),grab:()=>snd(700,.08,.25,'triangle',1000),glass:()=>{snd(5200,.35,.3,'highpass',3000,1);snd(3100,.2,.12,'triangle',2200)},fly:()=>snd(400,1.3,.15,'sine',1700),hurt:()=>snd(200,.2,.5,'square',70)};
Object.assign(S,{splat:()=>{snd(700,.3,.6,'lowpass',160,1);snd(240,.18,.4,'sine',90)},zap:()=>{for(let i=0;i<4;i++)setTimeout(()=>snd(3000+random()*2500,.06,.35,'highpass',1500,1),i*55);snd(120,.7,.5,'sawtooth',28)},click:()=>snd(1900,.04,.25,'square',900),clang:()=>{snd(1500,.12,.35,'square',1250);snd(2350,.2,.2,'triangle',2200)},scratch:()=>snd(2600,.22,.4,'bandpass',260,1)});
// ===== 背景音樂（程式即時合成，每格＝八分音符）=====
const MU={on:true,k:null,g:null,i:0,t:0};try{MU.on=localStorage.bb_music!=='0'}catch{}
function note(t,m,d,v,type='triangle',cut=2200){const o=ac.createOscillator(),q=ac.createBiquadFilter(),g=ac.createGain();o.type=type;o.frequency.value=440*2**((m-69)/12);q.type='lowpass';q.frequency.value=cut;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(q).connect(g).connect(MU.g);o.start(t);o.stop(t+d+.02)}
function drum(t,f,d,v,type){if(!MU.nb){MU.nb=ac.createBuffer(1,ac.sampleRate*.3|0,ac.sampleRate);const a=MU.nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=random()*2-1}const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=MU.nb;q.type=type;q.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(g).connect(MU.g);s.start(t);s.stop(t+d)}
const kick=(t,v)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(MU.g);o.start(t);o.stop(t+.17)};
const LOUNGE={ch:[[41,57,60,64],[38,57,60,65],[43,58,62,65],[36,58,60,64],[45,55,60,64],[38,54,60,66],[43,58,62,65],[41,57,60,62]],
 a:[72,0,0,69,0,67,69,0, 65,0,0,0,62,0,65,0, 67,0,0,70,0,69,67,0, 64,0,0,0,0,0,60,0, 69,0,0,72,0,74,72,0, 69,0,0,0,66,0,69,0, 70,0,69,0,67,0,64,0, 65,0,0,0,0,0,0,0]};
const RIOT={bass:[45,41,43,40],a:[69,0,72,69,0,74,72,0, 65,0,69,72,0,69,65,0, 67,0,71,74,0,71,67,0, 68,0,71,76,0,74,71,68, 69,69,0,72,0,76,74,72, 77,0,76,72,0,69,72,0, 74,0,71,67,71,0,74,0, 76,0,75,76,0,71,68,0]};
const DBPM=138,DANCE=[81,0,79,81,76,0,74,76, 79,0,76,74,72,0,69,0, 72,74,76,0,79,76,81,0, 79,76,74,72,69,0,69,0];
const TRACK={pool:{bpm:88,v:.5,f(i,t,s){const b=i>>3,c=LOUNGE.ch[b%8],k=i&7;if(k===0)note(t,c[0],s*3,.34,'triangle',500);if(k===4)note(t,c[0]+7,s*2.5,.24,'triangle',500);if(k===2||k===5)for(const n of c.slice(1))note(t,n,s*2.2,.07,'sine');if(k%2===0)drum(t,5200,.09,k===2||k===6?.07:.03,'highpass');const m=b%16<8&&LOUNGE.a[i%64];if(m){note(t,m,s*3.2,.17,'triangle',1700);note(t+.004,m+12,s*1.4,.03,'sine')}},sw:.16},
 fight:{bpm:168,v:.42,f(i,t,s,up=0){const k=i&7,b=RIOT.bass[(i>>3)%4]+up;note(t,b-12+(k===3||k===6?12:0),s*.9,.34,'sawtooth',520);if(k===0||k===3||k===4)kick(t,.75);if(k===2||k===6)drum(t,1700,.14,.42,'bandpass');drum(t,7000,.035,.1,'highpass');if(k===2||k===6)for(const n of [12,19])note(t,b+n,s*.7,.08,'sawtooth',1500);const m=RIOT.a[i%64];if(m&&i%128>15)note(t,m+up,s*1.1,.13,'square',1900)}},
 boss:{bpm:188,v:.46,f(i,t,s){TRACK.fight.f(i,t,s,-3);if((i&7)===7)kick(t,.6);if(i%16===0)note(t,30,s*8,.3,'sawtooth',300)}},
 gang:{bpm:178,v:.46,f(i,t,s){TRACK.fight.f(i,t,s,2);if((i&3)===2)drum(t,3200,.08,.25,'bandpass');if(i%32===0)note(t,35,s*14,.32,'sawtooth',260)}},
 dance:{bpm:DBPM,v:.5,f(i,t,s){const k=i&7,b=[45,45,48,43][(i>>3)%4];if(k%2===0)kick(t,.8);else drum(t,6500,.05,.16,'highpass');if(k===2||k===6)drum(t,1500,.13,.4,'bandpass');note(t,b-(k%2?0:12),s*.8,.32,'sawtooth',480);const m=DANCE[i%32];if(m){note(t,m,s*1.3,.13,'square',2600);note(t+.012,m+.12,s*1.2,.07,'sawtooth',3200)}}}};
// 每幀呼叫：依目前狀態換曲，預排 0.18 秒；球飛出去時硬切
function music(){if(!ac||ac.state!=='running')return;const m=G.mode,k=!MU.on?null:m==='aim'||m==='roll'||m==='end'&&G.clear?'pool':m==='brawl'?G.boss?G.cine?null:'boss':'fight':null;
 if(k!==MU.k){if(MU.g){const g=MU.g;g.gain.cancelScheduledValues(ac.currentTime);g.gain.setTargetAtTime(0,ac.currentTime,.012);setTimeout(()=>g.disconnect(),500)}MU.k=k;MU.g=null;MU.i=0;if(k){MU.g=ac.createGain();MU.g.gain.value=TRACK[k].v;MU.g.connect(ac.destination);MU.t=ac.currentTime+.05}}
 if(!k)return;const q=TRACK[k],s=30/q.bpm;if(MU.t<ac.currentTime-.1)MU.t=ac.currentTime+.05;while(MU.t<ac.currentTime+.18){q.f(MU.i,MU.t+(MU.i&1?s*(q.sw||0):0),s);MU.i++;MU.t+=s}}

// ===== 提示、泡泡 =====
const pops=[];function pop(txt,o,cls='pop st',life=1,dy=.5){const e=document.createElement('div');e.className=cls;e.textContent=txt;$('pops').append(e);pops.push({e,o:o.isVector3?o.clone():o,t:life,life,dy})}
const say=(n,t)=>pop(t,n,'pop say',1.7,0);let bigT=0;const big=(t,s=1)=>{$('big').textContent=t;$('big').classList.toggle('low',G.mode==='intro');$('big').classList.add('on');bigT=s};
const pv=V();function updPops(dt){for(let i=pops.length;i--;){const p=pops[i];p.t-=dt;if(p.t<=0){p.e.remove();pops.splice(i,1);continue}if(p.o.isVector3)pv.copy(p.o);else pv.set(p.o.x,(p.o.h+1.07)*max(1,p.o.o.big||1),p.o.z);pv.y+=(1-p.t/p.life)*p.dy;pv.project(cam);p.e.style.display=pv.z>1?'none':'';const w=p.e.offsetWidth;p.e.style.transform=`translate(${clamp((pv.x+1)/2*innerWidth-w/2,6,max(6,innerWidth-w-6))}px,${clamp((1-pv.y)/2*innerHeight-20,120,innerHeight-60)}px)`}if((bigT-=dt)<0)$('big').classList.remove('on')}
// ===== 特效：碎片、撞擊星星 =====
const m4=new T.Matrix4(),bits=[],bitM=new T.InstancedMesh(new T.SphereGeometry(.008,6,5),new T.MeshBasicMaterial(),90),bc=new T.Color();bitM.frustumCulled=false;bitM.count=0;bitM.setColorAt(0,bc);sc.add(bitM);
function burst(p,c,k){for(let i=0;i<k&&bits.length<90;i++){bits.push({p:p.clone(),c,v:V((random()-.5)*5,random()*4,(random()-.5)*5),t:.8})}}
const burstS=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,blending:T.AdditiveBlending,map:tex(128,128,c=>{c.translate(64,64);c.fillStyle='#fff6d0';for(let i=0;i<11;i++){c.rotate(PI*2/11);c.beginPath();c.moveTo(-5,0);c.lineTo(0,-36-(i%3)*13);c.lineTo(5,0);c.fill()}const g=c.createRadialGradient(0,0,0,0,0,26);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(-30,-30,60,60)})}));burstS.visible=false;sc.add(burstS);
function star(p,s){burstS.position.copy(p);burstS.scale.setScalar(s);burstS.material.rotation=random()*6;burstS.userData.t=.035;burstS.visible=true}
function updFx(dt){for(let i=bits.length;i--;){const b=bits[i];b.v.y-=9.8*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<.01){b.p.y=.01;b.v.multiplyScalar(.4);b.v.y*=-1}if((b.t-=dt)<0)bits.splice(i,1)}
 bitM.count=bits.length;bits.forEach((b,i)=>{bitM.setMatrixAt(i,m4.makeTranslation(b.p.x,b.p.y,b.p.z));bitM.setColorAt(i,bc.set(b.c))});if(bits.length)bitM.instanceMatrix.needsUpdate=bitM.instanceColor.needsUpdate=true;
 if(burstS.visible&&(burstS.userData.t-=dt)<0)burstS.visible=false}
export{T,$,V,PI,sin,cos,abs,min,max,hypot,atan2,random,clamp,pick,wrap,RX,ZF,ZB,LW,PZ,BR,G,P,ren,sc,cam,cl,camGo,render,mat,mesh,box,cyl,cap,sph,tex,sign,merge,solids,snd,S,audio,music,MU,pop,pops,say,big,updPops,burst,star,updFx};
