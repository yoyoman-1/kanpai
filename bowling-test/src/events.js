// 三種意外：back 往後丟、stuck 手指卡住、shrine 砸到神明燈。重點是停頓
import {T,V,PI,sin,cos,abs,min,max,hypot,atan2,random,clamp,PZ,BR,cam,cl,camGo,S,snd,G,P,pop,say,big,burst,star,mesh,mat} from './engine.js';
import {npcs,ragOn,human,headY,stand} from './people.js';
import {light,SHRINE,setScreen,breakShrine} from './scene.js';
import {ball,autoStrike,standPins,hand} from './bowling.js';
import {startBrawl,npcStep,endBrawl} from './brawl.js';
export {endBrawl};
export const clearEvent=()=>{if(me)me.g.visible=false;if(eb)eb.visible=false};
const EYE=V(0,1.55,1.2),HOME=V(0,1.05,-6);
let ev='',t=0,ph=0,F=null,me=null;
// 演出用自己的球：bowling 的球在演出中仍會跑物理（出球道會被吸進溝），所以關掉它
let eb=null;const bp=V(),sync=()=>eb?.position.copy(bp);
const showBall=v=>{eb??=mesh(new T.SphereGeometry(BR,32,20),ball.m?.material||mat('#1d3f9c',.12));eb.visible=v};
const cut=(p,l)=>{cam.position.copy(p);cl.copy(l);cam.lookAt(cl)};
const go=n=>{ph=n;t=0};
// 真實拋物線：從 a 到 b 飛 D 秒
const arc=(a,b,D)=>{F={a:a.clone(),b:b.clone(),D,k:0}};
const fly=dt=>{F.k=min(1,F.k+dt/F.D);const o=bp.lerpVectors(F.a,F.b,F.k);o.y+=4.9*F.D*F.D*F.k*(1-F.k);eb.rotation.x+=dt*9;return F.k>=1};
const dropBall=(x,z)=>{bp.set(x,BR,z)};
const crowd=(A,tx=0,tz=1.2)=>A.forEach(([i,x,z])=>{const n=npcs[i];Object.assign(n,{x,z,look:undefined});n.turn=n.ry=atan2(tx-x,tz-z)});
const bill=(k,p)=>{const c=G.bill[k]??=[0,p];c[0]++};
// 館內廣播：叮咚
const ding=()=>{snd(988,.5,.25,'sine',988);setTimeout(()=>snd(784,.8,.25,'sine',784),260)};
// ===== 進場 =====
export function startEvent(e){ev=G.ev=e;G.mode='event';G.et=0;G.wait=0;ph=0;t=0;ball.on=false;showBall(true);cut(EYE,HOME);
 if(e==='back'){showBall(false);hand.on=true;hand.a=1.5;hand.turn=0;S.swing()}
 else if(e==='shrine'){arc(V(.2,1.3,.7),V(-.1,3.08,1),.34);S.swing();S.fly()}
 else{body();me.g.visible=true;S.grab();stuck(0,()=>false)}sync()}
// 每幀；at(x)＝剛好跨過這一段的第 x 秒
export function stepEvent(dt){G.et+=dt;const t0=t;t+=dt;const at=x=>t>=x&&t0<x;({back,stuck,shrine})[ev](dt,at);sync();if(G.mode==='event')for(const n of npcs)npcStep(n,dt)}
// ===== 1 往後丟：手甩出去是空的 → 背後悶響 → 舉手看，「球呢？」→ 慢慢轉頭 =====
function back(dt,at){const n=npcs[0];
 if(ph===0){camGo(EYE,HOME,8,dt);if(at(.5)){S.smack();S.thud();G.shake=.04;const l=hypot(n.x,n.z-1.2)||1,d=V(n.x/l,0,(n.z-1.2)/l);n.hp-=1;ragOn(n,i=>i<9?V(d.x*3.4,1.5,d.z*3.4):V(d.x*.6,1.4,d.z*.6));n.st='air';n.t=0;dropBall(n.x+.5,n.z-.4);showBall(true);bill('隊伍秩序恢復費',500);crowd([[1,-1.35,4.1],[2,1.55,4],[3,-.75,5],[4,1.05,5.1]])}
  if(t>.95)hand.a=2.12;if(t>1.5)hand.turn=.9*sin((t-1.5)*5);if(at(1.45))pop('球呢？',V(0,1.75,-.6),'pop say',1.5,.05);if(t>3){go(3);hand.a=.2;hand.turn=0}return}
 if(ph===3){if(t>.35)hand.on=false;const k=clamp(t/1.7,0,1),e=k*k*(3-2*k),a=PI*e;cam.position.copy(EYE);cl.set(EYE.x+sin(a)*4,1.55-.75*e,EYE.z-cos(a)*4);cam.lookAt(cl);if(t>1.9)go(4);return}
 camGo(V(0,1.5,1.7),V(n.x,.75,n.z+.4),2.2,dt);
 if(at(.7))say(n,'我還沒換鞋欸');if(at(2.1)){for(const i of [1,2,3,4])npcs[i].point=true;say(npcs[2],'你會不會丟啊？')}if(t>3.4){showBall(false);startBrawl()}}
// ===== 2 手指卡住：整個人趴著滑完球道 =====
function body(){if(me)return;me=human({name:'你',top:'#c4472e',pants:'#3a3f4c',hair:'#1a1410',skin:'#d9a985',fringe:1,sole:'#eee',shoe:'#c0392b'});me.tg.rotation.x=PI/2;me.g.rotation.y=PI;me.g.visible=false}
function prone(z,s,w){me.g.position.set(0,0,z);me.tg.position.set(0,.17,0);me.tg.rotation.set(PI/2,0,w*.12);me.head.rotation.x=-.75;for(const i of [0,1]){me.A[i].p.rotation.set(i?-2.7+.5*sin(s*9):-3.02,0,i?-.5:.1);me.A[i].q.rotation.x=-.1;me.L[i].p.rotation.x=.12+.28*sin(s*13+i*PI);me.L[i].q.rotation.x=.25+.35*abs(sin(s*13+i*PI))}}
// 球永遠黏在右手指尖上
const grip=()=>{me.g.updateMatrixWorld(true);me.A[0].q.localToWorld(bp.set(0,-.42,.01));bp.y=max(BR,bp.y)};
const panic=k=>{me.mo.scale.y=k;for(const o of me.eyes)o.scale.y=k>1?1.5:1};
function stuck(dt,at){
 // 站著甩手 → 特寫手指卡在球洞 → 整個人被球拖倒
 if(ph===0){const k=clamp((t-2.1)/.45,0,1),f=k*k,pull=t>.95?sin(t*26)*.05:0;stand(me);me.g.position.set(0,0,.6);me.tg.position.y=.9-.73*f;me.tg.rotation.x=f*PI/2;panic(t>.5?1.5:.3);
  const w=t<.95?.45*sin(t*15):0;me.A[0].p.rotation.set(-1.25+w+pull-1.75*f,0,.05);me.A[0].q.rotation.x=-.12;me.A[1].p.rotation.set(t>.95&&!k?-1.15-pull:-.5-2.3*f,0,t>.95&&!k?-.5:-.15);me.A[1].q.rotation.x=t>.95&&!k?-.35:-.5;me.head.rotation.x=.25-1*f;grip();
  if(at(.3)||at(.62))S.swing();if(at(.55))say2('咦？',1.75);if(at(1.15)||at(1.45)||at(1.75))S.grab();if(at(1.05))pop('手指拔不出來',bp.clone().add(V(0,.3,0)),'pop say',1,.05);if(at(2.1)){S.scratch();G.shake=.05}
  if(at(.95))cut(bp.clone().add(V(.55,.3,-.55)),bp.clone().add(V(0,.02,.12)));
  if(t<.95)camGo(V(1.15,1.45,-1.75),V(.05,1.15,.3),30,dt);else if(t<2.1)camGo(bp.clone().add(V(.48,.26,-.5)),bp.clone().add(V(0,.02,.12)),4,dt);else camGo(V(1.1,1.1,-2.3),V(.05,.6,.1),16,dt);
  if(t>2.55){go(1);cut(V(.8,.75,-2.7),V(.05,.25,-.1))}return}
 // 正面看著他的臉一路滑過來，最後切到背後看撞瓶
 if(ph===1){const D=2.5,k=clamp(t/D,0,1),z=.6+(PZ+1.55-.6)*(.45*k+.55*k*k);prone(z,t,sin(t*7));panic(1.6);grip();eb.rotation.x-=dt*14*(.4+k);
  if(at(.35)){snd(90,2,.25,'lowpass',340,1);snd(420,2.1,.12,'sine',980)}if(at(.7))say2('啊啊啊啊啊');for(const n of npcs){n.turn=atan2(-n.x,z-n.z);n.scare=1}
  if(k>=.72&&(t-dt)/D<.72)cut(V(.95,.95,z+2.7),V(0,.25,z-1));
  k<.72?camGo(V(.7,.72,z-3.2),V(.06,.25,z-.65),40,dt):camGo(V(.95,.95,z+2.7),V(0,.25,z-1),40,dt);
  if(k>=1){go(2);me.z=z;autoStrike();S.smack();for(let i=0;i<7;i++)setTimeout(()=>snd(900+random()*900,.09,.4,'triangle',500),i*45);burst(V(0,.4,PZ),'#fff',22);star(V(0,.4,PZ),.9);G.shake=.16;G.stop=.08;for(const n of npcs)n.scare=0}return}
 if(ph===2){const o=max(0,1-t*2.2);prone(me.z-.35*(1-o),t*o,0);grip();if(!o)for(const i of [0,1]){me.L[i].p.rotation.x=.05;me.L[i].q.rotation.x=.05}camGo(V(.8,1.15,PZ+3.7),V(0,.25,PZ+.5),3,dt);
  if(at(.9))big('STRIKE?',1);if(at(2.1)){ding();setScreen('0')}if(at(2.75)){big('人不能算分',1.6);pop('館內廣播',V(0,1.75,PZ+.4),'pop say',1.6,0)}
  if(t>4.4){go(3);bill('球道重新打蠟',1800);crowd([[0,.2,3.7],[1,-1,3.5],[2,1.35,3.6],[3,-.45,4.6],[4,.85,4.7]],0,-3);cut(V(0,1.35,.9),V(0,1.2,4));for(const n of npcs)n.laugh=true;npcs[2].point=true}return}
 camGo(V(0,1.35,1.25),V(0,1.2,4),2,dt);if(t<1.7&&(t*7|0)!==((t-dt)*7|0))snd(330+random()*240,.09,.14,'triangle',260);if(at(.2))say(npcs[2],'哈哈哈哈');if(at(.9))say(npcs[4],'我有錄到！');
 if(t>2.2){for(const n of npcs){n.laugh=n.point=false;n.x=n.o.x??n.x;n.z=n.o.z??n.z;n.turn=n.ry=n.o.ry??atan2(-n.x,1.2-n.z)}me.g.visible=false;showBall(false);G.ev='';cut(EYE,HOME);G.mode='aim'}}
const say2=(s,y=.75)=>pop(s,V(0,y,me.g.position.z-.6),'pop say',1,.1);
// ===== 3 神明燈：天花板 → 神明桌 → 停電 → 球瓶自己站起來 =====
function shrine(dt,at){const m=bp;
 if(ph===0){camGo(EYE,m.clone(),14,dt);if(fly(dt*.7)){go(1);S.thud();burst(m.clone(),'#d8d2c0',12);G.shake=.05;arc(m.clone(),SHRINE,1.05);for(const n of npcs)n.scare=1}return}
 if(ph===1){const d=SHRINE.clone().sub(m).setY(0).normalize(),near=F.k>.86;for(const n of npcs)n.turn=atan2(m.x-n.x,m.z-n.z);if(near)camGo(SHRINE.clone().add(V(.75,.05,-1.05)),SHRINE,8,dt);else camGo(m.clone().addScaledVector(d,-.75).add(V(0,.14,0)),m.clone().addScaledVector(d,1),10,dt);
  if(fly(dt*(near?.22:.62))){go(2);S.glass();S.zap();burst(SHRINE,'#ff7a3a',26);G.shake=.08;G.stop=.06;light(.03,.6);breakShrine();bill('神明燈',3600);showBall(false)}return}
 // 停電，全場不敢出聲
 if(ph===2){if(t<.7)camGo(SHRINE.clone().add(V(1,-.05,-1.4)),SHRINE,3,dt);else if(at(.7))cut(EYE,HOME);
  if(at(.95)||at(1.12)){light(.35,.6);S.click()}if(at(1.02)||at(1.2))light(.05,.6);if(t>2.1){go(3);light(.16,.8);cut(V(.75,.42,PZ+3.4),V(0,.25,PZ));standPins(true)}return}
 // 球瓶一支支站起來，鏡頭慢慢貼近
 if(ph===3){camGo(V(.25,.3,PZ+1.75),V(0,.24,PZ-.3),.7,dt);for(let i=0;i<10;i++)if(at(.5+i*.24)){snd(520-i*18,.12,.3,'triangle',300);S.click()}
  if(at(3.3)){snd(58,1.6,.5,'sawtooth',40);setScreen('祂')}if(t>4){go(4);const a=npcs[1];crowd([[1,.1,2.75],[0,-1.2,3.7],[2,1.35,3.6],[3,-.55,4.4],[4,.8,4.5]]);for(const n of npcs)n.scare=0;cut(V(.05,1.5,1.55),V(a.x,headY(a),a.z));light(.45,.9)}return}
 const a=npcs[1];camGo(V(.08,1.52,1.72),V(a.x,headY(a)-.02,a.z),1.2,dt);if(at(.6))say(a,'祂說……');if(at(2))say(a,'換祂打。');if(at(2.05))S.thud();if(t>3.5){light(.75,.5);startBrawl()}}
