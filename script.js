const CONFIG = {
  greeting: "Happy New 2027 Year Sisters!",
  year: 2027,
  roseColor: "#C8102E",
  tulipColor: "#2878FF",
  wrappingColor: "#F5A3C7",
  snowEnabled: true,
  particleCount: 110000,
  animationDuration: 10000
};

const V=(x,y,z)=>new THREE.Vector3(x,y,z), R=Math.random, TAU=Math.PI*2;
const col=h=>new THREE.Color(h), WHITE=col('#ffffff'), BLACK=col('#000000');
const title=document.getElementById('greeting');
title.textContent=CONFIG.greeting+' ❤️';

let renderer;
try{ renderer=new THREE.WebGLRenderer({antialias:true,alpha:true}); }
catch(e){ title.classList.add('on'); throw e; } // WebGL-ის გარეშე მხოლოდ მილოცვა ჩანს
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
document.body.insertBefore(renderer.domElement,title);
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(35,1,.1,100);
const DENSITY=CONFIG.particleCount/110000*(Math.min(innerWidth,innerHeight)<600?.55:1);
const TILT=new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-35*Math.PI/180);
const LIGHT=V(-.45,.65,.62).normalize();

const uniforms={time:{value:0},scale:{value:1}};
function material(isPoint,glow){
  return new THREE.ShaderMaterial({uniforms,vertexColors:true,transparent:true,side:THREE.DoubleSide,
    depthWrite:!glow,blending:glow?THREE.AdditiveBlending:THREE.NormalBlending,
    vertexShader:`attribute vec3 from;attribute float delay,size,sparklePhase,sparkleStrength;uniform float time,scale;varying vec3 c;varying float a;
    void main(){float t=clamp((time-delay)/2.5,0.,1.);float k=1.-pow(1.-t,3.);float glintStart=4.;
    a=sparklePhase>=0.?step(glintStart,time):t;
    float phase=sparklePhase>=0.?sparklePhase:position.x*37.+position.y*53.;
    float start=sparklePhase>=0.?glintStart:3.;
    float tw=pow(max(0.,sin(time*1.7+phase)),40.)*step(start,time);
    c=sparkleStrength<0.?color:(sparklePhase>=0.?color*sparkleStrength*(.7+.3*tw):color+tw*.5);
    vec4 mv=modelViewMatrix*vec4(mix(from,position,k),1.);gl_Position=projectionMatrix*mv;
    gl_PointSize=size*scale/-mv.z;}`,
    fragmentShader:`varying vec3 c;varying float a;void main(){${isPoint?`float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
    gl_FragColor=vec4(c,a*${glow?'.09*(1.-d)':'(1.-smoothstep(.6,1.,d))'});`:'gl_FragColor=vec4(c,a*a);'}}`});
}
const buf=()=>({position:[],color:[],from:[],delay:[],size:[],sparklePhase:[],sparkleStrength:[]});
const solid=buf(), dots=buf(), halo=buf();
function push(b,p,c,from,delay,size,sparklePhase=-1,sparkleStrength=1){
  b.position.push(p.x,p.y,p.z); b.color.push(c.r,c.g,c.b); b.from.push(from.x,from.y,from.z);
  b.delay.push(delay); b.size.push(size); b.sparklePhase.push(sparklePhase); b.sparkleStrength.push(sparkleStrength);
}
function light(n,base){
  const d=Math.abs(n.dot(LIGHT));
  return base.clone().multiplyScalar(.42+.75*d).lerp(WHITE,Math.pow(d,14)*.18);
}
const scatter=p=>p.clone().add(V(R()-.5,R()-.5,R()-.5).multiplyScalar(4));

// ზედაპირი f(u:-1..1, v:0..1): მუქი საფუძველი + მანათობელი წერტილები ზემოდან
function sheet(f,color,delay,count,o={}){
  const at=(u,v)=>f(u,v).applyQuaternion(TILT);
  const normal=(u,v,p)=>at(u+.02,v).sub(p).cross(at(u,v+.02).sub(p)).normalize();
  const nu=o.nu||12, nv=o.nv||10, origin=(o.origin||at(0,0)).clone();
  if(!o.noBase){
    const grid=[];
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){
      const u=i/nu*2-1, v=j/nv, p=at(u,v);
      grid.push([p,light(normal(u,v,p),color(u,v)).multiplyScalar(o.shade||.7)]);
    }
    for(let j=0;j<nv;j++) for(let i=0;i<nu;i++){
      const a=j*(nu+1)+i, b=a+nu+1;
      for(const k of [a,a+1,b,a+1,b+1,b]) push(solid,grid[k][0],grid[k][1],origin,delay,0);
    }
  }
  const n=Math.round(count*DENSITY);
  for(let i=0;i<n;i++){
    const rim=R()<(o.rim??.13), u=R()*2-1, v=rim?1-R()*.015:Math.sqrt(R());
    const p=at(u,v), nr=normal(u,v,p), c=light(nr,color(u,v));
    if(rim) c.lerp(o.rimTo||WHITE,o.rimTo?.7:.32);
    if(nr.z<0) nr.negate();
    p.addScaledVector(nr,.012);
    if(o.fuzz) p.add(V(R()-.5,R()-.5,R()-.5).multiplyScalar(o.fuzz*(rim?1.8:1))); // ფუმფულა ზედაპირი
    if(o.snow&&nr.y>.55&&R()<o.snow) c.lerp(WHITE,.75);
    const s=(o.size||.027)*(.7+R()*.6);
    const sparkle=o.sparkle;
    push(dots,p,c,scatter(p),delay+R()*.5,s,-1,sparkle?-1:1);
    if(sparkle&&R()<sparkle.rate&&(rim||R()<.15)){
      const brightness=sparkle.min+R()*(sparkle.max-sparkle.min);
      push(dots,p.clone().addScaledVector(nr,.018),WHITE,scatter(p),delay+R()*.5,s*1.3,R()*TAU,brightness);
    }
    if(!o.noHalo&&R()<.05) push(halo,p,c,p,delay+1,s*6);
  }
}
function frame(dir){
  const n=dir.clone().normalize(), a=V(0,0,1).cross(n);
  if(a.lengthSq()<.01) a.set(1,0,0);
  a.normalize(); return [a,n,n.clone().cross(a)];
}
const place=(c,[a,n,b],r,th,h)=>c.clone().addScaledVector(a,r*Math.cos(th)).addScaledVector(b,r*Math.sin(th)).addScaledVector(n,h);

function rose(c,size,dir,delay){
  const f=frame(dir), base=col(CONFIG.roseColor), origin=c.clone().applyQuaternion(TILT);
  // [ფურცლების რაოდენობა, რადიუსი, სიმაღლე, სიგანე, გადაშლა]
  [[3,.12,.68,1.16,.28],[3,.25,.62,1.12,.22],[4,.42,.54,.9,.18],
    [5,.62,.46,.74,.35],[5,.82,.37,.72,.65],[5,1,.25,.7,.95]]
  .forEach(([n,rad,top,half,open],j)=>{
    for(let i=0;i<n;i++){
      const th=i*TAU/n+(j%2)*Math.PI/n+(R()-.5)*.18, wob=.94+R()*.12;
      sheet((u,v)=>{
        const curl=Math.max(0,v-.68)**2/.1*open;
        const width=.72+.28*Math.pow(v,.7);
        const a=th+u*half*width+Math.sign(u)*curl*.1;
        const r=size*(rad*wob*Math.pow(Math.sin(v*1.45),.6)*(1+.1*u*u)+curl*.2+.03);
        const h=size*(-.38+(top+.38)*Math.pow(v,1.1)*(1-.18*u**4)*wob+.18*u*u*Math.sin(Math.PI*v)-curl*.14-.08*open*Math.exp(-u*u*16)*v**6);
        return place(c,f,r,a,h);
      },(u,v)=>base.clone().lerp(BLACK,Math.min(.9,.85*Math.pow(1-v,1.3)+.1*(j%2)+.18*Math.abs(u)**3)),
      delay,j<2?6:12,{origin,nu:16,nv:14,rim:.2,rimTo:col('#ff5c6e'),noHalo:true,size:.022,
        sparkle:{rate:.055,min:.55,max:1}});
    }
  });
}
function tulip(c,len,dir,delay){
  const f=frame(dir), base=col(CONFIG.tulipColor), origin=c.clone().applyQuaternion(TILT);
  for(let i=0;i<6;i++){
    const th=i*TAU/6, out=i%2?1:.86;
    sheet((u,v)=>{
      const a=th+u*.68*Math.sqrt(Math.max(0,1-v**5));
      const r=len*.37*out*Math.pow(Math.sin(Math.PI*(.05+v*.71)),.75);
      return place(c,f,r,a,len*(v*(1-.15*u*u)-.45));
    },(u,v)=>base.clone().lerp(BLACK,.75*(1-v)).lerp(col('#b9e2ff'),Math.max(0,v-.72)*2.2*(1-Math.abs(u)*.5)),
    delay,800,{origin,snow:.05,rim:.1});
  }
}
const neck=V(0,-1.55,0), green=col('#2f8a52');
function stem(end,delay){
  const low=V((R()-.5)*1.1,-3.7-R()*.3,(R()-.5)*.6);
  const curve=new THREE.CatmullRomCurve3([low,neck.clone().add(V((R()-.5)*.2,0,(R()-.5)*.2)),neck.clone().lerp(end,.55),end]);
  const f=frame(end.clone().sub(low));
  sheet((u,v)=>place(curve.getPoint(Math.min(1,Math.max(0,v))),f,.032,u*Math.PI,0),()=>green,delay,260,{nu:6,nv:24,rim:0,size:.022});
}

// ყვავილები: [x, y, z, ზომა]
const roses=[[0,1.25,1.1,.72],[-1.05,.75,.75,.62],[1.05,.8,.75,.64],[-.55,2.1,.55,.6],[.7,2.15,.5,.62],
  [-1.6,1.7,.1,.52],[1.65,1.8,.05,.54],[0,.25,1.15,.52],[.05,2.9,-.1,.52]];
const tulips=[[-1.3,2.65,-.1],[1.25,2.85,-.15],[-2.15,.95,.15],[2.2,1.05,.1],[-.65,3.35,-.45],[.75,3.55,-.5],
  [-2.05,2.2,-.45],[2.2,2.35,-.45],[.1,3.25,-.2]];
const heart=V(0,.3,-.5);
const blooms=roses.map(([x,y,z,q])=>({p:V(x*1.1,y+.45,z+.2),r:q*.95}))
  .concat(tulips.map(([x,y,z])=>({p:V(x,y+.35,z),r:.36})));
const core=V(0,2.05,.3);
for(let step=0;step<300;step++){
  if(step<240) blooms.forEach((b,i)=>{ const k=i<roses.length?.014:.005; b.p.x+=(core.x-b.p.x)*k; b.p.y+=(core.y-b.p.y)*k; });
  for(let i=0;i<blooms.length;i++) for(let j=i+1;j<blooms.length;j++){
    const a=blooms[i], b=blooms[j], d=b.p.clone().sub(a.p).setZ(0), gap=(a.r+b.r)*.98-d.length();
    if(gap>0){ d.normalize().multiplyScalar(gap/2); a.p.sub(d); b.p.add(d); }
  }
}
roses.forEach(([x,y,z,s],i)=>{
  const p=blooms[i].p, dir=p.clone().sub(heart).normalize().add(V((i%3-1)*.25,.45,.5));
  rose(p,s*.95,dir,.55+i*.12); stem(p.clone().addScaledVector(dir.normalize(),-.4*s),.55+i*.12);
});
tulips.forEach(([x,y,z],i)=>{
  const p=blooms[roses.length+i].p, dir=p.clone().sub(heart).normalize().add(V(0,.25,.25)).normalize();
  tulip(p,.85,dir,.75+i*.12); stem(p.clone().addScaledVector(dir,-.38),.75+i*.12);
});
// ფოთლები
for(let i=0;i<11;i++){
  const a=-.5+i*.4, start=V(0,-.2,-.3), tip=V(Math.cos(a)*2.6,1+Math.sin(a)*2.3,-.4+R()*.4);
  const side=tip.clone().sub(start).cross(V(0,0,1)).normalize();
  sheet((u,v)=>start.clone().lerp(tip,v).addScaledVector(side,u*.36*Math.sin(Math.PI*Math.min(1,v))).add(V(0,0,.3*Math.sin(v*3.14)+.12*u*u)),
    (u,v)=>col('#0d3b27').lerp(col('#48b074'),v*.6+(Math.abs(u)<.08?.4:0)),1.35,500,{rim:.05});
}
// შესაფუთი ქაღალდი: ნაოჭები და ტალღოვანი კიდეები
const pink=col(CONFIG.wrappingColor), rose_gold=col('#e8a08c'), deep=col('#a93a70');
function paper(height,width,cut,delay,count,o){
  sheet((u,v)=>{
    const th=u*Math.PI+Math.PI, front=Math.pow(Math.max(0,Math.cos(th-Math.PI*2)),1.5);
    const z=Math.cos(th), x=Math.sin(th);
    const h=height*(1-cut*Math.max(0,z)+.1*Math.sin(th*4+1)*v+.05*Math.sin(th*9)*v);
    const r=.17+width*Math.pow(v,.85)*(1+.08*Math.sin(th*9)*v+.025*Math.sin(th*23+v*8));
    return V(x*r,neck.y+h*v,z*r*(z>0?.6:.75));
  },(u,v)=>deep.clone().lerp(pink,Math.min(1,v*1.3)).lerp(rose_gold,.22+.22*Math.sin(u*11)).lerp(deep,.28*(.5+.5*Math.sin(u*28+v*3))),
  delay,count,Object.assign({nu:96,nv:20,rim:.09,shade:1,snow:.12,origin:neck.clone().applyQuaternion(TILT)},o));
}
paper(3.2,2.3,.62,1.65,15000);
paper(3.5,2.6,.72,1.85,3000,{noBase:true,rim:.3});
paper(-1.5,.85,0,1.75,3500,{snow:0});
// ატლასის ბაფთა
const satin=col('#ff6fae');
function ribbon(pts,phase){
  const curve=new THREE.CatmullRomCurve3(pts.map(([x,y,z])=>neck.clone().add(V(x,y,z))));
  sheet((u,v)=>{
    const t=Math.min(1,Math.max(0,v)), side=curve.getTangent(t).cross(V(0,0,1)).normalize();
    const wave=Math.sin(t*34+phase)*.05*Math.sin(Math.PI*Math.min(1,t*1.15)); // ტალღები
    return curve.getPoint(t).addScaledVector(side,wave+u*.085).add(V(0,0,.045*Math.sin(t*34+phase+u*2)));
  },(u,v)=>satin.clone().lerp(WHITE,.4*Math.pow(.5+.5*Math.sin(v*34+phase),3)),
  2.2,3000,{nu:6,nv:120,rim:.25,size:.022,fuzz:.055});
}
// ერთი ბანტი: ორი ყულფი და ორი ჩამოშვებული ბოლო
for(const s of [-1,1]){
  ribbon([[0,0,.66],[s*.45,.45,.82],[s*1.05,.5,.85],[s*1.2,.08,.85],[s*.7,-.2,.85],[0,0,.7]],s);
  ribbon([[0,0,.66],[s*.28,-.45,.9],[s*.45,-.95,.95],[s*.75,-1.5,.95],[s*.7,-1.95,1]],s*2);
}
sheet((u,v)=>place(neck.clone().add(V(0,0,.66)),frame(V(0,1,0)),.17*Math.sin(v*Math.PI),u*Math.PI,-.17*Math.cos(v*Math.PI)),
  ()=>satin,2.3,700,{rim:0});
// ფხვიერი თოვლი ქაღალდის ქვედა კიდეზე
for(let i=0;i<4500*DENSITY;i++){
  const a=R()*TAU, v=.35+R()*.65, r=.2+1.9*v;
  const p=V(Math.sin(a)*r,neck.y+3*v*(1-.5*Math.max(0,Math.cos(a))),Math.cos(a)*r*.68).applyQuaternion(TILT);
  if(p.x<.4||p.y>.4) continue;
  p.y+=Math.abs(R()-R())*.12; p.z+=.04;
  push(dots,p,col('#eef5ff'),scatter(p),2.25+R(),.02+R()*.025);
}

function geometry(b){
  const g=new THREE.BufferGeometry();
  for(const k in b) g.setAttribute(k,new THREE.Float32BufferAttribute(b[k],k==='delay'||k==='size'||k==='sparklePhase'||k==='sparkleStrength'?1:3));
  return g;
}
const bouquet=new THREE.Group();
for(const o of [new THREE.Mesh(geometry(solid),material(false)),new THREE.Points(geometry(dots),material(true)),
  new THREE.Points(geometry(halo),material(true,true))]){o.frustumCulled=false; bouquet.add(o);}
scene.add(bouquet);

// თოვლი: შორეული მკვეთრი და ახლო, ბუნდოვანი ფიფქები
const cv=document.createElement('canvas'); cv.width=cv.height=64;
const cx=cv.getContext('2d'), gr=cx.createRadialGradient(32,32,0,32,32,32);
gr.addColorStop(0,'#fff'); gr.addColorStop(.4,'rgba(255,255,255,.6)'); gr.addColorStop(1,'rgba(255,255,255,0)');
cx.fillStyle=gr; cx.fillRect(0,0,64,64);
const sprite=new THREE.CanvasTexture(cv);
function snowLayer(n,size,opacity,speed,depth){
  const a=new Float32Array(n*3);
  for(let i=0;i<n;i++) a.set([(R()-.5)*20,(R()-.5)*14,depth+(R()-.5)*4],i*3);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(a,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({map:sprite,size,opacity,transparent:true,depthWrite:false}));
  p.frustumCulled=false; scene.add(p);
  return (dt,t)=>{
    for(let i=0;i<n;i++){
      a[i*3]+=(Math.sin(t*.7+i)*.25+Math.sin(t*.13)*.2)*dt; a[i*3+1]-=speed*(.6+i%7*.13)*dt;
      if(a[i*3+1]<-7) a[i*3+1]=7;
    }
    g.attributes.position.needsUpdate=true;
  };
}
const snow=CONFIG.snowEnabled?[snowLayer(700,.06,.75,.45,-3),snowLayer(220,.11,.9,.7,1),snowLayer(30,.45,.22,1.1,6)]:[];

let distance=16;
function resize(){
  const w=innerWidth,h=innerHeight, half=Math.tan(camera.fov*Math.PI/360);
  renderer.setSize(w,h); camera.aspect=w/h;
  distance=Math.max(4.6/half,3.5/(half*camera.aspect));
  camera.updateProjectionMatrix();
  uniforms.scale.value=h*renderer.getPixelRatio()/(2*half);
}
addEventListener('resize',resize); resize();

const clock=new THREE.Clock(), speed=10000/CONFIG.animationDuration;
let t=0;
setTimeout(()=>document.getElementById('glow').classList.add('on'),550);
(function loop(){
  const dt=Math.min(clock.getDelta(),.05); // ჩამალულ ჩანართში rAF თავად ჩერდება
  t+=dt*speed; uniforms.time.value=t;
  const k=Math.min(1,Math.max(0,(t-5)/3)), ease=k*k*(3-2*k);
  camera.position.set(0,-.55,distance*(1.1-.1*ease));
  bouquet.rotation.y=Math.sin(t*.3)*.13;
  bouquet.position.set(-.2,Math.sin(t*.8)*.05-.22,0);
  snow.forEach(s=>s(dt,t));
  if(t>8) title.classList.add('on');
  renderer.render(scene,camera);
  requestAnimationFrame(loop);
})();
