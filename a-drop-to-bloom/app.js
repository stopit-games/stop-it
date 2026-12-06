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
let state=newRain(), last=0, pressed, shown=-1, playing=false, catchPulse;
function labels(){
 document.documentElement.lang=t('en','ja');
 $('settings').setAttribute('aria-label',t('Settings','設定'));$('meter').setAttribute('aria-label',t('Water level','水位'));
 pad.setAttribute('aria-label',t('Glass vessel position','ガラス容器の位置'));
 $('introTitle').textContent=t('Catch the rain. Grow a flower.','雨粒を集めて、花を咲かせよう。');
 $('start').textContent=t('Start','はじめる');
 $('hint').textContent=t('Slide below the glass · Use ← → on PC','ガラスの下を左右にドラッグ · PCは左右キー');
 $('finishText').textContent=t('The rain has passed. Your flower is in bloom.','雨が上がり、花が咲きました。');
 $('sound').textContent=t('Sound ','効果音 ')+(audible?'ON':'OFF');$('sound').setAttribute('aria-pressed',String(audible));
 $('again').textContent=t('Play again','もう一度');$('prefsTitle').textContent=t('Settings','設定');
 $('language').textContent=t('日本語','English');$('close').textContent=t('Close','閉じる');
 $('about').textContent=t('About','サイト案内');$('privacy').textContent=t('Privacy','プライバシー');$('contact').textContent=t('Contact','お問い合わせ');
 shown=-1;renderHud();
}
function renderHud(){
 if(shown===state.caught)return;
 shown=state.caught;
 $('stage').textContent=t(['Sprout','Leaves','Bud','Bloom'][growth(shown)],['芽','葉','つぼみ','開花'][growth(shown)]);
 $('meter').max=waterGoal;$('meter').value=shown;$('amount').textContent=Math.round(shown*100/waterGoal)+'%';
}
function renderFinish(){
 const reveal=state.caught===waterGoal&&(reducedMotion.matches||endingFrame(state.sun,endingMode).ready);
 if(reveal&&$('finish').hidden)effects.play('bloom');
 $('finish').hidden=!reveal;$('again').hidden=!reveal;
}
function start(){
 if(playing)return;
 playing=true;
 $('intro').hidden=true;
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
field.addEventListener('pointerdown',e=>{
 if(e.target.closest('#intro')||pressed!==undefined||!e.isPrimary||e.button!==0)return;
 start();
 effects.unlock();pressed=e.pointerId;field.setPointerCapture(e.pointerId);position(e);
});
field.addEventListener('pointermove',e=>{if(e.pointerId===pressed)position(e)});
field.addEventListener('pointerup',()=>effects.unlock());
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
window.addEventListener('blur',()=>{keys.clear();pressed=undefined});
$('again').onclick=()=>{state=newRain();shown=-1;catchPulse?.cancel();move(180);renderHud();renderFinish();pad.focus({preventScroll:true})};
$('settings').onclick=()=>{keys.clear();$('prefs').showModal()};
$('close').onclick=()=>$('prefs').close();
$('sound').onclick=()=>{
 audible=!audible;effects.toggle(audible);
 try{localStorage.setItem(soundKey,audible?'on':'off')}catch{}
 labels();
};
$('language').onclick=()=>{ja=!ja;try{localStorage.setItem(langKey,t('en','ja'))}catch{}labels()};
function fit(){
 document.documentElement.style.setProperty('--visible',Math.floor(Math.min(innerHeight,window.visualViewport?.height??innerHeight))+'px');art.resize();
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
