// 主程式：輸入、迴圈、介面、結算
import {$,G,P,ren,sc,cam,cl,clamp,abs,max,min,sin,cos,random,audio,music,MU,pops,big,snd,updPops,updFx} from './engine.js';
import {buildScene,light,breakShrine,setScreen} from './scene.js';
import {resetNpc,npcs} from './people.js';
import * as BW from './bowling.js';
import {startEvent,stepEvent,clearEvent} from './events.js';
import {bossHp,bossState,clearBoss,startBoss} from './boss.js';
import {clearBalls,stepBrawl,startBrawl,npcStep,input,hooks as BH} from './brawl.js';
buildScene();
const force=/^(localhost|127)/.test(location.hostname)?location.hash.slice(1):''; // 本機測試：#back #stuck #shrine #brawl
function reset(){uiKey='';Object.assign(G,{red:0,mode:'aim',ev:'',bill:{},hp:100,ko:0,shake:0,stop:0,wait:0,et:0,throws:0,strikes:0});Object.assign(P,{x:0,z:1.2,yaw:0,pitch:-.09});
 $('blk').style.opacity=$('flash').style.opacity=0;light(1);breakShrine(false);clearEvent();clearBoss();clearBalls();setScreen('');stepBrawl(0);resetNpc();for(const p of pops.splice(0))p.e.remove();BW.resetGame();BW.setPins();cam.position.set(0,1.55,1.2);cl.set(0,.9,-6);$('end').classList.add('hide');tip('往後拉看路線　再往上滑出去',99)}
let tipT=0,uiKey='';function tip(t,s=6){$('tip').textContent=t;$('tip').style.display=t?'':'none';tipT=s}
// 介面
function ui(){const b=G.mode==='brawl'&&!G.cine,k=[G.mode,G.throws,G.cine,G.boss].join();if(k!==uiKey){uiKey=k;if(G.mode==='event')tip('');if(G.mode==='aim'){const f=BW.score().frames;setScreen(`第 ${min(5,1+f.findIndex((x,i)=>!BW.frameDone(x,i===4))||5)} 格`)}$('fightUI').classList.toggle('hide',!b);$('hp').classList.toggle('hide',!b);$('score').innerHTML=G.mode==='aim'||G.mode==='roll'?BW.scoreHtml():'';$('bhp').classList.toggle('hide',!b||!G.boss);if(b)tip(G.boss?'把球滾過去打他　球瓶飛來要閃':'左邊走路　滑動轉頭　把人當球瓶撞',5);else if(G.cine)tip('');if(!b)$('t2').textContent=''}
 const a=BW.pull();if(!b)$('t3').textContent=G.mode==='aim'&&a.on?`力道 ${Math.round(a.p*100)}`:'';
 if(b){$('t3').textContent='';$('bhp').firstChild.style.width=bossHp()*100+'%';$('hp').firstChild.style.width=max(0,G.hp)+'%';$('t2').textContent=Math.ceil(max(0,G.time??0))}}
// 瞄準階段：按住＝擺臂，左右滑＝瞄準
let hold=null;const cv=$('cv');
cv.addEventListener('pointerdown',e=>{audio();if(G.mode==='aim'&&hold===null){hold=e.pointerId;cv.setPointerCapture(hold);BW.grab(e.clientX/innerHeight,e.clientY/innerHeight,e.timeStamp)}else if(G.mode==='brawl'&&look===null){look=e.pointerId;cv.setPointerCapture(look);px=e.clientX;py=e.clientY}});
let px=0,py=0,look=null;
cv.addEventListener('pointermove',e=>{if(e.pointerId===hold){for(const q of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])BW.drag(q.clientX/innerHeight,q.clientY/innerHeight,q.timeStamp)}else if(e.pointerId===look){P.yaw-=(e.clientX-px)*.006;P.pitch=clamp(P.pitch-(e.clientY-py)*.004,-.7,.5);px=e.clientX;py=e.clientY}});
const up=e=>{if(e.pointerId===hold){hold=null;const k=BW.drop(e.timeStamp);if(k==='roll')tip('');else if(k==='cancel'||k==='slow')tip('手指往上滑出去再放開',3)}if(e.pointerId===look)look=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
// 打架：搖桿、按鈕、鍵盤
let joy=null;const J=$('joy'),jm=e=>{const r=J.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/44,y=(e.clientY-r.top-r.height/2)/44;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}input.mx=x;input.my=-y;J.firstChild.style.transform=`translate(${x*38}px,${y*38}px)`};
J.addEventListener('pointerdown',e=>{joy=e.pointerId;J.setPointerCapture(joy);jm(e)});J.addEventListener('pointermove',e=>{if(e.pointerId===joy)jm(e)});
const ju=e=>{if(e.pointerId===joy){joy=null;input.mx=input.my=0;J.firstChild.style.transform=''}};J.addEventListener('pointerup',ju);J.addEventListener('pointercancel',ju);
$('bThrow').addEventListener('pointerdown',()=>input.throw=true);$('bDodge').addEventListener('pointerdown',()=>input.dodge=true);
const K={},keys=()=>{if(joy===null){input.mx=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0);input.my=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)}};
addEventListener('keydown',e=>{if(e.repeat)return;K[e.code]=1;keys();if(e.code==='Space'){e.preventDefault();audio();if(G.mode==='aim')BW.autoThrow();else if(G.mode==='brawl')input.throw=true}if(e.code.startsWith('Shift'))input.dodge=true});
addEventListener('keyup',e=>{K[e.code]=0;keys();});
addEventListener('blur',()=>{for(const k in K)K[k]=0;keys()});addEventListener('contextmenu',e=>e.preventDefault());
const mu=()=>$('mute').classList.toggle('off',!MU.on);$('mute').onclick=()=>{MU.on=!MU.on;try{localStorage.bb_music=MU.on?'1':'0'}catch{}audio();mu();$('mute').blur()};mu();
// 結算
const HEAD={blose:['維修師傅加班到一半 制伏鬧事男子','師傅表示，他六點就該下班了。'],btime:['球館機台故障 師傅與男子對峙到打烊','球瓶到現在還沒修好。'],clear:['男子球館決鬥 維修師傅滑進球道全倒','館方表示，那一球有算分。'],win:['男子把整間保齡球館當球瓶打','現場五人全倒，計分螢幕顯示 STRIKE。'],lose:['男子丟球失誤 遭客人聯手壓制','警方到場時，男子手指仍卡在球洞裡。'],time:['保齡球館大亂鬥 警方到場才停手','雙方都說是對方先丟的。']};
function finish(why){G.mode='end';hold=look=null;let h,p;if(why==='score'){const s=BW.score().total;h=`打完五格 ${s} 分`;p=s>=100?'櫃台阿姨多看了你一眼。':'什麼事都沒發生。這樣也好。'}else[h,p]=HEAD[G.boss?"b"+why:why]||HEAD[why]||HEAD.time;
 let sum=0;const rows=Object.entries(G.bill).map(([n,[c,v]])=>{sum+=c*v;return`<tr><td>${n} × ${c}</td><td>${(c*v).toLocaleString()}</td></tr>`}).join('');
 $('paper').innerHTML=`<span class="tag">${why==='score'?'本日成績':'地方新聞'}</span><h1>${h}</h1><p>${p}</p><table>${why==='score'?'':`<tr><td>撞倒人數</td><td>${G.ko}</td></tr>`}${rows}${sum?`<tr class="sum"><td>賠償</td><td>NT$ ${sum.toLocaleString()}</td></tr>`:''}</table><button id="again">再打一場</button>`;
 $('again').onclick=reset;$('end').classList.remove('hide')}
BW.hooks.onAccident=startEvent;BW.hooks.onFrame=(n,l)=>{big(l==='STRIKE'?'STRIKE!!':l,1.3);if(l==='STRIKE'||l==='SPARE')[523,659,784,1047].forEach((f,i)=>setTimeout(()=>snd(f,.3,.25,'triangle',f),i*80))};BW.hooks.onGameOver=()=>finish('score');BH.onEnd=finish;
// 迴圈
let last=0;function step(rdt){let dt=rdt;if(G.stop>0){G.stop-=rdt;dt=0}
 if(G.mode==='aim'||G.mode==='roll'){BW.stepBowl(dt);if(G.mode==='aim'||G.mode==='roll')BW.bowlCam(dt);for(const n of npcs)npcStep(n,dt)}else if(G.mode==='event')stepEvent(dt);else stepBrawl(dt);
 if(G.mode==='aim'){const d=(K.ArrowRight||K.KeyD?1:0)-(K.ArrowLeft||K.KeyA?1:0);if(d)BW.setAim(d*dt*.5)}
 BW.drawBowl(dt);updFx(dt);updPops(rdt);music();ui();if(tipT>0&&(tipT-=rdt)<=0)$('tip').style.display='none';
 $('red').style.opacity=G.red>0?G.red*1.4:0;
 const f=$('flash').style;if(+f.opacity>0)f.opacity=max(0,f.opacity-rdt*3)}
function render(){const s=G.shake;if(s>0){cam.position.x+=(random()-.5)*s;cam.position.y+=(random()-.5)*s;G.shake=max(0,s-.004)}ren.shadowMap.needsUpdate=true;ren.render(sc,cam)}
function loop(t){const dt=min(.05,(t-last)/1000||0);last=t;if(!window.__manual){step(dt);render()}requestAnimationFrame(loop)}
reset();if(force==='brawl')startBrawl();else if(force==='boss'){startBrawl();for(const n of npcs){n.hp=0;n.st='off';n.g.visible=false}startBoss()}else if(force)setTimeout(()=>startEvent(force),600);
window.__g={G,P,BW,npcs,input,step,render,cam,startEvent,startBrawl,startBoss,bossState,reset};requestAnimationFrame(loop);
