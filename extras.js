// აქ შეცვალე: სახელები, წერილი და ფოტოები
const PERSONAL = {
  names: "დაიებო",            
  letter: "გილოცავთ 2027 წელს! ვიმედოვნებ რომ ეს წელი იქნება წარმატებული და რაც ჩაგიფიქრებიათ იმას მიაღწევთ. ბედნიერები იყავით!",
  photos: []                       // მაგ. ["photo1.jpg","photo2.jpg"] (ფაილები index.html-ის გვერდით)
};
const el=(tag,id,text,parent=document.body)=>{const e=document.createElement(tag); if(id)e.id=id; e.textContent=text||''; parent.appendChild(e); return e;};
const fx=el('canvas','fx'), ctx=fx.getContext('2d');
const fit=()=>{fx.width=innerWidth; fx.height=innerHeight}; addEventListener('resize',fit); fit();

// ბარათი
const openBtn=el('button','letterBtn','💌'), card=el('div','card');
openBtn.className='btn';
el('h2','',PERSONAL.names,card); el('p','',PERSONAL.letter,card); el('small','','',card);
openBtn.onclick=()=>card.classList.toggle('on'); card.onclick=()=>card.classList.remove('on');
document.addEventListener('click',e=>{
  if(card.classList.contains('on')&&!e.target.closest('#letterBtn,#card')) card.classList.remove('on');
});
setTimeout(()=>card.classList.add('on'),10000);

// მუსიკა: Jingle Bells ზარების ხმით
const musicBtn=el('button','musicBtn','🔇'); musicBtn.className='btn';
const F={C:523.25,D:587.33,E:659.25,F:698.46,G:783.99};
const song="E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2".split(' ');
let audio, timer, i=0;
function note(){
  const n=song[i++%song.length], beats=parseFloat(n.slice(1)), now=audio.currentTime;
  for(const [mult,vol] of [[1,.12],[2,.04]]){
    const o=audio.createOscillator(), g=audio.createGain();
    o.frequency.value=F[n[0]]*mult; g.gain.setValueAtTime(vol,now); g.gain.exponentialRampToValueAtTime(.001,now+1.1);
    o.connect(g).connect(audio.destination); o.start(now); o.stop(now+1.2);
  }
  timer=setTimeout(note,beats*360);
}
musicBtn.onclick=()=>{
  if(timer){clearTimeout(timer); timer=null; musicBtn.textContent='🔇'; return;}
  audio=audio||new (window.AudioContext||window.webkitAudioContext)(); audio.resume();
  musicBtn.textContent='🔊'; note();
};

// ნაწილაკები: ფოიერვერკი, გულები და ფურცლები
let bits=[], rockets=[], flashes=[], nextSide='left';
function burst(x,y,n,hearts){
  if(!hearts) flashes.push({x,y,life:1});
  for(let k=0;k<n;k++){
    const a=Math.random()*Math.PI*2;
    const v=hearts?1+Math.random()*2.5:2.4+Math.random()*2.8;
    bits.push({x,y,prevX:x,prevY:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,
      decay:hearts ? .012 : .006+Math.random()*.002,gravity:hearts ? .03 : .075,
      drag:hearts ? .985 : .992,firework:!hearts,
      ch:hearts?(k%3?'❤':'❀'):null,
      color:hearts?`hsl(340,95%,${60+Math.random()*25}%)`:null,
      hue:hearts?340:Math.random()*8-4,fadeHue:28,size:1.5+Math.random()*2.5});
  }
}
function launchRocket(){
  const side=nextSide;
  nextSide=side==='left'?'right':'left';
  const left=side==='left', startX=innerWidth*(left ? .12+Math.random()*.02 : .92+Math.random()*.015);
  const y=innerHeight+8, targetY=innerHeight*(.2+Math.random()*.22), vy=-8.5;
  const targetX=startX+(left?-1:1)*innerWidth*(.015+Math.random()*.025);
  rockets.push({x:startX,y,prevX:startX,prevY:y,vx:(targetX-startX)/((y-targetY)/-vy),vy,targetY,side});
}
addEventListener('pointerdown',e=>{ if(!e.target.closest('.btn,#card,#countdownOverlay')) burst(e.clientX,e.clientY,14,true); });
let lastFrame=performance.now();
(function draw(now=performance.now()){
  const frameScale=Math.max(0,(now-lastFrame)/16.667);
  lastFrame=now;
  ctx.clearRect(0,0,fx.width,fx.height);
  for(const r of rockets){
    r.prevX=r.x; r.prevY=r.y;
    r.x+=r.vx*frameScale; r.y+=r.vy*frameScale;
    ctx.globalAlpha=1; ctx.shadowColor='#ff7136'; ctx.shadowBlur=12;
    ctx.strokeStyle='#ffad45'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(r.prevX,r.prevY); ctx.lineTo(r.x,r.y); ctx.stroke();
    ctx.fillStyle='#fff2a6'; ctx.beginPath(); ctx.arc(r.x,r.y,2.5,0,Math.PI*2); ctx.fill();
    bits.push({x:r.x,y:r.y,prevX:r.x,prevY:r.y,vx:(Math.random()-.5)*.8,vy:.8+Math.random(),
      life:.65,decay:.035,gravity:.025,drag:.97,ch:null,hue:28+Math.random()*5,fadeHue:28,size:1+Math.random()});
    if(r.y<=r.targetY){ burst(r.x,r.y,75,false); r.done=true; }
  }
  rockets=rockets.filter(r=>!r.done);
  for(const f of flashes){
    const radius=8+(1-f.life)*34;
    const glow=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,radius);
    glow.addColorStop(0,`rgba(255,255,240,${f.life})`);
    glow.addColorStop(.28,`rgba(255,48,30,${f.life*.85})`);
    glow.addColorStop(1,'rgba(255,0,0,0)');
    ctx.globalAlpha=1; ctx.fillStyle=glow;
    ctx.beginPath(); ctx.arc(f.x,f.y,radius,0,Math.PI*2); ctx.fill();
    f.life-=.2*frameScale;
  }
  flashes=flashes.filter(f=>f.life>0);
  for(const p of bits){
    p.prevX=p.x; p.prevY=p.y;
    p.x+=p.vx*frameScale; p.y+=p.vy*frameScale+.5*p.gravity*frameScale*frameScale;
    p.vy+=p.gravity*frameScale;
    const drag=Math.pow(p.drag||.985,frameScale);
    p.vx*=drag; p.vy*=drag; p.life-=p.decay*frameScale;
    ctx.globalAlpha=Math.max(0,p.life);
    if(p.ch){
      ctx.fillStyle=p.color; ctx.font='20px serif'; ctx.fillText(p.ch,p.x,p.y);
    }else{
      const fade=1-p.life, hue=(p.hue-fade*p.fadeHue+360)%360, light=p.firework?55+fade*19:57+fade*16;
      const color=`hsl(${hue},100%,${light}%)`;
      ctx.shadowColor=color; ctx.shadowBlur=(p.firework?3:9)*p.life;
      ctx.strokeStyle=color; ctx.lineWidth=Math.max(.7,p.size*p.life);
      ctx.beginPath(); ctx.moveTo(p.prevX,p.prevY); ctx.lineTo(p.x,p.y); ctx.stroke();
      ctx.fillStyle=color; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(.8,p.size*p.life),0,Math.PI*2); ctx.fill();
    }
  }
  ctx.globalAlpha=1; ctx.shadowBlur=0;
  bits=bits.filter(p=>p.life>0);
  requestAnimationFrame(draw);
})();
setTimeout(()=>{launchRocket(); for(let k=1;k<4;k++) setTimeout(launchRocket,k*650);},0);

// ახალი წლის დადგომისას ფოიერვერკი იწყება (მნახველის ადგილობრივი დროით)
const midnight=new Date(CONFIG.year,0,1).getTime();
const countdown=document.getElementById('countdownOverlay');
const countdownUnits=Object.fromEntries(
  [...document.querySelectorAll('#countdownTimer [data-unit]')].map(el=>[el.dataset.unit,el])
);
(function tick(){
  const remaining=Math.max(0,Math.floor((midnight-Date.now())/1000));
  if(remaining){
    if(countdown){
      countdownUnits.days.textContent=String(Math.floor(remaining/86400));
      countdownUnits.hours.textContent=String(Math.floor(remaining/3600)%24).padStart(2,'0');
      countdownUnits.minutes.textContent=String(Math.floor(remaining/60)%60).padStart(2,'0');
      countdownUnits.seconds.textContent=String(remaining%60).padStart(2,'0');
    }
    setTimeout(tick,1000);
    return;
  }
  if(countdown) countdown.classList.add('hidden');
  setInterval(()=>{if(!document.hidden) launchRocket()},1100);
})();

// ფოტოები
PERSONAL.photos.forEach((src,k)=>{
  const img=el('img'); img.src=src; img.className='photo'; img.alt='';
  img.style[k%2?'right':'left']='4%'; img.style.top=(20+(k>>1)*27)%75+'%';
  img.style.transform=`rotate(${k%2?6:-6}deg)`;
  setTimeout(()=>img.classList.add('on'),9000+k*900);
});
