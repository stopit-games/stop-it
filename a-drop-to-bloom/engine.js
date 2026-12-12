'use strict';
const gardenWidth = 360;
const vesselEdge = 48;
const fallLine = .72;
const mouthRadius = 35;
const goldGoal = 3;
const gardens = [
 {goal:16, leaves:5, bud:11, delay:.78, drift:0, sky:['#274d45','#3e7060','#0c2c24'], petals:['#df958e','#ffe8c5','#fff4c9'], petalCount:7, pattern:[180,128,225,278,192,88,245,158,299,113,203,62,264,145,223,183]},
 {goal:22, leaves:7, bud:15, delay:.91, drift:46, sky:['#344753','#4f7181','#143442'], petals:['#a88ec9','#d7d2ff','#efe7ff'], petalCount:5, pattern:[179,121,83,142,202,258,290,234,176,123,72,124,177,233,289]},
 {goal:28, leaves:9, bud:19, delay:1.02, drift:0, goldPairs:true, sky:['#4a394a','#735568','#292235'], petals:['#be626d','#ffc2b4','#ffe0c4'], petalCount:8, pattern:[180,246,278,105,76,190,237,289,131,84,156,219,270,182]}
];
function newRain(index=0){return {garden:gardens[index],x:180,caught:0,gold:0,drops:[],ripples:[],spawnIn:.16,patternIndex:0,sun:0}}
function placeVessel(s,x){if(s.caught<s.garden.goal)s.x=Math.min(gardenWidth-vesselEdge,Math.max(vesselEdge,x))}
function growth(s){return s.caught>=s.garden.goal?3:s.caught>=s.garden.bud?2:s.caught>=s.garden.leaves?1:0}
function dropX(base,y,drift){return base+Math.sin(Math.max(0,y)*2.15)*drift}
function tickRain(s,dt){
 const {goal,pattern,delay,drift,goldPairs}=s.garden;
 const complete=s.caught>=goal;
 s.sun=Math.min(1,s.sun+(complete?dt/2.2:0));
 s.spawnIn-=dt;
 if(!complete&&s.spawnIn<=0){
  const i=s.patternIndex++;
  const base=pattern[i%pattern.length], speed=.32+(i%3)*.022;
  s.drops.push({base,x:base,y:-.03,speed,drift:drift*(i%2?-1:1)});
  if(goldPairs&&i%4===3&&s.gold<goldGoal){
   const opposite=base<gardenWidth/2?301:59;
   s.drops.push({base:opposite,x:opposite,y:-.03,speed,drift:0,gold:true});
  }
  s.spawnIn=i<2?1.05:goal===28?(i%3===0?.61:delay):delay;
 }
 for(const wave of s.ripples)wave.age+=dt;
 s.ripples=s.ripples.filter(w=>w.age<.65);
 const falling=[];
 for(const d of s.drops){
  const previous=d.y;
  d.y+=d.speed*dt;
  if(d.drift)d.x=dropX(d.base,d.y,d.drift);
  if(previous<fallLine&&d.y>=fallLine&&Math.abs(d.x-s.x)<=mouthRadius&&s.caught<goal){
   s.caught++;
   if(d.gold)s.gold=Math.min(goldGoal,s.gold+1);
   s.ripples.push({offset:d.x-s.x,age:0,gold:d.gold});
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
if(typeof module!=='undefined')module.exports={newRain,placeVessel,growth,tickRain,gardens,fallLine,mouthRadius,goldGoal,dropX,endingFrame};
