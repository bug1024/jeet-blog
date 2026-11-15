// Captions inherit the movement of the current motif. They settle before the reading hold.
const plans=[
 [220,540,'wind','left',39,'#414f4b'],[1430,455,'breath','center',38,'#414f4b'],
 [900,330,'steps','left',37,'#414f4b'],[1430,904,'roll','center',38,'#fbf4df'],
 [270,885,'rail','left',39,'#fbf4df'],[1425,475,'quiet','center',38,'#414f4b'],
 [300,535,'reach','left',38,'#414f4b'],[1420,910,'blink','center',38,'#fbf4df'],
 [270,255,'flip','left',40,'#414f4b'],[1410,310,'flip','center',40,'#414f4b'],
 [180,440,'water','left',39,'#414f4b'],[1450,875,'depart','center',39,'#414f4b'],
 [1410,470,'breath','center',38,'#414f4b'],[430,545,'shadow','left',38,'#414f4b'],
 [250,950,'steps','left',38,'#fbf4df'],[1425,490,'return','center',39,'#414f4b'],
 // Chorus one: lines inhabit the inner bank, the sky and the departing lane.
 [550,345,'rail','center',39,'#414f4b'],[1310,312,'breath','center',38,'#414f4b'],
 [360,970,'depart','left',39,'#fbf4df'],[1310,350,'breath','center',38,'#414f4b'],
 [420,945,'rail','left',39,'#fbf4df'],[1360,260,'shadow','center',38,'#414f4b'],
 [370,335,'wind','left',38,'#414f4b'],[1240,970,'quiet','center',38,'#fbf4df'],
 // Verse three: keep the bench's empty place and the new encounter unobstructed.
 [240,405,'depart','left',39,'#414f4b'],[1210,350,'quiet','center',38,'#414f4b'],
 [240,940,'wind','left',39,'#fbf4df'],[1300,360,'shadow','center',38,'#414f4b'],
 [260,460,'steps','left',39,'#414f4b'],[1450,420,'reach','center',38,'#414f4b'],
 [280,940,'roll','left',39,'#fbf4df'],[1370,315,'steps','center',38,'#414f4b'],
 // Chorus two: rings, leaves and the margins of an open book.
 [280,310,'rail','left',39,'#414f4b'],[1420,330,'breath','center',38,'#414f4b'],
 [250,360,'depart','left',39,'#414f4b'],[1400,940,'breath','center',38,'#fbf4df'],
 [240,340,'flip','left',39,'#414f4b'],[1390,265,'wind','center',38,'#414f4b'],
 [300,930,'steps','left',39,'#fbf4df'],[1360,940,'depart','center',38,'#fbf4df'],
 // Bridge: text sits outside the memory frame, then follows its unthreaded edge.
 [1270,330,'shadow','center',39,'#414f4b'],[1240,920,'flip','center',38,'#fbf4df'],
 [1250,300,'steps','center',39,'#414f4b'],[260,930,'depart','left',38,'#fbf4df'],
 [260,420,'quiet','left',39,'#414f4b'],[1430,465,'wind','center',38,'#414f4b'],
 [280,930,'steps','left',39,'#fbf4df'],[880,365,'water','center',38,'#414f4b'],
 // Final chorus: a visual rhyme, with different entry paths from chorus one.
 [510,340,'steps','center',39,'#414f4b'],[1300,300,'breath','center',38,'#414f4b'],
 [250,960,'depart','left',39,'#fbf4df'],[1330,350,'return','center',38,'#414f4b'],
 [250,945,'rail','left',39,'#fbf4df'],[1410,300,'shadow','center',38,'#414f4b'],
 [230,480,'depart','left',39,'#414f4b'],[1330,360,'return','center',38,'#414f4b'],
 // Outro: fewer movements, longer holds, let the picture come to rest.
 [270,470,'wind','left',39,'#414f4b'],[1330,400,'steps','center',38,'#414f4b'],
 [270,930,'roll','left',39,'#fbf4df'],[1425,475,'quiet','center',38,'#414f4b']
];
const clamp=x=>Math.max(0,Math.min(1,x));const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function drawCaption(c,T,lyrics){const i=lyrics.findIndex(l=>T>=l.t&&T<l.end);if(i<0||i>=plans.length)return null;const l=lyrics[i],[px,py,kind,align,size,color]=plans[i];const age=T-l.t,dur=l.end-l.t,enter=ease(age/.45),exit=ease((age-dur+.25)/.25);let x=px,y=py,angle=0,arc=0,scaleY=1;
 if(kind==='wind'){x+=enter*90;y-=enter*25;arc=10*Math.sin(enter*Math.PI*.5)}
 if(kind==='steps'){y-=Math.sin(enter*Math.PI)*14}
 if(kind==='roll'){angle=(1-enter)*.085;arc=enter*9}
 if(kind==='rail'){x+=enter*40;arc=-20*enter}
 if(kind==='reach'){x+=enter*17;angle=-.025*(1-enter)}
 if(kind==='blink'){scaleY=1-exit*.6}
 if(kind==='flip'){scaleY=.12+.88*enter;y-=12*enter}
 if(kind==='water'){arc=Math.sin(T*.8)*3;y+=Math.sin(T*.7)*2}
 if(kind==='depart'){x-=enter*55;y-=enter*8}
 if(kind==='shadow'){angle=-.10+enter*.035;y-=enter*12}
 if(kind==='return'){x+=enter*12;arc=-5*enter}
 c.save();c.font=`${size}px VerseHand,"PingFang SC",sans-serif`;const chars=[...l.text];const widths=chars.map(ch=>c.measureText(ch).width+2.6),total=widths.reduce((a,b)=>a+b,0);if(align==='center')x-=total/2;x=Math.max(96,Math.min(x,1824-total));c.translate(x,y);c.rotate(angle);c.scale(1,scaleY);c.fillStyle=color;c.textAlign='left';let dx=0;
 for(let j=0;j<chars.length;j++){const f=(dx+widths[j]/2)/total;const delay=(kind==='steps'?.027:.012)*j;const k=ease((age-delay)/.24);const lift=(1-k)*(kind==='flip'?18:kind==='wind'?7:5);c.globalAlpha=k*(1-exit);c.save();c.translate(dx,-Math.sin(f*Math.PI)*arc+lift);c.fillText(chars[j],0,0);c.restore();dx+=widths[j]}
 c.restore();return {index:i,kind,x,y,width:total,height:size,angle};}
