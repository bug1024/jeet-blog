import { createContinuation,extendedShots,SONG_END,FILM_END } from './continuation.js';
import { drawCaption } from './captions.js';
import { C } from './design.js';
import { clamp,lerp,range,E,mix,rng } from './core.js';
import { makeTextures,paperBase,piece,scissor,torn,rectPts,circlePts,road,spline,ink,finish } from './paper.js';
export const FROM=0,TO=FILM_END,FPS=24;
const verseShots=[
 {from:10.49,to:20.44,name:'wind-and-roll',action:'风进入白线，脚步掠过，猫连续翻身'},
 {from:20.44,to:30.38,name:'line-and-cat',action:'白线成环，学生停下，猫抬头眯眼'},
 {from:30.38,to:35.01,name:'steps-and-days',action:'脚步接续日历，清晨走向傍晚'},
 {from:35.01,to:39.96,name:'reflection-and-departure',action:'图书馆倒影中的相聚与离开'},
 {from:39.96,to:49.55,name:'shadow-and-return',action:'树影成为季节指针，白线带回墙角'}
];
export const shots=[...verseShots,...extendedShots].sort((a,b)=>a.from-b.from);
let c,atlas,continuation,cells=[],checkedArms=[],checkedLegs=[],footContacts=[];
const MAX=1920,HEIGHT=1080,BASE=788;
const S=(t,a,b)=>E.settle(range(t,a,b));
function bez(d,col,w=2){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke(new Path2D(d))}
function fill(d,col,edge=false){let p=new Path2D(d);c.fillStyle=col;c.fill(p);if(edge){c.strokeStyle='#6e756b';c.lineWidth=1.4;c.stroke(p)}}
function disk(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
function paint(pts,col,seed=1,shadow=false){piece(c,scissor(pts,seed,1.4,30),col,{shadow,tex:.48})}
function brush(points,col,width){c.save();c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();c.restore()}
function type(text,x,y,size=34,col=C.ink,align='left'){c.font=`${size}px Film,"Songti SC",serif`;c.textAlign=align;c.fillStyle=col;c.fillText(text,x,y)}
export async function prepare(ctx,version){c=ctx;makeTextures();cells=[];continuation=createContinuation(c,{paint,brush,bez,fill,disk,shoe,cat,wall,treeShadow,groundLine,reach,library,checkLeg:a=>checkedLegs.push(a)});await continuation.prepare(version);atlas=new Image();atlas.src='art/cycle-cat.png?v='+version;await atlas.decode();const cv=document.createElement('canvas');cv.width=atlas.width;cv.height=atlas.height;const g=cv.getContext('2d');g.drawImage(atlas,0,0);const data=g.getImageData(0,0,cv.width,cv.height).data;const cw=atlas.width/4,ch=atlas.height/3;
for(let i=0;i<12;i++){let sx=Math.round((i%4)*cw),sy=Math.round(Math.floor(i/4)*ch),ex=Math.round((i%4+1)*cw),ey=Math.round((Math.floor(i/4)+1)*ch),x0=ex,y0=ey,x1=sx,y1=sy;for(let y=sy;y<ey;y++)for(let x=sx;x<ex;x++){if(data[(y*cv.width+x)*4+3]>100){x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1)}}const angle=i<=7?-(1-i/7)*Math.PI*.5:0;let contact=-Infinity;const mx=(x0+x1)/2,my=(y0+y1)/2;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(data[(y*cv.width+x)*4+3]>100)contact=Math.max(contact,(x-mx)*Math.sin(angle)+(y-my)*Math.cos(angle))}cells.push({x0,y0,w:x1-x0+1,h:y1-y0+1,scale:300/(cw*.91),contact})}
}
function cat(x,y,T,{frame=7,scale=.64,breath=true}={}){const f=clamp(Math.floor(frame),0,11),box=cells[f],s=box.scale*scale,w=box.w*s,h=box.h*s;const angle=f<=7?-(1-f/7)*Math.PI*.5:0;const maxY=box.contact*s;disk(x,y+8,Math.max(w,h)*.39,12*scale,'#314f5b20');c.save();c.translate(x,y-maxY);c.rotate(angle);if(breath)c.scale(1,1+Math.sin(T*1.65)*.008);c.drawImage(atlas,box.x0,box.y0,box.w,box.h,-w/2,-h/2,w,h);c.restore();}
function groundLine(T,{p=1,lift=0,ring=0}={}){const pts=[];for(let i=0;i<=100;i++){const f=i/100;const a=lerp(-Math.PI*.92,Math.PI*.65,f);let x=1040+Math.cos(a)*680,y=720+Math.sin(a)*145;const flat=[-80+f*2020,870-115*Math.sin(f*Math.PI)];pts.push([lerp(flat[0],x,ring),lerp(flat[1],y,ring)-Math.sin(f*Math.PI)*lift])}road(c,pts,p,7,C.paperLight,{shadow:false});return pts;}
function wall(T,{sun=.2,sector=0,leaves=true}={}){paperBase(c,mix(C.paper,'#e4d3b7',sun*.6));paint([[1270,-30],[1950,-30],[1950,815],[1310,732]],mix('#ded3b9','#d8bea0',sun*.35),84);bez('M 1270 -20 Q 1290 360 1310 732 L 1920 815','#b6b39b',2);paint([[-40,758],[1310,732],[1960,817],[1960,1120],[-40,1120]],mix(C.blue,C.blueDeep,sun*.14),85);
const x=160+Math.sin(T*.11)*40;ink(c,[[x,0],[700,0],[1400,740],[1120,737]],'#f0cf8c',.22);if(leaves)treeShadow(T,sector);for(let i=0;i<11;i++){const xx=1320+i*47;brush([[xx,737+(xx-1310)*.13],[xx+10,739+(xx-1310)*.13]],'#bab097',.8)}
}
function treeShadow(T,sector=0,{angle=0,alpha=.20,center=[640,120]}={}){c.save();c.translate(...center);c.rotate(angle+Math.sin(T*.19)*.018);c.globalAlpha*=alpha;const col=sector===2?'#9c8057':sector===3?'#829392':'#6c8374';for(let b=0;b<3;b++){const x=b*185;bez(`M ${x-210} -200 Q ${x-80} 180 ${x+190} 430`,col,5);for(let j=0;j<7;j++){const u=j/7,xx=x-120+u*280,yy=-15+u*390;const rot=.5+Math.sin(j+b)*.55+Math.sin(T*.8+j)*.06;c.save();c.translate(xx,yy);c.rotate(rot);if(sector!==3){paint([[-38,1],[-11,-17],[34,0],[8,16]],col,71+j+b*11);paint([[22,26],[47,7],[90,25],[51,40]],col,21+j+b*8)}else bez('M -10 5 L 29 -29 M 21 24 L 57 2',col,2);c.restore()}}c.restore()}
function shoe(x,y,rot,s,color=C.paperLight){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);fill('M -26 -19 Q -2 -25 10 -15 L 45 2 Q 62 6 64 17 Q 16 24 -30 17 L -32 -3 Z',color,true);bez('M -28 13 Q 10 18 60 13','#747d74',2.8);for(let i=0;i<3;i++)brush([[-1+i*9,-12],[-9+i*9,-2]],'#9da59a',1.6);c.restore()}
function footAt(distance,off,{stride=300,stance=.44}={}){const ph=distance/stride+off,k=Math.floor(ph),p=ph-k;const plant=j=>(j+.22-off)*stride;let x,y,rot,contact;if(p<stance){x=plant(k);y=0;rot=-.08*(1-S(p,0,.08))+.20*S(p,.34,stance);contact=true}else{const u=(p-stance)/(1-stance);x=lerp(plant(k),plant(k+1),E.settle(u));y=-Math.sin(u*Math.PI)*115;rot=-Math.sin(u*Math.PI)*.35;contact=false}return {x,y,rot,contact,phase:p}}
function runningFeet(T){const dt=T-15.49,d=dt*440-380;for(let side=1;side>=0;side--){const f=footAt(d,side*.5);const pivot=f.contact?[(64-(64*Math.cos(f.rot)-17*Math.sin(f.rot)))*.85,(17-(64*Math.sin(f.rot)+17*Math.cos(f.rot)))*.85]:[0,0];const ankle=[f.x+pivot[0],BASE+30+f.y+pivot[1]],hip=[d,BASE-360-Math.sin(d/300*Math.PI*2)**2*18];const knee=reach(hip,ankle,225,225,-1);brush([hip,knee,ankle],side?'#819392':C.blueDeep,52);brush([hip,knee,ankle],side?'#91a09b':'#486773',42);shoe(ankle[0],ankle[1],f.rot,.85);if(f.contact)footContacts.push({t:T,foot:side,x:f.x,y:BASE+30})}
const by=BASE-360-Math.sin(d/300*Math.PI*2)**2*18,shoulder=[d+43,by-180],head=[d+60,by-253];brush([[head[0]-3,head[1]+27],[shoulder[0],shoulder[1]+9]],'#c6ab8a',24);paint([[d-49,by+7],[d+44,by+4],[shoulder[0]+45,shoulder[1]-10],[shoulder[0]-48,shoulder[1]-15]],C.brickLight,201);for(let side=1;side>=0;side--){const swing=Math.sin(d/300*Math.PI*2+side*Math.PI);const elbow=[shoulder[0]+swing*80,shoulder[1]+87],hand=[elbow[0]+54,elbow[1]-60];brush([shoulder,elbow,hand],side?'#bba083':'#c9ac8c',29);brush([shoulder,[lerp(shoulder[0],elbow[0],.68),lerp(shoulder[1],elbow[1],.68)]],side?mix(C.brickLight,C.ink,.12):C.brickLight,40);disk(...hand,13,11,'#c9ac8c')}disk(...head,34,43,'#c6ab8a');fill(`M ${head[0]-34} ${head[1]-2} Q ${head[0]-38} ${head[1]-54} ${head[0]+4} ${head[1]-48} Q ${head[0]+37} ${head[1]-48} ${head[0]+34} ${head[1]-10} L ${head[0]-3} ${head[1]-22}Z`,C.ink);}

function reach(a,b,l1,l2,bend=1){let dx=b[0]-a[0],dy=b[1]-a[1],dist=Math.hypot(dx,dy);const d=clamp(dist,Math.abs(l1-l2)+.01,l1+l2-.01),ang=Math.atan2(dy,dx),v=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));return [a[0]+Math.cos(ang+bend*v)*l1,a[1]+Math.sin(ang+bend*v)*l1]}
function student(T,{x=1100,base=BASE,color=C.green}={}){
 c.save();c.translate(x,base);const hip=[-12,-132],shoulder=[40,-250],head=[55,-308];
 // Three-quarter kneel: both knees belong to the same facing direction; rear knee rests on the ground.
 brush([hip,[-92,-25],[-65,-5]],'#6b7e81',36);shoe(-65,-5,-.04,.65,'#d9d3bd');
 brush([hip,[108,-142],[95,-4]],C.blueDeep,38);shoe(95,-4,0,.7);
 brush([[head[0]-3,head[1]+25],[shoulder[0],shoulder[1]+9]],'#c6ac8b',21);
 fill('M -53 -130 Q -58 -165 3 -260 L 75 -248 Q 72 -198 28 -121Z',color);
 bez('M -31 -145 Q -16 -195 8 -230',mix(color,C.ink,.2),2);
 disk(...head,29,36,'#c9ad8e');fill('M 26 -306 Q 15 -356 57 -349 Q 91 -347 88 -314 Q 65 -329 51 -316 L 45 -297Z',C.ink);disk(82,-303,5,5,'#c9ad8e');
 const r=S(T,25.2,26.15)*(1-S(T,27.2,28));const hand=[lerp(107,169,r),lerp(-148,-110,r)+Math.sin(T*2)*r*1.5];const el=reach(shoulder,hand,100,95,-1);
 checkedArms.push({t:T,reach:Math.hypot(hand[0]-shoulder[0],hand[1]-shoulder[1]),max:195});brush([shoulder,el,hand],'#cbb193',18);brush([shoulder,[lerp(shoulder[0],el[0],.77),lerp(shoulder[1],el[1],.77)]],color,29);disk(...hand,11,8,'#cbb193');
 brush([[10,-244],[-30,-183],[-42,-123]],mix(color,C.ink,.13),25);fill('M -43 -190 L 3 -180 L -1 -116 L -48 -124Z','#af9b78');bez('M -32 -190 L -19 -222',C.green,5);c.restore();
}
function firstWorld(T){const settle=S(T,17.8,18.78);wall(T,{sun:.1});groundLine(T,{p:1,ring:0});const frame=T<17.8?0:Math.min(7,Math.floor(settle*8));cat(1370,BASE,T,{frame});if(T>15.49&&T<17.8)runningFeet(T);const wind=spline([[190,600],[580,570],[870,610],[1100,560],[1280,610]],16);const q=range(T,10.49,13)*1.8;road(c,wind,clamp(q),3,C.paperLight,{shadow:false,alpha:1-clamp((q-.75)/.5)});}
function secondWorld(T){const wrap=S(T,20.44,22.89),un=S(T,28.9,30.38);wall(T,{sun:.15});const pts=groundLine(T,{ring:wrap*(1-un),lift:Math.sin(wrap*Math.PI)*70});if(un>0){const p=pts[88];brush([[p[0],p[1]],[lerp(p[0],180,un),lerp(p[1],700,un)],[lerp(p[0],1760,un),lerp(p[1],700,un)]],C.paperLight,7)}cat(1370,BASE,T,{frame:T<25.06?7:Math.min(11,8+Math.floor(S(T,25.06,26.0)*3))});if(T>=24.7){const enter=S(T,24.7,25.5);c.save();c.globalAlpha=enter;student(T,{x:1100});c.restore()}
// The returning end of the white curve becomes the next shot's horizontal time rail.
}
function calendar(T){paperBase(c);const u=S(T,30.38,35.01);paint([[-20,700],[1940,700],[1940,1100],[-20,1100]],mix(C.blue,C.blueDeep,u*.3),90);brush([[150,700],[1780,700]],C.paperLight,7);const cycle=range(T,30.38,35.01)*4.8;
for(let i=0;i<5;i++){let p=clamp(cycle-i),x=330+i*300;if(p<=0)continue;const flip=E.page(range(p,.18,1));c.save();c.globalAlpha=1-flip;shoe(x,696,-.08*(1-p),.48);c.restore();c.save();c.translate(x,700);const h=236*flip,yy=lerp(0,-280,flip);paint([[-98,yy], [98,yy],[98,yy+h],[-98,yy+h]],C.paperLight,130+i,true);if(flip>.3){brush([[-97,yy+42],[98,yy+42]],C.brick,8);for(let k=0;k<7;k++)disk(-70+k*23,yy+18,3,3,C.kraftDark);type(['一','二','三','四','五'][i],0,yy+145,55,C.blueDeep,'center')}c.restore()}
// The sun travels along the same white rail, giving morning-to-evening a shared direction.
const a=lerp(Math.PI,0,u);disk(960+Math.cos(a)*780,610-Math.sin(a)*370,55,55,mix(C.orange,C.brick,u));if(u>.6){c.save();c.globalAlpha=S(u,.6,.95);treeShadow(T,2,{center:[1550,110],angle:-.4});c.restore()}}
function daysToGlass(T){const u=S(T,34.0,35.5);paperBase(c);const water=range(u,.15,.85);ink(c,[[-20,lerp(700,574,water)],[1940,lerp(700,574,water)],[1940,1100],[-20,1100]],mix(C.blue,'#bdccbf',water),1);for(let i=0;i<5;i++){const x=lerp(330+i*300,1300,u),y=lerp(420,i<4?430+.72*(-421+i*78):440,u),w=lerp(196,i<4?706:180,u),h=lerp(236,i<4?34.56:140,u);paint(rectPts(x-w/2,y-h/2,w,h),mix(C.paperLight,mix(C.blue,C.paperLight,.18),u),130+i);if(u<.75){c.save();c.globalAlpha=1-u/.75;brush([[x-w/2,y-h/2+42],[x+w/2,y-h/2+42]],C.brick,8*(1-u));c.restore()}}if(u>.68){c.save();c.globalAlpha=S(u,.68,1);library(1300,430,.72,T);c.restore()}}
function library(x,y,s,T){c.save();c.translate(x,y);c.scale(s,s);
 // CPU library: four-storey suspended stone block, two glass wings separated by a stone spine,
 // small central windows, pale cantilever fascia, low podium and tall glazed entrance.
 paint([[-520,-485],[520,-485],[520,-110],[-520,-110]],'#97988d',210);
 paint([[-520,-485],[520,-485],[520,-461],[-520,-461]],'#d5d1bd',211);
 for(let row=0;row<4;row++){const yy=-445+row*78;for(let side of [-1,1]){const xx=side<0?-490:145;paint(rectPts(xx,yy,345,48),mix(C.blue,C.paperLight,.18),215+row);for(let k=1;k<8;k++)brush([[xx+k*43,yy],[xx+k*43,yy+48]],'#bac6bc',2.3);brush([[xx,yy+24],[xx+345,yy+24]],'#acb9ae',1.6)}if(row<3){paint(rectPts(-70,yy+2,140,43),'#b9c7be',230+row);brush([[0,yy+2],[0,yy+45]],'#d5d6c7',4);brush([[-70,yy+23],[70,yy+23]],'#d5d6c7',4)}}
 type('图 书 馆',0,-157,29,C.brick,'center');paint([[-531,-116],[531,-116],[531,-88],[-531,-88]],C.paperLight,240);
 paint([[-785,-86],[-126,-86],[-126,110],[-785,110]],'#c4c2af',241);for(let i=0;i<8;i++)paint(rectPts(-758+i*78,-60,54,130),'#9eb0ad',242+i);
 paint([[-126,-88],[126,-88],[126,106],[-126,106]],C.blueDeep,251);for(let i=0;i<5;i++)brush([[-108+i*54,-82],[-108+i*54,103]],'#b4c6bc',3);
 for(let row=0;row<7;row++){const xx=142+row*12,yy=108+row*14;paint([[-xx,yy],[xx,yy],[xx+12,yy+12],[-xx-12,yy+12]],row%2?C.kraft:C.paperDark,260+row)}
 bez('M -149 100 L -228 210 M 149 100 L 228 210',C.paperLight,7);c.restore();}
function pairReflection(T,u){paperBase(c);paint([[-20,574],[1940,574],[1940,900],[-20,900]],'#bdccbf',360);library(1300,430,.72,T);c.save();c.beginPath();c.rect(110,574,1700,326);c.clip();c.globalAlpha=.26;c.translate(0,1148);c.scale(1,-1);library(1300,430,.72,T);c.restore();for(let i=0;i<8;i++)bez(`M 120 ${590+i*37} Q ${960+Math.sin(T*.8+i)*22} ${580+i*37} 1820 ${592+i*37}`,'#e9e8d288',3);
paint([[-30,720],[480,664],[1040,654],[1960,752],[1960,938],[-30,938]],'#d1d0b6',370);for(let i=0;i<12;i++){const x=140+i*144;brush([[x,820+Math.sin(i)*30],[x+5,807+Math.sin(i)*30],[x+10,819+Math.sin(i)*30]],'#a6b09a',1.2)}const leave=S(T,38.4,39.96);backFigure(810-leave*1090,750,1,T,C.green,{rise:S(T,37.48,38.4),walk:leave>0?leave*1090:0});backFigure(1045,750,.94,T,C.brickLight);
// Ripples grow out of the reflected footsteps and acquire the same curvature as the lane.
for(let i=0;i<3;i++){const p=range(T,37.48+i*.45,39.96);if(p>0){c.save();c.globalAlpha=1-p;bez(`M ${780-p*360} 803 Q 980 ${740-p*125} ${1180+p*360} 803`,C.paperLight,3);c.restore()}}
for(let k=0;k<3;k++){c.save();c.globalAlpha=.24;c.translate(150+k*70,-20);c.rotate(-.1+k*.12);bez('M 0 0 Q 180 200 40 520',C.green,5);for(let i=0;i<8;i++){disk(60+i*10,130+i*42,6,24,C.green)}c.restore()}}
function walkingSide(x,y,s,T,col,distance){
 c.save();c.translate(x,y);c.scale(s,s);const f=-1,hip=[0,-246-Math.cos(distance/245*Math.PI*4)*4];
 const legs=[];for(let side=1;side>=0;side--){const a=footAt(distance,side*.5,{stride:245,stance:.64});const foot=[f*(a.x-distance),-10+a.y*.32];const knee=reach(hip,foot,145,145,-f);legs.push({side,foot,knee});brush([hip,knee,foot],side?mix(C.blueDeep,C.paper,.18):C.blueDeep,30);c.save();c.translate(...foot);c.scale(f,1);shoe(0,0,-a.rot,.55);c.restore()}
 const shoulder=[f*14,hip[1]-151],head=[f*25,hip[1]-211];
 brush([[head[0],head[1]+25],[shoulder[0],shoulder[1]+8]],'#c4aa8a',20);
 fill(`M ${hip[0]-39} ${hip[1]+8} Q -48 ${shoulder[1]+52} ${shoulder[0]-45} ${shoulder[1]-9} Q ${shoulder[0]} ${shoulder[1]-21} ${shoulder[0]+43} ${shoulder[1]-6} L ${hip[0]+38} ${hip[1]+7}Z`,col);
 fill(`M 14 ${shoulder[1]+13} Q 65 ${shoulder[1]+8} 64 ${shoulder[1]+46} L 62 ${shoulder[1]+132} L 13 ${shoulder[1]+130}Z`,'#ac9c7d');bez(`M 23 ${shoulder[1]+11} L 23 ${shoulder[1]+124}`,'#898d74',4);
 disk(...head,27,35,'#c6ab8b');fill(`M ${head[0]+27} ${head[1]+2} Q ${head[0]+35} ${head[1]-43} ${head[0]-3} ${head[1]-42} Q ${head[0]-29} ${head[1]-37} ${head[0]-27} ${head[1]-8} L ${head[0]+1} ${head[1]-17} L ${head[0]+4} ${head[1]+5}Z`,C.ink);fill(`M ${head[0]-24} ${head[1]-3} L ${head[0]-34} ${head[1]+6} L ${head[0]-24} ${head[1]+10}Z`,'#c6ab8b');
 const a=Math.sin(distance/245*Math.PI*2)*.29;const elbow=[shoulder[0]+f*Math.sin(a)*90,shoulder[1]+Math.cos(a)*90],wrist=[elbow[0]+f*Math.sin(a+.22)*79,elbow[1]+Math.cos(a+.22)*79];brush([shoulder,elbow,wrist],col,24);disk(...wrist,10,12,'#c6ab8b');c.restore();
}
function backFigure(x,y,s,T,col,{rise=0,walk=0}={}){
 if(walk>0){walkingSide(x,y,s,T,col,walk);return}
 c.save();c.translate(x,y);c.scale(s,s);const turn=S(T,38.05,38.4)*rise,hipY=lerp(-105,-246,rise),shoulderY=lerp(-245,-397,rise),headY=lerp(-305,-457,rise),headX=-25*turn;
 // Foreshortened seated thighs become parallel standing legs, then the figure turns before leaving.
 for(let side=1;side>=0;side--){const sign=side?-1:1,foot=[sign*34,-4],knee=[sign*34,lerp(-68,-125,rise)],hip=[sign*15,hipY];brush([hip,knee,foot],side?mix(C.blueDeep,C.paper,.18):C.blueDeep,29);shoe(foot[0],foot[1],0,.51)}
 brush([[headX,headY+25],[-14*turn,shoulderY+8]],'#c3a98a',20);
 fill(`M -42 ${shoulderY-6} Q 0 ${shoulderY-17} 43 ${shoulderY-4} L 44 ${hipY+8} Q 0 ${hipY+18} -44 ${hipY+7}Z`,col);
 disk(headX,headY,28,36,C.ink);disk(headX,headY+31,13,6,'#c3a98a');brush([[-36,shoulderY+14],[-49,shoulderY+82],[-43,hipY+2]],mix(col,C.ink,.12),23);brush([[36,shoulderY+14],[49,shoulderY+82],[43,hipY+2]],col,22);
 if(rise>.15){fill(`M -27 ${shoulderY+13} Q 0 ${shoulderY+3} 29 ${shoulderY+13} L 32 ${shoulderY+127} L -31 ${shoulderY+127}Z`,'#ac9c7d');bez(`M -20 ${shoulderY+18} L -21 ${shoulderY+116}`,'#898d74',4)}c.restore();
}
function seasons(T){const a=S(T,39.96,41.8),rotate=S(T,42.35,47.42);wall(T,{sun:rotate*.65,leaves:false});groundLine(T,{ring:0});cat(1370,BASE,T,{frame:7});const center=[940,340];const sector=Math.min(3,Math.floor(rotate*3.99));treeShadow(T,sector,{center,angle:rotate*Math.PI*1.6,alpha:.24});
// A shadow branch becomes a radial pointer; season leaves appear on the same orbit.
const reveal=S(T,42.35,43.2)*(1-S(T,47.42,49.55));if(reveal>0){c.save();c.globalAlpha=reveal;const angle=-Math.PI/2+rotate*Math.PI*2;brush([center,[center[0]+Math.cos(angle)*250,center[1]+Math.sin(angle)*250]],'#899a83',4);for(let i=0;i<4;i++){const ang=-Math.PI/2+i*Math.PI/2;const x=center[0]+Math.cos(ang)*260,y=center[1]+Math.sin(ang)*260;c.save();c.translate(x,y);c.rotate(ang);if(i===3){bez('M -20 0 L 20 0 M 0 -20 L 0 20 M -14 -14 L 14 14 M -14 14 L 14 -14','#90a7a7',2)}else{paint([[-21,0],[-6,-14],[24,0],[2,16]],[C.greenLight,C.green,C.orange][i],430+i)}c.restore()}c.restore()}
// Familiar and new footsteps share a route, with different shoe colours and spacing.
if(T>=44.91){const p=S(T,44.91,49.55),xx=lerp(100,1150,p);for(let i=0;i<3;i++){const k=S(T,44.91+i*.65,45.5+i*.65);if(k>0){shoe(180+i*270,BASE+53,-.08,.50,i===2?C.kraft:C.paperLight)}}} }
export function draw(T,lyrics,subtitles=true){checkedArms=[];checkedLegs=[];footContacts=[];c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;const s=shots.find(s=>T>=s.from&&T<s.to)||shots.at(-1);if(s.name==='wind-and-roll')firstWorld(T);else if(s.name==='line-and-cat')secondWorld(T);else if(s.name==='steps-and-days')calendar(T);else if(s.name==='reflection-and-departure')pairReflection(T,range(T,s.from,s.to));else if(s.name==='shadow-and-return')seasons(T);else continuation.draw(T);
if(T>=34.0&&T<35.5)daysToGlass(T);if(T<SONG_END)finish(c,Math.floor(T*12),1920,1080);const caption=subtitles?drawCaption(c,T,lyrics):null;
return {caption,scene:s.name,arms:checkedArms,legs:checkedLegs,contacts:footContacts,catFrame:T<17.8?0:T<18.78?Math.min(7,Math.floor(S(T,17.8,18.78)*8)):T<25.06?7:Math.min(11,8+Math.floor(S(T,25.06,26)*3))};}
