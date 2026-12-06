'use strict';

function rainSound(){
 let context,output;
 let enabled=false;
 function toggle(on){
  enabled=on;
  if(output)output.gain.value=on?1:0;
  if(on)unlock();
 }
 function unlock(){
  if(!enabled)return;
  try{
   if(!context){
    context=new (window.AudioContext||window.webkitAudioContext)();
    output=context.createGain();
    output.connect(context.destination);
   }
   if(context.state!=='running')void context.resume().catch(()=>{});
  }catch{}
 }
 function play(kind){
  if(!enabled||context?.state!=='running')return;
  const notes=kind==='drop'?[[.0,620,980,.105,.052]]:
   [[0,523,523,.56,.064],[.09,659,659,.54,.048],[.18,784,784,.6,.05],[.30,1047,1047,.66,.038]];
  for(const [delay,from,to,length,peak] of notes){
   const time=context.currentTime+delay, wave=context.createOscillator(), volume=context.createGain();
   wave.frequency.setValueAtTime(from,time);
   wave.frequency.exponentialRampToValueAtTime(to,time+length*.55);
   volume.gain.setValueAtTime(.0001,time);
   volume.gain.exponentialRampToValueAtTime(peak,time+.014);
   volume.gain.exponentialRampToValueAtTime(.0001,time+length);
   wave.connect(volume).connect(output);wave.start(time);wave.stop(time+length);
  }
 }
 return {toggle,unlock,play};
}
if(typeof module!=='undefined')module.exports={rainSound};
