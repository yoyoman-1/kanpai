// 場景：阿財保齡球館（球道、球瓶遮板、計分螢幕、回球機、座位、櫃台、神明桌）
import {T,V,PI,sin,cos,max,random,pick,RX,ZF,ZB,LW,PZ,BR,sc,mat,mesh,box,cyl,sph,tex,sign,merge,solids} from './engine.js';
const SHRINE=V(-3.6,2.1,7.55),LANES=[-3.8,-1.9,0,1.9,3.8],GW=.24;
const LT=[],GLOW=new Set();let VBs=[],dead=null,sctx=null,stex=null,built=false;

// 平面貼圖牆：w 寬、h 高
function wall(w,h,m,x,y,z,ry){const o=mesh(new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.y=ry;o.castShadow=false;return o}
const glow=(c,k=.6)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:k,roughness:.5});

function shell(){
 const D=ZB-ZF,cz=(ZB+ZF)/2;
 // 助走區木地板（z 0～8）
 const wood=tex(512,512,c=>{for(let i=0;i<16;i++){c.fillStyle=pick(['#b98a55','#c2935c','#b0824e','#bb8d58']);c.fillRect(i*32,0,32,512);c.fillStyle='#8a633a';c.fillRect(i*32,0,1.5,512);for(let k=0;k<3;k++)c.fillRect(i*32,random()*512,32,1.5)}},5,4);
 const fl=mesh(new T.PlaneGeometry(RX*2,ZB),new T.MeshStandardMaterial({map:wood,roughness:.42}),0,0,ZB/2);fl.rotation.x=-PI/2;
 // 球道區底板（在溝底下面）
 const b=mesh(new T.PlaneGeometry(RX*2,-ZF),'#1b1a22',0,-.16,ZF/2);b.rotation.x=-PI/2;
 const wt=tex(256,256,c=>{c.fillStyle='#2c3a66';c.fillRect(0,0,256,256);c.fillStyle='#d8763a';c.fillRect(0,150,256,14);c.fillStyle='#e9c25a';c.fillRect(0,168,256,8);c.fillStyle='#1d2440';c.fillRect(0,190,256,66)},6,1),wm=new T.MeshStandardMaterial({map:wt,roughness:.75});
 wall(D,3.2,wm,-RX,1.6,cz,PI/2);wall(D,3.2,wm,RX,1.6,cz,-PI/2);wall(RX*2,3.2,wm,0,1.6,ZB,PI);
 wall(RX*2,3.4,mat('#0c0c12',1),0,1.5,ZF,0);
 const ce=mesh(new T.PlaneGeometry(RX*2,D),'#7d8496',0,3.2,cz);ce.rotation.x=PI/2;ce.castShadow=false}

// 翻面：合併後材質只畫正面，溝要從裡面看得到
function inside(g){const I=g.index.array;for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];const N=g.attributes.normal.array;for(let i=0;i<N.length;i++)N[i]*=-1}
function lane(x){
 const len=-ZF,zc=ZF/2,map=tex(256,1024,(c,w,h)=>{for(let i=0;i<12;i++){c.fillStyle=pick(['#e0b777','#d9ae6c','#e6c084','#dcb371']);c.fillRect(i*w/12,0,w/12+1,h);c.fillStyle='#b98d50';c.fillRect(i*w/12,0,1,h)}
  // 瞄準箭頭（離犯規線約 3.6 公尺）與圓點
  const Y=z=>h*(1+z/len);c.fillStyle='#7a2a16';for(let i=-3;i<=3;i++){const X=w/2+i*w*.13,y=Y(-3.9+Math.abs(i)*.22);c.beginPath();c.moveTo(X,y-22);c.lineTo(X-7,y+8);c.lineTo(X+7,y+8);c.fill();c.beginPath();c.ellipse(X,Y(-1.8),3.5,6,0,0,7);c.fill()}});
 const m=mesh(new T.BoxGeometry(LW*2,.1,len),new T.MeshStandardMaterial({color:'#8a6a3e',roughness:.4}),x,-.055,zc);m.castShadow=false;
 const top=mesh(new T.PlaneGeometry(LW*2,len),new T.MeshStandardMaterial({map,roughness:.18}),x,0,zc);top.rotation.x=-PI/2;top.castShadow=false;
 for(const s of [-1,1]){const g=mesh(new T.CylinderGeometry(GW/2,GW/2,len,10,1,true,PI/2,PI),new T.MeshStandardMaterial({color:'#3b3e4a',roughness:.5,side:T.DoubleSide}),x+s*(LW+GW/2),-.005,zc);inside(g.geometry.rotateX(-PI/2));g.castShadow=false}
 // 犯規線
 box(LW*2+GW*2,.004,.035,'#1a1a1a',x,.003,0).castShadow=false}

function furniture(){
 // 回球機：球道之間，靠近犯規線
 const cols=['#1f49b5','#d3261f','#177a43','#5b2a86','#ee6a1c','#e23a8a'];
 for(const x of [.95,-2.85]){box(.36,.42,1.15,'#2a2d38',x,.21,.95);box(.42,.06,1.22,glow('#e0632a',.25),x,.44,.95);for(let i=0;i<4;i++)sph(BR,mat(cols[(i+(x>0?0:3))%6],.15),x,.47+BR*.85,.55+i*.25);solids.push({x,z:.95,w:.21,d:.61,h:.62})}
 // 座位與桌子（中間 |x|<1.2 淨空給人排隊）
 for(const x of [-3.3,3.3]){cyl(.42,.42,.04,'#e9e2d0',x,.72,5.2,sc,24);cyl(.04,.04,.7,'#777',x,.36,5.2);cyl(.24,.26,.03,'#555',x,.015,5.2);solids.push({x,z:5.2,w:.36,d:.36,h:.74});
  for(const s of [-1,1]){const cx=x+s*.95,c=s*(x>0?1:-1)>0?'#e0632a':'#2f8f86';box(.5,.07,1.3,c,cx,.44,5.2);box(.07,.5,1.3,c,cx+s*.25,.72,5.2);for(const z of [-.5,.5])cyl(.025,.025,.42,'#888',cx,.21,5.2+z,sc,8);solids.push({x:cx+s*.02,z:5.2,w:.28,d:.65,h:.48})}}
 // 生日蛋糕（右桌）與飲料
 cyl(.15,.15,.1,'#fbeef2',3.3,.79,5.2,sc,24);cyl(.152,.152,.025,'#f28bb0',3.3,.835,5.2,sc,24);for(let i=0;i<5;i++){const a=i*1.257;cyl(.006,.006,.07,'#7ad0f0',3.3+cos(a)*.09,.875,5.2+sin(a)*.09,sc,6);sph(.009,new T.MeshBasicMaterial({color:'#ffcf5a'}),3.3+cos(a)*.09,.92,5.2+sin(a)*.09)}
 for(const [x,z,c] of [[-3.45,5.1,'#c8281e'],[-3.15,5.3,'#e8a020'],[3.05,5.4,'#c8281e']])cyl(.035,.028,.12,c,x,.8,z,sc,12);
 // 櫃台（右後）與背後鞋櫃
 box(3,1.05,.6,'#5b3a26',3.3,.525,6.7);box(3.1,.06,.72,'#d9c08c',3.3,1.08,6.7);solids.push({x:3.3,z:6.7,w:1.55,d:.36,h:1.11});
 box(.34,.26,.22,'#2a2d38',2.5,1.24,6.75);
 box(2.8,1.5,.3,'#8a5f3a',3.4,1.45,7.84);for(let i=0;i<8;i++)for(let k=0;k<4;k++){const x=2.17+i*.35,y=.9+k*.36;box(.3,.3,.02,'#2a1a10',x,y+.02,7.685);for(const s of [-1,1])box(.09,.07,.1,(i+k)%2?'#b3221a':'#1f5fa8',x+s*.06,y-.08,7.66)}
 // 神明桌：靠後牆的高架，兩盞紅燈
 box(1.15,.06,.42,'#7a1d12',-3.35,1.86,7.78);box(1,.62,.24,'#8d1f16',-3.35,2.2,7.86);box(.62,.44,.02,glow('#e8b13a',.35),-3.35,2.2,7.73);cyl(.05,.04,.07,'#d8b04a',-3.35,1.93,7.66,sc,12);for(const s of [-1,0,1]){cyl(.003,.003,.12,'#b5472a',-3.35+s*.015,2.0,7.66,sc,5)}
 for(const x of [SHRINE.x,-3.1]){cyl(.022,.034,.17,'#c99a3a',x,1.96,SHRINE.z+.05,sc,10);sph(.05,new T.MeshBasicMaterial({color:'#ff4a2a'}),x,SHRINE.y,SHRINE.z+.05)}
 // 球架（左牆）
 box(.36,.05,1.7,'#444a58',-5.15,.5,2.2);box(.36,.05,1.7,'#444a58',-5.15,.95,2.2);for(const y of [.5,.95])for(let i=0;i<6;i++)sph(BR,mat(cols[(i*2+(y>.6?1:0))%6],.15),-5.15,y+.03+BR,1.5+i*.28);solids.push({x:-5.18,z:2.2,w:.22,d:.88,h:1.2})}

function screens(){
 // 吊掛螢幕：自己的可更新，其他放假分數
 for(const x of [-1.9,0,1.9]){box(1.34,.62,.06,'#15161c',x,2.72,-2.2);for(const s of [-1,1])cyl(.012,.012,.2,'#555',x+s*.5,3.12,-2.2,sc,6);if(x)sign(x<0?'阿伯 289\n第 10 局':'小陳 47\n第 6 局',1.24,.52,'#101a3a','#8fd4ff',x,2.72,-2.165,0,.7)}
 const c=document.createElement('canvas');c.width=512;c.height=216;sctx=c.getContext('2d');stex=new T.CanvasTexture(c);stex.colorSpace=T.SRGBColorSpace;
 const m=mesh(new T.PlaneGeometry(1.24,.52),new T.MeshStandardMaterial({map:stex,emissive:'#fff',emissiveMap:stex,emissiveIntensity:.8}),0,2.72,-2.165);m.castShadow=false;setScreen('歡迎光臨')}
// 更新自己球道的螢幕，可用 \n 換行
function setScreen(txt){if(!sctx)return;const L=String(txt).split('\n');sctx.fillStyle='#0d1a3c';sctx.fillRect(0,0,512,216);sctx.strokeStyle='#ffe08a';sctx.lineWidth=8;sctx.strokeRect(8,8,496,200);sctx.fillStyle='#ffe08a';sctx.textAlign='center';sctx.textBaseline='middle';
 const font=s=>`900 ${s}px "Microsoft JhengHei","Noto Sans TC",sans-serif`;let s=Math.min(110,160/L.length);sctx.font=font(s);const w=max(...L.map(l=>sctx.measureText(l).width));if(w>450)s*=450/w;sctx.font=font(s);L.forEach((l,i)=>sctx.fillText(l,256,108+(i-(L.length-1)/2)*s*1.2));stex.needsUpdate=true}

function maskUnit(){
 // 球瓶上方遮板與招牌；球瓶區兩側隔板
 const t=tex(1024,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1a1246');g.addColorStop(1,'#7a2466');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<60;i++){c.fillStyle=pick(['#fff','#ffe08a','#8fd4ff']);c.fillRect(random()*w,random()*h*.8,3,3)}for(let i=0;i<9;i++){c.fillStyle=pick(['#e0632a','#2f8f86','#e8b13a']);c.beginPath();c.arc(i*128,h+10,62,PI,0);c.fill()}});
 const m=mesh(new T.PlaneGeometry(RX*2,2.3),new T.MeshStandardMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.35}),0,2.05,PZ+.45);m.castShadow=false;
 sign('阿財保齡球館',4.6,.95,'#160b2c','#ff6a3c',0,2.2,PZ+.47,0,.9);
 for(const x of [-4.75,-2.85,-.95,.95,2.85,4.75])box(.3,.9,1.7,'#2a2d38',x,.45,-12.6);
 for(const x of [-4.85,4.85])box(1.1,.06,-ZF,'#23283a',x,0,ZF/2);for(const x of [-2.85,-.95,.95,2.85])box(.34,.05,-ZF,'#23283a',x,0,ZF/2)}

function lights(){
 sc.add(new T.HemisphereLight('#e9ecff','#6a5540',1.7));
 const s=new T.SpotLight('#fff0d0',22,9,1.1,.5,1.5);s.position.set(0,3.1,2.4);s.target.position.set(0,0,2.2);s.castShadow=true;s.shadow.mapSize.set(1024,1024);s.shadow.bias=-.001;sc.add(s,s.target);
 // 球瓶燈（投影，讓倒瓶有影子）
 const p=new T.SpotLight('#fff6e6',26,6,.95,.6,1.4);p.position.set(0,2.6,PZ+1.7);p.target.position.set(0,0,PZ-.4);sc.add(p,p.target);p.userData.red=.5;
 for(const [x,z,r] of [[-3,1.5,0],[3,1.5,0],[-3,6,.6],[3,6,.6],[0,-4.5,0],[0,-9,0]]){const l=new T.PointLight('#fff1dc',12,9,1.5);l.position.set(x,2.85,z);l.userData.red=r;sc.add(l);const b=box(1.3,.05,.12,new T.MeshBasicMaterial({color:'#fff6e0'}),x,3.15,z);b.castShadow=false}}

// 亮度 k（1＝正常）；red：停電時只剩後方兩盞與球瓶燈變成神明燈的紅光
function light(k,red=0){for(const [l,v,c] of LT){const r=red&&l.userData.red;l.intensity=r?v*red*l.userData.red/.6:v*k;l.color.set(r?'#ff2a14':c)}for(const m of VBs)m.color.setScalar(max(.04,k));for(const m of GLOW)m.emissiveIntensity=m.userData.e*k}
// 神明燈：true 打破（熄滅），false 復原
function breakShrine(on=true){if(dead)dead.visible=on}

function buildScene(){if(built)return;built=true;
 // merge 會併掉 sc 底下所有現成 mesh，所以場景先放進自己的群組，不動到客人和特效
 const had=new Set(sc.children);shell();LANES.forEach(lane);maskUnit();furniture();screens();lights();
 const g=new T.Group();for(const o of [...sc.children])if(!had.has(o)&&o.isMesh)g.add(o);sc.add(g);
 const ms=merge(g);VBs=ms.filter(m=>m.material.isMeshBasicMaterial).map(m=>m.material);
 g.traverse(o=>{const m=o.material;if(m?.emissiveMap||m?.emissive?.getHex())GLOW.add(m)});for(const m of GLOW)m.userData.e=m.emissiveIntensity;
 sc.traverse(o=>{if(o.isLight)LT.push([o,o.intensity,'#'+o.color.getHexString()])});
 dead=sph(.052,'#1a1210',SHRINE.x,SHRINE.y,SHRINE.z+.05);dead.visible=false;return g}
export{buildScene,light,SHRINE,setScreen,breakShrine,LANES,GW};
