// 打架：第一人稱，丟保齡球把人當球瓶撞；被撞飛的人會再撞倒旁邊的人
import {$,V,PI,sin,cos,abs,min,max,hypot,atan2,random,clamp,pick,wrap,RX,ZB,BR,cam,sc,mat,mesh,cyl,sph,merge,T,S,snd,G,P,pop,say,big,burst,star,solids} from './engine.js';
import {npcs,stand,lim,collide,ragOn,ragStep,upStart,upStep,way} from './people.js';
import {light} from './scene.js';
import {ball,brawlPins} from './bowling.js';
import {startBoss,stepBoss,bossBall,bossAim,clearBoss} from './boss.js';
export const hooks={onEnd(why){}};
export const input={mx:0,my:0,throw:false,dodge:false};
export const TIME=60;
export const showHands=v=>{vm.visible=v};
const WD=1.6,WT=.5,DMG=11,CD=.7,ZMIN=-5,SPEED=9.5,DMG_BALL=2;
// ===== 手上的球（只有打架時顯示） =====
const vm=new T.Group(),hand=new T.Group();cam.add(vm);vm.add(hand);vm.visible=false;
{const sk=mat('#d9a985',.55),a=cyl(.03,.045,.55,sk,.03,-.2,.3,hand);a.rotation.x=PI/2-.45;cyl(.055,.07,.4,mat('#c4472e',.9),.05,-.36,.62,hand).rotation.x=PI/2-.45;
 for(let i=0;i<3;i++)sph(.017,sk,-.035+i*.035,.085,.05,hand);for(const m of merge(hand))m.castShadow=false}
// ball.m 第一次畫圖才建立，所以材質用到時再拿
const geo=new T.SphereGeometry(BR,24,16),skin=()=>ball.m?.material||(skin.m??=mat('#1d3f9c',.12)),held=mesh(geo,skin(),0,0,0,hand);held.castShadow=false;
// ===== 飛出去的球 =====
const balls=[];let shot=0;const tally=new Map(); // tally：每一球撞倒的人
function throwBall(){if(G.cd>0)return;G.cd=CD;G.sw=.3;S.swing();const a=near(.42,9)||bossAim(),y=a?atan2(-(a.x-P.x),-(a.z-P.z)):P.yaw,dx=-sin(y),dz=-cos(y);
 const m=mesh(geo,skin(),P.x+dx*.45,.75,P.z+dz*.45);balls.push({m,v:V(dx*SPEED,-1.2,dz*SPEED),t:0,id:++shot,hot:true});tally.set(shot,{set:new Set(),t:0,done:0})}
function ballStep(dt){for(let i=balls.length;i--;){const b=balls[i],o=b.m.position;b.t+=dt;b.v.y-=9.8*dt;o.addScaledVector(b.v,dt);b.m.rotation.x+=b.v.z*dt/BR;b.m.rotation.z-=b.v.x*dt/BR;
  if(o.y<BR){o.y=BR;if(b.v.y<-1.5){S.thud();G.shake=max(G.shake,.015)}b.v.y=b.v.y<-1.5?-b.v.y*.18:0}
  const sp=hypot(b.v.x,b.v.z);
  // 球很重：撞到人只掉一點速度，繼續往後面撞
  if(b.hot&&sp>2.5)for(const n of npcs)if(able(n)&&hypot(n.x-o.x,n.z-o.z)<.42){const s=(n.x-o.x)*-b.v.z+(n.z-o.z)*b.v.x>0?1:-1;bowl(n,b.v.x/sp,b.v.z/sp,s,b.id,true);b.v.x*=.86;b.v.z*=.86}
  bossBall(b);
  for(const s of solids)if(o.y<(s.h??1)&&abs(o.x-s.x)<s.w+BR&&abs(o.z-s.z)<s.d+BR){const px=s.w+BR-abs(o.x-s.x),pz=s.d+BR-abs(o.z-s.z);if(sp>2)S.thud();if(px<pz){o.x+=o.x<s.x?-px:px;b.v.x*=-.4}else{o.z+=o.z<s.z?-pz:pz;b.v.z*=-.4}}
  if(abs(o.x)>RX-BR){o.x=clamp(o.x,-RX+BR,RX-BR);b.v.x*=-.5}if(o.z>ZB-BR){o.z=ZB-BR;b.v.z*=-.5}
  const f=max(0,1-.35*dt);b.v.x*=f;b.v.z*=f;if(sp<1.2)b.hot=false;
  if(b.t>4||o.z<-13.4){sc.remove(b.m);balls.splice(i,1)}}}
// 球滾進任何一條球道都會撞倒瓶子，記在賠償單上
export const clearBalls=()=>{for(const b of balls.splice(0))sc.remove(b.m)};
function pinStep(dt){const L=balls.map(b=>({b,x:b.m.position.x,y:b.m.position.y,z:b.m.position.z,vx:b.v.x,vz:b.v.z}));brawlPins(dt,L,n=>{if(G.cine)return;(G.bill['球瓶']??=[0,120])[0]+=n;G.shake=max(G.shake,.02)},()=>{if(G.cine)return;big('球瓶全倒！',1);chime()});for(const o of L){o.b.v.x=o.vx;o.b.v.z=o.vz}}
// 把人撞飛：腳被掃掉、身體往前上方翻。s＝往哪一側偏
function bowl(n,dx,dz,s,id,direct){const k=tally.get(id);if(!k||k.set.has(n))return;k.set.add(n);k.t=0;
 n.hp-=direct?DMG_BALL:1;n.scare=0;n.sq=1;n.shot=id;const at=n.head.getWorldPosition(V()),side=s*(.35+random()*.5),f=direct?1:.75,X=dx+dz*side,Z=dz-dx*side;
 ragOn(n,i=>i>=9?V(X*4.6*f,1.9*f,Z*4.6*f):i===0?V(X*.6,2.1*f,Z*.6):V(X*2.4*f,(2.7+random()*.6)*f,Z*2.4*f));n.st='air';n.t=0;if(n.br)n.br.visible=true;
 S.hit();snd(1250,.09,.35,'triangle',620);const c=V(n.x,.6,n.z);star(c,.5);burst(c,'#fff6d0',direct?12:7);G.shake=max(G.shake,direct?.05:.03);G.stop=max(G.stop,direct?.06:.03);
 if(n.hp<=0)G.ko++;else if(random()<.45)say(n,pick(n.o.l))}
// 倒的人還在飛：碰到誰，誰也倒
function chain(){for(const n of npcs)if(n.st==='air'&&n.rag&&n.t<1.1){const v=n.rag.v[2],q=hypot(v.x,v.z);if(q>1.1)for(const o of npcs)if(o!==n&&able(o)&&hypot(o.x-n.x,o.z-n.z)<.72){const l=hypot(o.x-n.x,o.z-n.z)||1;bowl(o,(o.x-n.x)/l*.5+v.x/q*.5,(o.z-n.z)/l*.5+v.z/q*.5,random()<.5?1:-1,n.shot,false)}}}
// 三人以上立刻喊 STRIKE＋慢動作；兩人先等一下，看會不會撞到第三個
function judge(dt){for(const [id,k] of tally){k.t+=dt;const c=k.set.size;if(c>=3&&k.done<3){k.done=3;G.strikes++;G.slow=1;big(c>=5?'全倒！！':'STRIKE!!',1.5);chime();for(const n of k.set)if(n.hp>0&&--n.hp<=0)G.ko++}
  else if(c===2&&!k.done&&k.t>.45){k.done=2;big('SPARE!',.9);snd(880,.25,.25,'triangle',1320)}
  if(k.t>4)tally.delete(id)}}
const chime=()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>snd(f,.28,.28,'triangle',f),i*70));
// ===== 客人 =====
const able=n=>n.hp>0&&(['idle','chase','wind'].includes(n.st)||n.st==='up'&&n.t0>.6);
const face=n=>wrap(atan2(-(n.x-P.x),-(n.z-P.z))-P.yaw);
function near(a,r){let b=null,s=9;for(const n of npcs){if(!able(n))continue;const d=hypot(n.x-P.x,n.z-P.z),f=abs(face(n));if(d<r&&f<a&&f+d*.05<s){s=f+d*.05;b=n}}return b}
export function ouch(d){G.hp-=d;G.inv=.35;G.red=.3;G.shake=.07;S.hurt();if(G.hp<=0){G.hp=0;endBrawl('lose')}}
function mug(n,fight){n.sq=max(0,(n.sq||0)-n.dt*3.2);const q=n.sq*n.sq,out=n.st==='ko',h=n.st==='air'||n.st==='down',m=n.laugh?.7+.7*abs(sin(n.ph*14)):h||n.scare?1.5:out?.9:n.st==='wind'?1.2:.22;
 n.head.scale.set(1-.2*q*cos(q*9),1+.1*q,1-.1*q);for(const e of n.eyes||[])e.scale.y=out?.12:h||n.laugh?.18:n.scare?1.6:n.ph%3.7<.12?.1:1;if(n.mo)n.mo.scale.y+=(m-n.mo.scale.y)*.4;
 for(const b of n.brows||[]){b.rotation.z=PI/2+b.userData.s*(h||n.scare?-.35:fight?.4:0);b.position.y=n.scare?.062:.045}}
// 每位客人每幀都要呼叫（平常站著、演出中、打架中都用這支）
export function npcStep(n,dt){if(n.st==='off')return;const fight=G.mode==='brawl',dx=P.x-n.x,dz=P.z-n.z,d=hypot(dx,dz)||1;let sw=0;n.dt=dt;n.t=(n.t||0)+dt;n.ph=(n.ph??random()*9)+dt;mug(n,fight);
 if(n.st==='up')return upStep2(n,dt);
 if(n.rag){if(n.st!=='ko'||n.t<3){ragStep(n,dt);const v=n.rag.v[2],q=hypot(v.x,v.z);if(n.st==='air'&&(n.t>.8&&q<.4||n.t>2.4)){n.st=n.hp<=0?'ko':'down';n.t=0}else if(n.st==='down'&&fight&&n.t>1.6)upStart(n)}return}
 if(n.st==='idle'){const s=sin(n.ph*1.3)*.05,l=n.laugh?abs(sin(n.ph*11)):0;lim(n.A[0],n.point?-1.5:s-l*.5,n.point?0:-.2-l*1.2);lim(n.A[1],s-l*.6,-.25-l*1.3);lim(n.L[0],0);lim(n.L[1],0);if(n.turn!=null)n.ry+=wrap(n.turn-n.ry)*min(1,dt*7);n.head.rotation.x=n.look??.06+sin(n.ph*.7)*.05-l*.25;n.lean=n.laugh?.18+l*.14:0;if(fight){n.st='chase';n.t=0;n.lean=0;n.laugh=n.point=false;n.cd=.5+random()*1.6}}
 else if(n.st==='chase'&&fight){n.ry+=wrap(atan2(dx,dz)-n.ry)*min(1,dt*8);n.cd-=dt;
  if(n.cd<0&&d<WD&&npcs.filter(o=>o.st==='wind').length<(G.hp<40?1:2)){n.st='wind';n.t=0;n.did=n.hitP=false;pop('！',n,'pop st',.5,0)}
  else if(d>1.05){const v=1.75+.25*(n.side||1),w=way(n),a=atan2(w[0]-n.x,w[1]-n.z);n.x+=sin(a)*v*dt;n.z+=cos(a)*v*dt;
   for(const o of npcs)if(o!==n&&(o.st==='chase'||o.st==='wind')){const ex=n.x-o.x,ez=n.z-o.z,q=hypot(ex,ez);if(q<.58&&q){n.x+=ex/q*dt;n.z+=ez/q*dt}}
   collide(n,.24);sw=sin(n.ph*10)}
  lim(n.A[0],sw*.8-.5,-1.1);lim(n.A[1],-sw*.8-.5,-1.1);lim(n.L[0],-sw*.7,max(0,sw)*.9);lim(n.L[1],sw*.7,max(0,-sw)*.9)}
 else if(n.st==='wind'){const p=n.t>WT;if(!p&&d>.95&&fight){n.ry+=wrap(atan2(dx,dz)-n.ry)*min(1,dt*8);n.x+=dx/d*1.3*dt;n.z+=dz/d*1.3*dt;collide(n,.24)}lim(n.A[1],p?-1.6:.9,p?0:-1.9,p?.6:.3);
  if(p&&!n.did){n.did=true;if(d<1.4&&G.inv<=0&&fight){n.hitP=true;ouch(DMG)}else if(fight)pop('揮空！',n)}if(n.t>WT+.3){n.st='chase';n.cd=(n.hitP?3.5:1.2)+random()*1.8}}
 n.g.position.set(n.x,0,n.z);n.g.rotation.y=n.ry;n.tg.position.y=.9+(n.laugh?abs(sin(n.ph*11))*.03:abs(sw)*.025);n.tg.rotation.x=n.st==='wind'?(n.t>WT?.3:-.18):n.st==='chase'?.08:n.lean||0}
// 起身完成後 upStep 會把 st 設回 chase；演出中起身就回到站著
function upStep2(n,dt){upStep(n,dt);if(n.st!=='up'){n.cd=.4+random()*.8;if(G.mode!=='brawl')n.st='idle'}}
// ===== 流程 =====
export function startBrawl(){clearBalls();tally.clear();ball.on=false;held.material=skin();Object.assign(G,{mode:'brawl',time:TIME,inv:1.6,cd:.4,sw:0,dc:0,dash:null,slow:0,red:0,strikes:0,ko:0,hp:100,stop:0,won:0});
 for(const n of npcs){n.scare=0;n.look=undefined;n.laugh=n.point=false;if(!n.rag){n.st='idle';n.t=0}}
 const c=npcs.filter(n=>n.hp>0).reduce((a,n)=>[a[0]+n.x/5,a[1]+n.z/5],[0,0]);Object.assign(P,{x:0,z:.9,yaw:atan2(-c[0],-(c[1]-.9)),pitch:-.1});
 Object.assign(input,{mx:0,my:0,throw:false,dodge:false});vm.visible=true;clearBoss();big('開打！',1)}
export function stepBrawl(dt){if(G.mode!=='brawl'){vm.visible=false;after(dt);return}
 // STRIKE 慢動作：G.slow 用真實時間倒數
 if(G.slow>0){G.slow-=dt;dt*=G.slow>.25?.28:.6}
 if(G.cine){stepBoss(dt);ballStep(dt);pinStep(dt);for(const n of npcs)npcStep(n,dt);return}
 G.time-=dt;G.inv-=dt;G.cd-=dt;G.dc-=dt;G.sw=max(0,G.sw-dt);G.red=max(0,G.red-dt);
 let x=clamp(input.mx,-1,1),y=clamp(input.my,-1,1),v=2.8;if(input.dodge){input.dodge=false;if(G.dc<=0){G.dc=1.1;G.inv=max(G.inv,.45);const q=hypot(x,y);G.dash=q?[x/q,y/q,.22]:[0,-1,.22];S.swing()}}
 if(G.dash){[x,y]=G.dash;v=8.5;if((G.dash[2]-=dt)<0)G.dash=null}
 const s=sin(P.yaw),c=cos(P.yaw);P.x+=(x*c-y*s)*v*dt;P.z+=(-x*s-y*c)*v*dt;collide(P,.28);P.z=max(ZMIN,P.z);
 if(input.throw){throwBall();input.throw=false}
 ballStep(dt);pinStep(dt);chain();for(const n of npcs)npcStep(n,dt);judge(dt);if(G.boss)stepBoss(dt);if(G.mode!=='brawl'||G.cine)return;
 const bob=(abs(x)+abs(y))*sin(performance.now()*.012)*.018;cam.position.set(P.x,1.55+bob,P.z);cam.rotation.set(P.pitch,P.yaw,0);
 // 丟球：手由下往前送，球出手後過一會才拿到下一顆
 const k=G.sw/.3,w=min(1,.3+cam.aspect*.75);hand.position.set(.24*w,-.3+bob*.5+(k?sin(k*PI)*.16:0)-(G.cd>0&&!k?.22*min(1,G.cd/.25):0),-.52-(k?sin(k*PI)*.28:0));held.visible=!k&&G.cd<.28;
 if(!G.boss&&npcs.every(n=>n.hp<=0)&&npcs.every(n=>n.st==='ko'||n.t>.9)){G.won=(G.won||0)+dt;if(G.won>1)startBoss()}else if(G.time<=0)endBrawl('time')}
// 結束後讓還在飛的人和球落地
function after(dt){ballStep(dt);pinStep(dt);for(const n of npcs)npcStep(n,dt)}
export function endBrawl(why){if(G.mode==='end')return;G.mode='end';G.slow=0;vm.visible=false;if(why==='lose')for(const n of npcs)if(!n.rag&&n.hp>0){stand(n);n.st='idle';n.laugh=true}light(1);hooks.onEnd(why)}
