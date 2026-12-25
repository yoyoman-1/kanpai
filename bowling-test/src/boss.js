// 魔王：修機器的阿伯。intro 爬出來 → p1 站球道底丟球瓶 → swap 牽打蠟機 → p2 衝撞 → fin 滑進球瓶堆
import {T,V,PI,sin,cos,abs,min,max,hypot,atan2,random,clamp,pick,wrap,RX,ZB,PZ,BR,cam,cl,camGo,sc,mat,mesh,box,cyl,sph,S,snd,G,P,pop,say,big,burst,star,solids} from './engine.js';
import {npcs,human,stand,place,lim,collide,ragOn,ragStep,upStart,upStep,headY} from './people.js';
import {light,setScreen} from './scene.js';
import {racks,resetRacks,shovePins,pinMesh} from './bowling.js';
import {ouch,endBrawl,showHands} from './brawl.js';
const HP1=5,HP2=4,HOMEZ=-10.7,EYE=V(0,1.55,1.2);
let B=null,wax=null,st='',t=0,flying=[],lane=0,dir=null;
const O={name:'阿伯',boss:1,hp:HP1+HP2,fw:1.05,bw:1.6,th:.004,top:'#3d5a52',pants:'#3d5a52',hair:'#c9c4bb',skin:'#a9744c',bald:1,belly:1,sole:'#1c1713',shoe:'#1c1713',big:1.08,l:['這台很貴欸','我六點就要下班了','不要摳球洞！','我修三十年了']};
const cut=(p,l)=>{cam.position.copy(p);cl.copy(l);cam.lookAt(cl)},go=s=>{st=s;t=0};
const ding=()=>{snd(988,.5,.25,'sine',988);setTimeout(()=>snd(784,.8,.25,'sine',784),260)};
const clank=()=>{snd(1500,.12,.3,'square',1250);snd(2350,.2,.2,'triangle',2200)};
function build(){B={o:O,...human(O)};const w=new T.Group(),m=mat('#b9bfc6',.3,{metalness:.7});B.A[0].q.add(w);w.position.set(0,-.33,.02);w.rotation.x=PI/2;box(.035,.42,.018,m,0,.16,0,w);const r=mesh(new T.TorusGeometry(.045,.017,6,14,4.6),m,0,.41,0,w);r.rotation.z=-.7;B.w=w;
 // 打蠟機：機身、滾筒、推桿、警示燈；正面朝 +z
 wax=new T.Group();sc.add(wax);box(.8,.42,.75,'#e8b13a',0,.3,0,wax);box(.82,.1,.77,'#22242c',0,.12,0,wax);const c=cyl(.11,.11,.84,'#d9dde2',0,.13,.42,wax);c.rotation.z=PI/2;for(const s of [-1,1]){const h=cyl(.018,.018,.75,m,s*.27,.78,-.42,wax);h.rotation.x=-.45}const bar=cyl(.02,.02,.6,'#22242c',0,1.1,-.58,wax);bar.rotation.z=PI/2;wax.lamp=sph(.06,new T.MeshBasicMaterial({color:'#ff7a1a'}),0,.57,.1,wax)}
// 自動瞄準：魔王在前方約 17 度內就對準他
export const bossAim=()=>G.boss&&!G.cine&&abs(wrap(atan2(-(B.x-P.x),-(B.z-P.z))-P.yaw))<.3?B:null;
export const bossState=()=>({b:B,st,flying});
export const bossHp=()=>B&&G.boss?max(0,B.hp)/O.hp:0;
export function clearBoss(){G.boss=false;G.cine=false;st='';for(const f of flying.splice(0))sc.remove(f.m);if(B)B.g.visible=wax.visible=false}
export function startBoss(){if(!B)build();G.boss=G.cine=true;G.slow=0;showHands(false);resetRacks();Object.assign(B,{x:0,z:PZ-1,ry:0,h:.9,hp:O.hp,rag:null,up:null,st:'boss',t:0,ph:0,hit:0,sq:0});stand(B);B.br.visible=false;B.g.visible=false;wax.visible=false;lane=0;go('intro')}
const face=(o,k)=>{B.mo.scale.y=o;for(const e of B.eyes)e.scale.y=k;for(const b of B.brows)b.rotation.z=PI/2+b.userData.s*.45};
// 趴著爬：z 位置，s 相位
function crawl(z,s){B.x=0;B.z=z;B.g.position.set(0,0,z);B.g.rotation.y=0;B.tg.position.set(0,.2,0);B.tg.rotation.set(PI/2-.12,0,.08*sin(s*3));B.head.rotation.x=-.8;for(const i of [0,1]){const w=sin(s*3+i*PI);B.A[i].p.rotation.set(-2.5-.5*w,0,i?-.15:.15);B.A[i].q.rotation.x=-.5+.4*w;B.L[i].p.rotation.x=-.2-.3*w;B.L[i].q.rotation.x=.6+.4*w}}
function throwPin(spread=0){const m=pinMesh();sc.add(m);const a=V(B.x+.25,1.35,B.z+.3),b=V(P.x+spread,1.05,P.z),D=a.distanceTo(b)/9.5;m.position.copy(a);const v=b.sub(a).divideScalar(D);v.y+=4.9*D;flying.push({m,v,t:0});S.swing()}
function pinsFly(dt){for(let i=flying.length;i--;){const f=flying[i],o=f.m.position;f.t+=dt;f.v.y-=9.8*dt;o.addScaledVector(f.v,dt);f.m.rotation.x+=dt*(f.low?6:14);if(o.y<.05){o.y=.05;if(!f.low){f.low=true;S.ball(3)}f.v.y=1.2;f.v.x*=.5;f.v.z*=.5}
  if(!f.low&&hypot(o.x-P.x,o.z-P.z)<.36&&o.y<1.8&&o.y>.4){f.low=true;f.v.multiplyScalar(-.25);if(G.inv<=0){ouch(12);S.smack()}else pop('閃過！',V(P.x,1.5,P.z-1),'pop st',.6)}
  if(f.t>3||abs(o.x)>RX||o.z>ZB){sc.remove(f.m);flying.splice(i,1)}}}
// 球打到阿伯。回傳 true＝球被擋下
export function bossBall(b){if(!G.boss||G.cine||b.done)return false;const o=b.m.position,r=st==='p2'?.6:.42;if(hypot(o.x-B.x,o.z-B.z)>r||o.y>1.7)return false;
 if(st==='p2'&&B.act!=='stun'){const fx=sin(B.ry),fz=cos(B.ry);if((o.x-B.x)*fx+(o.z-B.z)*fz>0){b.done=true;clank();G.shake=.03;pop('鏗！',o.clone().setY(1),'pop st',.6);b.v.x*=-.6;b.v.z*=-.6;return true}}
 if(st!=='p1'&&st!=='p2')return false;b.done=true;B.hp--;B.hit=.55;S.hit();S.smack();star(V(B.x,.8,B.z),.6);burst(V(B.x,.8,B.z),'#fff6d0',14);G.stop=.07;G.shake=.05;B.br.visible=true;b.v.x*=.3;b.v.z*=.3;if(B.hp>0&&random()<.6)say(B,pick(O.l));
 const l=hypot(b.v.x,b.v.z)||1,dx=b.v.x/l,dz=b.v.z/l;
 if(B.hp<=0){G.ko++;fin()}else if(st==='p1'&&B.hp<=HP2){B.sq=0;ragOn(B,i=>V(dx*2,1.6+(i<9?.5:0),dz*2.4));B.st='air';go('swap')}
 return true}
function fin(){G.cine=true;showHands(false);for(const f of flying.splice(0))sc.remove(f.m);resetRacks();B.rag=null;stand(B);wax.visible=false;(G.bill['打蠟機']??=[1,28000]);go('fin');cut(V(1.1,1,1.2),V(0,.3,-2))}
// 每幀；G.cine 為真時由這裡控制鏡頭
export function stepBoss(dt){const t0=t;t+=dt;B.ph+=dt;B.hit=max(0,B.hit-dt);const at=x=>t>=x&&t0<x;pinsFly(dt);
 if(st==='intro')return intro(dt,at);if(st==='fin')return finale(dt,at);
 if(st==='swap'){if(B.st==='air'){ragStep(B,dt);if(t>1.7)upStart(B)}else if(B.st==='up'){upStep(B,dt);if(B.st!=='up')B.st='boss'}
  if(at(.9))say(B,'好……你逼我的');if(at(1.9)){setScreen('打蠟中');snd(70,1.6,.4,'sawtooth',130);big('打蠟機！',1.2)}if(t>3.1&&B.st==='boss'){stand(B);B.x=clamp(B.x,-2,2);B.z=max(B.z,-9.8);wax.visible=true;B.ry=atan2(P.x-B.x,P.z-B.z);B.act='aim';B.at=0;go('p2')}return}
 if(st==='p1')p1(dt);else if(st==='p2')p2(dt)}
function intro(dt,at){
 if(t<2.1){if(at(.02)){cut(EYE,V(0,.9,-6));setScreen('故障')}camGo(V(0,1.35,-1.5),V(0,.5,PZ),1.4,dt);for(const x of [.5,.8,1.15,1.35,1.6])if(at(x)){clank();S.thud();G.shake=.03;light(x===1.15?.4:1)}if(at(.7))pop('喀……喀喀……',V(0,1.1,PZ+1),'pop st',1.2,.05);return}
 if(t<4.7){if(t-dt<2.1){cut(V(.55,.42,PZ+3.6),V(0,.3,PZ));B.g.visible=true;light(1)}const k=clamp((t-2.1)/2.6,0,1),z=PZ-1.5+2.8*k;crawl(z,t*2.4);face(.4,1);shovePins(z+1.05);if(at(2.6)||at(3.3)||at(4))S.scratch();camGo(V(.5,.42,PZ+3.9),V(0,.3,z+.7),5,dt);return}
 // 站起來
 const k=clamp((t-4.7)/.9,0,1),e=k*k*(3-2*k);if(at(4.75)){S.grab();stand(B)}B.z=PZ+1.3;B.g.position.set(0,0,B.z);B.tg.position.set(0,.2+.7*e,0);B.tg.rotation.set((PI/2-.12)*(1-e),0,0);B.head.rotation.x=-.5*(1-e);for(const l of B.L){l.p.rotation.x=-1.2*sin(e*PI);l.q.rotation.x=1.7*sin(e*PI)}B.A[0].p.rotation.set(-.35*e,0,.12);B.A[1].p.rotation.set(0,0,-.12);
 camGo(V(.55,1.1,PZ+3.5),V(0,1.25*e+.3,PZ+1.3),4,dt);if(at(5.7))say(B,'誰……');if(at(6.9))say(B,'害我加班的？');if(at(6.95)){S.thud();G.shake=.04}if(at(8)){big('機台師傅　阿伯',1.6);clank()}
 if(t>9.3){B.act='idle';B.at=0;G.cine=false;setScreen('維修中');Object.assign(G,{time:60,hp:min(100,G.hp+45),inv:1.5,cd:.3});Object.assign(P,{x:0,z:.9,yaw:0,pitch:-.12});showHands(true);G.newBoss=true;go('p1')}}
// 站姿共用
function pose(sw,arm=0){const s=B.hit>0?sin(B.hit*30)*.12:0;B.g.position.set(B.x,0,B.z);B.g.rotation.y=B.ry;B.tg.position.set(0,.9,0);B.tg.rotation.set(B.hit>0?-.3:.06,0,s);B.head.rotation.x=.05;lim(B.A[0],arm||-.3+sw*.4,arm?-.3:-.4);lim(B.A[1],-.2-sw*.5,-.4);lim(B.L[0],-sw*.6,max(0,sw)*.8);lim(B.L[1],sw*.6,max(0,-sw)*.8);face(B.hit>0?1.5:B.act==='wind'?1.1:.3,B.hit>0?.2:1)}
function p1(dt){B.at+=dt;B.ry+=wrap(atan2(P.x-B.x,P.z-B.z)-B.ry)*min(1,dt*8);let sw=0,arm=0;
 if(B.hit>0){B.act='idle';B.at=0}
 else if(B.act==='idle'){const d=lane-B.x;if(abs(d)>.06){B.x+=Math.sign(d)*min(abs(d),1.7*dt);sw=sin(B.ph*10)}else if(B.at>.55){B.act='wind';B.at=0;pop('！',B,'pop st',.5,0)}}
 else if(B.act==='wind'){arm=-2.9;if(B.at>.6){throwPin();if(B.hp<=O.hp-3){throwPin(1.1);throwPin(-1.1)}B.act='rest';B.at=0}}
 else{arm=B.at<.25?-.9:0;if(B.at>.9){B.act='idle';B.at=0;lane=pick([-1.9,0,1.9].filter(x=>x!==lane))}}
 B.z+=(HOMEZ-B.z)*min(1,dt*3);pose(sw,arm)}
function p2(dt){B.at+=dt;const w=wax.position;let sw=0;
 if(B.act==='aim'){B.ry+=wrap(atan2(P.x-B.x,P.z-B.z)-B.ry)*min(1,dt*6);if(B.at-dt<=0||B.at-dt<.02){pop('！',B,'pop st',.7,0);snd(90,.8,.3,'sawtooth',240)}if(B.at>.95){B.act='run';B.at=0;dir=[sin(B.ry),cos(B.ry)];B.did=false;snd(230,1.2,.25,'sawtooth',150)}}
 else if(B.act==='run'){const v=min(8.5,3+B.at*14);B.x+=dir[0]*v*dt;B.z+=dir[1]*v*dt;sw=sin(B.ph*16);const nx=B.x+dir[0]*.75,nz=B.z+dir[1]*.75;
  if(!B.did&&hypot(P.x-nx,P.z-nz)<.62){B.did=true;if(G.inv<=0){ouch(20);P.x+=dir[0]*.8;P.z+=dir[1]*.8;collide(P,.28)}else pop('閃過！',V(P.x,1.5,P.z),'pop st',.6)}
  for(const n of npcs)if(n.rag&&hypot(n.x-nx,n.z-nz)<.6&&!n.wx){n.wx=1;ragOn(n,()=>V(dir[0]*4,2.4,dir[1]*4));n.st='air';n.t=0;n.hp=0;S.thud()}
  const wall=abs(nx)>RX-.35||nz>ZB-.35||dir[1]<0&&nz<HOMEZ||solids.some(s=>abs(nx-s.x)<s.w+.3&&abs(nz-s.z)<s.d+.3);if(wall){B.act='stun';B.at=0;S.smack();S.thud();G.shake=.12;burst(V(nx,.5,nz),'#ffd27a',18);say(B,pick(['卡住了……','煞車呢','我的腰']))}}
 else if(B.at>2){B.act='aim';B.at=0;B.x-=dir[0]*.5;B.z-=dir[1]*.5;for(const n of npcs)n.wx=0}
 pose(sw);for(const i of [0,1]){B.A[i].p.rotation.set(-1.15,0,i?.12:-.12);B.A[i].q.rotation.x=-.25}B.w.visible=false;if(B.act==='stun'){B.tg.rotation.x=.75;B.head.rotation.z=sin(B.ph*8)*.2;pop2(dt)}else B.head.rotation.z=0;
 w.set(B.x+sin(B.ry)*.82,B.act==='run'?.01*sin(B.ph*60):0,B.z+cos(B.ry)*.82);wax.rotation.y=B.ry;wax.lamp.visible=B.act==='stun'||(B.ph*6|0)%2===0}
let pt=0;const pop2=dt=>{if((pt-=dt)<0){pt=.45;pop('★',V(B.x+(random()-.5)*.5,1.7,B.z),'pop st',.5,.2)}};
function finale(dt,at){const D=2.1;
 if(t<D){const k=t/D,z=-1+(PZ+1.2+1)*(k*(1.6-.6*k));B.x=0;B.z=z;B.g.position.set(0,0,z);B.g.rotation.y=0;B.tg.position.set(0,.19,0);B.tg.rotation.set(-PI/2+.1,0,.1*sin(t*9));B.head.rotation.x=.4;for(const i of [0,1]){B.A[i].p.rotation.set(-1.4+.6*sin(t*15+i*2),0,i?-.6:.6);B.A[i].q.rotation.x=-.3;B.L[i].p.rotation.x=-.5+.3*sin(t*13+i*PI);B.L[i].q.rotation.x=.5}face(1.6,1.5);
  if(at(.05)){snd(420,2,.14,'sine',980);snd(90,2,.25,'lowpass',340,1)}if(at(.3))pop('我要下班啊啊啊',B,'pop say',1.4,.1);camGo(V(.95,.95,z+3),V(0,.25,z-1),t<.1?60:14,dt);shovePins(z-1,-1);return}
 if(at(D)||t-dt<D){S.smack();S.thud();for(let i=0;i<7;i++)setTimeout(()=>snd(900+random()*900,.09,.4,'triangle',500),i*45);burst(V(0,.4,PZ),'#fff',26);star(V(0,.4,PZ),1);G.shake=.18;G.stop=.1;shovePins(PZ-2,-1)}
 camGo(V(.7,1.2,PZ+4),V(0,.3,PZ+.4),3,dt);for(const i of [0,1]){B.L[i].p.rotation.x*=.9;B.L[i].q.rotation.x*=.9;B.A[i].p.rotation.x+=(-.2-B.A[i].p.rotation.x)*.1}face(.6,.12);
 if(at(D+.7))big('STRIKE!!',1.3);if(at(D+2)){ding();setScreen('30')}if(at(D+2.7)){big('這球算分',1.7);pop('館內廣播',V(0,1.75,PZ+.4),'pop say',1.7,0)}if(t>D+5){G.cine=false;G.boss=false;endBrawl('clear')}}
