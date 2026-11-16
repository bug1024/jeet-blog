// The song is the clock; scene drawing lives in v7/scenes.js.
// The LRC starts sit three beats (60/96.8 s each) ahead of the sung lines; the picture follows the voice.
const LAG=3*60/96.8,SONG=186.558435,DURATION=190.558435+LAG;
const canvas=document.querySelector('#screen'),c=canvas.getContext('2d');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const status=document.querySelector('#status');
const version=new URLSearchParams(location.search).get('v')||'v7-realtime';
const {prepare,draw,shots}=await import('./v7/scenes.js?v='+version);
const lyrics=await fetch('lyrics.json?v='+version).then(r=>r.json());
await Promise.all([document.fonts.load('40px Film'),document.fonts.load('40px VerseHand')]);
await prepare(c,version);
export function frame(T,subtitles=true){return draw(clamp(T,0,DURATION-.001)-LAG,lyrics,subtitles)}
window.mvCapture={frame,duration:DURATION,songDuration:SONG,fps:24,shots};
status.hidden=true;
if(new URLSearchParams(location.search).has('capture')){document.querySelector('#start').hidden=true;document.querySelector('.bar').hidden=true;frame(0);document.documentElement.dataset.ready='1'}else startPlayer();
function startPlayer(){const root=document.querySelector('#mv'),audio=document.querySelector('#song'),start=document.querySelector('#start'),play=document.querySelector('#play'),seek=document.querySelector('#seek'),tm=document.querySelector('#time'),subs=document.querySelector('#subs'),full=document.querySelector('#full');let on=false,playing=false,cursor=0,endStart=0,id=0,show=true,idleTimer,lastPaint=-Infinity;
root.classList.add('poster');frame(0);seek.min=0;seek.max=DURATION;document.querySelector('#duration').textContent=`${Math.floor(DURATION/60)}:${String(Math.floor(DURATION%60)).padStart(2,'0')}`;
function draw(){frame(cursor,show);seek.value=cursor;tm.textContent=`${Math.floor(cursor/60)}:${String(Math.floor(cursor%60)).padStart(2,'0')}`}
function sync(){root.classList.toggle('playing',playing);play.textContent=playing?'Ⅱ':'▶';play.setAttribute('aria-label',playing?'暂停':'播放')}
function loop(now){if(!playing)return;if(audio.ended||cursor>=SONG){if(!endStart)endStart=now;cursor=Math.min(DURATION,SONG+(now-endStart)/1000)}else cursor=audio.currentTime;if(now-lastPaint>=1000/24||cursor>=DURATION){draw();lastPaint=Number.isFinite(lastPaint)?now-(now-lastPaint)%(1000/24):now}if(cursor>=DURATION){playing=false;audio.pause();root.classList.remove('idle');sync();return}id=requestAnimationFrame(loop)}
async function toggle(){if(playing){playing=false;audio.pause();cancelAnimationFrame(id);sync();return}if(cursor>=DURATION){cursor=0;audio.currentTime=0;endStart=0}status.hidden=true;try{if(cursor<SONG){audio.currentTime=cursor;await audio.play()}else endStart=performance.now()-(cursor-SONG)*1000;playing=true;start.hidden=true;root.classList.remove('poster');sync();idle();cancelAnimationFrame(id);id=requestAnimationFrame(loop)}catch{status.textContent='暂时无法播放，请重试';status.hidden=false}}
start.onclick=toggle;play.onclick=toggle;canvas.onclick=()=>{if(!start.hidden)return;toggle()};audio.onpause=()=>{if(!audio.ended&&cursor<SONG){playing=false;root.classList.remove('idle');sync()}};audio.onerror=()=>{status.textContent='音频加载失败，请刷新重试';status.hidden=false};seek.oninput=()=>{cursor=+seek.value;endStart=0;if(cursor<SONG){audio.currentTime=cursor;if(playing)audio.play().catch(()=>{})}else{audio.pause();if(playing)endStart=performance.now()-(cursor-SONG)*1000}draw()};subs.onclick=()=>{show=!show;subs.setAttribute('aria-pressed',String(show));draw()};
function immersive(on){root.classList.toggle('immersive',on);full.setAttribute('aria-label',on?'退出全屏':'全屏');parent.postMessage({type:'round-and-round:immersive',on},location.origin)}
full.onclick=async()=>{if(document.fullscreenElement)return document.exitFullscreen();if(root.classList.contains('immersive'))return immersive(false);try{await root.requestFullscreen()}catch{immersive(true)}};
addEventListener('keydown',e=>{if(e.target.closest('button,input'))return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key==='c')subs.click();if(e.key==='f')full.click();if(e.key==='Escape')immersive(false);if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek.value=clamp(cursor+(e.key==='ArrowRight'?5:-5),0,DURATION);seek.oninput()}});
function idle(){root.classList.remove('idle');clearTimeout(idleTimer);if(playing)idleTimer=setTimeout(()=>root.classList.add('idle'),2800)}root.onpointermove=idle;root.onpointerdown=idle;root.onfocusin=idle;document.documentElement.dataset.ready='1';
}
