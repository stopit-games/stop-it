'use strict';

const campAudioHeader = 'TENTCAMP-AUDIO-V1\n';
const campLoopStart = .42;
const campLoopEnd = 99.48;
const campMusicGain = .55;

function createCampMusic({url, getContext, load = fetch, onStatus = () => {}}){
 let enabled = false;
 let visible = true;
 let volume = .25;
 let loading;
 let source;
 let gain;
 let offset = 0;
 let startedAt = 0;
 let request = 0;

 function stop(){
  if(!source)return;
  const context = getContext();
  const position = offset + context.currentTime - startedAt;
  offset = position < source.loopEnd ? position :
   source.loopStart + (position - source.loopEnd) % (source.loopEnd - source.loopStart);
  source.stop();
  source.disconnect();
  gain.disconnect();
  source = gain = undefined;
 }

 async function sync(){
  const current = ++request;
  if(!url || !enabled || !visible || !volume){
   stop();
   return;
  }
  try{
   const context = getContext();
   if(context.state !== 'running')await context.resume();
   if(current !== request)return;
   if(context.state !== 'running'){
    onStatus('waiting');
    return;
   }
   if(source){
    onStatus('ready');
    return;
   }
   if(!loading){
    onStatus('loading');
    loading = load(url).then(response=>{
     if(!response.ok)throw new Error('Music file unavailable');
     return response.arrayBuffer();
    }).then(bytes=>{
     const header = new TextDecoder().decode(bytes.slice(0,campAudioHeader.length));
     if(header !== campAudioHeader)throw new Error('Invalid music package');
     return context.decodeAudioData(bytes.slice(campAudioHeader.length));
    }).catch(error=>{
     loading = undefined;
     throw error;
    });
   }
   const buffer = await loading;
   if(current !== request)return;
   gain = context.createGain();
   gain.gain.value = volume * campMusicGain;
   gain.connect(context.destination);
   source = context.createBufferSource();
   source.buffer = buffer;
   source.loop = true;
   source.loopStart = campLoopStart;
   source.loopEnd = Math.min(campLoopEnd,buffer.duration);
   source.connect(gain);
   startedAt = context.currentTime;
   source.start(0,offset);
   onStatus('ready');
  }catch(error){
   if(current === request)onStatus(error?.name === 'NotAllowedError'?'waiting':'error');
  }
 }

 return {
  setEnabled(value){enabled = value;return sync()},
  setVisible(value){visible = value;return sync()},
  setVolume(value){
   volume = Math.max(0,Math.min(1,value));
   if(gain && volume){
    gain.gain.setTargetAtTime(volume * campMusicGain,getContext().currentTime,.04);
    return;
   }
   return sync();
  }
 };
}

if(typeof module !== 'undefined')module.exports = {createCampMusic};
