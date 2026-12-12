'use strict';
const $=id=>document.getElementById(id), field=$('field'), pad=$('pad');
const art=gardenArt($('garden')), keys=new Set();
const langKey='stopit-language-v1', soundKey='playroom-rain-catch-sound-v1';
const effects=rainSound();
let audible=false;
const endingMode='a';
let ja=false;
try{ja=localStorage.getItem(langKey)==='ja';audible=localStorage.getItem(soundKey)==='on'}catch{}
effects.toggle(audible);
const t=(en,jp)=>ja?jp:en;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let gardenIndex=0;
let state=newRain(gardenIndex), last=0, pressed, shown=-1, playing=false, catchPulse;
let finger=null, resizePending=false;
function labels(){
 document.documentElement.lang=t('en','ja');
 $('settings').setAttribute('aria-label',t('Settings','設定'));$('meter').setAttribute('aria-label',t('Water level','水位'));
 pad.setAttribute('aria-label',t('Glass vessel position','ガラス容器の位置'));
 $('gardenNumber').textContent=(gardenIndex+1)+' / '+gardens.length;
 $('introTitle').textContent=[
  t('Catch the rain. Grow a flower.','雨粒を集めて、花を咲かせよう。'),
  t('Follow the drops as they drift.','風に流れる雨粒を追いかけよう。'),
  t('Catch the rain. Look for golden drops, too.','雨を集めよう。金色の雨粒も探してみよう。')
 ][gardenIndex];
 $('next').textContent=t('Next garden','次の庭へ');
 $('again').textContent=gardenIndex===gardens.length-1?t('From the first garden','最初の庭から'):t('Play this garden again','この庭をもう一度');
 $('start').textContent=t('Start','はじめる');
 $('hint').textContent=t('Slide below the glass · Use ← → on PC','ガラスの下を左右にドラッグ · PCは左右キー');
 $('sound').textContent=t('Sound ','効果音 ')+(audible?'ON':'OFF');$('sound').setAttribute('aria-pressed',String(audible));
 $('prefsTitle').textContent=t('Settings','設定');
 $('language').textContent=t('日本語','English');$('close').textContent=t('Close','閉じる');
 $('about').textContent=t('About','サイト案内');$('privacy').textContent=t('Privacy','プライバシー');$('contact').textContent=t('Contact','お問い合わせ');
 shown=-1;renderHud();
}
function renderHud(){
 if(shown===state.caught)return;
 shown=state.caught;
 $('gold').hidden=!state.garden.goldPairs||!playing||shown===state.garden.goal;
 $('gold').textContent=t('Golden drops ','金の雨粒 ')+state.gold+' / '+goldGoal;
 $('stage').textContent=t(['Sprout','Leaves','Bud','Bloom'][growth(state)],['芽','葉','つぼみ','開花'][growth(state)]);
 $('meter').max=state.garden.goal;$('meter').value=shown;$('amount').textContent=Math.round(shown*100/state.garden.goal)+'%';
}
function renderFinish(){
 const reveal=state.caught===state.garden.goal&&(reducedMotion.matches||endingFrame(state.sun,endingMode).ready);
 if(reveal){
  if($('finish').hidden)effects.play('bloom');
  $('finishText').textContent=state.gold>=goldGoal?
   t('The flower glows with golden light.','花が金色の光をまといました。'):
   t('A flower is in bloom.','この庭に花が咲きました。');
 }
 $('finish').hidden=!reveal;$('endControls').hidden=!reveal;
 $('next').hidden=gardenIndex===gardens.length-1;
}
function start(){
 if(playing)return;
 playing=true;
 $('intro').hidden=true;
 shown=-1;renderHud();
}
$('start').onclick=()=>{effects.unlock();start();pad.focus({preventScroll:true})};
function markCatch(){
 effects.play('drop');
 catchPulse?.cancel();
 if(!reducedMotion.matches){
  catchPulse=$('progress').animate([{color:'#fff0b2'},{color:'#b0ccbe'}],{duration:420,easing:'ease-out'});
 }
}
function move(x){
 placeVessel(state,x);
 const pct=Math.round((state.x-vesselEdge)*100/(gardenWidth-2*vesselEdge));
 pad.style.setProperty('--position',pct+'%');pad.setAttribute('aria-valuenow',pct);
}
function position(event){
 const area=field.getBoundingClientRect();
 move((event.clientX-area.left)*gardenWidth/area.width);
}
function finishTouch(){
 if(!finger)return;
 finger=null;
 document.documentElement.classList.remove('dragging');
 if(resizePending){resizePending=false;fit()}
}
field.addEventListener('touchstart',e=>{
 if(e.target.closest('#intro')||state.caught>=state.garden.goal)return;
 if(e.cancelable)e.preventDefault();
 if(finger)return;
 const touch=e.changedTouches[0];
 if(!touch)return;
 finger={id:touch.identifier,area:field.getBoundingClientRect()};
 document.documentElement.classList.add('dragging');
 start();effects.unlock();
 move((touch.clientX-finger.area.left)*gardenWidth/finger.area.width);
},{passive:false});
document.addEventListener('touchmove',e=>{
 if(!finger)return;
 const touch=Array.from(e.touches).find(t=>t.identifier===finger.id);
 if(!touch)return;
 if(e.cancelable)e.preventDefault();
 move((touch.clientX-finger.area.left)*gardenWidth/finger.area.width);
},{passive:false});
document.addEventListener('touchend',e=>{
 if(!finger||!Array.from(e.changedTouches).some(t=>t.identifier===finger.id))return;
 effects.unlock();finishTouch();
});
document.addEventListener('touchcancel',e=>{
 if(finger&&Array.from(e.changedTouches).some(t=>t.identifier===finger.id))finishTouch();
});
field.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'||e.target.closest('#intro')||pressed!==undefined||!e.isPrimary||e.button!==0)return;
 start();effects.unlock();pressed=e.pointerId;
 field.setPointerCapture(e.pointerId);position(e);
});
field.addEventListener('pointermove',e=>{if(e.pointerId===pressed)position(e)});
field.addEventListener('pointerup',e=>{if(e.pointerId===pressed)effects.unlock()});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
 field.addEventListener(event,e=>{if(e.pointerId===pressed)pressed=undefined});
}
document.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key)||$('prefs').open)return;
 e.preventDefault();
 start();
 if(!e.repeat){
  effects.unlock();
  move(state.x+(e.key==='ArrowLeft'?-12:12));
 }
 keys.add(e.key);
});
document.addEventListener('keyup',e=>keys.delete(e.key));
window.addEventListener('blur',()=>{keys.clear();pressed=undefined;finishTouch()});
window.addEventListener('pagehide',finishTouch);
function openGarden(index,startImmediately=false){
 gardenIndex=index;state=newRain(gardenIndex);shown=-1;playing=false;
 pressed=undefined;finishTouch();keys.clear();catchPulse?.cancel();fit();move(180);
 $('intro').hidden=false;labels();renderFinish();
 if(startImmediately)start();
 pad.focus({preventScroll:true});
}
$('again').onclick=()=>openGarden(gardenIndex===gardens.length-1?0:gardenIndex,true);
$('next').onclick=()=>{if(gardenIndex+1<gardens.length)openGarden(gardenIndex+1)};
$('settings').onclick=()=>{keys.clear();finishTouch();$('prefs').showModal()};
$('close').onclick=()=>$('prefs').close();
$('sound').onclick=()=>{
 audible=!audible;effects.toggle(audible);
 try{localStorage.setItem(soundKey,audible?'on':'off')}catch{}
 labels();
};
$('language').onclick=()=>{ja=!ja;try{localStorage.setItem(langKey,t('en','ja'))}catch{}labels()};
function fit(){
 if(finger){resizePending=true;return}
 document.documentElement.style.setProperty('--visible',Math.floor(Math.min(innerHeight,window.visualViewport?.height??innerHeight))+'px');art.resize(state.garden);
}
window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);
function frame(now){
 const dt=Math.min(.045,(now-(last||now))/1000);last=now;
 if(playing&&!$('prefs').open&&!document.hidden){
  if(keys.size)move(state.x+((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*dt*215);
  const caught=state.caught;
  tickRain(state,dt);
  if(state.caught>caught)markCatch();
  renderHud();renderFinish();
 }
 art.draw(state,now,endingFrame(state.sun,endingMode,reducedMotion.matches));requestAnimationFrame(frame);
}
fit();move(180);labels();requestAnimationFrame(frame);
