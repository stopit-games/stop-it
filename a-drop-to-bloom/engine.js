'use strict';
const gardenWidth = 360;
const vesselEdge = 48;
const waterGoal = 16;
const fallLine = .72;
const mouthRadius = 35;
const pattern = [180,128,225,278,192,88,245,158,299,113,203,62,264,145,223,183];
function newRain(){return {x:180,caught:0,drops:[],ripples:[],spawnIn:.16,patternIndex:0,sun:0}}
function placeVessel(s,x){if(s.caught<waterGoal)s.x=Math.min(gardenWidth-vesselEdge,Math.max(vesselEdge,x))}
function growth(n){return n>=waterGoal?3:n>=11?2:n>=5?1:0}
function tickRain(s,dt){
 const complete=s.caught>=waterGoal;
 s.sun=Math.min(1,s.sun+(complete?dt/2.2:0));
 s.spawnIn-=dt;
 if(!complete&&s.spawnIn<=0){
  const i=s.patternIndex++;
  s.drops.push({x:pattern[i%pattern.length],y:-.03,speed:.32+(i%3)*.022});
  s.spawnIn=i<2?1.05:.78;
 }
 for(const wave of s.ripples)wave.age+=dt;
 s.ripples=s.ripples.filter(w=>w.age<.65);
 const falling=[];
 for(const d of s.drops){
  const previous=d.y;
  d.y+=d.speed*dt;
  if(previous<fallLine&&d.y>=fallLine&&Math.abs(d.x-s.x)<=mouthRadius&&s.caught<waterGoal){
   s.caught++;
   s.ripples.push({offset:d.x-s.x,age:0});
  }else if(d.y<.84)falling.push(d);
 }
 s.drops=falling;
}
function endingFrame(sun,mode,reduced=false){
 const step=(from,to)=>Math.min(1,Math.max(0,(sun-from)/(to-from)));
 if(reduced&&sun>0)return {opening:1,petalLight:mode==='a'?1:0,gardenLight:1,ready:true};
 if(mode==='a')return {opening:step(0,.29),petalLight:step(.27,.47),gardenLight:step(.46,.92),ready:sun>=.92};
 return {opening:step(0,1/1.9),petalLight:0,gardenLight:sun,ready:sun>=.72};
}
if(typeof module!=='undefined')module.exports={newRain,placeVessel,growth,tickRain,waterGoal,fallLine,mouthRadius,endingFrame};
