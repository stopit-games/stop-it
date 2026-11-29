'use strict';
const $=id=>document.getElementById(id), grid=$('grid'), well=$('well'), tray=$('tray');
const key='playroom-drawer-preview-v1', langKey='stopit-language-v1';
let saved={};
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
let index=saved.index??0, levelsState=saved.boards??{}, language=localStorage.getItem(langKey)==='ja'?0:1;
let enabled=saved.enabled??true, selected=null, state={}, history=[], drag=null, draft=null, reviewed=false, cell=1, moving=false;
let context;
const music=$('music');
let musicOn=saved.musicOn??true;
music.volume=saved.volume??.32;
function playMusic(){if(!document.hidden&&musicOn&&music.paused)music.play().catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.hidden)music.pause()});
window.addEventListener('pagehide',()=>music.pause());
for(const event of ['touchstart','pointerdown','keydown'])document.addEventListener(event,playMusic,{capture:true,passive:true});

const copy=x=>structuredClone(x), label=(ja,en)=>language?en:ja, level=()=>levels[index], lastDrawer=()=>index===levels.length-1;
function sound(type){
 if(!enabled)return;
 try{
  context??=new AudioContext();
  context.resume().catch(()=>{});
  const notes={lift:[420],turn:[620],drop:[165],bad:[103],clear:[523,659,784,1047],slide:[112,92]}[type];
  notes.forEach((freq,i)=>{
   const t=context.currentTime+i*.075,n=context.createOscillator(),g=context.createGain();
   n.type=type==='drop'||type==='slide'?'triangle':'sine'; n.frequency.setValueAtTime(freq,t);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.13,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.16);
   n.connect(g).connect(context.destination);n.start(t);n.stop(t+.17);
  });
 }catch{}
}
// Revised drawers use a fresh key so old placements cannot solve a new layout.
const boardKey=i=>levels[i].saveId??i;
function save(){levelsState[boardKey(index)]=state;try{localStorage.setItem(key,JSON.stringify({index,boards:levelsState,enabled,musicOn,volume:music.volume}))}catch{}}
function span(c){return [1+Math.max(...c.map(v=>v[0])),1+Math.max(...c.map(v=>v[1]))]}
function name(id){return tools[id].names[language]}
const pieceArt={
 ruler:`
  <rect x=".10" y=".20" width="3.80" height=".60" rx=".10" fill="#e8b656" stroke="#785022" stroke-width=".05"/>
  <path d="M.19 .31H3.81" stroke="#ffe1a0" stroke-width=".06" stroke-linecap="round"/>
  <path d="${Array.from({length:15},(_,i)=>'M'+(.25+i*.25)+' .71v-'+(i%4===3?.31:i%2===1?.23:.14)).join(' ')}" stroke="#69431f" stroke-width=".033"/>
 `,
 scissors:`
  <path d="M.72 .58 2.82 .26 2.79 .39Q2.68 .54 2.46 .57L.88 .82Z" fill="#f6f2e8" stroke="#5c6570" stroke-width=".05"/>
  <path d="M.75 .46 2.81 .69 2.77 .76Q2.69 .83 2.43 .81L.78 .68Z" fill="#a4b1ba" stroke="#5c6570" stroke-width=".05"/>
  <path d="M.51 1.16Q.55 .88 .88 .63M.54 .49L.87 .56" fill="none" stroke="#9e4337" stroke-width=".17" stroke-linecap="round"/>
  <ellipse cx=".44" cy=".46" rx=".25" ry=".21" fill="#ffe4d0" stroke="#a94838" stroke-width=".14"/>
  <ellipse cx=".46" cy="1.42" rx=".24" ry=".30" fill="#ffe4d0" stroke="#a94838" stroke-width=".14"/>
  <path d="M.24 .42Q.30 .29 .47 .29M.25 1.36Q.28 1.20 .42 1.15" fill="none" stroke="#ef8d74" stroke-width=".05" stroke-linecap="round"/>
  <circle cx=".94" cy=".60" r=".09" fill="#eee9e2" stroke="#596469" stroke-width=".04"/>
 `,
 pen:`
  <path d="M.19 .34H2.25L2.57 .42V.58L2.25 .66H.19Q.12 .66 .12 .59V.41Q.12 .34 .19 .34Z" fill="#4e7495" stroke="#293c53" stroke-width=".05"/>
  <path d="M2.52 .43 2.87 .50 2.52 .57Z" fill="#b6c1c8" stroke="#293c53" stroke-width=".04"/>
  <path d="M.24 .40H2.21M.33 .30H.81Q.92 .30 .92 .38" fill="none" stroke="#afcbdd" stroke-width=".06" stroke-linecap="round"/>
  <path d="M2.12 .36V.64M2.25 .36V.64" stroke="#314f66" stroke-width=".04"/>
 `,
 eraser:`
  <rect x=".15" y=".24" width="1.70" height=".52" rx=".12" fill="#fcf0de" stroke="#785e4b" stroke-width=".045"/>
  <path d="M.25 .64H1.75" stroke="#d7c2af" stroke-width=".08" stroke-linecap="round"/>
  <path d="M.62 .23H1.51V.77H.62Z" fill="#b75f62" stroke="#793d42" stroke-width=".035"/>
  <path d="M.76 .39H1.37M.76 .52H1.19" stroke="#f9d2c5" stroke-width=".055" stroke-linecap="round"/>
 `,
 tape:`
  <circle cx="1" cy="1" r=".82" fill="#5f9c8e" stroke="#315e56" stroke-width=".06"/>
  <circle cx="1" cy="1" r=".69" fill="none" stroke="#acd6c0" stroke-width=".045"/>
  <path d="M.35 1.27A.70 .70 0 0 0 1.67 1.18" fill="none" stroke="#437c71" stroke-width=".10" stroke-linecap="round"/>
  <circle cx="1" cy="1" r=".34" fill="#fff3d9" stroke="#315e56" stroke-width=".06"/>
 `,
 stapler:`
  <path d="M.16 .65H2.81L2.73 .84H1.79V1.65Q1.79 1.77 1.66 1.77H1.34Q1.21 1.77 1.21 1.65V.84H.24Z" fill="#485c54" stroke="#30463f" stroke-width=".055"/>
  <path d="M.20 .50Q.26 .24 .61 .23H2.58Q2.79 .23 2.79 .42L2.70 .59H.20Z" fill="#75a287" stroke="#345746" stroke-width=".055"/>
  <path d="M.46 .36Q.53 .31 .69 .31H2.58" fill="none" stroke="#c9dbc1" stroke-width=".055" stroke-linecap="round"/>
  <rect x="1.32" y="1.08" width=".36" height=".46" rx=".07" fill="#b6c0b9" stroke="#40544d" stroke-width=".04"/>
  <path d="M1.40 1.23H1.60M1.40 1.38H1.60" stroke="#62756d" stroke-width=".04" stroke-linecap="round"/>
 `,
 clip:`
  <path d="M.68 .59V.34A.19 .19 0 0 0 .30 .34V.65A.15 .15 0 0 0 .60 .65V.36A.07 .07 0 0 0 .46 .36V.60" fill="none" stroke="#54476d" stroke-width=".11" stroke-linecap="round"/>
  <path d="M.67 .55V.35A.18 .18 0 0 0 .35 .23M.38 .77A.15 .15 0 0 0 .57 .69" fill="none" stroke="#b8a6d1" stroke-width=".038" stroke-linecap="round"/>
 `
};
function drawPiece(id,a,scale,tag='button'){
 const [w,h]=span(shape(id,a)),btn=document.createElement(tag);
 btn.className='piece';btn.style.width=w*scale+'px';btn.style.height=h*scale+'px';btn.dataset.id=id;btn.setAttribute('aria-label',name(id));
 const original=tools[id].cells,[ow,oh]=span(original);
 const transforms=['','translate('+oh+' 0) rotate(90)','translate('+ow+' '+oh+') rotate(180)','translate(0 '+ow+') rotate(270)'];
 const footprint=original.map(([x,y])=>`<rect class="footprint-cell" x="${x+.045}" y="${y+.045}" width=".91" height=".91" rx=".075"/>`).join('');
 btn.innerHTML=`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><g transform="${transforms[a]}">${footprint}${pieceArt[id]}</g></svg>`;
 return btn;
}
function drawBoardPiece(id,p){
 const button=drawPiece(id,p.a,cell);
 button.style.left=p.x*cell+'px';button.style.top=p.y*cell+'px';
 button.setAttribute('aria-label',label(name(id)+'を回転','Rotate '+name(id)));
 for(const [x,y] of shape(id,p.a)){
  button.append(tile(x,y,'piece-hit'));
 }
 return button;
}
function tile(x,y,klass){const d=document.createElement('i');d.className=klass;d.style.setProperty('--x',x);d.style.setProperty('--y',y);return d}
function showPlacement(cells){
 for(const {x,y,obstacle} of cells)grid.append(tile(x,y,obstacle?'slot blocked-slot':'slot'));
}
function solved(){
 return level().ids.every(id=>state[id].x!==null);
}
function renderStageChoices(){
 const menu=$('choose');
 const categories=label(['基本','応用','挑戦'],['Basics','Practice','Challenge']);
 const groups=categories.map(title=>{
  const group=document.createElement('optgroup');group.label=title;return group;
 });
 levels.forEach((drawer,i)=>{
  const board=i===index?state:levelsState[boardKey(i)];
  const complete=drawer.ids.every(id=>board?.[id]?.x!=null);
  const name=label('引き出し ','Drawer ')+(i+1);
  groups[Math.floor(i/6)].append(new Option(complete?'✓ '+name:name,i));
 });
 menu.replaceChildren(...groups);
 menu.value=index;
}
function render(){
 const l=level();
 cell=Math.max(1,Math.floor(Math.min(grid.parentElement.clientWidth/l.w,grid.parentElement.clientHeight/l.h)));
 grid.style.cssText='--cell:'+cell+'px;width:'+cell*l.w+'px;height:'+cell*l.h+'px';
 grid.replaceChildren(...l.walls.map(([x,y])=>tile(x,y,'block')));tray.replaceChildren();
 for(const id of l.ids){
  const p=state[id],placed=p.x!==null;
  if(placed&&draft?.id!==id){
   const b=drawBoardPiece(id,p);
   b.classList.toggle('selected',id===selected);grid.append(b);
  }
  {
   const b=document.createElement('button');b.dataset.id=id;b.disabled=placed;b.classList.toggle('empty-slot',placed);if(placed)b.setAttribute('aria-hidden','true');b.setAttribute('aria-pressed',id===selected);const art=document.createElement('span');art.className='tray-art';const [w,h]=span(shape(id,p.a));art.append(drawPiece(id,p.a,Math.min(15,28/h,49/w),'span'));b.append(art,document.createTextNode(name(id)));tray.append(b);
  }
 }

 let draftCells=[];
 if(draft){
  const [w,h]=span(shape(draft.id,draft.a));
  const x=Math.max(0,Math.min(l.w-w,draft.x)),y=Math.max(0,Math.min(l.h-h,draft.y));
  draft={...draft,x,y};
  draftCells=placementCells(l,state,draft.id,draft);
  showPlacement(draftCells);
  const preview=drawBoardPiece(draft.id,draft);
  preview.classList.add('draft-art');
  grid.append(preview);
 }
 document.documentElement.lang=label('ja','en');
 $('controls').setAttribute('aria-label',label('道具の操作','Tool controls'));
 $('stage').textContent=label('引き出し ','Drawer ')+(index+1)+' / '+levels.length;
 const facing=selected?(draft?.id===selected?draft:state[selected]):null;
 const dimensions=selected?span(shape(selected,facing.a)):null;
 const orientation=dimensions&&label(
  (dimensions[0]===dimensions[1]?'':dimensions[0]>dimensions[1]?'横向き ':'縦向き ')+(facing.a*90)+'°',
  (dimensions[0]===dimensions[1]?'':dimensions[0]>dimensions[1]?'Horizontal ':'Vertical ')+(facing.a*90)+'°');
 const obstacles=new Set(draftCells.map(c=>c.obstacle));
 const draftHint=obstacles.has('tool')?label('仮置き：道具と重なり','Preview: overlaps a tool')
  :obstacles.has('wall')?label('仮置き：仕切りと重なり','Preview: overlaps a divider')
  :label('仮置き：位置を調整','Preview: adjust position');
 $('status').textContent=draft?draftHint+' · '+orientation:solved()?label('PERFECT FIT! ぴったり収納！','PERFECT FIT!'):orientation||label('ドラッグで収納、盤面の道具をタップで回転','Drag tools into the drawer. Tap a tool there to rotate.');
 $('cancelDraft').hidden=!draft;$('cancelDraft').textContent=label('仮置き取消','Cancel preview');
 $('celebrate').hidden=!solved()||!!draft||reviewed;
 $('clearText').textContent=lastDrawer()?label('最後の引き出しを整理できました！','Final drawer complete!'):label('すべての道具が収まりました！','Everything is in its place!');
 $('review').textContent=label('完成を眺める','View drawer');
 $('celebrateNext').textContent=$('next').textContent=lastDrawer()?label('問題を選ぶ','Stages'):label('次の問題へ','Next drawer');
 $('rotate').textContent=label('↻ 回転','↻ Rotate');$('rotate').disabled=!selected;
 $('undo').textContent=label('一手戻す','Undo');$('undo').disabled=!history.length;
 $('next').hidden=!solved()||!reviewed||!!draft;
 $('settingsTitle').textContent=label('設定','Settings');$('close').textContent=label('閉じる','Close');
 $('settings').setAttribute('aria-label',label('設定','Settings'));
 $('choose').setAttribute('aria-label',label('問題選択','Stage selection'));
 $('aboutLink').textContent=label('このサイトについて','About');
 $('privacyLink').textContent=label('プライバシーポリシー','Privacy');
 $('contactLink').textContent=label('お問い合わせ','Contact');
 $('lang').textContent=label('English','日本語');$('reset').textContent=label('この問題をリセット','Reset drawer');
 $('musicToggle').textContent='BGM '+(musicOn?'ON':'OFF');$('volumeLabel').textContent=label('BGM音量','Music volume');$('volume').value=music.volume;
 $('sound').textContent=label('効果音 ','Effects ')+(enabled?'ON':'OFF');
 renderStageChoices();
}
function load(i){index=i;selected=null;draft=null;reviewed=false;history=[];state=copy(levelsState[boardKey(i)]??Object.fromEntries(level().ids.map(id=>[id,{x:null,y:null,a:0}])));render();save()}
function commit(id,p){
 const old=state[id];if(old.x===p.x&&old.y===p.y&&old.a===p.a){render();return}
 const before=solved();history.push(copy(state));state[id]=p;render();save();
 if(!before&&solved()){reviewed=false;render();sound('clear');well.classList.remove('shine');void well.offsetWidth;well.classList.add('shine')}
}
function begin(e,id,input,x,y,identifier){
 if(!id||drag||moving||e.target.closest('button')?.disabled)return;
 e.preventDefault();
 // Keep the initiating element attached until the touch sequence ends.
 const fromBoard=e.currentTarget===grid;
 const p=fromBoard&&draft?.id===id?draft:state[id],r=grid.getBoundingClientRect(),[w,h]=span(shape(id,p.a));
 drag={id,input,identifier,fromBoard,x,y,a:p.a,dx:p.x===null?w*cell/2:x-r.left-p.x*cell,dy:p.y===null?h*cell/2:y-r.top-p.y*cell,started:false};
 if(input==='pointer')e.currentTarget.setPointerCapture(identifier);
}
function lockDragScroll(d){
 const root=document.documentElement;
 d.scrollOrigin=[window.scrollX,window.scrollY];
 root.style.setProperty('--drag-top',-d.scrollOrigin[1]+'px');
 root.style.setProperty('--drag-left',-d.scrollOrigin[0]+'px');
 root.style.setProperty('--drag-width',document.body.getBoundingClientRect().width+'px');
 root.classList.add('drag-scroll-lock');
}
function releaseDrag(){
 const d=drag;
 drag=null;
 d.ghost?.remove();
 if(d.scrollOrigin){
  const root=document.documentElement;
  root.classList.remove('drag-scroll-lock');
  for(const property of ['--drag-top','--drag-left','--drag-width'])root.style.removeProperty(property);
  window.scrollTo(...d.scrollOrigin);
 }
 syncVisibleHeight();
 return d;
}
function move(e,x,y){
 const d=drag;if(!d)return;
 e.preventDefault();if(!d.started&&Math.hypot(x-d.x,y-d.y)<5)return;
 if(!d.started){
  d.started=true;sound('lift');
  if(d.input==='touch')lockDragScroll(d);
  d.ghost=drawPiece(d.id,d.a,cell);d.ghost.classList.add('ghost');$('drag-layer').append(d.ghost);
 }
 const r=grid.getBoundingClientRect(),offset=d.input==='touch'?Math.min(23,cell*.4):0;
 d.ghost.style.left=x-d.dx+'px';d.ghost.style.top=y-d.dy-offset+'px';
 const p={x:Math.round((x-d.dx-r.left)/cell),y:Math.round((y-d.dy-offset-r.top)/cell),a:d.a};
 const cells=placementCells(level(),state,d.id,p);
 d.drop=p;d.ok=cells.every(c=>!c.obstacle);
 grid.querySelectorAll('.slot').forEach(n=>n.remove());
 showPlacement(cells);
}
function finish(e,x,y){
 if(!drag)return;
 move(e,x,y);
 const bounds=tray.getBoundingClientRect();
 const inTray=x>=bounds.left&&x<bounds.right&&y>=bounds.top&&y<bounds.bottom;
 const d=releaseDrag();selected=d.id;
 if(d.started&&inTray){draft=null;sound('drop');commit(d.id,{x:null,y:null,a:d.a})}
 else if(d.started&&d.ok){draft=null;sound('drop');commit(d.id,d.drop)}
 else if(d.started){sound('bad');draft={id:d.id,...d.drop};render()}
 else activateTool(d.id,d.fromBoard);
}
function activateTool(id,fromBoard){
 selected=id;
 if(!fromBoard||draft?.id!==id)draft=null;
 if(fromBoard)rotateSelected();
 else render();
}
function cancel(){if(drag){releaseDrag();render()}}
for(const area of [tray,grid]){
 area.addEventListener('touchstart',e=>{if(drag){e.preventDefault();return}const t=e.changedTouches[0];begin(e,e.target.closest('[data-id]')?.dataset.id,'touch',t.clientX,t.clientY,t.identifier)},{passive:false});
 area.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;begin(e,e.target.closest('[data-id]')?.dataset.id,'pointer',e.clientX,e.clientY,e.pointerId)});
 // Touch and pointer releases already handle taps. Clicks without a pointer
 // gesture let keyboard and assistive technology activate the same buttons.
 area.addEventListener('click',e=>{
  const id=e.target.closest('[data-id]')?.dataset.id;
  if(e.detail!==0||!id||drag||moving)return;
  activateTool(id,area===grid);
  area.querySelector('button[data-id="'+id+'"]')?.focus({preventScroll:true});
 });
}
function activeTouch(e){return drag?.input==='touch'&&Array.from(e.changedTouches).find(t=>t.identifier===drag.identifier)}
document.addEventListener('touchmove',e=>{const t=activeTouch(e);if(t)move(e,t.clientX,t.clientY)},{passive:false});
document.addEventListener('touchend',e=>{const t=activeTouch(e);if(t)finish(e,t.clientX,t.clientY)},{passive:false});
document.addEventListener('touchcancel',e=>{if(activeTouch(e))cancel()});
const pointer=e=>drag?.input==='pointer'&&drag.identifier===e.pointerId;
document.addEventListener('pointermove',e=>{if(pointer(e))move(e,e.clientX,e.clientY)});
document.addEventListener('pointerup',e=>{if(pointer(e))finish(e,e.clientX,e.clientY)});
document.addEventListener('pointercancel',e=>{if(pointer(e))cancel()});
document.addEventListener('lostpointercapture',e=>{if(pointer(e))cancel()});
window.addEventListener('blur',cancel);
window.addEventListener('pagehide',cancel);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
$('rotate').addEventListener('dblclick',event=>event.preventDefault());
function rotateSelected(){
 if(!selected||drag||moving)return;
 const current=draft?.id===selected?draft:state[selected];
 const p={x:current.x,y:current.y,a:(current.a+1)%4};
 sound('turn');
 if(p.x===null){commit(selected,p);return}
 const [w,h]=span(shape(selected,p.a));
 p.x=Math.max(0,Math.min(level().w-w,p.x));p.y=Math.max(0,Math.min(level().h-h,p.y));
 if(fits(level(),state,selected,p)){draft=null;commit(selected,p)}
 else{draft={id:selected,...p};render()}
}
$('rotate').onclick=rotateSelected;
$('cancelDraft').onclick=()=>{draft=null;render()};
$('review').onclick=()=>{reviewed=true;render()};
$('celebrateNext').onclick=()=>$('next').click();
$('undo').onclick=()=>{draft=null;if(history.length&&!drag&&!moving){state=history.pop();render();save()}};
$('settings').onclick=()=>{if(!moving&&!drag)$('dialog').showModal()};
$('close').onclick=()=>$('dialog').close();
$('lang').onclick=()=>{language=1-language;localStorage.setItem(langKey,label('ja','en'));render()};
$('musicToggle').onclick=()=>{musicOn=!musicOn;if(musicOn)playMusic();else music.pause();render();save()};
$('volume').oninput=e=>{music.volume=Number(e.target.value);save()};
$('sound').onclick=()=>{enabled=!enabled;render();save();sound('turn')};
$('reset').onclick=()=>{delete levelsState[boardKey(index)];$('dialog').close();load(index)};
$('choose').onchange=e=>{$('dialog').close();load(Number(e.target.value))};
$('next').onclick=()=>{
 if(moving||drag)return;
 if(lastDrawer()){reviewed=true;render();$('dialog').showModal();return}
 moving=true;sound('slide');grid.classList.add('slide');
 setTimeout(()=>{load(index+1);sound('slide')},170);
 setTimeout(()=>{grid.classList.remove('slide');moving=false},350);
};
function syncVisibleHeight(){
 if(drag?.scrollOrigin)return;
 const viewport=window.visualViewport;
 // Pinch zoom should magnify the game without shrinking its layout.
 if(viewport && viewport.scale>1.01)return;
 const height=Math.floor(Math.min(window.innerHeight,viewport?.height??window.innerHeight));
 if(height>0)document.documentElement.style.setProperty('--visible-height',height+'px');
}
window.addEventListener('resize',syncVisibleHeight);
window.visualViewport?.addEventListener('resize',syncVisibleHeight);
syncVisibleHeight();
new ResizeObserver(()=>{if(!drag&&!moving)render()}).observe(well);
load(index);
