'use strict';
function gardenArt(canvas){
 const ctx=canvas.getContext('2d'), background=document.createElement('canvas');
 const b=background.getContext('2d');let h=500;
 let drawnState, visibleWater=0, visibleRise=0, drawnAt=0;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const random=seed=>{let state=seed;return ()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)};
 function oval(c,x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
 }
 function leaf(c,x,y,len,wide,a,fill,vein){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=fill;
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(len*.28,-wide,len*.79,-wide*.86,len,0);c.bezierCurveTo(len*.73,wide*.56,len*.29,wide*.62,0,0);c.fill();
  if(vein){c.strokeStyle=vein;c.lineWidth=.7;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.49,-wide*.2,len*.91,0);c.stroke()}
  c.restore();
 }
 function resize(garden){
  const box=canvas.getBoundingClientRect(), ratio=Math.min(devicePixelRatio||1,2);
  if(!box.width||!box.height)return;
  canvas.width=Math.round(box.width*ratio);canvas.height=Math.round(box.height*ratio);h=box.height*360/box.width;
  background.width=canvas.width;background.height=canvas.height;
  b.setTransform(background.width/360,0,0,background.height/h,0,0);
  const sky=b.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,garden.sky[0]);sky.addColorStop(.48,garden.sky[1]);sky.addColorStop(1,garden.sky[2]);
  b.fillStyle=sky;b.fillRect(0,0,360,h);
  const mist=b.createRadialGradient(183,h*.42,5,183,h*.43,165);
  mist.addColorStop(0,'#b7db9d60');mist.addColorStop(1,'#8db6a400');
  b.fillStyle=mist;b.fillRect(0,0,360,h);
  const rnd=random(57);
  for(let layer=0;layer<3;layer++){
   for(let i=0;i<24;i++){
    const right=i%2, x=right?360-rnd()*51:rnd()*51,y=rnd()*h;
    const len=19+rnd()*55,w=5+rnd()*13, angle=(right?Math.PI:0)+(rnd()-.5)*1.9;
    leaf(b,x,y,len,w,angle,['#70a38536','#2f6050b8','#163e32d9'][layer],layer===2?'#70957464':null);
   }
  }
  for(let i=0;i<24;i++)oval(b,22+rnd()*315,h*(.08+rnd()*.8),.5+rnd()*1.6,.5+rnd()*1.6,'#e0f4b737');
  const ground=b.createLinearGradient(0,h*.81,0,h);ground.addColorStop(0,'#071f1700');ground.addColorStop(.42,'#173c30');ground.addColorStop(1,'#0d2a23');
  b.fillStyle=ground;b.fillRect(0,h*.81,360,h*.19);
  oval(b,180,h*.91,152,18,'#9ac5a027');oval(b,180,h*.93,140,10,'#102a24');
 }
 function draw(s,time,ending){
  const reduced=motion.matches, frameStep=Math.min(.05,Math.max(0,(time-drawnAt)/1000));
  drawnAt=time;
  const stage=growth(s), targetRise=[.31,.61,.81,1][stage];
  if(drawnState!==s||reduced){
   drawnState=s;visibleWater=s.caught;visibleRise=targetRise;
  }else{
   const blend=1-Math.exp(-frameStep*11);
   visibleWater+=(s.caught-visibleWater)*blend;
   visibleRise+=(targetRise-visibleRise)*blend;
  }
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=s.garden.sky[0];
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(background,0,0);
  ctx.setTransform(canvas.width/360,0,0,canvas.height/h,0,0);
  if(ending.gardenLight){
   const light=ctx.createRadialGradient(220,h*.16,18,193,h*.49,215);
   light.addColorStop(0,'#ffec9de2');light.addColorStop(.65,'#f6e39a63');light.addColorStop(1,'#fff0b200');
   ctx.save();ctx.globalAlpha=ending.gardenLight*.73;ctx.fillStyle=light;ctx.fillRect(0,0,360,h);
   ctx.fillStyle='#fef1b94a';ctx.beginPath();ctx.moveTo(203,0);ctx.lineTo(226,0);ctx.lineTo(306,h*.67);ctx.lineTo(120,h*.67);ctx.fill();
   for(let i=0;i<12;i++){
    const x=43+(i*47)%272,y=h*(.23+(i*23%52)/100);
    const drift=reduced?0:Math.sin(time*.0018+i)*6;
    oval(ctx,x+drift,y,1+i%3*.4,1+i%3*.4,'#fff3ae99');
   }
   ctx.restore();
  }
  const rain=1-s.sun*.92;
  ctx.strokeStyle='rgba(182,230,221,'+(.155*rain)+')';ctx.lineWidth=.9;
  for(let i=0;i<31;i++){
   const x=(i*71)%360,y=((motion.matches?0:time*.23)+i*53)%(h+25)-14;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+15);ctx.stroke();
  }
  const rim=h*fallLine, depth=Math.min(h*.15,79), bottom=rim+depth;
  const water=bottom-5-(depth-12)*visibleWater/s.garden.goal;
  ctx.save();ctx.translate(s.x,0);
  oval(ctx,0,bottom+4,46,7,'#04171075');
  const profile=new Path2D();
  profile.moveTo(-39,rim);profile.bezierCurveTo(-37,rim+15,-32,bottom-5,-22,bottom);
  profile.quadraticCurveTo(0,bottom+5,22,bottom);profile.bezierCurveTo(32,bottom-5,37,rim+15,39,rim);profile.closePath();
  ctx.fillStyle='#bce9e22e';ctx.fill(profile);
  ctx.save();ctx.clip(profile);
  const waterPaint=ctx.createLinearGradient(0,water,0,bottom);waterPaint.addColorStop(0,'#78ded1bb');waterPaint.addColorStop(1,'#299e88d9');
  ctx.fillStyle=waterPaint;ctx.fillRect(-40,water,80,bottom-water+5);
  if(s.caught)oval(ctx,0,water,39,4,'#b3f2deb3');
  ctx.restore();
  const rise=Math.min(rim*.48,108)*visibleRise;
  const top=rim+2-rise;
  ctx.strokeStyle='#a3cd79';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,rim+5);ctx.quadraticCurveTo(-6,rim-rise*.48,0,top);ctx.stroke();
  leaf(ctx,-2,rim-rise*.38,stage===0?14:23,8,-2.48,'#9ac773','#c4e1a1');
  leaf(ctx,-1,rim-rise*.50,stage===0?12:23,8,-.62,'#6fa972','#c4e1a1');
  if(stage>=1)leaf(ctx,-2,rim-rise*.71,22,8,-2.64,'#7db77c','#c4e1a1');
  if(stage===2){oval(ctx,0,top-5,7,10,'#f3adac');leaf(ctx,0,top,10,5,-2.3,'#79ad75')}
  if(stage===3){
   if(ending.petalLight){
    const glow=ctx.createRadialGradient(0,top,3,0,top,54);
    glow.addColorStop(0,'#fff0aeb5');glow.addColorStop(.48,'#ffe6a367');glow.addColorStop(1,'#ffe6a300');
    ctx.save();ctx.globalAlpha=ending.petalLight;ctx.fillStyle=glow;ctx.fillRect(-54,top-54,108,108);ctx.restore();
   }
   if(s.gold>=goldGoal&&ending.gardenLight){
    ctx.save();ctx.globalAlpha=ending.gardenLight;
    for(let i=0;i<8;i++){
     const angle=i*Math.PI/4, distance=36+i%2*8;
     const x=Math.cos(angle)*distance,y=top+Math.sin(angle)*distance;
     oval(ctx,x,y,1.6,3.3,'#ffe78f');oval(ctx,x,y,3.3,1.3,'#fff2ac');
    }
    ctx.restore();
   }
   const bloom=.27+.73*(1-Math.pow(1-ending.opening,3));
   ctx.save();ctx.translate(0,top-1);ctx.scale(bloom,bloom);
   for(let a=0;a<s.garden.petalCount;a++){
    ctx.save();ctx.rotate(a*Math.PI*2/s.garden.petalCount);
    const petal=ctx.createLinearGradient(1,0,26,0);petal.addColorStop(0,s.garden.petals[0]);petal.addColorStop(1,s.garden.petals[ending.petalLight>.4?2:1]);
    leaf(ctx,2,0,28,13,0,petal,'#ffddaf');ctx.restore();
   }
   oval(ctx,0,0,8,8,'#edb966');oval(ctx,-2,-2,3,2,'#fff1a2');ctx.restore();
  }
  ctx.lineWidth=1.8;ctx.strokeStyle='#d5fff2a7';ctx.stroke(profile);
  ctx.strokeStyle='#e5ffefcb';ctx.beginPath();ctx.ellipse(0,rim,39,7,0,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#f0fff2a6';ctx.beginPath();ctx.moveTo(-29,rim+10);ctx.quadraticCurveTo(-27,rim+depth*.64,-19,bottom-7);ctx.stroke();
  for(const w of s.ripples){
   const a=w.age/.65;ctx.strokeStyle=(w.gold?'rgba(255,222,127,':'rgba(209,255,243,')+(1-a)+')';ctx.lineWidth=1.45;ctx.beginPath();
   ctx.ellipse(w.offset*(1-a*.8),rim,3+a*29,2+a*6,0,0,Math.PI*2);ctx.stroke();
   for(let i=-1;i<=1;i++){
    const scatter=reduced?0:i*a*19;
    const leap=reduced?0:Math.sin(a*Math.PI)*(19-4*Math.abs(i));
    oval(ctx,w.offset+scatter,rim-leap,1.8,2,'rgba(228,255,241,'+(1-a)+')');
   }
  }
  ctx.restore();
  for(const d of s.drops){
   const y=d.y*h;ctx.fillStyle=d.gold?'#ffdc7d':'#bdeee9';ctx.beginPath();ctx.moveTo(d.x,y-12);
   ctx.bezierCurveTo(d.x-1,y-8,d.x-5,y-4,d.x-5,y);ctx.bezierCurveTo(d.x-5,y+6,d.x+5,y+6,d.x+5,y);
   ctx.bezierCurveTo(d.x+5,y-4,d.x+1,y-8,d.x,y-12);ctx.fill();oval(ctx,d.x-1.5,y-1,1.4,2.2,'#f6fffa');
   if(d.gold){oval(ctx,d.x+7,y-7,1.2,3.3,'#fff0b1');oval(ctx,d.x+7,y-7,3.3,1.2,'#fff0b1')}
  }
 }
 return {resize,draw};
}
