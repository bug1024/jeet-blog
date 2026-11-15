// Paper, cat, a blue curve. All movement is drawn in scene coordinates; no recycled character sprites.
const W=1920,H=1080;
const C={paper:'#eee7d6',light:'#fbf5e7',wall:'#e4d9bf',shadow:'#8e9d92',ink:'#414647',blue:'#6a9fae',deep:'#456d7c',cream:'#fffaeb',fur:'#faf4e7',tabby:'#666963',stripe:'#383f3e',gold:'#d2a568',rust:'#b67a5d',green:'#768577'};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
let ctx,paper;
function random(i){let x=Math.sin(i*91.341+43.7)*19832.31;return x-Math.floor(x)}
export function prepare(c){ctx=c;paper=document.createElement('canvas');paper.width=W;paper.height=H;const g=paper.getContext('2d');for(let i=0;i<46000;i++){const x=random(i)*W,y=random(i+991)*H;g.strokeStyle=i%2?'#756b4920':'#fffaf352';g.lineWidth=.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+random(i+7)*3,y+.5);g.stroke()} }
function path(d,color,stroke=C.ink,width=2){const p=new Path2D(d);ctx.fillStyle=color;ctx.fill(p);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}return p}
function ellipse(x,y,rx,ry,col,stroke=null,w=2){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function line(p,col=C.ink,w=2){ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
function curve(d,col,w=3){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke(new Path2D(d))}
function txt(s,x,y,size=32,col=C.ink,align='left'){ctx.font=`${size}px Film, "Songti SC",serif`;ctx.textAlign=align;ctx.fillStyle=col;ctx.fillText(s,x,y)}
function base(col=C.paper){ctx.fillStyle=col;ctx.fillRect(0,0,W,H)}
function wash(x,y,rx,ry,col,a=.14){ctx.save();ctx.globalAlpha=a;ellipse(x,y,rx,ry,col);ctx.restore()}
// The wall never becomes a campus elevation: just a seam, a worn base, and sunlight.
function corner(T,{dusk=0,season=0,quiet=false}={}){
 base(lerpColor(C.paper,'#e6d6b7',dusk));
 path('M 1210 -50 L 1250 733 L 1950 855 L 1950 -50 Z',C.wall,null);
 line([[1210,0],[1250,733],[1920,851]],'#b9b29d',2.5);
 path('M -10 745 Q 620 700 1250 733 L 1950 855 L 1950 1100 L -10 1100Z',lerpColor(C.blue,'#778f93',dusk),null);
 for(let i=0;i<3;i++)curve(`M -60 ${860+i*83} Q 440 ${800+i*43} 910 ${814+i*49}`,i===0?'#ede8d1':'#cee0d1',i===0?5:2.4);
 // Sunlight moves along the wall rather than moving the camera.
 ctx.save();ctx.globalAlpha=.20+dusk*.12;path(`M ${100+T*1.8%300} 10 L 750 0 L 1450 760 L 1100 760 Z`,C.gold,null);ctx.restore();
 if(!quiet)leaves(T,season,.22);
 for(let i=0;i<15;i++){const x=1265+random(i+1)*480,y=720+(x-1250)*.17;line([[x,y-2],[x+6+random(i)*10,y+1]],'#a8a18e',.8)}
}
function lerpColor(a,b,t){let p=a.match(/\w\w/g).map(v=>parseInt(v,16)),q=b.match(/\w\w/g).map(v=>parseInt(v,16));return '#'+p.map((v,i)=>Math.round(lerp(v,q[i],t)).toString(16).padStart(2,'0')).join('')}
function leaves(T,season=0,alpha=.18){ctx.save();ctx.globalAlpha=alpha;ctx.translate(410+Math.sin(T*.17)*22,100);ctx.rotate(-.12+Math.sin(T*.11)*.015);const col=season===2?'#9c8760':C.shadow;
 for(let b=0;b<4;b++){let x=b*190;curve(`M ${x} -140 Q ${x+90} 100 ${x+280} 430`,col,7-b);for(let j=0;j<8;j++){let u=j/8;ctx.save();ctx.translate(x+u*260,30+u*390);ctx.rotate(.2+Math.sin(j+b)*.45);ellipse(j%2?34:-28,0,41,12,col);ctx.restore()}}
 ctx.restore();}
// Anatomical motifs stay identical: broad white blaze, tabby head cap, white body and ringed rear tail.
function head(x,y,s,T,{sleep=true,tilt=0,look=0}={}){ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(s,s);
 path('M -75 6 L -87 -76 Q -52 -78 -25 -41 Q 3 -52 32 -39 L 78 -76 L 76 13 Q 75 72 0 77 Q -73 72 -75 6Z',C.fur,C.ink,2.3);
 path('M -72 -61 L -64 -16 L -37 -38 Z','#b99e98',null);path('M 65 -59 L 56 -15 L 35 -37Z','#b99e98',null);
 path('M -77 -67 L -64 -13 Q -66 28 -34 28 L -8 -39 Q -42 -36 -77 -67Z',C.tabby,null);path('M 75 -66 L 67 -10 Q 62 24 32 26 L 9 -39 Q 43 -37 75 -66Z',C.tabby,null);
 for(let f of [-1,1])for(let i=0;i<3;i++)curve(`M ${f*(22+i*17)} ${-37+i*6} Q ${f*(26+i*18)} ${-10+i*7} ${f*(18+i*20)} ${3+i*6}`,C.stripe,5);
 if(sleep){curve('M -48 28 Q -32 36 -17 26',C.ink,3);curve('M 19 27 Q 35 36 49 26',C.ink,3)}else{for(const v of [-1,1]){ellipse(v*32,26,12,9,'#b0ad78');ellipse(v*32+look*3,26,3.2,8,C.ink)} }
 path('M -9 44 Q 0 39 9 44 L 0 53Z','#a47e73',null);curve('M 0 53 L 0 60 Q -10 67 -17 60',C.ink,1.5);curve('M 0 59 Q 9 66 17 60',C.ink,1.5);
 for(const v of [-1,1]){line([[v*27,48],[v*81,42]],'#7d8076',1.1);line([[v*29,56],[v*87,59]],'#7d8076',1.1)}ctx.restore();}
function tail(x,y,s,T,curl=1){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(Math.sin(T*1.1)*.022);const d=`M 0 0 C 106 -8 160 65 115 109 C 87 134 20 133 -8 108 C -23 94 -10 77 10 88 C 49 109 104 97 100 72 C 96 45 45 28 0 31Z`;const p=path(d,C.tabby,C.ink,1.8);ctx.save();ctx.clip(p);for(let i=0;i<7;i++)curve(`M ${i*23-12} -35 Q ${i*24+2} 50 ${i*20-30} 155`,C.stripe,12);ctx.restore();ctx.restore()}
function cat(x,y,s,T,pose='sleep',u=0){ctx.save();ctx.translate(x,y);ctx.scale(s,s*(1+Math.sin(T*1.8)*.006));const roll=pose==='roll'?smooth(u):pose==='belly'?1:0;const lift=pose==='awake'?1:0;const stretch=pose==='stretch'?Math.sin(Math.PI*clamp(u)):0;
 wash(20,23,215,20,'#365a65',.16);
 tail(142,-27,1,T);
 ctx.save();ctx.translate(20,-58);ctx.rotate(-roll*.20);const breath=Math.sin(T*1.8)*1.7;
 const p=path(`M -147 13 C -165 -55 -91 -133 19 -139 C 119 -152 184 -92 182 -11 C 178 49 103 58 22 47 C -36 56 -114 57 -147 13Z`,C.fur,C.ink,2);
 ctx.save();ctx.clip(p);wash(35,40,172,50,'#c6bba1',.17);wash(-8,-115,130,40,'#ffffff',.2);path('M 112 -123 Q 184 -75 181 -13 Q 155 18 128 -5 Q 111 -62 87 -91Z',C.tabby,null);for(let i=0;i<4;i++)curve(`M ${115+i*15} -130 Q ${117+i*20} -50 ${143+i*12} 3`,C.stripe,7);ctx.restore();
 // Short fur marks follow the flank and never shimmer.
 for(let i=0;i<42;i++){let a=random(i+420)*Math.PI*2,r=Math.sqrt(random(i+100));let xx=Math.cos(a)*125*r,yy=-50+Math.sin(a)*65*r;line([[xx,yy+breath*.2],[xx+5,yy-3+breath*.2]],'#c9c6b452',1)}ctx.restore();
 if(roll>0){ctx.save();ctx.globalAlpha=roll;ellipse(0,-69,85,102,'#f2e6d3');for(let k=0;k<4;k++){let px=k%2?60:-67,py=k<2?-140:-23;ctx.save();ctx.translate(px,py);ctx.rotate((k%2?.4:-.3)+Math.sin(T*1.3+k)*.025);path('M -17 8 Q -25 -30 -12 -44 Q 10 -55 19 -34 L 22 5Z',C.fur,C.ink,1.7);ellipse(0,-28,8,10,'#b69a90');ctx.restore()}ctx.restore()}
 const hx=-135-stretch*62+roll*105,hy=-51-lift*35-roll*125;
 // The white paws extend before the head settles on them.
 ctx.save();ctx.globalAlpha*=1-roll;for(let i=0;i<2;i++){path(`M -60 -34 Q -125 -30 ${-189-stretch*90} ${5+i*10} Q ${-205-stretch*85} ${24+i*8} ${-172-stretch*70} ${31+i*5} L -55 24 Q -15 15 -25 -12Z`,C.fur,C.ink,1.6)}ctx.restore();
 head(hx,hy,.81,T,{sleep:pose!=='awake'&&pose!=='belly',tilt:roll*.12+(pose==='sleep'?Math.sin(T*1.8)*.006:0),look:-1});ctx.restore();}
// Only visible limbs and silhouettes are designed. Each shot provides a separate action, depth and silhouette.
function shoe(x,y,angle,s,color='#e6dfca'){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s);path('M -48 -20 Q -13 -25 1 -16 L 41 1 Q 65 7 64 19 Q 3 29 -50 18Z',color,C.ink,2);curve('M -47 13 Q 9 19 59 14','#7c847c',3);for(let i=0;i<3;i++)line([[-12+i*10,-12],[-19+i*10,-1]],'#728780',2);ctx.restore()}
function footstep(T,origin,s=1,style=0){const ph=((T%1)+1)%1,u=ph;const ground=788;let x=origin+T*380*s;
 for(let side=0;side<2;side++){const q=(ph+side*.5)%1;const active=q>.56;const sw=active?(q-.56)/.44:0;const ankleX=x+(active?lerp(-106.4,106.4,smooth(sw)):lerp(106.4,-106.4,q/.56))*s;const ankleY=ground-(active?Math.sin(sw*Math.PI)*80*s:0);const hip=[x,ground-520*s],knee=[lerp(x,ankleX,.56)+Math.sin(sw*Math.PI)*30*s,ground-240*s];line([hip,knee,[ankleX,ankleY-10*s]],style?'#8b8b77':C.deep,48*s);shoe(ankleX,ankleY,active?Math.sin(sw*Math.PI)*-.25:0,s,style?'#c5b6a2':C.cream)} }
function runner(T,x,y,s=1,variant=0,motion=x){ctx.save();ctx.translate(x,y);ctx.scale(s,s);const stride=170,ph=motion/(150*s),leg=(off)=>{const p=(ph+off)%1;const stance=.37;let fx,fy;if(p<stance){fx=lerp(27.75,-27.75,p/stance);fy=0}else{const u=(p-stance)/(1-stance);fx=lerp(-27.75,27.75,smooth(u));fy=-Math.sin(u*Math.PI)*70}return [fx,fy]};const bounce=-(Math.sin(ph*Math.PI*2)**2)*12;const hip=[0,-170+bounce];for(let i=1;i>=0;i--){const foot=leg(i*.5),knee=[(hip[0]+foot[0])*.50+25,(hip[1]+foot[1])*.51-12];line([hip,knee,foot],i?'#829697':C.deep,19);shoe(foot[0],foot[1],foot[1]<-10?-.24:0,.38,C.light)}
 const shoulder=[20,-286+bounce];line([hip,shoulder],variant?C.green:C.rust,47);ellipse(30,-327+bounce,26,32,'#c8ab8b');path(`M 6 ${-333+bounce} Q 14 ${-373+bounce} 48 ${-350+bounce} L 58 ${-331+bounce}Z`,C.ink,null);for(let side=0;side<2;side++){let arm=Math.sin(ph*Math.PI*2+side*Math.PI);line([shoulder,[20+arm*40,-235+bounce],[56+arm*43,-263+bounce]],side?'#c5ac8c':C.rust,14)}ctx.restore()}
function sittingBack(x,y,s,T,young=false){ctx.save();ctx.translate(x,y);ctx.scale(s,s);const b=Math.sin(T*1.7)*1.1;path(`M -46 -170 Q 3 -195 46 -169 L 64 -50 Q 0 -35 -66 -55Z`,young?'#9aafa6':'#b69a76',C.ink,2);ellipse(0,-213+b,34,42,'#bca58b');path(`M -35 -215 Q -39 -265 5 -260 Q 39 -262 37 -210 Q 1 -230 -35 -215Z`,C.ink,null);path('M -53 -50 Q -82 1 -100 13 L -15 13 L 4 -47Z',C.deep,C.ink,2);path('M 7 -44 L 54 -40 L 81 9 L 28 9Z',C.deep,C.ink,2);shoe(-81,14,0,.45);shoe(67,13,0,.4);line([[-34,-142],[-76,-85],[-112,-58]],'#c6ad8a',17);ctx.restore()}
function hand(T,x,y,s=1,u=1){ctx.save();ctx.translate(x,y);ctx.rotate(-.10+Math.sin(T*.85)*.018);ctx.scale(s,s);ctx.globalAlpha*=smooth(u);path('M -1260 -248 L -210 -140 L -221 -56 L -1260 -142Z','#a1b2a9',C.ink,1.8);path('M -210 -140 Q -137 -130 -95 -65 L -42 -22 Q 6 -18 27 4 Q 39 18 22 21 L -20 8 Q 23 35 5 39 L -40 20 Q -5 49 -26 49 L -67 23 Q -84 19 -101 -7 L -221 -56Z','#c9ae8d',C.ink,1.8);ctx.restore()}
function fallenLeaf(x,y,a=0,col=C.gold){ctx.save();ctx.translate(x,y);ctx.rotate(a);path('M -22 0 Q -11 -20 23 0 Q 6 18 -22 0Z',col,null);line([[-17,0],[17,0]],'#8f8969',1);ctx.restore()}
function orbit(T,u,season=0,solo=false){base(C.paper);const cx=1070,cy=505,rx=650,ry=260;ctx.save();for(let i=0;i<3;i++){ctx.strokeStyle=i===0?C.blue:'#afc1b8';ctx.lineWidth=i===0?130:3;ctx.beginPath();ctx.ellipse(cx,cy,rx+i*62,ry+i*47,-.18,0,Math.PI*2);ctx.stroke()}
 // One runner is a small overhead silhouette; both contact positions travel with the lane.
 const a=T*.25+season*.7;const x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(ry*Math.cos(a),-rx*Math.sin(a))-.18);const q=Math.sin(T*9);ellipse(0,-25,15,18,C.ink);path('M -21 -7 Q 0 -16 21 -7 L 18 40 L -17 40Z',season===2?C.green:season===1?'#b8a680':C.rust,null);line([[-11,36],[-21+q*8,62],[-18+q*20,77]],C.deep,10);line([[10,36],[20-q*8,62],[18-q*20,77]],C.deep,10);ctx.restore();ctx.restore();cat(1050,555,1.0,T,'sleep');if(season)for(let i=0;i<4;i++)fallenLeaf(440+i*310,350+(i%2)*375,Math.sin(T*.3+i),season===2?C.gold:C.green)}
function lane(T,u,{empty=false,dusk=false,final=false}={}){base(dusk?'#e8ddc7':C.paper);path('M -20 272 Q 800 510 1940 168 L 1940 941 Q 720 1150 -20 741Z',C.blue,null);for(let i=0;i<4;i++)curve(`M -20 ${360+i*130} Q 820 ${610+i*105} 1940 ${265+i*139}`,i===0?C.cream:'#d5dfcc',i===0?5:3);if(!empty){if(dusk){const depth=1-smooth(u)*.48;ctx.save();ctx.translate(lerp(800,1500,u),lerp(835,485,u));ctx.scale(depth,depth);const ph=T*6;line([[-22,-185],[-30+Math.sin(ph)*15,-92],[-30+Math.sin(ph)*32,0]],C.deep,22);line([[22,-185],[30-Math.sin(ph)*15,-92],[30-Math.sin(ph)*32,0]],'#7c918f',22);path('M -49 -325 Q 0 -350 49 -325 L 53 -177 L -52 -177Z',C.green,C.ink,2);ellipse(0,-375,33,39,C.ink);path('M -39 -299 Q 0 -321 40 -297 L 38 -211 L -38 -211Z','#b8a582',C.ink,2);ctx.restore()}else if(final){ctx.save();ctx.translate(W,0);ctx.scale(-1,1);const x=lerp(-260,2180,u);runner(T,x,820,1.05,0);ctx.restore()}else{const x=lerp(-220,2100,u);runner(T,x,730+Math.sin(u*Math.PI)*55,.85,1)}}leaves(T,0,.13);}
function blueCurve(T,u){base();ctx.save();ctx.translate(1250,520);ctx.rotate(-.15);ctx.strokeStyle=C.blue;ctx.lineWidth=220;ctx.beginPath();ctx.ellipse(0,0,800,400,0,-Math.PI,Math.PI);ctx.stroke();ctx.strokeStyle=C.light;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,800,400,0,-Math.PI,Math.PI);ctx.stroke();ctx.restore();cat(1200,620,.9,T);}
function shadows(T,u,{autumn=false}={}){corner(T,{dusk:.3,quiet:true});leaves(T+u*50,autumn?2:0,.25);cat(1390,800,1.05,T);if(autumn)fallenLeaf(700+u*110,680+Math.sin(u*Math.PI)*45,u*3);}
function window(T,u){base();path('M 300 100 L 1450 145 L 1410 900 L 265 870Z','#e7dfca',null);const col='#c1ccbc';for(let i=0;i<4;i++)path(`M ${350+i*210} 220 L ${480+i*210} 228 L ${980+i*145} 842 L ${865+i*145} 837 Z`,col,null);leaves(T,0,.2);const y=580+Math.sin(T*.7)*5;fallenLeaf(1050+u*180,y,.7+u);}
function reflection(T,u){base(C.blue);for(let i=0;i<18;i++)curve(`M ${260+i*33} ${230+i*32} Q ${830+Math.sin(T+i)*12} ${240+i*32} ${1460-i*21} ${221+i*32}`,'#d9e4d278',2);ctx.save();ctx.translate(960,530);ctx.scale(1,-.55);ctx.globalAlpha=.4;sittingBack(0,0,1.0,T);ctx.restore();fallenLeaf(1220+u*90,480+Math.sin(T)*4,.2+u);}
function passingShadow(T,u){corner(T,{quiet:true});ctx.save();ctx.globalAlpha=.17;ctx.translate(lerp(200,1750,u),650);ctx.transform(1,0,-.7,.42,0,0);runner(T,0,0,1.5,0,T*313.13);ctx.restore();cat(1390,800,1.0,T);}
function goodbye(T,u){corner(T,{dusk:.55});cat(1400,800,.95,T,'awake');ctx.save();ctx.translate(520,705);ctx.rotate(-.025);path('M -76 -80 Q -90 -182 -10 -205 Q 78 -208 83 -88 L 76 30 L -72 30Z','#b5a27e',C.ink,2);path('M -56 -55 L 59 -53 L 53 6 L -53 7Z',C.green,C.ink,2);curve('M -29 -183 Q -34 -221 24 -218 Q 49 -213 46 -186',C.ink,4);ctx.restore();
 // The suitcase remains for an instant, then leaves; no full-body walk loop is reused here.
 ctx.save();ctx.translate(-smooth(u)*720,0);line([[330,0],[350,352],[315,647]],'#71857e',77);shoe(302,687,-.03,.9);line([[522,-5],[494,300],[560,590]],'#80938a',70);shoe(564,630,.13,.88);ctx.restore();}
export const shots=[
[0,5,'corner','一块阳光先到'],[5,10.49,'steps','脚步经过墙角'],[10.49,15.49,'belly','翻开的白肚皮'],[15.49,20.44,'pass','只看见跑过的影子'],[20.44,25.06,'curve','跑道弧线与猫尾呼应'],[25.06,30.38,'touch','手停在猫面前'],[30.38,35.01,'light','同一块光从清晨走到傍晚'],[35.01,39.96,'back','坐过的人与留下的位置'],[39.96,44.91,'shadow','树影经过，猫不动'],[44.91,49.55,'steps2','另一双鞋经过'],
[49.55,54.84,'orbit','跑一圈，睡一觉'],[54.84,59.55,'lane','跑过弯道'],[59.55,64.76,'orbit2','一圈成为一年'],[64.76,69.4,'corner','墙角仍然留着阳光'],[69.4,74.2,'window','风把叶影送进窗边'],[74.2,79.48,'reflect','水里的人影与一片叶子'],
[79.48,84.64,'goodbye','熟悉的鞋与背包离开'],[84.64,89.45,'empty','空出来的一小段跑道'],[89.45,94.52,'newhand','新来的一只手'],[94.52,98.61,'stretch','猫伸腰，时间继续'],[98.61,104.37,'orbit3','另一届人的一圈'],[104.37,109.07,'lane2','背影出了画面'],[109.07,114.29,'season','树叶变色，墙角不变'],[114.29,119.54,'back2','留下一个坐过的位置'],
[119.54,124.30,'shadow','影子缓慢覆盖旧墙'],[124.30,129.24,'trace','手中的照片只剩一条弧线'],[129.24,134.27,'corner','午后的呼吸'],[134.27,138.98,'echo','脚步成为余下的影子'],[138.98,144.29,'orbit4','新的圈从旧的圈开始'],[144.29,149.07,'lane3','一个人轻快地经过'],[149.07,154.17,'orbit5','圈继续，猫睡着'],[154.17,159.48,'touch2','伸来的手轻轻收回'],[159.48,164.43,'steps3','新的鞋，熟悉的路径'],[164.43,169.8,'settle','翻身落回同一块光'],[169.8,186.558435,'ending','墙角长镜头，电影式片尾'],[186.558435,189.558435,'real','回到真实的猫']
].map(([from,to,view,note])=>({from,to,view,note}));
function scene(s,T,assets){const u=clamp((T-s.from)/(s.to-s.from));switch(s.view){
 case'corner':corner(T,{dusk:T>60?.35:0});cat(1380,800,1.05,T);break;
 case'steps':case'steps2':case'steps3':base(C.blue);for(let i=0;i<2;i++)curve(`M -10 ${840+i*145} Q 1100 ${530+i*130} 1930 ${720+i*130}`,C.light,5);footstep((T-s.from)-1,-100,.95,s.view==='steps2'?1:0);if(s.view==='steps3')fallenLeaf(1500,810,.6);break;
 case'belly':corner(T);cat(1310,800,1.2,T,'roll',u/.28);break;
 case'pass':passingShadow(T,u);break;
 case'curve':blueCurve(T,u);break;
 case'touch':case'newhand':case'touch2':corner(T,{dusk:.13});cat(1380,800,1.08,T,'awake');hand(T,1140,715,1.1,Math.sin(u*Math.PI));break;
 case'light':corner(T,{dusk:u});cat(1380,800,1.05,T);break;
 case'back':case'back2':corner(T,{dusk:.3});cat(1390,800,1.0,T);if(u<.6){ctx.save();ctx.globalAlpha=1-smooth((u-.35)/.25);sittingBack(630,786,.9,T,s.view==='back2');ctx.restore()}break;
 case'shadow':shadows(T,u);break;
 case'orbit':case'orbit2':case'orbit3':case'orbit4':case'orbit5':orbit(T,u,s.view==='orbit2'?2:s.view==='orbit3'?1:s.view==='orbit4'?2:s.view==='orbit5'?1:0);break;
 case'lane':case'lane2':case'lane3':lane(T,u,{dusk:s.view==='lane2',final:s.view==='lane3'});break;
 case'window':window(T,u);break;
 case'reflect':reflection(T,u);break;
 case'goodbye':goodbye(T,u);break;
 case'empty':lane(T,u,{empty:true,dusk:true});fallenLeaf(1080+u*90,710,u);break;
 case'stretch':corner(T);cat(1380,800,1.07,T,'stretch',u);break;
 case'season':shadows(T,u,{autumn:true});break;
 case'trace':base();ctx.save();ctx.translate(980,505);ctx.rotate(-.055);path('M -520 -320 L 530 -301 L 511 344 L -528 326Z',C.light,'#b4ae96',1.5);ctx.beginPath();ctx.rect(-478,-269,955,525);ctx.clip();ctx.fillStyle=C.blue;ctx.fillRect(-480,-270,960,530);curve('M -630 218 Q -100 -299 620 94',C.light,8);ctx.restore();hand(T,420,790,1.0);break;
 case'echo':passingShadow(T,u);break;
 case'settle':corner(T,{dusk:.5});cat(1380,800,1.05,T,u<.45?'roll':'sleep',1-smooth(u/.45));break;
 case'ending':corner(T,{dusk:.45,quiet:true});leaves(T,0,.18);cat(1380,800,1.05,T);if(T>176){ctx.save();ctx.globalAlpha=smooth((T-176)/2);txt('一圈又一圈',230,485,50,'#535d58');txt('谨以此片，献给中国药科大学建校90周年',234,542,25,'#6e7569');ctx.restore()}break;
 case'real':base('#263c43');const im=assets.real,hh=884,ww=hh*im.width/im.height;ctx.drawImage(im,(W-ww)/2,35,ww,hh);txt('献给药大田径场的那只猫。',960,1003,34,C.light,'center');break;
 }}
export function draw(T,assets,lyrics,subtitles=true){const i=shots.findIndex(s=>T>=s.from&&T<s.to),s=shots[i<0?shots.length-1:i];ctx.save();ctx.lineCap='round';ctx.lineJoin='round';scene(s,T,assets);
 // Shape-led transitions only at the three choruses: the lane closes into a loop.
 if([49.55,98.61,138.98].includes(s.from)&&T-s.from<.45){const k=smooth((T-s.from)/.45);ctx.strokeStyle=C.paper;ctx.lineWidth=(1-k)*1100;ctx.beginPath();ctx.ellipse(1070,505,880,570,-.18,0,Math.PI*2);ctx.stroke()}
 ctx.globalAlpha=.7;ctx.drawImage(paper,0,0);ctx.globalAlpha=1;
 if(subtitles){const l=lyrics.find(l=>T>=l.t&&T<l.end);if(l){ctx.globalAlpha=smooth((T-l.t)/.16)*(1-smooth((T-l.end+.16)/.16));const blue=['steps','steps2','steps3','reflect'].includes(s.view);txt(l.text,180,997,37,blue?C.light:C.ink)}}ctx.restore();}
