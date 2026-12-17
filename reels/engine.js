// Reel engine: draws one reel on a 1080x1920 canvas at time t (seconds).
// Everything is procedural: no images, no footage.
(function(){
const W=1080,H=1920,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const ease=p=>p<.5?2*p*p:1-((-2*p+2)**2)/2;
const eOut=p=>1-(1-p)**3;
const back=p=>{const c=1.7;return 1+(c+1)*(p-1)**3+c*(p-1)**2};
const lerp=(a,b,p)=>a+(b-a)*p;
let c;// context
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const srand=s=>{seed=s>>>0||1};
const hash=s=>[...s].reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,7);

const rgbOf=h=>`rgb(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)})`;
let FX={smile:0,brow:0};
const ACCENTS=['#ffcf3f','#5fd0ff','#ff7a59','#9dff7a','#c79bff','#ff5fa2','#ffa53f','#5fffd0'];

// ---------- primitives ----------
function circ(x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.fill()}
function glow(x,y,r,col,a=1){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col.replace(')',`,${a})`).replace('rgb','rgba'));g.addColorStop(1,col.replace(')',',0)').replace('rgb','rgba'));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function txt(s,x,y,size,col='#fff',align='center',font='Anton',stroke=true){
  c.font=`${size}px ${font},Impact,sans-serif`;c.textAlign=align;c.textBaseline='middle';
  if(stroke){c.lineJoin='round';c.lineWidth=size*.16;c.strokeStyle='rgba(0,0,0,.85)';c.strokeText(s,x,y)}
  c.fillStyle=col;c.fillText(s,x,y);
}
function rrect(x,y,w,h,r,f){c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}

// ---------- background ----------
let STARS=[];
function initStars(){srand(99);STARS=Array.from({length:420},()=>({x:rnd()*W,y:rnd()*H,r:rnd()**3*2.4+.5,b:.3+rnd()*.7,ph:rnd()*TAU,z:.2+rnd()*.8}))}
function background(t,reel){
  c.fillStyle='#04040a';c.fillRect(0,0,W,H);
  const g=c.createRadialGradient(W*.3,H*.35,0,W*.3,H*.35,H*.7);g.addColorStop(0,reel.neb1);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
  const g2=c.createRadialGradient(W*.8,H*.75,0,W*.8,H*.75,H*.6);g2.addColorStop(0,reel.neb2);g2.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g2;c.fillRect(0,0,W,H);
  for(const s of STARS){const y=(s.y+t*14*s.z)%H;c.globalAlpha=s.b*(.7+.3*Math.sin(t*2+s.ph));circ(s.x,y,s.r,'#fff')}
  c.globalAlpha=1;
}

// ---------- planets & bodies ----------
function planet(x,y,r,t,base,bands,opts={}){
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
  c.fillStyle=base;c.fillRect(x-r,y-r,2*r,2*r);
  if(bands)bands.forEach(([off,h,col],i)=>{c.fillStyle=col;const wob=Math.sin(t*.8+i)*r*.02;c.fillRect(x-r,y+off*r+wob,2*r,h*r)});
  if(opts.spots)opts.spots.forEach(([dx,dy,rx,ry,col])=>{const sx=x+((dx*r+t*r*.15)%(2.4*r))-r*.2;c.fillStyle=col;c.beginPath();c.ellipse(sx,y+dy*r,rx*r,ry*r,0,0,TAU);c.fill()});
  if(opts.craters){srand(opts.craters);for(let i=0;i<22;i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*r*.9,cr=r*(.03+rnd()*.1);circ(x+Math.cos(a)*d,y+Math.sin(a)*d,cr,'rgba(0,0,0,.18)');circ(x+Math.cos(a)*d-cr*.2,y+Math.sin(a)*d-cr*.2,cr*.8,'rgba(255,255,255,.06)')}}
  // terminator shading
  const sh=c.createRadialGradient(x-r*.45,y-r*.45,r*.1,x,y,r*1.15);sh.addColorStop(0,'rgba(255,255,255,.18)');sh.addColorStop(.55,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.7)');
  c.fillStyle=sh;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  if(opts.atmo){c.strokeStyle=opts.atmo;c.lineWidth=r*.05;c.beginPath();c.arc(x,y,r*1.02,0,TAU);c.stroke()}
}
const BODIES={
  jupiter:(x,y,r,t)=>planet(x,y,r,t,'#d9b48a',[[-.85,.15,'#b98a5e'],[-.55,.12,'#e9d2b0'],[-.35,.16,'#a8744a'],[-.05,.1,'#f0dcc0'],[.12,.18,'#b07a50'],[.4,.12,'#e6cfaa'],[.62,.14,'#9c6b45']],{spots:[[.3,.25,.22,.12,'#c0503a']]}),
  saturn:(x,y,r,t)=>planet(x,y,r,t,'#e3c98f',[[-.7,.2,'#cfae6c'],[-.2,.15,'#efdcae'],[.2,.2,'#c9a464'],[.55,.2,'#dcc08a']]),
  uranus:(x,y,r,t)=>planet(x,y,r,t,'#9fe3e8',[[-.3,.2,'#8fd6dc'],[.2,.2,'#b2ecef']]),
  neptune:(x,y,r,t)=>planet(x,y,r,t,'#3a63d8',[[-.4,.15,'#2f52b8'],[.25,.12,'#5079e6']],{spots:[[.2,-.15,.18,.1,'#1e3480']]}),
  mars:(x,y,r,t)=>planet(x,y,r,t,'#c1532e',[[-.95,.12,'#f2e6dc'],[.88,.12,'#f2e6dc']],{spots:[[.1,.05,.35,.12,'#8f3a20'],[.9,-.3,.2,.1,'#9a4024']]}),
  earth:(x,y,r,t)=>planet(x,y,r,t,'#1f5fbf',null,{spots:[[0,-.2,.35,.25,'#3f9a4a'],[.9,.25,.25,.35,'#4aa552'],[1.6,-.1,.3,.2,'#3a8f45'],[.4,.55,.5,.08,'rgba(255,255,255,.7)'],[1.2,-.55,.45,.07,'rgba(255,255,255,.7)']],atmo:'rgba(120,190,255,.6)'}),
  moon:(x,y,r,t)=>planet(x,y,r,t,'#b8b8b4',null,{craters:11,spots:[[.2,-.2,.28,.18,'#8f8f8c'],[1,.2,.22,.16,'#959592']]}),
  pluto:(x,y,r,t)=>planet(x,y,r,t,'#c9a27e',null,{craters:5,spots:[[.3,.15,.32,.3,'#f1e4d0'],[1.2,-.2,.4,.2,'#7a5a42']]}),
  titan:(x,y,r,t)=>{planet(x,y,r,t,'#d98a2c',[[-.5,.3,'#c97a22'],[.2,.3,'#e09a3c']],{atmo:'rgba(255,190,90,.5)'});glow(x,y,r*1.4,'rgb(255,170,60)',.25)},
};
function sun(x,y,r,t){glow(x,y,r*2.6,'rgb(255,150,40)',.55);
  for(let i=0;i<16;i++){const a=i/16*TAU+t*.1,l=r*(1.25+.12*Math.sin(t*3+i*2));c.strokeStyle='rgba(255,200,90,.35)';c.lineWidth=r*.06;c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
  const g=c.createRadialGradient(x-r*.2,y-r*.2,0,x,y,r);g.addColorStop(0,'#fffbe0');g.addColorStop(.5,'#ffd24a');g.addColorStop(1,'#ff8a1a');circ(x,y,r,g)}
function star(x,y,r,t,col='#bfe0ff'){glow(x,y,r*4,'rgb(160,200,255)',.5);
  c.strokeStyle='rgba(220,235,255,.8)';c.lineWidth=3;for(let i=0;i<4;i++){const a=i*Math.PI/4,l=r*(3.5+Math.sin(t*2+i));c.beginPath();c.moveTo(x-Math.cos(a)*l,y-Math.sin(a)*l);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
  circ(x,y,r,'#fff');}
function rings(x,y,r,t,half,gap=true){
  c.save();c.translate(x,y);c.rotate(-.25);c.scale(1,.28);
  c.beginPath();half<0?c.rect(-r*3,-r*3,r*6,r*3):c.rect(-r*3,0,r*6,r*3);c.clip();
  const bands=[[1.25,1.55,'rgba(220,200,160,.9)'],[1.6,1.95,'rgba(235,215,175,.95)'],[2.05,2.3,'rgba(200,180,140,.8)']];
  bands.forEach(([a,b,col],i)=>{if(!gap&&i===2)return;c.fillStyle=col;c.beginPath();c.arc(0,0,r*b,0,TAU);c.arc(0,0,r*a,0,TAU,true);c.fill()});
  c.restore();
}
function saturn(x,y,r,t){rings(x,y,r,t,-1);BODIES.saturn(x,y,r,t);rings(x,y,r,t,1)}
function blackhole(x,y,R,t){
  glow(x,y,R*4,'rgb(255,120,30)',.35);
  const disk=half=>{c.save();c.translate(x,y);c.scale(1,.26);c.beginPath();half<0?c.rect(-R*4,-R*4,R*8,R*4):c.rect(-R*4,0,R*8,R*4);c.clip();
    const g=c.createRadialGradient(0,0,R*1.3,0,0,R*3.3);g.addColorStop(0,'#fff6dc');g.addColorStop(.15,'#ffd27a');g.addColorStop(.45,'#ff7a1c');g.addColorStop(1,'rgba(120,20,0,0)');
    c.fillStyle=g;c.beginPath();c.arc(0,0,R*3.3,0,TAU);c.arc(0,0,R*1.3,0,TAU,true);c.fill();
    c.strokeStyle='rgba(255,230,180,.35)';c.lineWidth=6;for(let i=0;i<14;i++){const rr=R*(1.4+i*.13),a=t*3/Math.pow(rr/R,1.5)+i;c.beginPath();c.arc(0,0,rr,a,a+.6);c.stroke()}c.restore()};
  disk(-1);
  const lg=c.createRadialGradient(x,y,R,x,y,R*1.7);lg.addColorStop(0,'rgba(255,240,210,.95)');lg.addColorStop(.3,'rgba(255,170,70,.6)');lg.addColorStop(1,'rgba(255,90,10,0)');
  c.fillStyle=lg;c.beginPath();c.arc(x,y,R*1.7,0,TAU);c.arc(x,y,R,0,TAU,true);c.fill();
  circ(x,y,R,'#000');c.strokeStyle='rgba(255,236,200,.9)';c.lineWidth=4;c.beginPath();c.arc(x,y,R*1.03,0,TAU);c.stroke();disk(1);
}
function galaxy(x,y,R,t,tilt=.55,alpha=1){
  srand(42);c.save();c.translate(x,y);c.scale(1,tilt);c.rotate(t*.08);
  glow(0,0,R*.5,'rgb(255,230,190)',.8*alpha);
  for(let i=0;i<900;i++){const arm=i%2,d=Math.sqrt(rnd()),a=arm*Math.PI+d*5.2+(rnd()-.5)*.6,rr=d*R;
    const px=Math.cos(a)*rr+(rnd()-.5)*R*.08,py=Math.sin(a)*rr+(rnd()-.5)*R*.08;
    c.globalAlpha=alpha*(.35+.65*(1-d));circ(px,py,1+rnd()*2.2,d<.3?'#ffe8c8':rnd()<.5?'#bcd4ff':'#ffffff')}
  c.restore();c.globalAlpha=1;
}
function comet(x,y,R,t,p){
  const cx=lerp(x+R*.9,x-R*.7,p),cy=lerp(y-R*.7,y+R*.5,p),ang=Math.atan2(-(y+R*.5-(y-R*.7)),-(x-R*.7-(x+R*.9)));
  c.save();c.translate(cx,cy);c.rotate(ang+Math.PI);
  const g=c.createLinearGradient(0,0,R*1.6,0);g.addColorStop(0,'rgba(200,240,255,.9)');g.addColorStop(1,'rgba(120,180,255,0)');
  c.fillStyle=g;c.beginPath();c.moveTo(0,-R*.06);c.quadraticCurveTo(R*.8,-R*.25,R*1.6,-R*.32);c.lineTo(R*1.6,R*.32);c.quadraticCurveTo(R*.8,R*.25,0,R*.06);c.fill();
  c.restore();glow(cx,cy,R*.25,'rgb(220,245,255)',.9);circ(cx,cy,R*.04,'#fff');
}

// ---------- the person (stylized, not a likeness) ----------
function person(x,y,S,t,reel){
  const L=reel.look,skin=L.skin||'#f0c9a2',hair=L.hair||'#3a2a1a',acc=reel.accent;
  y+=Math.sin(t*1.6)*6;
  c.save();c.translate(x,y);c.scale(S,S);
  glow(0,-110,330,rgbOf(acc),.32);glow(0,-110,200,'rgb(255,255,255)',.10); // backlight halo
  // body / clothing
  const body=(col)=>{c.fillStyle=col;c.beginPath();c.moveTo(-230,330);c.quadraticCurveTo(-220,90,-70,60);c.lineTo(70,60);c.quadraticCurveTo(220,90,230,330);c.fill()};
  const st=L.style;
  if(st==='astro'){body('#e9edf2');rrect(-60,150,120,70,14,'#c8d0da');circ(-25,185,10,'#ff4a3a');circ(10,185,10,'#4aa8ff');rrect(-160,120,50,36,6,acc)}
  else if(st==='ancient'){body('#efe6d2');c.strokeStyle='#cbbd9e';c.lineWidth=14;c.beginPath();c.moveTo(-180,110);c.quadraticCurveTo(0,250,160,330);c.stroke()}
  else if(st==='robe'){body('#2d5a7a');c.fillStyle='#e8c35a';c.fillRect(-12,70,24,260)}
  else if(st==='priest'){body('#16161c');rrect(-22,52,44,30,4,'#fff')}
  else if(st==='dress'){body(L.fem?'#3d2b52':'#333');c.fillStyle='#f2ece0';c.beginPath();c.ellipse(0,72,78,26,0,0,TAU);c.fill()}
  else if(st==='wig'){body('#6a2a2a');c.fillStyle='#f4efe6';c.beginPath();c.moveTo(-34,60);c.lineTo(0,150);c.lineTo(34,60);c.fill()}
  else if(st==='ruff'){body('#1f1f2c');c.fillStyle='#f6f2ea';for(let i=0;i<18;i++){const a=i/18*TAU;c.beginPath();c.arc(Math.cos(a)*82,62+Math.sin(a)*22,20,0,TAU);c.fill()}}
  else {body(L.turtleneck?'#1d1d22':'#24304a');if(!L.turtleneck){c.fillStyle='#f4f4f4';c.beginPath();c.moveTo(-45,62);c.lineTo(0,150);c.lineTo(45,62);c.fill();c.fillStyle=acc;c.beginPath();c.moveTo(-12,70);c.lineTo(12,70);c.lineTo(18,180);c.lineTo(0,200);c.lineTo(-18,180);c.fill()}}
  // neck
  rrect(-34,10,68,60,20,skin);
  const tilt=Math.sin(t*.7)*.05+Math.sin(t*.31)*.025;c.save();c.translate(0,40);c.rotate(tilt);c.translate(0,-40); // head tilt
  // back hair (long styles)
  if(st==='wig'){c.fillStyle=hair;for(let i=0;i<7;i++){circ(-118,-120+i*34,34,hair);circ(118,-120+i*34,34,hair)}}
  if(L.fem&&st!=='astro'){c.fillStyle=hair;c.beginPath();c.ellipse(0,-130,128,140,0,0,TAU);c.fill()}
  // head
  if(st==='astro'){c.fillStyle='rgba(200,230,255,.18)';c.beginPath();c.arc(0,-110,165,0,TAU);c.fill();c.strokeStyle='#dfe5ec';c.lineWidth=18;c.beginPath();c.arc(0,-110,165,0,TAU);c.stroke()}
  c.fillStyle=skin;c.beginPath();c.ellipse(0,-110,105,122,0,0,TAU);c.fill();
  circ(-104,-104,20,skin);circ(104,-104,20,skin);
  // front hair
  c.fillStyle=hair;
  if(st==='robe'){c.fillStyle='#f2efe6';c.beginPath();c.ellipse(0,-200,128,70,0,0,TAU);c.fill();c.strokeStyle='#d8d2c4';c.lineWidth=6;for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,-200+i*14,120-i*10,50,0,Math.PI*.1,Math.PI*.9,true);c.stroke()}}
  else if(L.messy){for(let i=0;i<26;i++){const a=Math.PI*1.05+i/25*Math.PI*.9;c.strokeStyle=hair;c.lineWidth=22;c.lineCap='round';c.beginPath();c.moveTo(Math.cos(a)*90,-120+Math.sin(a)*100);c.lineTo(Math.cos(a)*(150+(i%3)*18),-120+Math.sin(a)*(160+(i%2)*20));c.stroke()}}
  else if(st==='wig'){for(let i=0;i<7;i++)circ(-90+i*30,-215+Math.abs(i-3)*8,38,hair)}
  else if(L.fem){c.beginPath();c.ellipse(0,-195,112,62,0,Math.PI,TAU);c.fill();circ(0,-245,48,hair)}
  else if(st!=='astro'||true){c.beginPath();c.ellipse(0,-185,108,72,0,Math.PI*1.02,Math.PI*1.98);c.fill();c.beginPath();c.ellipse(-20,-200,96,42,-.2,0,TAU);c.fill()}
  if(st==='ancient'){c.strokeStyle='#5f9a3a';c.lineWidth=10;c.beginPath();c.arc(0,-150,112,Math.PI*1.08,Math.PI*1.92);c.stroke()}
  // face
  const bt=(t+reel.index*.37)%4.3,blink=bt>4.05?Math.max(.08,Math.abs(Math.cos((bt-4.05)/.25*Math.PI))):1;
  const gx=Math.sin(t*.45)*2,brow=FX.brow*13;
  c.fillStyle='rgba(255,110,110,.16)';circ(-66,-78,20,'rgba(255,110,110,.16)');circ(66,-78,20,'rgba(255,110,110,.16)');
  c.fillStyle='#1b1410';c.beginPath();c.ellipse(-38+gx,-118,12,15*blink,0,0,TAU);c.ellipse(38+gx,-118,12,15*blink,0,0,TAU);c.fill();
  if(blink>.5){circ(-34+gx,-124,4.5,'#fff');circ(42+gx,-124,4.5,'#fff');circ(-41+gx,-112,2,'rgba(255,255,255,.7)');circ(35+gx,-112,2,'rgba(255,255,255,.7)')} // eye catchlights: looking at the viewer
  c.strokeStyle=hair;c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(-58,-148-brow*.8);c.quadraticCurveTo(-40,-156-brow,-20,-152-brow);c.moveTo(20,-152-brow);c.quadraticCurveTo(40,-156-brow,58,-148-brow*.8);c.stroke();
  if(L.nose){c.fillStyle='#e8c050';c.beginPath();c.ellipse(0,-82,18,24,0,0,TAU);c.fill();circ(-5,-90,5,'#fff6c8')}else{c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=5;c.beginPath();c.moveTo(0,-110);c.lineTo(-8,-76);c.lineTo(6,-72);c.stroke()}
  if(L.beard){c.fillStyle=hair;c.beginPath();c.moveTo(-100,-90);c.quadraticCurveTo(-90,30,0,45);c.quadraticCurveTo(90,30,100,-90);c.quadraticCurveTo(60,-20,0,-30);c.quadraticCurveTo(-60,-20,-100,-90);c.fill()}
  if(L.mustache||L.beard){c.fillStyle=hair;c.beginPath();c.ellipse(-24,-52,30,11,.2,0,TAU);c.ellipse(24,-52,30,11,-.2,0,TAU);c.fill()}
  const sm=FX.smile;c.strokeStyle='#7a2a20';c.lineWidth=6;c.beginPath();c.arc(0,-56+sm*-2,26+sm*6,(.25-.08*sm)*Math.PI,(.75+.08*sm)*Math.PI);c.stroke();
  if(L.glasses){c.strokeStyle='#111';c.lineWidth=6;c.beginPath();c.arc(-38,-118,28,0,TAU);c.moveTo(66,-118);c.arc(38,-118,28,0,TAU);c.moveTo(-10,-118);c.lineTo(10,-118);c.stroke()}
  if(L.pipe){c.strokeStyle='#4a2a14';c.lineWidth=10;c.beginPath();c.moveTo(18,-44);c.lineTo(70,-30);c.stroke();rrect(62,-60,26,34,6,'#4a2a14')}
  c.restore(); // tilt
  c.restore();
}

// ---------- scene visuals ----------
// each: (cx, cy, t, p, arg, reel) ; p = beat progress 0..1
const V={
 person:(x,y,t,p,a,r)=>person(x,y+60,1.15,t,r),
 jupiter:(x,y,t,p,a)=>{const n=+(a??0),R=230;
   for(let k=0;k<n;k++){const ang=t*(1.2-k*.22)+k*1.7,d=R*(1.45+k*.32);const mx=x+Math.cos(ang)*d,my=y+Math.sin(ang)*d*.18;if(Math.sin(ang)<0)circ(mx,my,12,'#f4ecd8')}
   BODIES.jupiter(x,y,R,t);
   for(let k=0;k<n;k++){const ang=t*(1.2-k*.22)+k*1.7,d=R*(1.45+k*.32);const mx=x+Math.cos(ang)*d,my=y+Math.sin(ang)*d*.18;if(Math.sin(ang)>=0)circ(mx,my,12,'#f4ecd8')}
   if(a==='0'){c.fillStyle='rgba(40,20,10,.75)';[[-.2,.1],[.15,.12],[.45,.08]].forEach(([dx,dy])=>{c.beginPath();c.ellipse(x+dx*R+((t*20)%40),y+dy*R+R*.3,34,16,0,0,TAU);c.fill()})}},
 saturn:(x,y,t)=>saturn(x,y,200,t),
 uranus:(x,y,t)=>{c.strokeStyle='rgba(200,240,255,.5)';c.lineWidth=6;c.beginPath();c.ellipse(x,y,60,330,.1,0,TAU);c.stroke();BODIES.uranus(x,y,220,t)},
 neptune:(x,y,t)=>BODIES.neptune(x,y,240,t),
 mars:(x,y,t)=>BODIES.mars(x,y,250,t),
 earth:(x,y,t)=>BODIES.earth(x,y,260,t),
 moon:(x,y,t)=>BODIES.moon(x,y,260,t),
 pluto:(x,y,t)=>BODIES.pluto(x,y,230,t),
 titan:(x,y,t)=>{saturn(x+260,y-250,80,t);BODIES.titan(x-60,y+60,230,t)},
 sun:(x,y,t)=>sun(x,y,230,t),
 star:(x,y,t)=>star(x,y,46,t),
 comet:(x,y,t,p)=>comet(x,y,420,t,p),
 galaxy:(x,y,t)=>galaxy(x,y,420,t),
 blackhole:(x,y,t)=>blackhole(x,y,140,t),
 pulsar:(x,y,t)=>{const a=t*4;for(const s of[1,-1]){c.save();c.translate(x,y);c.rotate(a+(s<0?Math.PI:0));const g=c.createLinearGradient(0,0,0,-560);g.addColorStop(0,'rgba(170,220,255,.9)');g.addColorStop(1,'rgba(170,220,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(-14,0);c.lineTo(-90,-560);c.lineTo(90,-560);c.lineTo(14,0);c.fill();c.restore()}glow(x,y,120,'rgb(180,220,255)',.9);circ(x,y,36,'#fff')},
 radiation:(x,y,t,p)=>{blackhole(x,y,120,t);srand(5);for(let i=0;i<60;i++){const a=rnd()*TAU,sp=.3+rnd(),d=((t*sp*.5+rnd())%1)*480+150;c.globalAlpha=1-d/630;circ(x+Math.cos(a)*d,y+Math.sin(a)*d,4,'#bfe6ff')}c.globalAlpha=1},
 darkmatter:(x,y,t)=>{galaxy(x,y,240,t,.5,.8);srand(8);for(let i=0;i<500;i++){const a=rnd()*TAU,d=(Math.sqrt(rnd()))*460;c.globalAlpha=.25*(1-d/470)+.05;circ(x+Math.cos(a+t*.05)*d,y+Math.sin(a+t*.05)*d,3,'#b48aff')}c.globalAlpha=1;txt('?',x+300,y-300,150,'#c79bff')},
 rotation:(x,y,t,p,a,r)=>{const L=x-380,B=y+260,Wd=760,Hh=520;c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(L,B-Hh);c.lineTo(L,B);c.lineTo(L+Wd,B);c.stroke();
   txt('distance from center →',x,B+50,36,'#ddd','center','Inter',false);c.save();c.translate(L-40,B-Hh/2);c.rotate(-Math.PI/2);txt('speed →',0,0,36,'#ddd','center','Inter',false);c.restore();
   const q=eOut(clamp(p*1.6));const curve=(f,col,dash)=>{c.setLineDash(dash);c.strokeStyle=col;c.lineWidth=9;c.beginPath();for(let i=0;i<=60*q;i++){const u=i/60,X=L+u*Wd,Y=B-f(u)*Hh;i?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke();c.setLineDash([])};
   curve(u=>u<.15?u/.15*.85:.85*Math.sqrt(.15/u),'#9a9aa8',[18,16]);curve(u=>u<.15?u/.15*.8:.8+.05*(u-.15),r.accent,[]);
   if(q>.95){txt('expected',L+Wd-90,B-Hh*.36,40,'#b8b8c4');txt('observed',L+Wd-90,B-Hh*.95,40,r.accent)}},
 cepheid:(x,y,t,p,a,r)=>{const ph=Math.sin(t*3.2);glow(x,y-160,200+40*ph,'rgb(255,220,150)',.6+.3*ph);circ(x,y-160,60+12*ph,'#fff6dc');
   const L=x-380,B=y+330;c.strokeStyle='rgba(255,255,255,.4)';c.lineWidth=3;c.beginPath();c.moveTo(L,B);c.lineTo(L+760,B);c.stroke();
   c.strokeStyle=r.accent;c.lineWidth=7;c.beginPath();for(let i=0;i<=200;i++){const u=i/200,X=L+u*760,Y=B-70-60*Math.sin((t-(1-u)*2.4)*3.2);i?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke();txt('brightness',L+10,B+40,34,'#ccc','left','Inter',false)},
 spectrum:(x,y,t,p)=>{const cols=['#7fa8ff','#a9c4ff','#e6ecff','#fff8e8','#ffe9a0','#ffb466','#ff7a4a'],L='OBAFGKM';
   for(let i=0;i<7;i++){const q=back(clamp(p*3-i*.18)),bx=x-420+i*120;if(q<=0)continue;c.save();c.translate(bx+50,y);c.scale(q,q);circ(0,-60,40-i*2,cols[i]);glow(0,-60,80,'rgb(255,255,255)',.15);txt(L[i],0,90,96,cols[i]);c.restore()}
   txt('HOT',x-380,y+220,40,'#9fc0ff');txt('COOL',x+380,y+220,40,'#ff9a6a')},
 expanding:(x,y,t,p)=>{srand(3);const s=1+p*.9;for(let i=0;i<34;i++){const a=rnd()*TAU,d=(60+rnd()*360)*s;const gx=x+Math.cos(a)*d,gy=y+Math.sin(a)*d;c.save();c.translate(gx,gy);c.rotate(a);c.scale(1,.5);glow(0,0,26,'rgb(230,220,255)',.9);c.restore();
   if(i%3===0){c.strokeStyle='rgba(255,207,63,.7)';c.lineWidth=4;c.beginPath();c.moveTo(gx+Math.cos(a)*30,gy+Math.sin(a)*30);c.lineTo(gx+Math.cos(a)*80,gy+Math.sin(a)*80);c.stroke()}}glow(x,y,50,'rgb(150,200,255)',.9)},
 bigbang:(x,y,t,p)=>{const R=60+p*520;glow(x,y,R*1.2,'rgb(255,240,200)',.9*(1-p*.6));srand(4);for(let i=0;i<220;i++){const a=rnd()*TAU,d=rnd()*R;circ(x+Math.cos(a)*d,y+Math.sin(a)*d,1.5+rnd()*3,rnd()<.5?'#ffd27a':'#9fd0ff')}},
 cmb:(x,y,t)=>{c.save();c.beginPath();c.ellipse(x,y,450,225,0,0,TAU);c.clip();srand(12);c.fillStyle='#2a6ad8';c.fillRect(x-460,y-240,920,480);
   for(let i=0;i<500;i++){const px=x-460+rnd()*920,py=y-240+rnd()*480,rr=8+rnd()*26,cl=rnd();c.globalAlpha=.55;circ(px,py,rr,cl<.3?'#ff8a2a':cl<.55?'#ffd24a':cl<.8?'#1a4ab0':'#6aaaff')}c.restore();c.globalAlpha=1;c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.ellipse(x,y,450,225,0,0,TAU);c.stroke();txt('THE WHOLE SKY',x,y+300,48,'#fff')},
 radio:(x,y,t,p,a,r)=>{rrect(x-440,y-200,880,400,24,'rgba(10,30,20,.85)');c.strokeStyle='rgba(120,255,160,.15)';c.lineWidth=2;for(let i=1;i<8;i++){c.beginPath();c.moveTo(x-440+i*110,y-200);c.lineTo(x-440+i*110,y+200);c.stroke()}
   c.strokeStyle='#6dff9a';c.lineWidth=5;c.beginPath();for(let i=0;i<=400;i++){const u=i/400,X=x-430+u*860,tt=t*1.2-u*3;const pulse=Math.exp(-((((tt%1.3)+1.3)%1.3-.1)**2)*400);const Y=y+Math.sin(u*90+t*30)*10*Math.sin(u*731+t*53)-pulse*150;i?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke()},
 dish:(x,y,t)=>{c.fillStyle='#2a2a33';c.fillRect(0,y+260,W,400);c.strokeStyle='#d6dbe2';c.lineWidth=14;c.beginPath();c.moveTo(x-80,y+260);c.lineTo(x,y+60);c.lineTo(x+80,y+260);c.stroke();
   c.save();c.translate(x,y);c.rotate(-.5);c.fillStyle='#e8ecf0';c.beginPath();c.ellipse(0,0,260,90,0,0,Math.PI);c.fill();c.strokeStyle='#aab';c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(0,-170);c.stroke();circ(0,-175,14,'#ccd');c.restore();
   for(let i=0;i<4;i++){const k=((t*.6+i/4)%1);c.strokeStyle=`rgba(120,220,255,${1-k})`;c.lineWidth=5;c.beginPath();c.arc(x+180+k*-0,y-420+k*0,40+k*260,Math.PI*.15,Math.PI*.85);c.stroke()}},
 telescope:(x,y,t)=>{c.strokeStyle='#6b4a2a';c.lineWidth=16;c.beginPath();c.moveTo(x,y+60);c.lineTo(x-160,y+380);c.moveTo(x,y+60);c.lineTo(x+160,y+380);c.moveTo(x,y+60);c.lineTo(x,y+400);c.stroke();
   c.save();c.translate(x,y);c.rotate(-.6);rrect(-260,-44,520,88,20,'#b5874a');rrect(-260,-44,80,88,16,'#8a6a3a');rrect(200,-56,80,112,16,'#c99a52');circ(280,0,46,'#9fd0ff');circ(292,-12,12,'#fff');c.restore();glow(x+330,y-420,70,'rgb(255,255,220)',.8)},
 reflector:(x,y,t,p)=>{c.save();c.translate(x,y);c.rotate(-.5);rrect(-300,-110,600,220,18,'rgba(60,70,90,.9)');c.strokeStyle='#cdd';c.lineWidth=6;c.strokeRect(-300,-110,600,220);
   c.strokeStyle='#e8f0ff';c.lineWidth=12;c.beginPath();c.arc(-560,0,290,-.38,.38);c.stroke();
   const q=(t*.6)%1;c.strokeStyle='rgba(255,230,120,.9)';c.lineWidth=5;for(const yy of[-70,0,70]){c.beginPath();c.moveTo(380,yy);c.lineTo(lerp(380,-270,Math.min(1,q*2)),yy);if(q>.5)c.lineTo(lerp(-270,180,(q-.5)*2),lerp(yy,0,(q-.5)*2));c.stroke()}
   rrect(170,-20,30,40,4,'#aab');c.restore();txt('MIRROR',x-230,y+240,48,'#e8f0ff')},
 observatory:(x,y,t,p,a,r)=>{c.strokeStyle='#d8b46a';c.lineWidth=26;c.beginPath();c.arc(x-330,y+330,620,-Math.PI/2,0);c.stroke();
   c.lineWidth=5;for(let i=0;i<=18;i++){const an=-Math.PI/2+i/18*Math.PI/2;c.beginPath();c.moveTo(x-330+Math.cos(an)*590,y+330+Math.sin(an)*590);c.lineTo(x-330+Math.cos(an)*640,y+330+Math.sin(an)*640);c.stroke()}
   const an=-Math.PI/2+(.35+.1*Math.sin(t*.6))*Math.PI/2;c.strokeStyle=r.accent;c.lineWidth=8;c.beginPath();c.moveTo(x-330,y+330);c.lineTo(x-330+Math.cos(an)*820,y+330+Math.sin(an)*820);c.stroke();star(x-330+Math.cos(an)*860,y+330+Math.sin(an)*860,16,t)},
 orbit:(x,y,t,p,a)=>{const center=a||'sun';
   if(center==='earth'){for(const [d,s,f] of[[200,.9,(X,Y)=>BODIES.moon(X,Y,26,t)],[330,.5,(X,Y)=>sun(X,Y,46,t)],[430,.3,(X,Y)=>BODIES.mars(X,Y,24,t)]]){c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=3;c.beginPath();c.arc(x,y,d,0,TAU);c.stroke();f(x+Math.cos(t*s)*d,y+Math.sin(t*s)*d)}BODIES.earth(x,y,90,t)}
   else if(center==='moon'){BODIES.moon(x,y,170,t);c.strokeStyle='rgba(255,255,255,.3)';c.setLineDash([12,14]);c.beginPath();c.ellipse(x,y,300,120,0,0,TAU);c.stroke();c.setLineDash([]);const an=t*.9,X=x+Math.cos(an)*300,Y=y+Math.sin(an)*120;if(Math.sin(an)<0){BODIES.moon(x,y,170,t)}rrect(X-26,Y-16,52,32,8,'#e0e4ea');circ(X+26,Y,12,'#bfc6d0')}
   else{sun(x,y,90,t);[[180,'#b0a090',16,1.6],[260,'#e3c070',22,1.1],[350,'#3f8ad8',24,.8],[440,'#c1532e',20,.6]].forEach(([d,col,rr,s])=>{c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=3;c.beginPath();c.arc(x,y,d,0,TAU);c.stroke();circ(x+Math.cos(t*s)*d,y+Math.sin(t*s)*d,rr,col)})}},
 ellipse:(x,y,t,p,a,r)=>{const A=440,B=270,e=Math.sqrt(1-B*B/(A*A)),fx=x+A*e;c.strokeStyle=r.accent;c.lineWidth=5;c.setLineDash([16,12]);c.beginPath();c.ellipse(x,y,A,B,0,0,TAU);c.stroke();c.setLineDash([]);
   c.strokeStyle='rgba(255,255,255,.25)';c.beginPath();c.arc(x,y,B,0,TAU);c.stroke();sun(fx,y,60,t);
   let M=t*1.4,E=M;for(let i=0;i<6;i++)E=M+e*Math.sin(E);const px=x+A*Math.cos(E),py=y+B*Math.sin(E);BODIES.mars(px,py,28,t)},
 epicycle:(x,y,t,p,a,r)=>{BODIES.earth(x,y,70,t);const D=300,ang=t*.5,ex=x+Math.cos(ang)*D,ey=y+Math.sin(ang)*D;c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=3;c.beginPath();c.arc(x,y,D,0,TAU);c.stroke();c.beginPath();c.arc(ex,ey,110,0,TAU);c.stroke();
   c.strokeStyle=r.accent;c.lineWidth=5;c.beginPath();for(let i=0;i<=160;i++){const tt=t-i*.03;const X=x+Math.cos(tt*.5)*D+Math.cos(tt*2.4)*110,Y=y+Math.sin(tt*.5)*D+Math.sin(tt*2.4)*110;i?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke();circ(ex+Math.cos(t*2.4)*110,ey+Math.sin(t*2.4)*110,20,'#c1532e')},
 wobble:(x,y,t,p,a,r)=>{const an=t*.9,tx=Math.cos(an)*120,ty=Math.sin(an)*36;c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=4;c.beginPath();c.ellipse(x,y-360,120,36,0,0,TAU);c.stroke();BODIES.earth(x,y,230,t);c.strokeStyle=r.accent;c.lineWidth=10;c.beginPath();c.moveTo(x-tx,y+360-ty);c.lineTo(x+tx,y-360+ty);c.stroke();circ(x+tx,y-360+ty,12,r.accent)},
 shadows:(x,y,t,p,a,r)=>{const ex=x,ey=y+330,R=360;
   c.strokeStyle='rgba(255,230,120,.55)';c.lineWidth=4;for(let k=0;k<9;k++){const X=x-320+k*80;c.beginPath();c.moveTo(X,y-560);c.lineTo(X,ey-R-150);c.stroke()}
   c.fillStyle='#ffd24a';c.beginPath();c.moveTo(x-40,y-600);c.lineTo(x+40,y-600);c.lineTo(x,y-540);c.fill();
   BODIES.earth(ex,ey,R,t*.2);
   const pole=(ang,lbl,sh)=>{c.save();c.translate(ex,ey);c.rotate(ang);c.fillStyle='#5a3a1a';c.fillRect(-6,-R-110,12,110);
     if(sh){c.fillStyle='rgba(0,0,0,.6)';c.beginPath();c.moveTo(0,-R);c.lineTo(Math.tan(-ang)*110,-R);c.lineTo(0,-R-110);c.fill()}c.restore();
     txt(lbl,ex+Math.sin(ang)*(R+170),ey-Math.cos(ang)*(R+170),40,'#fff')};
   pole(0,'Syene',0);pole(-.45,'Alexandria',1);
   c.strokeStyle=r.accent;c.lineWidth=4;c.setLineDash([10,10]);c.beginPath();c.moveTo(ex,ey);c.lineTo(ex,ey-R);c.moveTo(ex,ey);c.lineTo(ex+Math.sin(-.45)*R,ey-Math.cos(-.45)*R);c.stroke();c.setLineDash([]);
   txt('7.2°',ex-60,ey-150,64,r.accent)},
 eclipse:(x,y,t)=>{glow(x,y,520,'rgb(200,220,255)',.5);for(let i=0;i<40;i++){const a=i/40*TAU,l=230+70*Math.sin(i*7+t);c.strokeStyle='rgba(230,240,255,.35)';c.lineWidth=5;c.beginPath();c.moveTo(x+Math.cos(a)*200,y+Math.sin(a)*200);c.lineTo(x+Math.cos(a)*l*1.4,y+Math.sin(a)*l*1.4);c.stroke()}circ(x,y,200,'#000');c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.arc(x,y,201,0,TAU);c.stroke();star(x+340,y-280,10,t);star(x-360,y+250,8,t)},
 light:(x,y,t,p,a,r)=>{sun(x,y,120,t);const sx=x-430,sy=y-260,ex=x+400,ey=y+300;star(sx,sy,14,t);BODIES.earth(ex,ey,50,t);
   c.strokeStyle=r.accent;c.lineWidth=6;c.setLineDash([20,14]);c.lineDashOffset=-t*60;c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(x+60,y-260,ex,ey);c.stroke();c.setLineDash([]);
   c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=3;c.beginPath();c.moveTo(ex,ey);c.lineTo(ex-(ex-sx)*1.1,ey-(ey-(y-330))*1.1);c.stroke();star(sx+20,sy-110,10,t,'#fff')},
 year:(x,y,t,p,a,r)=>{const yr=+a,cur=Math.round(lerp(yr-60,yr,eOut(clamp(p*1.8))));txt(String(cur),x,y,300,r.accent);},
 num:(x,y,t,p,a,r)=>{const [v,lbl]=a.split('|'),val=+v,dec=v.includes('.')?1:0,cur=lerp(0,val,eOut(clamp(p*1.7)));
   const s=dec?cur.toFixed(1):Math.round(cur).toLocaleString('en-US');txt(s,x,y-40,s.length>9?150:s.length>6?190:260,r.accent);txt(lbl.toUpperCase(),x,y+130,56,'#fff')},
 paper:(x,y,t)=>{c.save();c.translate(x,y);c.rotate(-.06+Math.sin(t)*.02);rrect(-300,-360,600,720,18,'#5a2e1a');rrect(-280,-340,560,680,10,'#f1e3c2');c.strokeStyle='rgba(90,60,30,.5)';c.lineWidth=6;
   for(let i=0;i<12;i++){c.beginPath();c.moveTo(-220,-240+i*46);c.lineTo(-220+((i*137)%260)+180,-240+i*46);c.stroke()}c.strokeStyle='rgba(90,60,30,.8)';c.lineWidth=4;c.beginPath();c.arc(0,-290,34,0,TAU);c.stroke();circ(0,-290,10,'#c8902a');c.restore()},
 crown:(x,y,t)=>{c.save();c.translate(x,y+Math.sin(t*2)*10);glow(0,0,380,'rgb(255,210,90)',.35);c.fillStyle='#f2c230';c.beginPath();c.moveTo(-260,160);c.lineTo(-280,-120);c.lineTo(-140,20);c.lineTo(0,-170);c.lineTo(140,20);c.lineTo(280,-120);c.lineTo(260,160);c.fill();
   rrect(-270,120,540,70,14,'#d9a520');[[-180,155,'#e33'],[0,155,'#36f'],[180,155,'#2c4']].forEach(([gx,gy,col])=>circ(gx,gy,22,col));[-280,0,280].forEach((gx,i)=>circ(gx,[-130,-180,-130][i],24,'#fff6d0'));c.restore()},
 medal:(x,y,t,p,a,r)=>{c.fillStyle=r.accent;c.beginPath();c.moveTo(x-150,y-420);c.lineTo(x-40,y-90);c.lineTo(x+40,y-90);c.lineTo(x+150,y-420);c.lineTo(x+60,y-420);c.lineTo(x,y-200);c.lineTo(x-60,y-420);c.fill();
   glow(x,y+60,330,'rgb(255,220,110)',.45);circ(x,y+60,200,'#e2a720');circ(x,y+60,165,'#f7cf4a');const sh=(t*.8)%2-.5;c.save();c.beginPath();c.arc(x,y+60,165,0,TAU);c.clip();c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.moveTo(x+sh*400-60,y-140);c.lineTo(x+sh*400+20,y-140);c.lineTo(x+sh*400-60,y+260);c.lineTo(x+sh*400-140,y+260);c.fill();c.restore();star(x,y+60,22,t,'#fff')},
 calc:(x,y,t,p)=>{rrect(x-460,y-330,920,660,20,'#1f3a2c');c.strokeStyle='#7a5a32';c.lineWidth=20;c.strokeRect(x-460,y-330,920,660);
   const lines=['F = G·m₁·m₂ / r²','r = 2GM / c²','a³ / T² = const','v = √(GM / r)','Δ = 1.75″'];c.font='56px "Courier New",monospace';c.textAlign='left';c.fillStyle='#f0f0e6';
   const n=p*lines.join('').length*1.4;let k=0;lines.forEach((s,i)=>{const show=s.slice(0,Math.max(0,Math.floor(n-k)));k+=s.length;c.fillText(show,x-400,y-230+i*110)})},
 ship:(x,y,t)=>{const bob=Math.sin(t*1.8)*12;c.save();c.translate(x,y+120+bob);c.rotate(Math.sin(t*1.3)*.03);c.fillStyle='#2a2a33';c.beginPath();c.moveTo(-360,0);c.lineTo(360,0);c.lineTo(290,110);c.lineTo(-300,110);c.fill();rrect(-220,-110,380,110,10,'#e8e2d6');c.fillStyle='#c33';c.fillRect(40,-240,70,130);c.fillRect(-120,-240,70,130);
   for(let i=0;i<6;i++)circ(-180+i*60,-55,14,'#6aa0d0');c.restore();for(let k=0;k<3;k++){c.globalAlpha=.4-k*.1;circ(x+75+k*40+t*20%40,y-170-k*60+bob,40+k*16,'#ccc')}c.globalAlpha=1;
   c.fillStyle='#14365a';c.fillRect(0,y+200,W,500);c.strokeStyle='rgba(140,190,255,.5)';c.lineWidth=5;for(let r2=0;r2<4;r2++){c.beginPath();for(let i=0;i<=60;i++){const X=i/60*W,Y=y+210+r2*60+Math.sin(i*.6+t*2+r2)*10;i?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke()}},
 rocket:(x,y,t,p)=>{const ry=y+200-ease(p)*700;c.fillStyle='#15151c';c.fillRect(0,y+420,W,600);
   for(let i=0;i<10;i++){const k=(t*1.5+i/10)%1;c.globalAlpha=.5*(1-k);circ(x+(i%2?1:-1)*k*240,y+420-k*40,60+k*120,'#ddd')}c.globalAlpha=1;
   const fl=c.createLinearGradient(0,ry+180,0,ry+420);fl.addColorStop(0,'#fff6c0');fl.addColorStop(.4,'#ffa53f');fl.addColorStop(1,'rgba(255,60,20,0)');c.fillStyle=fl;c.beginPath();c.moveTo(x-50,ry+180);c.lineTo(x,ry+380+Math.sin(t*40)*30);c.lineTo(x+50,ry+180);c.fill();
   c.fillStyle='#eef1f5';c.beginPath();c.moveTo(x,ry-260);c.quadraticCurveTo(x+80,ry-160,x+70,ry+180);c.lineTo(x-70,ry+180);c.quadraticCurveTo(x-80,ry-160,x,ry-260);c.fill();
   c.fillStyle='#d33';c.beginPath();c.moveTo(x-70,ry+80);c.lineTo(x-140,ry+200);c.lineTo(x-70,ry+180);c.fill();c.beginPath();c.moveTo(x+70,ry+80);c.lineTo(x+140,ry+200);c.lineTo(x+70,ry+180);c.fill();circ(x,ry-80,30,'#3a6ab0')},
 probe:(x,y,t,p)=>{const px=lerp(x-160,x+160,p),py=y+Math.sin(t)*20;c.save();c.translate(px,py);c.rotate(-.2);c.strokeStyle='#c9ccd2';c.lineWidth=8;c.beginPath();c.moveTo(-60,0);c.lineTo(-420,60);c.moveTo(60,0);c.lineTo(330,-140);c.stroke();
   rrect(-80,-60,160,120,10,'#a07a3a');c.fillStyle='#f2f2f2';c.beginPath();c.ellipse(0,-150,220,70,0,Math.PI,TAU);c.fill();c.strokeStyle='#ccc';c.lineWidth=6;c.beginPath();c.moveTo(0,-150);c.lineTo(0,-230);c.stroke();circ(-420,60,26,'#888');c.restore()},
 footprint:(x,y,t,p)=>{c.fillStyle='#5c5c5a';c.fillRect(0,0,W,H);srand(21);for(let i=0;i<300;i++)circ(rnd()*W,rnd()*H,rnd()*6,rnd()<.5?'#4e4e4c':'#6a6a67');
   const q=eOut(clamp(p*2));c.save();c.translate(x,y);c.rotate(-.15);c.globalAlpha=q;c.fillStyle='#4a4a48';c.beginPath();c.roundRect(-130,-330,260,460,110);c.fill();c.beginPath();c.roundRect(-110,170,220,200,90);c.fill();
   c.strokeStyle='#5f5f5c';c.lineWidth=14;for(let i=0;i<9;i++){c.beginPath();c.moveTo(-110,-280+i*48);c.lineTo(110,-280+i*48);c.stroke()}c.restore();c.globalAlpha=1},
 dot:(x,y,t,p)=>{c.fillStyle='#000';c.fillRect(0,0,W,H);c.save();c.translate(x,y);c.rotate(.35);for(const [o,a] of[[-200,.10],[0,.16],[180,.08]]){const g=c.createLinearGradient(o-60,0,o+60,0);g.addColorStop(0,'rgba(255,200,150,0)');g.addColorStop(.5,`rgba(255,210,170,${a})`);g.addColorStop(1,'rgba(255,200,150,0)');c.fillStyle=g;c.fillRect(o-60,-1200,120,2400)}c.restore();
   circ(x+20,y+40,4,'#b9d6ff');c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=3;c.beginPath();c.arc(x+20,y+40,40+10*Math.sin(t*3),0,TAU);c.stroke();txt('← EARTH',x+170,y+40,48,'#fff','center')},
 ruler:(x,y,t,p,a,r)=>{const q=eOut(clamp(p*1.5));rrect(x-480,y-60,960*q,120,10,r.accent);c.fillStyle='#000';for(let i=0;i<=40*q;i++){const X=x-470+i*23.5;c.fillRect(X,y-60,4,i%5?36:70)}star(x-500,y+200,14,t);star(x+460,y-260,20,t);galaxy(x+300,y+330,140,t,.5,.8)},
 oort:(x,y,t)=>{srand(31);for(let i=0;i<1400;i++){const a=rnd()*TAU,d=360+rnd()*130;c.globalAlpha=.35+rnd()*.5;circ(x+Math.cos(a+t*.02)*d,y+Math.sin(a+t*.02)*d*.92,1.6+rnd()*1.6,'#cfe8ff')}c.globalAlpha=1;sun(x,y,22,t);c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=2;for(const d of[50,80,110]){c.beginPath();c.arc(x,y,d,0,TAU);c.stroke()}},
 exoplanets:(x,y,t)=>{srand(17);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const cx=x-360+i*240,cy=y-360+j*240;sun(cx,cy,14+rnd()*10,t);const n=1+Math.floor(rnd()*3);for(let k=0;k<n;k++){const d=40+k*28,s=1.5/(k+1)+rnd();circ(cx+Math.cos(t*s+i+j)*d,cy+Math.sin(t*s+i+j)*d,5+rnd()*5,['#7fd0ff','#ff9a6a','#9dff7a','#e3c070'][k%4])}}},
};

// ---------- captions ----------
function capLines(words,maxW,size){c.font=`${size}px Anton,Impact,sans-serif`;const lines=[[]];let w=0;const sp=c.measureText(' ').width;
  for(const wd of words){const ww=c.measureText(wd.t).width;if(w+ww>maxW&&lines.at(-1).length){lines.push([]);w=0}lines.at(-1).push({...wd,w:ww});w+=ww+sp}return{lines,sp}}
function hiWords(text){
  const words=text.split(' ').map(s=>({t:s.replace('*',''),hi:s.startsWith('*')}));
  // a highlight carries through a multi-word name or title ("Nobel Prize", "A Brief History of Time")
  const join=/^(of|the|de'?)$/,cap=/^[A-Z0-9]/;
  for(let i=1;i<words.length;i++){const prev=words[i-1],w=words[i];
    if(!prev.hi||/[.,!?:;]$/.test(prev.t))continue;
    if(cap.test(w.t)||(join.test(w.t)&&cap.test(words[i+1]?.t||'')))w.hi=true}
  return words;
}
function caption(text,el,accent){
  const words=hiWords(text);
  const size=84,{lines,sp}=capLines(words,920,size),lh=size*1.14,y0=1540-(lines.length-1)*lh/2;let k=0;
  lines.forEach((ln,li)=>{const tot=ln.reduce((s,w)=>s+w.w,0)+sp*(ln.length-1);let x=W/2-tot/2;
    for(const wd of ln){const ap=clamp((el-k*.075)/.16);if(ap>0){const pop=ap<1?.55+.5*eOut(ap):1;c.save();c.globalAlpha=ap;c.translate(x+wd.w/2,y0+li*lh);c.scale(pop,pop);if(wd.hi){c.shadowColor=accent;c.shadowBlur=34}txt(wd.t,0,0,size,wd.hi?accent:'#fff');c.shadowBlur=0;c.restore()}x+=wd.w+sp;k++}});
}

// ---------- reel timeline ----------
function estTimings(reel){let s=.3;const beats=reel.beats.map(b=>{const n=b[1].split(' ').length,d=Math.max(2.4,n*.36+.7);const o={s,d};s+=d+.3;return o});return{beats,total:s+1}}
function prep(reel,i){const h=hash(reel.id);reel.accent=reel.accent||ACCENTS[h%ACCENTS.length];
  const hues=[[40,60,140],[90,30,110],[20,70,110],[110,40,60],[30,80,90]][h%5];reel.neb1=`rgba(${hues.join(',')},.55)`;reel.neb2=`rgba(${hues[2]},${hues[0]},${hues[1]},.35)`;reel.index=i}

// soft foreground bokeh for depth
let BOKEH=[];function initBokeh(){srand(77);BOKEH=Array.from({length:22},()=>({x:rnd()*W,y:rnd()*H,r:20+rnd()*70,s:.2+rnd()*.8,a:.04+rnd()*.08,ph:rnd()*TAU}))}
const loopCache={};
function draw(ctx,reel,timing,t,noLoop){
  c=ctx;if(!STARS.length)initStars();if(!BOKEH.length)initBokeh();
  c.setTransform(1,0,0,1,0,0);background(t,reel);
  const bs=timing.beats;let bi=bs.findIndex((b,i)=>t<(bs[i+1]?.s??Infinity));if(bi<0)bi=bs.length-1;
  const b=bs[bi],beat=reel.beats[bi],el=t-b.s,p=clamp(el/(b.d+.3)),acc=reel.accent,rgb=rgbOf(acc);
  const [vis,arg]=beat[0].split(/:(.*)/s);
  // emphasis pulse when each highlighted word lands (camera punch + eyebrow raise)
  let pulse=0;hiWords(beat[1]).forEach((w,k)=>{if(w.hi)pulse=Math.max(pulse,Math.exp(-(((el-k*.075-.08)/.11)**2)))});
  FX={smile:.25+.75*eOut(p),brow:pulse};
  // backlight behind the subject
  glow(540,800,560,rgb,.22+.08*Math.sin(t*1.3));
  // pattern interrupt: each beat enters differently; first beat is already on screen so the loop is seamless
  const q=clamp(el/.45),kind=bi===0?-1:bi%4;
  let sc=1,dx=0,rot=0,al=1;
  if(kind===0)sc=back(q);else if(kind===1){dx=(1-eOut(q))*700;al=q}else if(kind===2){sc=1.35-.35*eOut(q);al=q}else if(kind===3){rot=(1-eOut(q))*-.35;sc=.6+.4*back(q)}
  const zoom=1+p*.07+pulse*.035,sh=el<.22&&bi>0?(1-el/.22)*14:0;
  c.save();c.globalAlpha=al;c.translate(540+dx+Math.sin(el*90)*sh,800+Math.cos(el*70)*sh);c.rotate(rot);c.scale(sc*zoom,sc*zoom);c.translate(-540,-800);
  try{V[vis]?.(540,800,t,p,arg,reel)}catch(e){console.error(vis,e)}c.restore();c.globalAlpha=1;
  // depth: drifting bokeh + slow light leak
  for(const o of BOKEH){const y=((o.y-t*30*o.s)%H+H)%H;c.globalAlpha=o.a*(.6+.4*Math.sin(t+o.ph));glow(o.x+Math.sin(t*.3+o.ph)*30,y,o.r,rgb,1)}c.globalAlpha=1;
  c.save();c.globalCompositeOperation='lighter';const lx=((t*60)%(W*2.2))-W*.6,lg=c.createLinearGradient(lx-300,0,lx+300,H*.6);lg.addColorStop(0,'rgba(255,170,90,0)');lg.addColorStop(.5,'rgba(255,170,90,.07)');lg.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=lg;c.fillRect(0,0,W,H);c.restore();
  // flash on cut
  if(el<.12&&bi>0){c.fillStyle=`rgba(255,255,255,${.22*(1-el/.12)})`;c.fillRect(0,0,W,H)}
  // name tag on person beats and first beat
  if(vis==='person'||bi===0){const a=bi===0?1:clamp(el/.3);c.globalAlpha=a;txt(reel.name.toUpperCase(),540,170,reel.name.length>20?62:80,'#fff');txt(reel.years,540,250,44,acc,'center','Inter');c.globalAlpha=1}
  // progress bar + fact counter (completion drive)
  c.fillStyle='rgba(255,255,255,.18)';c.fillRect(60,60,960,8);c.fillStyle=acc;c.fillRect(60,60,960*clamp(t/timing.total),8);
  const N=bs.length-1;if(bi>0&&bi<N){const label=`FACT ${bi}/${N-1}`;c.font='700 36px Inter,sans-serif';const w=c.measureText(label).width+40;rrect(60,92,w,56,28,'rgba(0,0,0,.6)');c.fillStyle=acc;c.textAlign='left';c.textBaseline='middle';c.fillText(label,80,121)}
  if(t<b.s+b.d+.35)caption(beat[1],el,acc);
  // seamless loop: the last 0.6s dissolves into the exact first frame
  const end=timing.total-.6;
  if(!noLoop&&t>end&&typeof document!=='undefined'){
    let off=loopCache[reel.id];
    if(!off){off=document.createElement('canvas');off.width=W;off.height=H;draw(off.getContext('2d'),reel,timing,0,true);c=ctx;loopCache[reel.id]=off}
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=ease(clamp((t-end)/.6));c.drawImage(off,0,0);c.globalAlpha=1;
  }
}
const api={W,H,draw,prep,estTimings};
if(typeof window!=='undefined')window.ReelEngine=api;
})();
