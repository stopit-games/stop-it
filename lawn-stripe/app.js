'use strict';
const $=id=>document.getElementById(id), field=$('garden');
const saveKey='playroom-lawn-stripe-prototype-v1', langKey='stopit-language-v1';
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function write(key,value){try{localStorage.setItem(key,value)}catch{}}
let saved={};
try{saved=JSON.parse(read(saveKey))||{}}catch{}
let ja=read(langKey)==='ja', index=lawns[saved.index]?Number(saved.index):0;
let sound=saved.effects!==false, volume=Number.isFinite(saved.volume)?Math.min(100,Math.max(0,saved.volume)):55;
const boards=saved.boards||{}, t=(en,jp)=>ja?jp:en;
let level, position, marks, history, cells, goalCount, busy=false, intro=0, pointer;
let audio, musicPlayer, musicGain, musicStarted=false;
let musicOn=saved.music===true;
let musicVolume=Number.isFinite(saved.musicVolume)?Math.max(0,Math.min(100,saved.musicVolume)):35;
function audioContext(){
 audio??=new (window.AudioContext||window.webkitAudioContext)();
 if(audio.state!=='running')void audio.resume().catch(()=>{});
 return audio;
}
function levelMusic(){
 if(musicGain)musicGain.gain.value=musicVolume/100*.32;
}
function playMusic(){
 if(!musicOn||document.hidden)return;
 try{
  const ctx=audioContext();
  if(!musicPlayer){
   const player=new Audio('lawn-bgm.mp3?v=1');
   player.loop=true;
   const gain=ctx.createGain();
   ctx.createMediaElementSource(player).connect(gain).connect(ctx.destination);
   musicPlayer=player;musicGain=gain;
  }
  levelMusic();
  if(!musicPlayer.paused)return;
  musicPlayer.play().then(()=>{
   musicStarted=true;
   $('musicStatus').hidden=true;
  }).catch(error=>{
   if(error.name==='AbortError'||!musicOn||document.hidden)return;
   $('musicStatus').hidden=false;
  });
 }catch{
  $('musicStatus').hidden=false;
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)musicPlayer?.pause();
 else if(musicStarted)playMusic();
});
window.addEventListener('pagehide',()=>musicPlayer?.pause());
const directionButtons=[...$('directions').querySelectorAll('button')];
const directionLabels={up:['Up','上'],right:['Right','右'],down:['Down','下'],left:['Left','左']};
for(const button of directionButtons)button.onclick=()=>{if(!finger)void move(button.dataset.direction)};
const angle={up:0,right:90,down:180,left:270};
function tone(ctx,at,from,to,span,volume,type='sine'){
 const o=ctx.createOscillator(),g=ctx.createGain();
 o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+span);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),at+.014);
 g.gain.exponentialRampToValueAtTime(.0001,at+span);o.connect(g).connect(ctx.destination);
 o.start(at);o.stop(at+span);
}
function soundEffect(kind,ms=0){
 if(!sound||!volume)return;
 try{
  const now=audioContext().currentTime, v=volume/100;
  if(kind==='drive'){
   const duration=ms/1000+.04;
   tone(audio,now,110,73,.09,v*.07,'triangle');
   tone(audio,now+.035,76,61,duration,v*.044,'triangle');
   const noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate), data=noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.7+.3*Math.sin(i*.03));
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
   src.buffer=noise;filter.type='bandpass';filter.frequency.value=1500;
   gain.gain.setValueAtTime(v*.032,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
   src.connect(filter).connect(gain).connect(audio.destination);src.start(now);
  }else if(kind==='stop')tone(audio,now,136,94,.08,v*.047,'triangle');
  else {
   [523,659,784,1047].forEach((hz,i)=>tone(audio,now+i*.082,hz,hz,.35,v*.12));
   tone(audio,now+.33,1550,2530,.11,v*.04);tone(audio,now+.52,2000,1150,.14,v*.04);
  }
 }catch{}
}
function persist(){
 boards[index]={position,marks,intro};
 write(saveKey,JSON.stringify({index,boards,effects:sound,volume,music:musicOn,musicVolume}));
}
function labels(){
 document.documentElement.lang=t('en','ja');
 $('settings').ariaLabel=t('Settings','設定');
 $('meter').ariaLabel=t('Lawn cut','芝刈りの進捗');
 $('directions').setAttribute('aria-label',t('Move mower','芝刈り機を動かす'));
 for(const button of directionButtons)button.setAttribute('aria-label',t(...directionLabels[button.dataset.direction]));
 $('stage').textContent=t('Garden ','庭 ')+(index+1)+' / '+lawns.length;
 $('undo').textContent=t('Undo','一手戻す');$('reset').textContent=t('Reset','リセット');
 $('next').textContent=index===lawns.length-1?t('Choose a garden','庭を選ぶ'):t('Next garden','次の庭へ');
 $('prefsTitle').textContent=t('Settings','設定');$('chooseLabel').textContent=t('Garden','庭');
 $('choose').replaceChildren(...lawns.map((_,i)=>new Option(t('Garden ','庭 ')+(i+1),i)));$('choose').value=index;
 $('language').textContent=t('日本語','English');$('sound').textContent=t('Effects ','効果音 ')+(sound?'ON':'OFF');
 $('sound').ariaPressed=String(sound);$('volLabel').textContent=t('Effects volume','効果音の音量');$('volume').value=volume;
 $('music').textContent=t('Music ','BGM ')+(musicOn?'ON':'OFF');
 $('music').setAttribute('aria-pressed',String(musicOn));
 $('musicVolLabel').textContent=t('Music volume','BGMの音量');$('musicVol').value=musicVolume;
 $('musicNote').textContent=t('Do not extract or use this music outside the game. Please follow these terms and report violations via Contact.','音源の抽出およびゲーム外での利用を禁止します。この条件をお守りください。違反のご連絡は下のお問い合わせからお願いします。');
 $('musicStatus').textContent=t('Music could not play. Toggle Music to retry.','BGMを再生できませんでした。BGMを入れ直してください。');
 $('close').textContent=t('Close','閉じる');$('about').textContent=t('About','このサイトについて');
 $('privacy').textContent=t('Privacy','プライバシー');$('contact').textContent=t('Contact','お問い合わせ');
}
function update(){
 const count=marks.filter(Boolean).length, done=count===goalCount;
 const pct=done?100:Math.floor(count*100/goalCount);
 $('meter').value=pct;$('percent').textContent=pct+'%';
 $('undo').disabled=busy||!history.length;$('reset').disabled=busy;$('settings').disabled=busy;
 const notes=[
  [t('Tap an arrow or swipe inside the lawn.','矢印をタップするか、芝生の内側をスワイプ。'),t('The mower stops at an edge or flower bed.','庭の端や花壇の手前で止まります。'),t('Cross cut grass as needed. Cut the entire lawn.','刈った芝も通れます。芝生を全部刈ろう。')],
  [t('Find a place to stop before taking the narrow passage.','細い通路に入れる停止位置を探そう。')],
  [t('Plan your route through the whole garden.','庭全体を刈れる順番を考えよう。')],
  [t('Use the corners of the beds to line up each pass.','花壇の角で止まり、刈りたい列に向きを合わせよう。')],
  [t('Go around the hedge to reach both lawns.','花壇の列を回り込んで、上下の芝生をつなごう。')],
  [t('Use cut paths to return to the remaining patches.','刈った列も戻り道にして、残った芝を刈ろう。')]
 ];
 $('tip').textContent=done?t('Every patch is cut. Enjoy your garden!','芝刈り完了。きれいになった庭を楽しもう！'):notes[index][Math.min(intro,notes[index].length-1)];
}
function drawCell(p){
 cells[p].classList.toggle('cut',Boolean(marks[p]));
 if(marks[p])cells[p].style.setProperty('--stripe',marks[p]===1?'90deg':'0deg');
}
function moveTo(p,ms=0){
 const s=$('mower').style;
 s.setProperty('--speed',ms+'ms');s.setProperty('--row',Math.floor(p/level.width));s.setProperty('--col',p%level.width);
}
function load(i){
 if(busy)return;
 index=i;level=garden(lawns[i]);goalCount=level.cells.filter(x=>x!=='#').length;
 const old=boards[i];
 position=Number.isInteger(old?.position)&&['.','S'].includes(level.cells[old.position])?old.position:level.start;
 marks=Array.from(level.cells,(tile,p)=>tile==='#'?0:[1,2].includes(old?.marks?.[p])?old.marks[p]:p===level.start?1:0);
 history=[];intro=Number.isInteger(old?.intro)?Math.max(0,old.intro):0;
 field.style.setProperty('--w',level.width);field.style.setProperty('--h',level.height);
 cells=level.cells.map((tile,p)=>{
  const el=document.createElement('div');
  el.className='tile'+(tile==='#'?(i===0||p%3===0?' bed':' stone'):'');
  return el;
 });
 $('tiles').replaceChildren(...cells);cells.forEach((_,p)=>drawCell(p));moveTo(position);
 const complete=marks.filter(Boolean).length===goalCount;
 field.classList.toggle('won',complete);$('done').hidden=!complete;
 labels();update();persist();
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function clippings(p){
 for(let i=0;i<3;i++){
  const blade=document.createElement('i');blade.className='grass';
  blade.style.left=(p%level.width+.5)*100/level.width+'%';
  blade.style.top=(Math.floor(p/level.width)+.5)*100/level.height+'%';
  blade.style.setProperty('--dx',(i-1)*14+'px');blade.style.setProperty('--dy',(-10-i*5)+'px');
  $('spark').append(blade);setTimeout(()=>blade.remove(),430);
 }
}
async function move(dir){
 if(busy||marks.filter(Boolean).length===goalCount)return;
 const route=walk(level,position,dir);
 if(!route.length)return;
 playMusic();
 busy=true;history.push({position,marks:[...marks],intro});
 const step=matchMedia('(prefers-reduced-motion: reduce)').matches?12:67;
 $('mower').style.setProperty('--angle',angle[dir]+'deg');
 soundEffect('drive',route.length*step);
 update();
 for(const p of route){
  moveTo(p,step);
  await delay(step);
  if(!marks[p]){
   marks[p]=dir==='up'||dir==='down'?1:2;drawCell(p);clippings(p);
   update();
  }
 }
 position=route.at(-1);intro++;
 soundEffect('stop');
 if(marks.filter(Boolean).length===goalCount){
  field.classList.add('won');
  persist();
  await delay(step===12?50:620);
  soundEffect('win');$('done').hidden=false;
 }
 busy=false;update();persist();
}
let finger=null;
function swipe(start,end){
 const dx=end.clientX-start.x,dy=end.clientY-start.y;
 if(Math.max(Math.abs(dx),Math.abs(dy))<16)return;
 void move(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
}
function cancelTouch(){
 finger=null;
 document.documentElement.classList.remove('lawn-dragging');
}
field.addEventListener('touchstart',e=>{
 if(e.cancelable)e.preventDefault();
 if(finger||busy||$('prefs').open)return;
 const touch=e.changedTouches[0];
 if(!touch)return;
 finger={id:touch.identifier,x:touch.clientX,y:touch.clientY};
 document.documentElement.classList.add('lawn-dragging');
},{passive:false});
document.addEventListener('touchmove',e=>{
 if(finger&&e.cancelable)e.preventDefault();
},{passive:false});
document.addEventListener('touchend',e=>{
 if(!finger)return;
 const end=Array.from(e.changedTouches).find(t=>t.identifier===finger.id);
 if(!end)return;
 if(e.cancelable)e.preventDefault();
 const start=finger;
 cancelTouch();
 swipe(start,end);
},{passive:false});
document.addEventListener('touchcancel',e=>{
 if(finger&&Array.from(e.changedTouches).some(t=>t.identifier===finger.id))cancelTouch();
});
field.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'||busy||pointer||!e.isPrimary||e.button!==0)return;
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY};field.setPointerCapture(e.pointerId);
});
field.addEventListener('pointerup',e=>{
 if(pointer?.id!==e.pointerId)return;
 const start=pointer;pointer=null;
 swipe(start,e);
});
for(const event of ['pointercancel','lostpointercapture'])field.addEventListener(event,e=>{if(pointer?.id===e.pointerId)pointer=null});
window.addEventListener('blur',()=>{pointer=null;cancelTouch()});
window.addEventListener('pagehide',cancelTouch);
field.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',e=>{
 if($('prefs').open||!e.key.startsWith('Arrow'))return;
 const dir=e.key.slice(5).toLowerCase();if(!vectors[dir])return;
 e.preventDefault();if(!e.repeat)void move(dir);
});
$('undo').onclick=()=>{
 if(busy||!history.length)return;
 ({position,marks,intro}=history.pop());
 field.classList.remove('won');$('done').hidden=true;
 cells.forEach((_,p)=>drawCell(p));moveTo(position);update();persist();
};
$('reset').onclick=()=>{if(!busy){delete boards[index];load(index)}};
$('next').onclick=()=>{
 if(index+1===lawns.length){$('prefs').showModal();return}
 load(index+1);field.focus({preventScroll:true});
};
$('settings').onclick=()=>$('prefs').showModal();$('close').onclick=()=>$('prefs').close();
$('choose').onchange=e=>{$('prefs').close();load(Number(e.target.value))};
$('language').onclick=()=>{ja=!ja;write(langKey,t('en','ja'));labels();update()};
$('sound').onclick=()=>{sound=!sound;labels();persist();if(sound)soundEffect('stop')};
$('music').onclick=()=>{
 musicOn=!musicOn;
 $('musicStatus').hidden=true;
 if(musicOn)playMusic();else musicPlayer?.pause();
 labels();persist();
};
$('musicVol').oninput=e=>{musicVolume=Number(e.target.value);levelMusic();persist()};
$('volume').oninput=e=>{volume=Number(e.target.value);persist()};
function fit(){document.documentElement.style.setProperty('--view',Math.floor(Math.min(innerHeight,visualViewport?.height??innerHeight))+'px')}
window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);fit();load(index);
