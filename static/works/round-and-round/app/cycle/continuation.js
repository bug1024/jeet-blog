// The second half develops the same line into a circuit, a book, an absence and a return.
// Every frame is a function of song time; seeking never relies on a previously rendered frame.
import { C } from './design.js';
import { clamp,lerp,range,E,mix } from './core.js';
import { paperBase,road,spline,ink,rectPts } from './paper.js';
export const SONG_END=186.558435, FILM_END=190.558435;
export const extendedShots=[
 {from:0,to:10.49,name:'prelude',action:'风与跑道白线建立墙角'},
 {from:49.55,to:59.55,name:'first-circuit',action:'白线成跑道，奔跑与日影交错'},
 {from:59.55,to:69.55,name:'years-in-the-lane',action:'跑道穿过四季，留下一双鞋的记忆'},
 {from:69.55,to:79.48,name:'lane-to-book',action:'跑道折成书页，一片叶子落在空位'},
 {from:79.48,to:89.45,name:'the-empty-place',action:'背包远去，长凳留下一个空位'},
 {from:89.45,to:98.61,name:'a-new-arrival',action:'新的学生蹲下，熟悉的互动再次发生'},
 {from:98.61,to:109.07,name:'season-relay',action:'脚步敲开年轮，叶子接过白线'},
 {from:109.07,to:119.54,name:'pages-and-paths',action:'落叶成为书签，书页留下青春的脚步'},
 {from:119.54,to:129.24,name:'memory-and-distance',action:'树影框起记忆，画框展开成各自的路'},
 {from:129.24,to:138.98,name:'echo-in-the-corner',action:'旧墙上的脚步回声接回跑道'},
 {from:138.98,to:148.97,name:'last-circuit',action:'奔跑、日影与书页在同一条线交接'},
 {from:148.97,to:159.48,name:'all-roads-return',action:'新旧脚步交汇，曲线回到墙角'},
 {from:159.48,to:169.8,name:'same-sunlight',action:'新的脚步经过，猫翻身睡下'},
 {from:169.8,to:SONG_END,name:'last-light',action:'墙角、树影与最后一束光，片名和献词'},
 {from:SONG_END,to:FILM_END,name:'real-cat',action:'真实猫照片与一行献词'}
];
export function createContinuation(g,h){
 const {paint,brush,bez,fill,disk,shoe,cat,wall,treeShadow,groundLine,reach,library}=h;
 const c=g,S=(t,a,b)=>E.settle(range(t,a,b));let photo;
 const text=(s,x,y,size=38,col=C.ink,align='left')=>{c.font=`${size}px VerseHand,sans-serif`;c.textAlign=align;c.fillStyle=col;c.fillText(s,x,y)};
 const alpha=(a,fn)=>{if(a<=0)return;c.save();c.globalAlpha*=clamp(a);fn();c.restore()};
 function leaf(x,y,angle,scale=1,col=C.orange,progress=1){c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);fill(`M -40 0 Q -20 ${-32*progress} 8 ${-23*progress} Q 40 -8 48 0 Q 15 ${22*progress} -9 ${25*progress} Q -25 20 -40 0Z`,col);bez('M -45 0 Q 0 -2 43 0',mix(col,C.ink,.3),1.7);c.restore()}
 function loopPoints({cx=930,cy=675,rx=760,ry=205,start=0,turns=1}={}){return Array.from({length:151},(_,i)=>{const a=start+i/150*Math.PI*2*turns;return [cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]})}
 function ribbonTrack(T,{warm=0,reveal=1}={}){paperBase(c,mix(C.paper,'#e4d3b7',warm));paint([[-40,465],[1960,465],[1960,1120],[-40,1120]],mix(C.blue,C.blueDeep,warm*.24),601);paint(loopPoints({rx:680,ry:134}),mix('#cecfb1','#d6c1a0',warm),602);for(let i=0;i<3;i++)road(c,loopPoints({rx:730+i*75,ry:174+i*54}),reveal,5,C.paperLight,{shadow:false});treeShadow(T,Math.floor(warm*2),{center:[320,-70],angle:.25,alpha:.14});}
 function trail(points,T,start,{step=.32,scale=.38,col=C.paperLight}={}){for(let i=0;i<points.length;i++){const age=T-start-i*step;if(age<=0)continue;const [x,y,a=0]=points[i];alpha(S(age,0,.10)*(1-S(age,1.8,2.8)),()=>shoe(x,y,a,scale,col))}}
 // The new shots use their own side profiles, clothing, hair and gait, rather than pasted people.
 function person(x,y,scale,distance,{run=false,facing=1,col=C.brickLight,hair=0,bag=false,skin='#c7aa88',armPhase=0}={}){
  c.save();c.translate(x,y);c.scale(scale,scale);const stride=run?270:225,stance=run?.46:.65,p=distance/stride,hip=[0,-238-Math.cos(p*Math.PI*4)*(run?9:3)];
  const sh=[facing*(run?28:9),hip[1]-150],head=[sh[0]+facing*(run?15:5),sh[1]-64];
  disk(0,7,72,9,'#314f5b20');
  for(let side=1;side>=0;side--){const ph=p+side*.5,k=Math.floor(ph),q=ph-k,plant=n=>(n+.20-side*.5)*stride;let fx,fy,rot;
   if(q<stance){fx=plant(k);fy=0;rot=.13*S(q,stance-.12,stance)}else{const u=(q-stance)/(1-stance);fx=lerp(plant(k),plant(k+1),E.settle(u));fy=-Math.sin(u*Math.PI)*(run?115:65);rot=-Math.sin(u*Math.PI)*.35}
   const ankle=[facing*(fx-distance),-12+fy],knee=reach(hip,ankle,145,145,-facing);
   h.checkLeg?.({reach:Math.hypot(ankle[0]-hip[0],ankle[1]-hip[1]),max:290});
   brush([hip,knee,ankle],side?mix(C.blueDeep,C.paper,.24):C.blueDeep,29);c.save();c.translate(...ankle);c.scale(facing,1);shoe(0,0,rot,.54);c.restore();
  }
  // Distant arm is drawn behind the shirt, opposite to the visible arm.
  const phase=p*Math.PI*2+armPhase;
  function arm(side){const a=Math.sin(phase+side*Math.PI)*(run?.75:.28),el=[sh[0]+facing*Math.sin(a)*87,sh[1]+Math.cos(a)*87],b=a+(run?-1.25:.15),hand=[el[0]+facing*Math.sin(b)*77,el[1]+Math.cos(b)*77];brush([sh,el,hand],side?mix(skin,C.ink,.1):skin,18);brush([sh,[lerp(sh[0],el[0],.76),lerp(sh[1],el[1],.76)]],side?mix(col,C.ink,.13):col,27);disk(...hand,9,11,skin)}
  arm(1);brush([[head[0]-facing*3,head[1]+26],[sh[0],sh[1]+9]],skin,20);
  fill(`M -37 ${hip[1]+9} Q -43 ${sh[1]+69} ${sh[0]-41} ${sh[1]-7} Q ${sh[0]} ${sh[1]-20} ${sh[0]+39} ${sh[1]-5} L 39 ${hip[1]+10}Z`,col);
  if(bag){c.save();c.translate(sh[0]-facing*38,sh[1]+17);c.scale(facing,1);fill('M -35 0 Q 10 -8 11 28 L 5 129 L -39 122Z',C.kraftDark);bez('M -18 5 L -18 113','#868b72',4);c.restore()}
  disk(...head,27,35,skin);c.save();c.translate(...head);c.scale(facing,1);fill('M -28 3 Q -34 -42 1 -43 Q 35 -42 28 -5 L 4 -16 L -10 3Z',C.ink);fill('M 23 -5 L 33 5 L 24 9Z',skin);if(hair===1)fill('M -26 -16 Q -51 8 -32 58 L -4 44 L -15 -7Z',C.ink);if(hair===2)disk(-29,4,14,18,C.ink);c.restore();alpha(1-Math.abs(facing),()=>disk(head[0],head[1]-12,27,25,C.ink));arm(0);c.restore();
 }
 function orbitRunner(T,start,id=0){const a=(T-start)*.68+id*Math.PI*1.4-Math.PI/2,xx=930+Math.cos(a)*(id?796:750),yy=675+Math.sin(a)*(id?222:175);person(xx,yy,.36+(Math.sin(a)+1)*.105,(T-start)*215+id*140,{run:true,facing:clamp(-Math.sin(a)*3,-1,1),col:id?C.green:C.brickLight,hair:id,armPhase:id*.8});}
 function prelude(T){wall(T,{sun:.1});groundLine(T,{p:S(T,.7,8.9)});alpha(S(T,6.1,8.6),()=>cat(1370,788,T,{frame:0}));const u=range(T,0,8.4),x=lerp(-100,1450,u),y=450-Math.sin(u*Math.PI)*210;alpha(1-S(T,7,8.4),()=>leaf(x,y,u*4-.7,.53,C.greenLight));road(c,spline([[0,600],[380,420],[700,490],[1060,330],[1450,450]],20),S(T,1.3,6.8),2.5,C.paperLight,{shadow:false,alpha:1-S(T,7,9)});}
 function circuit(T,second=false){const start=second?59.55:49.55,u=range(T,start,start+10),warm=second?u*.5:.12;
  ribbonTrack(T,{warm,reveal:second?1:S(T,49.55,50.5)});const a=(T-start)*.57-Math.PI/2;disk(945+Math.cos(a)*338,347+Math.sin(a)*70,42,42,mix(C.orange,C.brick,u*.4));
  if(!second){orbitRunner(T,start);alpha(S(T,51,52.4),()=>cat(1325,600,T,{frame:7,scale:.49}));
   if(T>=54.84){const q=S(T,54.84,57.2);road(c,spline([[930,850],[1540,830],[1700,560],[1850,290]],24),q,5,C.paperLight,{shadow:false});alpha(q,()=>person(lerp(1620,2000,q),lerp(620,470,q),.37,(T-54.84)*200,{run:true,col:C.greenLight,hair:2}));}
   // A sunlight patch, rather than a sliding cat, crosses the inner bank.
   alpha(S(T,57.2,58),()=>ink(c,[[1010,400],[1240,360],[1460,600],[1270,620]],'#f4d492',.3));
  }else{orbitRunner(T,start,1);const season=Math.min(3,Math.floor(u*4));for(let i=0;i<4;i++){const a=-Math.PI/2+i*Math.PI/2,x=930+Math.cos(a)*430,y=420+Math.sin(a)*170;alpha(i===season?1:.22,()=>{if(i===3){bez(`M ${x-16} ${y} L ${x+16} ${y} M ${x} ${y-16} L ${x} ${y+16}`,C.blue,2)}else leaf(x,y,a,.6,[C.greenLight,C.green,C.orange][i])})}
   if(T>=64.76){const q=S(T,64.76,68.2);road(c,spline([[980,850],[1260,780],[1450,620],[1730,440]],20),q,4,C.paperLight,{shadow:false});leaf(lerp(1010,1770,q),lerp(818,390,q)-Math.sin(q*Math.PI)*85,q*5,.48,C.kraftDark)}
   alpha(S(T,67.24,68.2),()=>{shoe(570,825,-.08,.48);shoe(658,838,.04,.48,C.kraft)});
  }
 }
 function book(x,y,open=1,turn=0){c.save();c.translate(x,y);const w=340*open,h=220;paint([[-w-14,-h-12],[0,-h+15],[w+14,-h-12],[w+14,h+10],[0,h+35],[-w-14,h+10]],C.blueDeep,650);paint([[-w,-h],[0,-h+25],[0,h+22],[-w,h]],C.paperLight,651);paint([[0,-h+25],[w,-h],[w,h],[0,h+22]],C.paperLight,652);bez(`M 0 ${-h+25} Q -10 0 0 ${h+22}`,C.kraftDark,2);
  for(let i=0;i<5;i++){const yy=-112+i*48;bez(`M ${-w+34} ${yy-10} Q ${-w*.45} ${yy-17} -28 ${yy+4}`,i===3?C.blue:C.paperDark,i===3?3:2);bez(`M 26 ${yy+4} Q ${w*.5} ${yy-17} ${w-34} ${yy-10}`,C.paperDark,2)}
  if(turn>0&&turn<1){const xx=Math.cos(turn*Math.PI)*w;paint([[0,-h+25],[xx,-h-35*Math.sin(turn*Math.PI)],[xx,h-30*Math.sin(turn*Math.PI)],[0,h+22]],mix(C.paperLight,C.paperDark,Math.sin(turn*Math.PI)*.25),653)}c.restore();}
 function bench(T,{light=1}={}){paperBase(c,mix(C.paper,'#e6cfaf',1-light));paint([[-30,730],[1940,730],[1940,1100],[-30,1100]],C.blue,670);treeShadow(T,2,{center:[900,-70],angle:.3,alpha:.19});for(let i=0;i<3;i++)paint(rectPts(760,568+i*37,690,26),mix(C.kraftDark,C.kraft,.3),671+i);paint([[730,703],[1465,703],[1435,744],[715,744]],C.kraftDark,675);brush([[790,744],[764,850]],C.inkSoft,12);brush([[1370,744],[1404,850]],C.inkSoft,12);brush([[840,625],[824,704]],C.inkSoft,9);brush([[1360,625],[1378,704]],C.inkSoft,9);ink(c,[[1100,0],[1580,0],[lerp(1460,840,1-light),730],[lerp(940,800,1-light),730]],'#f5ce8a',.22);}
 function interlude(T){const u=S(T,69.55,73);paperBase(c);paint([[-20,465],[1940,465],[1940,1120],[-20,1120]],C.blue,690);
  // Three lane lines fold continuously into the edges and spine of an open book.
  const edges=[[[-300,700],[680,555],[960,630],[1240,555],[2220,700]],[[-300,820],[680,650],[960,715],[1240,650],[2220,820]],[[-300,940],[680,785],[960,835],[1240,785],[2220,940]]];
  for(let k=0;k<3;k++){const pts=edges[k].map(([x,y],i)=>[lerp(x,[606,620,960,1300,1314][i],u),lerp(y,[840,440,465,440,840][i],u)]);road(c,spline(pts,18),1,5,C.paperLight,{shadow:false})}
  alpha(S(T,71.8,73),()=>book(960,660,1,range(T,73,75.1)));
  const leafP=S(T,74.2,79.48);alpha(S(T,73,74),()=>leaf(lerp(1250,1070,leafP),lerp(465,663,leafP)-Math.sin(leafP*Math.PI)*170,-.6+leafP*3,.62,C.orange));
  // A moving leaf carries the eye into the next space; no background image pan.
  alpha(S(T,76.1,78.5),()=>bench(T));alpha(S(T,76.8,78.3),()=>leaf(lerp(1250,1070,leafP),lerp(465,663,leafP)-Math.sin(leafP*Math.PI)*170,-.6+leafP*3,.62,C.orange));
 }
 function emptyPlace(T){const away=S(T,79.48,82.03);bench(T,{light:1-S(T,84.64,89.45)*.72});leaf(1070,663,.65+Math.sin(T*.8)*.06,.62,C.orange);
  if(T<82.4)person(lerp(470,-240,away),850,.67,(T-79.48)*310,{facing:-1,col:C.kraftDark,hair:1,bag:true});
  const wind=range(T,84.64,88.2);if(wind>0){const x=lerp(1070,1970,wind),y=663-Math.sin(wind*Math.PI)*230;leaf(x,y,wind*5,.62,C.orange);road(c,spline([[150,900],[630,850],[1010,640],[1510,550],[1960,650]],24),S(T,84.64,87.2),3,C.paperLight,{shadow:false,alpha:1-S(T,87.2,89.4)})}
 }
 function visitor(T){const kneel=S(T,90.4,92.03);c.save();c.translate(1100,788);c.scale(.90,.90);const hip=[-14,lerp(-246,-133,kneel)],sh=[38,lerp(-397,-253,kneel)],head=[54,sh[1]-60];
  const ankles=[[-65,-6],[97,-5]],knees=[[-92,lerp(-124,-27,kneel)],[108,lerp(-124,-140,kneel)]];
  for(let i=0;i<2;i++){brush([hip,knees[i],ankles[i]],i?C.blueDeep:'#829292',32);shoe(...ankles[i],0,.63)}
  brush([[head[0]-4,head[1]+27],[sh[0],sh[1]+8]],'#c8af91',21);fill(`M -51 ${hip[1]+7} Q -48 ${sh[1]+70} ${sh[0]-39} ${sh[1]-7} Q ${sh[0]} ${sh[1]-18} ${sh[0]+38} ${sh[1]-5} L 25 ${hip[1]+9}Z`,C.brickLight);
  disk(...head,28,35,'#c8af91');fill(`M ${head[0]-29} ${head[1]+2} Q ${head[0]-34} ${head[1]-45} ${head[0]+5} ${head[1]-42} Q ${head[0]+33} ${head[1]-38} ${head[0]+27} ${head[1]-8} L ${head[0]+1} ${head[1]-19} L ${head[0]-12} ${head[1]+5}Z`,C.ink);disk(head[0]-28,head[1]+9,16,23,C.ink);
  const pet=S(T,92.03,93.4)*(1-S(T,94.1,94.52)),hand=[lerp(82,168,pet),lerp(sh[1]+153,-116,pet)],el=reach(sh,hand,98,92,-1);brush([sh,el,hand],'#c8af91',19);brush([sh,[lerp(sh[0],el[0],.7),lerp(sh[1],el[1],.7)]],C.brickLight,28);disk(...hand,10,8,'#c8af91');brush([[-2,sh[1]+14],[-47,sh[1]+87],[-47,hip[1]+8]],mix(C.brickLight,C.ink,.15),24);c.restore();
 }
 function arrival(T){wall(T,{sun:.43});groundLine(T);const roll=range(T,94.52,96.7),frame=T<94.52?8:7-Math.min(7,Math.floor(S(roll,0,1)*8));cat(1370,788,T,{frame});
  alpha(S(T,89.45,90.25)*(1-S(T,94.15,95)),()=>visitor(T));
  if(T>=97.14)person(lerp(-220,2050,range(T,97.14,99.15)),940,.87,(T-97.14)*1000,{run:true,col:C.greenLight,hair:2});
 }
 function growthRings(T){const u=range(T,98.61,104.37);paperBase(c);paint([[-30,655],[1940,655],[1940,1100],[-30,1100]],C.blue,710);for(let i=0;i<6;i++){const p=S(T,98.61+i*.38,100.2+i*.38);if(p>0)road(c,loopPoints({cx:975,cy:610,rx:200+i*115,ry:105+i*48,start:-Math.PI/2}),p,3.5,i%2?C.kraftDark:C.paperLight,{shadow:false})}
  const steps=Array.from({length:9},(_,i)=>[260+i*160,880-i*37,-.10]);trail(steps,T,98.61,{step:.34});const a=-Math.PI/2+u*Math.PI*2;leaf(975+Math.cos(a)*430,610+Math.sin(a)*190,a,.7,u<.5?C.greenLight:C.orange);
  alpha(S(T,102.08,103.6),()=>{disk(975,610,113,76,C.paperDark);bez('M 900 615 Q 975 540 1050 615',C.kraftDark,3)});
 }
 function seasonsRelay(T){if(T<104.37){growthRings(T);return}paperBase(c);paint([[-30,600],[1940,600],[1940,1100],[-30,1100]],C.blue,720);const p=range(T,104.37,109.07),a=p*Math.PI*1.6;const pts=spline([[0,920],[600,850],[940,500],[1460,380],[1960,460]],25);road(c,pts,1,6,C.paperLight,{shadow:false});leaf(lerp(760,1800,p),560-Math.sin(p*Math.PI)*200,a,.75,C.orange);for(let i=0;i<3;i++)alpha(S(T,104.37+i*.5,105.3+i*.5),()=>leaf(900-i*160,660+i*65,a-i*.3,.45,[C.greenLight,C.green,C.kraftDark][i]));
  alpha(S(T,106.78,108),()=>ink(c,[[1220,0],[1660,0],[1530,600],[1130,600]],'#edc982',.30));
 }
 function pagesAndPaths(T){paperBase(c);paint([[-30,660],[1940,660],[1940,1100],[-30,1100]],C.blue,740);book(1130,580,1,((T-109.07)/2.55)%1);const q=range(T,109.07,114.29);for(let i=0;i<3;i++){const p=clamp(q*1.7-i*.3);leaf(lerp(400+i*200,1030+i*85,p),lerp(160,575,p)+Math.sin(p*Math.PI)*30,p*4+i,.55,[C.greenLight,C.orange,C.kraftDark][i])}
  if(T>=114.29){const p=S(T,114.29,118);const pts=spline([[870,666],[1210,680],[1510,560],[1780,300],[1960,320]],20);road(c,pts,p,4,C.paperLight,{shadow:false});trail([[865,668,0],[1005,673,0],[1150,659,-.12],[1290,619,-.25],[1420,570,-.3],[1550,490,-.35],[1660,400,-.35]],T,114.29,{step:.42,scale:.29});alpha(p,()=>person(lerp(250,575,p),845,.48,(T-114.29)*110,{col:C.greenLight,hair:1,bag:true}));}
 }
 function memoryFrame(T){const u=S(T,119.54,121.77);wall(T,{sun:.52,leaves:false});treeShadow(T,2,{center:[420,40],angle:.14,alpha:.22});const x=lerp(380,320,u),y=lerp(270,225,u),w=740,hh=445;
  alpha(u,()=>{paint(rectPts(x-16,y-16,w+32,hh+45),C.paperLight,760,true);c.save();c.beginPath();c.rect(x,y,w,hh);c.clip();paint(rectPts(x,y,w,hh),C.paperDark,761);paint(rectPts(x,y+hh*.73,w,hh*.27),'#9faeaa',762);
   // Drawn recollection, not a fabricated archival photograph. Gestures continue inside the frame.
   for(let i=0;i<2;i++){const px=x+250+i*190,py=y+hh*.86,shy=py-146;brush([[px-17,py-10],[px-28,py-70],[px-23,py-120]],C.inkSoft,18);brush([[px+20,py-10],[px+28,py-70],[px+23,py-120]],C.inkSoft,18);paint([[px-35,shy],[px+35,shy],[px+40,py-105],[px-37,py-105]],i?C.kraftDark:C.greenLight,765+i);brush([[px,shy+4],[px+38,shy+42],[px+61,shy+35+Math.sin(T)*3]],'#bba88b',12);disk(px,shy-27,19,25,C.ink);paint(rectPts(px+42,shy+19,41,30),C.paperLight,768+i)}
   road(c,spline([[x-50,y+hh-35],[x+220,y+hh-50],[x+480,y+hh-22],[x+w+40,y+hh-60]],20),1,3,C.paperLight,{shadow:false});c.restore();treeShadow(T,2,{center:[x+100,y-90],angle:.1,alpha:.12});});
  // The right frame edge unthreads into three paths. Each path departs from the same memory.
  if(T>=124.3){const p=S(T,124.3,128.8);for(let i=0;i<3;i++){const end=[1940,330+i*240];const pts=spline([[x+w,y+hh*.72],[1200,660],[1450,500+i*120],end],22);road(c,pts,p,4,C.paperLight,{shadow:false});const pp=clamp((T-125-i*.55)/2.6);if(pp>0&&pp<1){const j=Math.floor(pp*(pts.length-1)),v=pts[j];shoe(v[0],v[1],-.1,.25,[C.paperLight,C.kraft,C.brickLight][i])}}}
 }
 function echo(T){wall(T,{sun:.48,leaves:false});groundLine(T);cat(1370,788,T,{frame:7});treeShadow(T,2,{center:[490,50],angle:.3+(T-129.24)*.015,alpha:.23});const p=S(T,131.8,136.76);road(c,spline([[0,570],[530,560],[940,640],[1220,550],[1540,510]],22),p,2.5,C.paperLight,{shadow:false});if(T>=134.27){for(let i=0;i<5;i++){const q=range(T,134.27+i*.35,137+i*.35);alpha(Math.sin(q*Math.PI)*.55,()=>bez(`M ${1350-q*(400+i*70)} 824 Q 1260 ${600-q*90} ${1550+q*(150+i*80)} 824`,C.paperLight,2))}}
 }
 function finalCircuit(T){const u=range(T,138.98,148.97);ribbonTrack(T,{warm:.1});orbitRunner(T,138.98,0);alpha(S(T,140,141.4),()=>cat(1325,600,T,{frame:7,scale:.49}));
  const a=u*Math.PI*2-Math.PI/2,x=930+Math.cos(a)*370,y=360+Math.sin(a)*135;
  // The same moving point hands the circle from sunlight to leaf to page.
  if(T<141.91)disk(x,y,39,39,C.orange);else if(T<144.29)leaf(x,y,a,.8,C.orange);else{c.save();c.translate(x,y);c.rotate(a*.15);paint(rectPts(-32,-40,64,80),C.paperLight,790);for(let i=0;i<3;i++)brush([[-21,-20+i*16],[22,-20+i*16]],C.kraftDark,2);c.restore()}
  if(T>=144.29){const q=S(T,144.29,146.63);road(c,spline([[400,822],[900,865],[1400,720],[1930,460]],22),q,4,C.paperLight,{shadow:false});trail([[500,830,0],[690,845,0],[890,850,0],[1080,815,-.12],[1270,769,-.2],[1440,690,-.2],[1600,605,-.3]],T,144.29,{step:.29,scale:.31})}
 }
 function allReturn(T){const p=S(T,148.97,159.48);paperBase(c);const from=loopPoints({rx:805,ry:228}),to=Array.from({length:151},(_,i)=>{const f=i/150;return [-80+f*2020,870-115*Math.sin(f*Math.PI)]});
  // A whole lane opens into the foreground line; its endpoints become the wall seam.
  const morph=S(T,154.17,159.48);paint([[-30,lerp(465,758,morph)],[1310,lerp(465,732,morph)],[1960,lerp(465,817,morph)],[1960,1120],[-30,1120]],C.blue,810);
  for(let lane=0;lane<3;lane++){const pts=from.map((v,i)=>[lerp(v[0],to[i][0],morph),lerp(v[1]+lane*50,to[i][1]+lane*150*(1-morph),morph)]);road(c,pts,1,5,C.paperLight,{shadow:false})}
  treeShadow(T,Math.min(3,Math.floor(p*4)),{center:[430,30],angle:p*.7,alpha:.19});const q=range(T,148.97,154.17);for(let i=0;i<4;i++){const a=q*Math.PI*2+i*Math.PI*.5;leaf(960+Math.cos(a)*350,330+Math.sin(a)*150,a,.52,[C.greenLight,C.green,C.orange,C.paperDark][i])}
  if(T<154.17)person(lerp(-230,2010,q),860,.56,(T-148.97)*420,{run:true,col:C.kraftDark,hair:1,armPhase:.5});
  alpha(morph,()=>{paint([[1270,-30],[1950,-30],[1950,815],[1310,732]],'#dcd0b6',811);bez('M 1270 -20 Q 1290 360 1310 732 L 1920 815','#b6b39b',2);cat(1370,788,T,{frame:0})});
  if(T>=156.85)trail([[280,850,0],[560,800,0],[840,770,0],[1110,757,0]],T,156.85,{step:.42,scale:.40,col:C.kraft});
 }
 function closing(T){const p=S(T,159.48,169.8);wall(T,{sun:.25+p*.3});groundLine(T);let frame=0;if(T<164.43)frame=0;else frame=Math.min(7,Math.floor(S(T,164.43,166)*8));cat(1370,788,T,{frame});
  // Only the passing shadows enter the last composition; the corner keeps its own pace.
  if(T<164.43){const u=range(T,159.48,164.43);c.save();c.globalAlpha=.13;c.transform(1,0,-.8,.28,400,520);person(lerp(-260,2240,u),790,.86,(T-159.48)*440,{run:true,col:C.ink,hair:2,skin:C.ink});c.restore();trail([[160,930,0],[460,865,0],[760,808,0],[1040,778,0]],T,161.77,{step:.45,scale:.4})}
 }
 function lastLight(T){const p=range(T,169.8,SONG_END);wall(T,{sun:.55+p*.12,leaves:false});treeShadow(169.8+(T-169.8)*.4,2,{center:[640,120],angle:0,alpha:.20});groundLine(T);cat(1370,788,T,{frame:7});
  // A single travelling glint completes the line, then settles. No full-frame white title overlay.
  const q=S(T,169.8,176.4);const pts=spline([[-40,870],[440,780],[980,755],[1430,800],[1970,870]],30);road(c,pts,q,2.5,'#fff7db',{shadow:false});
  alpha(S(T,176,178.1),()=>{text('一圈又一圈',260,440,56,C.ink);text('谨以此片，献给中国药科大学建校90周年',264,502,27,C.inkSoft)});
 }
 function realCat(T){c.fillStyle='#1e2c36';c.fillRect(0,0,1920,1080);const h=927,w=h*photo.width/photo.height;c.drawImage(photo,(1920-w)/2,30,w,h);text('献给药大田径场的那只猫。',960,1022,32,C.paperLight,'center');}
 return {async prepare(version){photo=new Image();photo.src='art/real-cat.jpg?v='+version;await photo.decode()},draw(T){if(T<10.49)prelude(T);else if(T<59.55)circuit(T);else if(T<69.55)circuit(T,true);else if(T<79.48)interlude(T);else if(T<89.45)emptyPlace(T);else if(T<98.61)arrival(T);else if(T<109.07)seasonsRelay(T);else if(T<119.54)pagesAndPaths(T);else if(T<129.24)memoryFrame(T);else if(T<138.98)echo(T);else if(T<148.97)finalCircuit(T);else if(T<159.48)allReturn(T);else if(T<169.8)closing(T);else if(T<SONG_END)lastLight(T);else realCat(T)}};
}
