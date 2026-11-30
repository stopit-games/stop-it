'use strict';
const $=id=>document.getElementById(id), board=$('board'), field=$('field');
const key='playroom-tent-camp-trial-v1', languageKey='stopit-language-v1';
const get=(k)=>{try{return localStorage.getItem(k)}catch{return null}};
const set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let saved={};
try{saved=JSON.parse(get(key))||{}}catch{}
let index=Number.isInteger(saved.index)&&stages[saved.index]?saved.index:0;
let ja=get(languageKey)==='ja', effects=saved.effects!==false, volume=Number.isFinite(saved.volume)?Math.max(0,Math.min(100,saved.volume)):65;
let boards=saved.boards||{}, state=[], history=[], buttons=[], clues=[];
let mode='tent', stroke=null, hintCell=-1, notice='', previous=null, clearTimer=0, cleared=false;
let audio,lastGrass=0;
let musicEnabled=saved.musicPreferenceSet?saved.musicEnabled===true:true;
let musicPreferenceSet=saved.musicPreferenceSet===true;
let musicVolume=Number.isFinite(saved.musicVolume)?Math.max(0,Math.min(100,saved.musicVolume)):25;
let musicStatus='';
const musicUrl=$('musicSwitch').dataset.source;
const getAudio=()=>audio??=new (window.AudioContext||window.webkitAudioContext)();
const music=createCampMusic({url:musicUrl,getContext:getAudio,onStatus:status=>{
 musicStatus=status;
 renderMusic();
}});
function renderMusic(){
 const statuses={
  waiting:t('画面をタップするとBGMが始まります。','Tap the screen to start music.'),
  loading:t('BGMを読み込み中','Loading music'),
  error:t('BGMを読み込めませんでした。設定のBGMボタンでもう一度お試しください。','Could not load music. Use the BGM button in Settings to try again.')
 };
 const status=musicEnabled&&musicVolume?statuses[musicStatus||'waiting']:'';
 $('bgm').hidden=Boolean(musicUrl&&!status);
 $('bgm').textContent=status||t('BGM：音源確認中','BGM: track under review');
 $('musicSwitch').hidden=$('musicControl').hidden=$('musicCredit').hidden=$('musicTerms').hidden=!musicUrl;
 $('musicSwitch').textContent=musicStatus==='error'?t('BGMを再試行','Retry BGM'):'BGM '+(musicEnabled?'ON':'OFF');
 $('musicSwitch').setAttribute('aria-pressed',musicEnabled);
 $('musicLabel').textContent=t('BGMの音量','BGM volume');
 $('musicVolume').value=musicVolume;
 $('musicCredit').textContent=t('BGM「キャンプの準備！」／Make a field Music（OpenTracks）','BGM: キャンプの準備！ by Make a field Music (OpenTracks)');
 $('musicTerms').textContent=t('ゲーム内のBGMを取り出して他の用途に使うことは禁止です。この条件を守ってご利用ください。','Please follow these terms: do not extract the game music for use outside this game.');
}
const t=(jp,en)=>ja?jp:en;
const stage=()=>stages[index];
const art={
 tree:'<ellipse cx="20" cy="34" rx="15" ry="4" fill="#83a753"/><path d="M17 24h6v10h-6z" fill="#76452d"/><path d="M20 2 8 18h6L5 29h30l-9-11h6z" fill="#276343" stroke="#184936" stroke-width="1.2"/><path d="M20 4 10 18h5L8 27h12" fill="#3d9054"/>',
 tent:'<ellipse cx="20" cy="33" rx="17" ry="4" fill="#91a756"/><path d="M5 32 17 9h10l10 23z" fill="#e27727" stroke="#853d18" stroke-width="1.5"/><path d="M4 32 17 9l12 23z" fill="#ffc152" stroke="#853d18" stroke-width="1.5"/><path d="M12 32l5-12 6 12" fill="#68402a"/><path d="m27 9 10 23m-20-23 12 23" stroke="#ffdb7b" fill="none"/>',
 grass:'<path d="M4 29c4-12 9-15 10-16l2 13c0-13 4-18 8-20l-1 20c4-10 10-12 13-12l-6 16z" fill="#68984a" stroke="#40763f" stroke-width="1.2"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 40 40">'+(art[k]||'')+'</svg>';
function persist(){
 boards[index]=[...state];
 set(key,JSON.stringify({index,boards,effects,volume,musicEnabled,musicPreferenceSet,musicVolume}));
}
function play(kind){
 if(!effects||!volume)return;
 try{
  getAudio();
  void audio.resume().catch(()=>{});
  const now=audio.currentTime;
  if(kind==='grass'){
   if(now-lastGrass<.075)return;
   lastGrass=now;
   const buffer=audio.createBuffer(1,Math.round(audio.sampleRate*.075),audio.sampleRate);
   const data=buffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**2;
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),amp=audio.createGain();
   filter.type='bandpass';filter.frequency.value=1450;src.buffer=buffer;amp.gain.value=.14*volume/100;
   src.connect(filter).connect(amp).connect(audio.destination);src.start(now);return;
  }
  const tones={tent:[420,680],erase:[390],line:[880,1175],clear:[523,659,784,1047,1319]}[kind];
  tones.forEach((hz,i)=>{
   const start=now+i*(kind==='clear'?.1:.044),osc=audio.createOscillator(),amp=audio.createGain();
   osc.type=kind==='tent'?'triangle':'sine';osc.frequency.value=hz;
   amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime(.13*volume/100,start+.009);
   amp.gain.exponentialRampToValueAtTime(.0001,start+.15);
   osc.connect(amp).connect(audio.destination);osc.start(start);osc.stop(start+.16);
  });
 }catch{}
}
function names(k){
 return {tree:t('木','Tree'),tent:t('テント','Tent'),grass:t('草地メモ','Grass mark'),empty:t('空き','Empty')}[k];
}
function placeLabel(p){
 return t((Math.floor(p/stage().n)+1)+'行・'+(p%stage().n+1)+'列', 'Row '+(Math.floor(p/stage().n)+1)+', column '+(p%stage().n+1));
}
function build(){
 const {n,trees}=stage(); buttons=[];clues=[[],[]];
 board.style.setProperty('--n',n);
 board.replaceChildren(document.createElement('span'));
 function clue(axis){
  const el=document.createElement('span');el.className='clue';clues[axis].push(el);board.append(el);
 }
 for(let c=0;c<n;c++)clue(1);
 for(let p=0;p<n*n;p++){
  if(p%n===0)clue(0);
  const b=document.createElement('button');
  b.className='cell';b.dataset.cell=p;
  if(trees.includes(p)){b.classList.add('tree');b.setAttribute('aria-disabled','true')}
  buttons.push(b);board.append(b);
 }
}
function renderText(){
 document.documentElement.lang=t('ja','en');
 $('settings').setAttribute('aria-label',t('設定','Settings'));
 $('stage').textContent=t('キャンプ場 ','Campsite ')+(index+1)+' / '+stages.length+' · '+stage().n+'×'+stage().n;
 $('rules').textContent=t('遊び方','How to play');
 $('tent').textContent=t('⛺ テント','⛺ Tent');
 $('grass').textContent=t('草地メモ','Grass marks');
 $('undo').textContent=t('一手戻す','Undo');
 $('hint').textContent=t('ヒント','Hint');
 $('completeText').textContent=t('キャンプ場完成！','The campsite is ready!');
 $('next').textContent=index===stages.length-1?t('問題を選ぶ','Choose a puzzle'):t('次の問題へ','Next puzzle');
 $('prefsTitle').textContent=t('設定','Settings');$('close').textContent=t('閉じる','Close');
 $('chooseLabel').textContent=t('問題','Puzzle');
 $('choose').replaceChildren(...stages.map(({n},i)=>new Option((i+1)+' · '+n+'×'+n,i)));
 $('choose').value=index;
 $('language').textContent=t('English','日本語');
 $('effects').textContent=t('効果音 ','Effects ')+(effects?'ON':'OFF');$('effects').setAttribute('aria-pressed',effects);
 $('volumeLabel').textContent=t('効果音の音量','Effects volume');$('volume').value=volume;
 renderMusic();
 $('reset').textContent=t('この問題をリセット','Reset puzzle');
 $('guideTitle').textContent=t('テントの置き方','How to pitch tents');
 $('guideClose').textContent=t('盤面で試す','Play the puzzle');
 const tips=[
  [icon('tree')+icon('tent'),t('木1本につきテントを1つ、上下左右のどこかに置きます。','Pair each tree with one tent directly above, below or beside it.')],
  ['<b class="example diagonal">⛺<i>×</i><span></span>⛺</b>',t('テント同士は斜めも含めて接しません。','Tents cannot touch, even at a corner.')],
  ['<b class="example count">↕ 1<br>1 ↔</b>',t('左の数字は横一列、上の数字は縦一列のテント数。0の列・行はテントなし。','Left clues count across. Top clues count down. A zero means no tents in that line.')]
 ];
 $('tips').replaceChildren(...tips.map(([picture,text])=>{
  const li=document.createElement('li'),visual=document.createElement('span'),copy=document.createElement('span');
  visual.className='illustration';visual.setAttribute('aria-hidden','true');visual.innerHTML=picture;copy.textContent=text;li.append(visual,copy);return li;
 }));
 const links=$('info').querySelectorAll('a');
 [t('このサイトについて','About'),t('プライバシーポリシー','Privacy'),t('お問い合わせ','Contact')].forEach((s,i)=>links[i].textContent=s);
}
function render(animate=false){
 const tents=state.flatMap((x,p)=>x==='tent'?[p]:[]);
 const result=inspect(stage(),tents);
 buttons.forEach((b,p)=>{
  const k=stage().trees.includes(p)?'tree':state[p]||'empty';
  if(b.dataset.state!==k){b.dataset.state=k;b.innerHTML=k==='empty'?'':icon(k)}
  b.classList.toggle('invalid',result.conflicts.includes(p));b.classList.toggle('hinted',p===hintCell);
  b.setAttribute('aria-label',placeLabel(p)+' · '+names(k));
 });
 let newlyMet=false;
 for(const [axis,needed,actual] of [[0,stage().rows,result.rows],[1,stage().cols,result.cols]]){
  actual.forEach((v,i)=>{
   const b=clues[axis][i], goal=needed[i], met=v===goal;
   b.textContent=goal+(v>goal?'!':met?'✓':'');
   b.classList.toggle('over',v>goal);b.classList.toggle('met',met);
   b.setAttribute('aria-label',(axis===0?t('行','Row '):t('列','Column '))+(i+1)+' '+v+' / '+goal);
   if(!met)b.classList.remove('flash');
   if(animate&&met&&previous?.[axis][i]!==goal){b.classList.add('flash');newlyMet=true}
  });
 }
 previous=[result.rows,result.cols];
 const guidance=[
  t('左の数字は横一列、上は縦一列。0には置きません。','Left clues count across. Top clues count down. Zero means no tents.'),
  t('テント同士は斜めにも接しません。','Tents cannot touch, even diagonally.'),
  t('木1本にテント1つ。テントの共有はできません。','One tent per tree. Trees cannot share a tent.'),
  t('数字が0の行と列から、置ける場所を絞ろう。','Start by ruling out lines with a zero.'),
  t('テントが3つ必要な行に注目。','Look at the row that needs three tents.'),
  t('置けたテントの斜めも、草地メモで除外できます。','Mark the corners around a confirmed tent.'),
  t('テントがそろった行・列から、次の木を考えよう。','Use a full line to narrow down the next tree.'),
  t('同じ場所が候補になる木を見比べよう。','Check trees that might need the same space.'),
  t('行・列の数字と木の位置を組み合わせよう。','Combine the clues with the locations of the trees.'),
  t("テントが3つ必要な列。互いに離して置ける並びを考えよう。","Find three spaces in the same column where no tents touch."),
  t("どの行にもテントは1つ。列の条件と照らし合わせよう。","Every row needs one tent. Check which columns still need them."),
  t("盤面の縁にある木と、隣り合う行の候補を見比べよう。","Compare the edge trees and the options in neighboring rows."),
  t("隣の木に残る候補も考えて、テントを割り当てよう。","Place tents while leaving a space for each neighboring tree."),
  t("どの列にもテントが必要。置けるマスが少ない列を探そう。","Every column needs a tent. Look for the columns with the fewest options."),
  t("斜めに接しないように、隣り合う行の候補を絞ろう。","Narrow down neighboring rows by ruling out diagonal contact."),
  t("テントを置いたとき、他の木にも空きが残るか考えよう。","Check whether placing a tent leaves space for the other trees."),
  t("テントが3つ必要な行と列を、両方満たす配置を探そう。","Find a layout that gives three tents to both the row and the column."),
  t("行と列を交互に見直すと、置ける場所が少しずつ絞れます。","Alternate between rows and columns to narrow down the remaining spaces.")
 ];
 $('message').textContent=notice||
  (result.complete?t('すべての木にテントがそろいました。','Every tree has a tent.'):
   result.conflicts.length?t('赤い枠のテントを見直そう。','Check the tents with dashed red borders.'):
   result.counts?t('数は合っています。木とテントの組を見直そう。','The counts match. Check the tree–tent pairings.'):guidance[index]);
 $('tent').setAttribute('aria-pressed',mode==='tent');$('grass').setAttribute('aria-pressed',mode==='grass');
 $('undo').disabled=!history.length;$('hint').disabled=result.complete;
 if(result.complete&&!cleared&&animate){
  cleared=true;
  clearTimer=setTimeout(()=>{
   field.classList.add('finished','spark');
   clearTimer=setTimeout(()=>{$('complete').hidden=false;play('clear')},320);
  },180);
 }else if(result.complete&&!cleared){
  cleared=true;field.classList.add('finished');$('complete').hidden=false;
 }else if(!result.complete){
  clearTimeout(clearTimer);cleared=false;field.classList.remove('finished','spark');$('complete').hidden=true;
  if(newlyMet)play('line');
 }
}
function load(i){
 finishStroke(); clearTimeout(clearTimer);
 index=i;history=[];notice='';hintCell=-1;previous=null;cleared=false;mode='tent';
 field.classList.remove('finished','spark');$('complete').hidden=true;
 const old=boards[i];
 state=Array.from({length:stage().n**2},(_,p)=>!stage().trees.includes(p)&&['tent','grass'].includes(old?.[p])?old[p]:'');
 build();renderText();render();persist();
}
function change(p,value,animate=true){
 if(stage().trees.includes(p)||state[p]===value)return;
 const old=state[p];state[p]=value;notice='';hintCell=-1;
 play(value|| (old==='grass'?'grass':'erase'));
 render(animate);persist();
}
function apply(p){
 if(stage().trees.includes(p))return;
 history.push([...state]);
 change(p,state[p]===mode?'':mode);
}
function paint(p){
 if(!stroke||stroke.visited.has(p)||stage().trees.includes(p))return;
 stroke.visited.add(p);
 if(state[p]==='tent')return;
 if(state[p]!==stroke.value&&!stroke.changed){history.push([...state]);stroke.changed=true}
 change(p,stroke.value);
}
function lockScroll(){
 const root=document.documentElement;
 stroke.scroll=[window.scrollX,window.scrollY];
 root.style.setProperty('--hold-top',-stroke.scroll[1]+'px');
 root.style.setProperty('--hold-width',document.body.getBoundingClientRect().width+'px');
 root.classList.add('painting');
}
function finishStroke(){
 if(!stroke)return;
 const old=stroke;stroke=null;
 if(old.scroll){
  document.documentElement.classList.remove('painting');
  document.documentElement.style.removeProperty('--hold-top');
  document.documentElement.style.removeProperty('--hold-width');
  window.scrollTo(...old.scroll);
 }
 sizeBoard();
}
function cellAt(x,y){
 const e=document.elementFromPoint(x,y)?.closest('[data-cell]');
 return e&&board.contains(e)?Number(e.dataset.cell):null;
}
board.addEventListener('pointerdown',e=>{
 const p=Number(e.target.closest('[data-cell]')?.dataset.cell);
 if(stroke||!e.isPrimary||e.button!==0||!Number.isInteger(p)||stage().trees.includes(p))return;
 e.preventDefault();board.setPointerCapture(e.pointerId);
 stroke={id:e.pointerId,start:p,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,mode,value:state[p]==='grass'?'':'grass',visited:new Set(),changed:false,moved:false};
});
function moveStroke(e){
 const s=stroke;
 if(!s||s.id!==e.pointerId||(!s.moved&&Math.hypot(e.clientX-s.x,e.clientY-s.y)<5))return;
 if(!s.moved){
  s.moved=true;
  if(s.mode==='grass'){
   if(e.pointerType==='touch')lockScroll();
   paint(s.start);
  }
 }
 if(s.mode==='grass'){
  const step=Math.max(4,buttons[0].offsetWidth/3);
  const n=Math.ceil(Math.hypot(e.clientX-s.lastX,e.clientY-s.lastY)/step);
  for(let i=1;i<=n;i++){
   const p=cellAt(s.lastX+(e.clientX-s.lastX)*i/n,s.lastY+(e.clientY-s.lastY)*i/n);
   if(p!==null)paint(p);
  }
  s.lastX=e.clientX;s.lastY=e.clientY;
 }
}
board.addEventListener('pointermove',moveStroke);
board.addEventListener('pointerup',e=>{
 if(stroke?.id!==e.pointerId)return;
 moveStroke(e);
 if(!stroke.moved&&cellAt(e.clientX,e.clientY)===stroke.start)apply(stroke.start);
 finishStroke();
});
for(const event of ['pointercancel','lostpointercapture']){
 board.addEventListener(event,e=>{if(stroke?.id===e.pointerId)finishStroke()});
}
board.addEventListener('click',e=>{
 const cell=e.target.closest('[data-cell]');
 if(cell&&!stroke&&e.detail===0)apply(Number(cell.dataset.cell));
});
board.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',finishStroke);
window.addEventListener('pagehide',finishStroke);
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishStroke()});
$('tent').onclick=()=>{mode='tent';render()};
$('grass').onclick=()=>{mode='grass';render()};
$('undo').onclick=()=>{
 if(!history.length)return;
 state=history.pop();hintCell=-1;notice='';render();persist();
};
$('hint').onclick=()=>{
 const answer=solve(stage())[0];
 const wrong=state.findIndex((k,p)=>k==='tent'&&!answer.includes(p));
 hintCell=wrong<0?answer.find(p=>state[p]!=='tent'):wrong;
 notice=placeLabel(hintCell)+' · '+(wrong<0?t('ここにテントを置けます。','A tent can go here.'):t('このテントの位置を見直そう。','Reconsider this tent.'));
 render();
};
$('settings').onclick=()=>$('prefs').showModal();
$('rules').onclick=()=>$('guide').showModal();
$('guideClose').onclick=()=>$('guide').close();
$('close').onclick=()=>$('prefs').close();
$('choose').onchange=e=>{$('prefs').close();load(Number(e.target.value))};
$('reset').onclick=()=>{
 if(!confirm(t('この問題の配置をリセットしますか？','Reset this puzzle?')))return;
 delete boards[index];$('prefs').close();load(index);
};
$('language').onclick=()=>{ja=!ja;set(languageKey,t('ja','en'));notice='';hintCell=-1;renderText();render()};
$('effects').onclick=()=>{effects=!effects;renderText();persist();if(effects)play('tent')};
$('volume').oninput=e=>{volume=Number(e.target.value);persist()};
if(musicUrl){
 void music.setVolume(musicVolume/100);
 function startSavedMusic(event){
  if(!musicEnabled||!musicVolume||musicStatus==='error'||event.target.closest?.('#musicSwitch'))return;
  void music.setEnabled(true);
 }
 for(const type of ['pointerup','click','keydown']){
  window.addEventListener(type,startSavedMusic,{capture:true});
 }
 $('musicSwitch').onclick=()=>{
  musicEnabled=!musicEnabled||musicStatus==='error';
  musicPreferenceSet=true;
  musicStatus='';
  renderMusic();
  persist();
  void music.setEnabled(musicEnabled);
 };
 $('musicVolume').oninput=e=>{
  musicVolume=Number(e.target.value);
  renderMusic();
  persist();
  void music.setVolume(musicVolume/100);
 };
 document.addEventListener('visibilitychange',()=>void music.setVisible(!document.hidden));
 window.addEventListener('pagehide',()=>void music.setVisible(false));
 window.addEventListener('pageshow',()=>void music.setVisible(!document.hidden));
}
$('next').onclick=()=>{if(index===stages.length-1)$('prefs').showModal();else load(index+1)};
function sizeBoard(){
 if(stroke?.scroll)return;
 const v=window.visualViewport;
 if(!v||v.scale<1.02)document.documentElement.style.setProperty('--visible',Math.floor(Math.min(innerHeight,v?.height??innerHeight))+'px');
}
window.addEventListener('resize',sizeBoard);window.visualViewport?.addEventListener('resize',sizeBoard);
sizeBoard();load(index);
if(index===0&&!get(key+'-intro')){
 $('guide').showModal();set(key+'-intro','1');
}
