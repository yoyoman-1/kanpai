// 保齡球：擺臂放手、球與球瓶物理、5 格計分、第一人稱手臂
import {T,V,PI,sin,cos,abs,min,max,hypot,random,clamp,LW,PZ,BR,ZF,sc,cam,camGo,mat,mesh,cyl,cap,sph,tex,S,snd,G} from './engine.js';

export const hooks={onAccident(ev){},onFrame(n,label){},onGameOver(total){}};
const PR=.06,PH=.38,MB=6.2,MP=1.55,GX=LW+.12,WALL=LW+.24,FRAMES=5,HOME=[0,1.2];
// ===== 球瓶位置：1-2-3-4 三角形，間距 30.5 公分 =====
const SPOT=[];for(let r=0;r<4;r++)for(let i=0;i<=r;i++)SPOT.push([(i-r/2)*.305,PZ-r*.264]);

// ===== 計分（純函式）=====
// frames：每格的球數陣列；最後一格全倒或補中可多丟
export const frameDone=(f,last)=>last?f.length===3||(f.length===2&&f[0]+f[1]<10):f[0]===10||f.length===2;
export function calcScore(fs){const flat=fs.flat(),sum=[];let i=0,t=0;for(const [k,f] of fs.entries()){if(!f.length)break;const last=k===FRAMES-1,n=last?f.length:f[0]===10||f[0]+f[1]===10?3:2,part=flat.slice(i,i+n),ok=last?frameDone(f,true):part.length===n&&frameDone(f,false);t+=part.reduce((a,b)=>a+b,0);sum.push(ok?t:null);i+=f.length}return{sum,total:t}}
let frames,cur,stand0; // stand0：這一球丟之前站著幾支
export const score=()=>({frames:frames.map(f=>[...f]),total:calcScore(frames).total});
export function scoreHtml(){const {sum}=calcScore(frames);return'<div class="sb">'+frames.map((f,k)=>{let left=10;const m=f.map((n,i)=>{const full=left===10,c=n===left?(full&&(i===0||k===FRAMES-1)?'X':'/'):n||'-';left-=n;if(!left)left=10;return c}).join(' ');return`<div class="${k===cur?'now':''}"><b>${m||'&nbsp;'}</b><i>${sum[k]??'&nbsp;'}</i></div>`}).join('')+'</div>'}
// 記一球；回傳顯示文字與接下來要不要重排球瓶
function record(n){const f=frames[cur],last=cur===FRAMES-1,full=stand0===10,label=n===stand0?(full&&(!f.length||last)?'STRIKE':'SPARE'):n?n+' 支':'洗溝';f.push(n);if(label==='STRIKE')G.strikes++;const done=frameDone(f,last);if(done)cur++;return{label,fresh:done||n===stand0,over:cur>=FRAMES}}

// ===== 狀態 =====
export const ball={m:null,x:0,y:BR,z:0,vx:0,vy:0,vz:0,on:false,gut:false};
export const pins=SPOT.map(([x,z])=>({m:null,x,z,vx:0,vz:0,th:0,w:0,dx:0,dz:-1,on:true,rise:-1}));
// 五條球道的瓶子；自己那道就是 pins
export const racks=[0,-3.8,-1.9,1.9,3.8].map(x=>({x,pins:x?SPOT.map(([a,z])=>({x:a,z,vx:0,vz:0,th:0,w:0,dx:0,dz:-1,on:true,rise:-1})):pins,live:false,all:false}));let deco=[];
// 手勢：座標都除以畫面高度。gr＝正在抓球 {x0,y0,low 最低點,pts,up 是否已往上滑,idle 停住多久}
let gr=null;export const hand={on:false,a:1,turn:0};
let aim=0,rt=0,after=-1,next=null,fresh=false,dirty=false;
function place(p,i){Object.assign(p,{x:SPOT[i][0],z:SPOT[i][1],vx:0,vz:0,th:0,w:0,on:true,rise:-1})}
export function setPins(){pins.forEach((p,i)=>{place(p,i);p.m?.material.emissive.set('#000')});stand0=10}
export function resetGame(){frames=Array.from({length:FRAMES},()=>[]);cur=0;gr=null;hand.on=false;after=-1;next=null;dirty=false;aim=0;ball.on=false;for(const r of racks){r.live=r.all=false;if(r.x)r.pins.forEach(place)}setPins()}
export const pinsDown=()=>pins.filter(p=>p.on&&p.th>.35).length;
// 站位：直接移動，單位公尺
export const setAim=dx=>{if(G.mode==='aim')aim=clamp(aim+dx,-.42,.42)};
// 操作：拉的距離定力道、拉的時候左右移定方向，往上滑只管丟出去和旋轉
// 目前拉弓的力道 p（0～1）與方向 dir；正在往上滑時取開始滑的那一點，路線不會亂跳；慢慢收回則算調小力道
export function pull(){if(!gr)return{p:0,dir:0,on:false};const L=gr.pts,e=L[L.length-1];let q=e,i=L.length-1;while(i&&L[i-1][2]>=L[i][2]-.004)i--;const top=max(...L.slice(i).map(p=>p[2]));for(let k=L.length;k-->i;)if(L[k][2]>=top-.004){q=L[k];break}if((q[2]-e[2])/max(.016,(e[0]-q[0])/1000)<.35)q=e;
 const d=q[2]-gr.y0,p=clamp(d/clamp(.97-gr.y0,.08,.2),0,1);if(d<.03)return{p:0,dir:0,on:false};return{p,dir:clamp((q[1]-(gr.xp??q[1]))*4,-.55,.55),on:true}}
const mixShot=w=>{const a=pull();return a.on?{dir:a.dir,hook:w.hook,speed:6+4.3*a.p}:{dir:0,hook:w.hook,speed:7.6}};
// ===== 丟球：拖曳站位 → 往後拉 → 往上滑出去 =====
export function grab(x,y,t){if(G.mode!=='aim'||gr||after>=0)return;tidy();gr={x,y0:y,low:0,pts:[[t,x,y]],idle:0,back:0}}
export function drag(x,y,t){if(!gr)return;const L=gr.pts,q=L[L.length-1],low=L[gr.low];if(hypot(x-q[1],y-q[2])>.004)gr.idle=0;L.push([t,x,y]);if(y>=low[2]-.004&&y>=q[2]-.002)gr.low=L.length-1;if(y-gr.y0>=.03)gr.xp??=x;else if(gr.xp===undefined&&gr.y0-y<.03)setAim((x-q[1])*1.1)}
const rise=()=>gr.pts[gr.low][2]-gr.pts[gr.pts.length-1][2];
// 把往上滑的軌跡換成一球：前半段方向＝出手方向，後半段偏多少＝旋轉，快慢＝力道
export function readSwipe(pts){const a=pts[0],c=pts[pts.length-1],h=max(.001,a[2]-c[2]),mid=pts.reduce((m,p)=>abs(a[2]-p[2]-h/2)<abs(a[2]-m[2]-h/2)?p:m,a),k=(p,q)=>clamp((q[1]-p[1])/max(.02,p[2]-q[2]),-1.5,1.5),d1=k(a,mid),d2=k(mid,c),far=[...pts].reverse().find(p=>c[0]-p[0]>=60)||a,v=max(h/max(.03,(c[0]-a[0])/1000),(far[2]-c[2])/max(.016,(c[0]-far[0])/1000)),bend=d2-d1;
 return{dir:abs(d1)<.05?0:d1,hook:clamp((abs(bend)<.12?0:bend-Math.sign(bend)*.12)*1.3,-1,1),speed:clamp(5.6+v*1.15,6,10.5),v}}
export function drop(t){if(!gr)return'';const g=gr,L=g.pts,e=L[L.length-1],up=e[2]>g.y0-.02?0:rise(),safe=!frames[0].length,w0=up>.07&&readSwipe(L.slice(g.low)),w=w0&&{...mixShot(w0),v:w0.v};gr=null;
 const p=[...L].reverse().find(p=>t-p[0]>=140)||L[0],down=(e[2]-p[2])/max(.016,(t-p[0])/1000);
 if(up>.07){if(w.v<.35)return'slow';if(!safe&&e[2]<.2&&up>.4){accident('shrine');return'shrine'}G.throws++;launch(aim,w);G.mode='roll';S.swing();snd(95,.3,.6,'sine',50);return'roll'}
 if(!safe&&e[2]-g.y0>.05&&down>.3){accident('back');return'back'}return'cancel'}
export function autoThrow(){if(G.mode==='aim'&&!gr&&after<0){tidy();G.throws++;launch(aim,{dir:0,hook:0,speed:8});G.mode='roll';S.swing()}}
function accident(ev){gr=null;G.throws++;Object.assign(ball,{x:.17,y:.95,z:HOME[1],vx:0,vy:0,vz:0,on:true,gut:false,hook:0});dirty=true;hooks.onAccident(ev)}
export function launch(x,{dir=0,hook=0,speed=8}={}){Object.assign(ball,{x,y:BR,z:-.3,vx:speed*(dir*.95+(random()-.5)*.03)/(-.3-PZ)*1,vy:0,vz:-speed,on:true,gut:false,hook});rt=0;slow=0;hitT=-1}
let slow=0,hitT=-1;

// ===== 物理 =====
// 瓶子倒下時當成一根棍子（底部＋倒向的投影長度），所以會掃到旁邊的瓶
const near=(p,x,z)=>{const l=PH*sin(p.th),k=clamp((x-p.x)*p.dx+(z-p.z)*p.dz,0,l);return[p.x+p.dx*k,p.z+p.dz*k,k]};
function knock(p,jx,jz){p.vx+=jx;p.vz+=jz;const v=hypot(p.vx,p.vz);if(p.th<.02&&v>.34){p.dx=p.vx/v;p.dz=p.vz/v}if(v>.34)p.w=max(p.w,clamp(v*1.8,1.2,9))}
export function physics(h,b=ball,pins=racks[0].pins){
 if(b===ball&&b.on){if(b.hook&&!b.gut&&b.z<-4.2&&b.z>PZ+.2)b.vx+=b.hook*.95*h;/* 前段油滑，後段才吃到旋轉 */b.x+=b.vx*h;b.z+=b.vz*h;if(!b.gut&&abs(b.x)>LW&&b.z>PZ-1.1){b.gut=true;b.vx=0;b.x=GX*Math.sign(b.x)}if(b.gut)b.y+=(.02-b.y)*min(1,h*18);if(b.z<ZF+.35){b.on=false}}
 for(const p of pins){if(!p.on)continue;if(p.w){p.w+=9*sin(p.th)*h;p.th=min(PI/2,p.th+p.w*h);const v=hypot(p.vx,p.vz),f=max(0,v-(p.th>1.5?5:1.5)*h)/(v||1);p.vx*=f;p.vz*=f;p.x+=p.vx*h;p.z+=p.vz*h;if(abs(p.x)>WALL-PR){p.x=(WALL-PR)*Math.sign(p.x);p.vx*=-.45}if(p.z<ZF+.25){p.z=ZF+.25;p.vz*=-.25}}
  // 球撞瓶（溝裡的球碰不到）
  if(b.on&&!b.gut){const [cx,cz]=near(p,b.x,b.z),nx=cx-b.x,nz=cz-b.z,d=hypot(nx,nz)||1e-6,o=BR+PR-d;if(o>0){const ux=nx/d,uz=nz/d,q=(b.vx-p.vx)*ux+(b.vz-p.vz)*uz;p.x+=ux*o;p.z+=uz*o;if(q>0){const j=1.55*q/(1/MB+1/MP);b.vx-=j/MB*ux;b.vz-=j/MB*uz;knock(p,j/MP*ux,j/MP*uz);clack(q)}}}}
 for(let i=0;i<10;i++)for(let k=i+1;k<10;k++){const a=pins[i],c=pins[k];if(!a.on||!c.on||(!a.w&&!c.w)||(a.th>1.3&&c.th>1.3))continue;
  let A=[a.x,a.z,0],C=[c.x,c.z,0];if(a.th>c.th)A=near(a,c.x,c.z);else C=near(c,a.x,a.z);const nx=C[0]-A[0],nz=C[1]-A[1],d=hypot(nx,nz)||1e-6,o=2*PR-d;if(o<=0)continue;const ux=nx/d,uz=nz/d,wa=min(a.w,5)*A[2]*cos(a.th)*(a.dx*ux+a.dz*uz),wc=min(c.w,5)*C[2]*cos(c.th)*(c.dx*ux+c.dz*uz),q=(a.vx-c.vx)*ux+(a.vz-c.vz)*uz+wa-wc;
  a.x-=ux*o/2;a.z-=uz*o/2;c.x+=ux*o/2;c.z+=uz*o/2;if(q>0){const j=q*.55;knock(a,-ux*j,-uz*j);knock(c,ux*j,uz*j);clack(q*.6)}}}
let ct=0;const clack=v=>{if(v<.4||ct>0)return;ct=.03;S.ball(v);snd(1100+random()*500,.07,clamp(v*.05,.03,.35),'triangle',500)};
// 打架時丟出去的球 bs（世界座標 {x,y,z,vx,vz}）撞各球道的瓶子；整道全倒時呼叫 onAll
export function brawlPins(dt,bs,onHit,onAll){ct-=dt;for(const r of racks){const c=bs.filter(b=>b.y<PH&&abs(b.x-r.x)<WALL+.2&&b.z<PZ+.5).map(b=>({b,on:true,gut:false,x:b.x-r.x,z:b.z,vx:b.vx,vz:b.vz}));if(c.length)r.live=true;if(!r.live)continue;const n0=r.pins.filter(p=>p.on&&p.th>.35).length;
  for(let left=min(dt,.05);left>1e-6;){const h=min(left,1/240);left-=h;for(const a of c){a.x+=a.vx*h;a.z+=a.vz*h}physics(h,c[0]||{on:false},r.pins);for(const a of c.slice(1))physics(1e-6,a,r.pins)}
  for(const a of c)Object.assign(a.b,{vx:a.vx,vz:a.vz});const n=r.pins.filter(p=>p.on&&p.th>.35).length;if(n>n0)onHit(n-n0);if(!r.all&&r.pins.every(p=>!p.on||p.th>.35)){r.all=true;onAll()}}}
// 魔王用：全部重排、被人從 z 推開（s＝1 往前、-1 往後）、單支球瓶模型
export function resetRacks(){for(const r of racks){r.live=true;r.all=false;r.pins.forEach(place)}}
export function shovePins(z,s=1){for(const p of pins)if(p.th<.02&&!p.w&&(s>0?p.z<z:p.z>z)){knock(p,(p.x>0?1:-1)*(.5+random()),s*(1+random()*1.2));clack(3)}}
let pmesh=null;export const pinMesh=()=>{const m=pmesh.clone();m.visible=true;return m};
export const settled=()=>!ball.on&&pins.every(p=>!p.on||!p.w||(p.th>1.5&&hypot(p.vx,p.vz)<.15));
const run=dt=>{ct-=dt;for(let left=min(dt,.1);left>1e-6;){const h=min(left,1/240);left-=h;physics(h)}};
// 倒掉的瓶子收走；整格結束就重排
function tidy(){if(dirty){dirty=false;fresh=true;ball.on=false}if(fresh){fresh=false;setPins()}else{for(const p of pins)if(p.th>.35)p.on=false;stand0=pins.filter(p=>p.on).length}}
// 玩家整個人撞進去：瓶子全倒，但這一球記 0 支
export function autoStrike(){pins.forEach((p,i)=>{if(!p.on)place(p,i);knock(p,(random()-.5)*3.4+p.x*3,-2-random()*3)});S.smack();ball.on=false;record(0);dirty=true;if(cur>=FRAMES)next={over:true}}
// 瓶子躺平後一支支自己站起來；red＝發紅光
export function standPins(red=false){let k=0;pins.forEach((p,i)=>{place(p,i);p.dx=sin(i*2.4);p.dz=cos(i*2.4);p.th=PI/2;p.rise=.5+.24*k++;if(red)p.m?.material.emissive.set('#7a0a04')});dirty=true}

// 每幀（aim／roll 時呼叫）
export function stepBowl(dt){
 if(gr){gr.idle+=dt;if(frames[0].length&&rise()>.16&&gr.idle>.5&&gr.pts[gr.pts.length-1][2]<gr.y0-.1){accident('stuck');return}}
 if(G.mode==='aim'&&dirty&&!gr){tidy();if(next?.over){next=null;G.mode='end';hooks.onGameOver(score().total)}return}
 if(G.mode!=='roll')return;
 // 撞到瓶子的瞬間放慢，看得到怎麼倒；球滾動時有隆隆聲
 if(hitT<0&&ball.on&&!ball.gut&&ball.z<PZ+.2){hitT=.75;G.shake=.06;S.thud();globalThis.navigator?.vibrate?.(40)}if(hitT>0){hitT-=dt;dt*=.4}
 if(ball.on&&(slow-=dt)<0){slow=.09;snd(ball.gut?210:120+random()*30,.17,ball.gut?.16:.13,'lowpass',70,1)}
 run(dt);rt+=dt;
 if(after<0&&(settled()&&rt>.6||rt>6)){ball.on=false;const n=pinsDown(),r=record(n);next=r;fresh=r.fresh;after=1.5;hooks.onFrame(n,r.label)}
 else if(after>=0&&(after-=dt)<0){after=-1;const over=next.over;next=null;tidy();G.mode=over?'end':'aim';if(over)hooks.onGameOver(score().total)}}

// ===== 畫面 =====
let arm,pivot,held,line;const up=V(0,1,0),ax=V(0,0,0),q=new T.Quaternion(),mx=T.Matrix4&&new T.Matrix4(),pv=V(0,0,0),one=V(1,1,1);
const ballMat=()=>new T.MeshStandardMaterial({roughness:.12,map:tex(256,128,(c,w,h)=>{c.fillStyle='#1d3f9c';c.fillRect(0,0,w,h);for(let i=0;i<70;i++){c.fillStyle=['#2f63d8','#14275f','#6b3fb5','#3f86e0'][i%4]+'88';c.beginPath();c.ellipse(random()*w,random()*h,6+random()*22,3+random()*9,random()*3,0,7);c.fill()}c.fillStyle='#070a14';for(const [x,y] of [[60,52],[72,52],[66,70]]){c.beginPath();c.arc(x,y,4,0,7);c.fill()}})});
function build(){const bm=ballMat(),pt=tex(8,128,(c,w,h)=>{c.fillStyle='#f8f4e8';c.fillRect(0,0,w,h);c.fillStyle='#cc2a22';c.fillRect(0,h*.27,w,5);c.fillRect(0,h*.34,w,5)});
 ball.m=mesh(new T.SphereGeometry(BR,32,20),bm);
 const pg=new T.LatheGeometry([[0,0],[.026,0],[.029,.01],[.05,.07],[.0605,.115],[.057,.16],[.04,.21],[.025,.255],[.0235,.28],[.03,.32],[.0325,.345],[.026,.37],[.012,.379],[0,.38]].map(p=>new T.Vector2(...p)),18);
 for(const p of pins)p.m=mesh(pg,new T.MeshStandardMaterial({map:pt,roughness:.3}));pmesh=new T.Mesh(pg,new T.MeshStandardMaterial({map:pt,roughness:.3}));pmesh.castShadow=true;
 {const dm=new T.MeshStandardMaterial({map:pt,roughness:.3});for(const r of racks)if(r.x){const m=new T.InstancedMesh(pg,dm,10);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;sc.add(m);deco.push([r,m])}}
 // 手臂掛在鏡頭上：pivot 是肩膀，手拿著球
 arm=new T.Group();cam.add(arm);arm.position.set(.15,-.27,-.4);pivot=new T.Group();arm.add(pivot);const sk=mat('#d9a583',.65);
 cap(.037,.24,sk,0,-.26,0,pivot);const sl=cyl(.05,.062,.2,mat('#c4472e',.85),0,-.08,0,pivot);sl.castShadow=false;const hd=sph(.047,sk,0,-.43,.005,pivot);hd.scale.set(.95,1.15,.7);
 held=mesh(new T.SphereGeometry(BR,28,18),bm,0,-.55,-.035,pivot);for(let i=0;i<4;i++){const f=cap(.0125,.05,sk,-.036+i*.024,-.475,-.045,pivot);f.rotation.x=.75}const th=cap(.014,.045,sk,-.055,-.47,.012,pivot);th.rotation.z=-.6;
 pivot.traverse(o=>{if(o.isMesh)o.castShadow=false});
 line=mesh(new T.PlaneGeometry(.045,1),new T.MeshBasicMaterial({color:'#1f7be0',transparent:true,opacity:.8,depthWrite:false}));line.castShadow=line.receiveShadow=false}
let th=1;
export function drawBowl(dt){if(!ball.m)build();
 if(G.mode==='event'&&dirty)run(dt); // 演出時球由 events.js 控制，這裡只讓瓶子繼續動（球已關掉或還沒到瓶區）
 const b=ball;b.m.visible=b.on;b.m.position.set(b.x,b.y,b.z);const v=hypot(b.vx,b.vz);if(b.on&&v)b.m.quaternion.premultiply(q.setFromAxisAngle(ax.set(b.vz/v,0,-b.vx/v),v*dt/BR));
 for(const p of pins){if(p.rise>=0){p.rise-=dt;if(p.rise<.18){p.th=max(0,p.rise)/.18*PI/2;if(p.rise<=0){p.rise=-1;p.th=0;S.thud()}}}
  p.m.visible=p.on;p.m.position.set(p.x,.055*sin(p.th),p.z);p.m.quaternion.setFromAxisAngle(ax.set(p.dz,0,-p.dx),p.th)}
 for(const [r,m] of deco)if(r.live||!m.userData.ok||r.pins!==m.userData.p||m.userData.was){m.userData.ok=true;m.userData.p=r.pins;m.userData.was=r.live;r.pins.forEach((p,i)=>m.setMatrixAt(i,mx.compose(pv.set(r.x+p.x,.055*sin(p.th),p.z),q.setFromAxisAngle(ax.set(p.dz,0,-p.dx),p.th),one)));m.instanceMatrix.needsUpdate=true}
 const show=G.mode==='aim';arm.visible=show||hand.on||G.mode==='roll'&&rt<.4;held.visible=show;
 // 手臂跟著手指：往下拉＝後擺，往上滑＝前擺
 let a=show?1+sin(performance.now()/700)*.02:2.1;if(gr){const L=gr.pts,d=L[L.length-1][2]-gr.y0;a=d>0?1-2.1*min(1,d/.2):1+1.5*min(1,-d/.5)}if(hand.on)a=hand.a;th+=(a-th)*min(1,dt*(gr?30:9));pivot.rotation.x=th;pivot.rotation.y=hand.on?hand.turn:0;
 line.visible=show;if(show){const a=pull(),l=a.on?-.3-PZ:5.5,dx=a.on?a.dir*.95:0;line.scale.set(a.on?1.5:1,hypot(l,dx),1);line.position.set(aim+dx/2,.014,-.3-l/2);line.rotation.set(-PI/2,0,-Math.atan(dx/l));line.material.color.setHSL(a.on?.58-.55*a.p:.58,.85,.5)}}
// aim／roll 的鏡頭；其他模式不要呼叫
export function bowlCam(dt){const f=G.mode==='roll',z=f?max(-8.6,min(HOME[1],ball.on&&after<0?ball.z+2.5:-8.6)):HOME[1];camGo(V(aim*.85*(f?.5:1),f&&z<-1?1.25:1.55,z),V(aim*(f?.4:.85),f?.25:.35,f?max(z-4.2,PZ):-6),f?9:6,dt)}
resetGame();
