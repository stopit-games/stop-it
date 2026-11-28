(() => {
  'use strict';

  const stages = window.UNTANGLE_STAGES, engine = window.UntangleEngine, audio = window.UntangleAudio;
  const $ = id => document.getElementById(id);
  const board = $('board'), field = $('field'), canvas = $('lines'), layer = $('stars');
  const ctx = canvas.getContext('2d');
  const settings = $('settings'), clear = $('clear');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'playroom-untangle-progress-v1';
  const langKey = 'stopit-language-v1';
  const stageGroups = ['EASY', 'NORMAL', 'HARD'];
  const stagesPerGroup = 10;
  const strings = {
    en: {
      settings: 'Settings', close: 'Close', board: 'Constellation puzzle', stage: 'Stage',
      count: 'Crossings left', undo: 'Undo', hint: 'Hint', reset: 'Reset this stage',
      title: 'Settings', bgm: 'Background music', effects: 'Sound effects',
      volume: 'Music volume', effectVolume: 'Effects volume', next: 'Next stage',
      review: 'View constellation', result: 'Clear result', stages: 'Choose a stage',
      normal: 'Drag stars until the lines no longer cross.',
      teaching: 'Drag the glowing star to the gold ring.',
      hintMove: 'Move the highlighted star toward the ring.',
      overlap: 'Separate any overlapping stars and lines.',
      solved: 'Your constellation is complete.',
      completed: 'All 30 constellations are complete!',
      blocked: 'Tap again to start the music.',
      keyboard: 'Use the arrow keys to move this star.',
      star: 'Star'
    },
    ja: {
      settings: '設定', close: '閉じる', board: '線ほどきパズル', stage: 'ステージ',
      count: '残りの交差', undo: '一手戻す', hint: 'ヒント', reset: 'この問題をリセット',
      title: '設定', bgm: 'BGM', effects: '効果音', volume: 'BGM音量', effectVolume: '効果音量',
      next: '次のステージへ', review: '星座を見返す', result: 'クリア結果', stages: 'ステージを選ぶ',
      normal: '星を動かして、線の交差をなくそう。',
      teaching: '光る星を金色の輪まで動かそう。',
      hintMove: '光る星を輪の位置へ動かしてみよう。',
      overlap: '重なっている星や線を離そう。',
      solved: '星座が完成しました。',
      completed: '30の星座をすべて完成させました！',
      blocked: 'もう一度タップするとBGMが始まります。',
      keyboard: '矢印キーでこの星を動かせます。',
      star: '星'
    }
  };
  const t = name => strings[lang][name];
  const clone = list => list.map(point => point.slice());
  const clamp = value => Math.round(Math.max(0, Math.min(engine.SIZE, value)));
  const at = () => stages[current];
  let lang = 'en', current = 0, saved = {}, completed = new Set();
  try {
    const storedLanguage = localStorage.getItem(langKey);
    lang = storedLanguage === 'ja' || (!storedLanguage && navigator.language.startsWith('ja')) ? 'ja' : 'en';
    const data = JSON.parse(localStorage.getItem(key));
    if (data?.version === 1) {
      const index = stages.findIndex(stage => stage.id === data.current || stage.previousId === data.current);
      if (index >= 0) current = index;
      if (data.boards && typeof data.boards === 'object') {
        saved = Object.fromEntries(stages.filter(stage => data.boards[stage.id]).map(stage => [stage.id, data.boards[stage.id]]));
      }
      if (Array.isArray(data.completed)) {
        completed = new Set(stages.filter(stage => data.completed.includes(stage.id)).map(stage => stage.id));
      }
    }
  } catch {}

  let points, history, status, teaching, hint, drag, active, timer, flashStart;
  let frame, musicStatus = 'waiting';
  function validState(value) {
    return Array.isArray(value) && value.length === at().start.length && value.every(p => Array.isArray(p) && p.length === 2 && p.every(n => Number.isInteger(n) && n >= 0 && n <= engine.SIZE));
  }
  function save() {
    saved[at().id] = { points, history, teaching };
    try { localStorage.setItem(key, JSON.stringify({ version: 1, current: at().id, boards: saved, completed: [...completed] })); } catch {}
  }
  function labels() {
    document.documentElement.lang = lang;
    $('stage-label').textContent = t('stage') + ' ' + (current + 1) + ' / ' + stages.length;
    $('cross-label').textContent = t('count');
    for (const [id,word] of [['undo','undo'],['hint','hint'],['show-clear','result'],['settings-title','settings'],['stage-select-label','stages'],['reset','reset'],['bgm-toggle-label','bgm'],['sfx-toggle-label','effects'],['music-label','volume'],['sfx-label','effectVolume'],['review','review']]) {
      $(id).textContent = t(word);
    }
    $('next').textContent = t(current < stages.length - 1 ? 'next' : 'stages');
    $('clear-detail').textContent = t(completed.size === stages.length ? 'completed' : 'solved');
    $('settings-open').title = t('settings');
    $('settings-open').setAttribute('aria-label', t('settings'));
    $('settings-close').setAttribute('aria-label', t('close'));
    board.setAttribute('aria-label', t('board'));
    $('lang-en').setAttribute('aria-pressed', String(lang === 'en'));
    $('lang-ja').setAttribute('aria-pressed', String(lang === 'ja'));
    $('music-note').textContent = musicStatus === 'blocked' ? t('blocked') : '';
    const groups = stageGroups.map(name => {
      const group = document.createElement('optgroup');
      group.label = name;
      return group;
    });
    stages.forEach((stage, i) => {
      const item = document.createElement('option');
      item.value = i;
      item.textContent = t('stage') + ' ' + (i + 1) + (completed.has(stage.id) ? ' ✓' : '');
      groups[Math.floor(i / stagesPerGroup)].append(item);
    });
    $('stage').replaceChildren(...groups);
    $('stage').value = current;
    [...layer.children].forEach((star,i) => star.setAttribute('aria-label', t('star') + ' ' + (i + 1) + '. ' + t('keyboard')));
  }

  function place(element, point) {
    element.style.left = point[0] / 100 + '%';
    element.style.top = point[1] / 100 + '%';
  }
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(2, devicePixelRatio || 1);
    const width = Math.round(w * scale), height = Math.round(h * scale);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,w,h);
    const rect = field.getBoundingClientRect(), box = canvas.getBoundingClientRect();
    const xy = ([x,y]) => [rect.left-box.left+rect.width*x/engine.SIZE,rect.top-box.top+rect.height*y/engine.SIZE];
    function line(a,b,color,glow,widthPX) {
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.strokeStyle = color;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 9;
      ctx.lineWidth = widthPX;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    function dot(x,y,r,color,glow) {
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fillStyle = color; ctx.shadowBlur = 11; ctx.shadowColor = glow; ctx.fill();
    }
    const nodes = points.map(xy);
    const elapsed = flashStart === undefined ? Infinity : performance.now() - flashStart;
    for (const [i,[a,b]] of at().edges.entries()) {
      if (status.solved) line(nodes[a],nodes[b],'#ffe5a7','#ffcb6d',2.1);
      else if (status.badEdges.has(i)) line(nodes[a],nodes[b],'#ff94df','#df339f',2.6);
      else line(nodes[a],nodes[b],'#91edff','#58bfff',1.7);
      if (status.solved && elapsed < 760 && !reducedMotion.matches) {
        const wave = ((elapsed / 400 + i * .19) % 1);
        dot(nodes[a][0]+(nodes[b][0]-nodes[a][0])*wave,nodes[a][1]+(nodes[b][1]-nodes[a][1])*wave,3,'#fffbe5','#ffc265');
      }
    }
    for (const point of status.markers) {
      const [x,y] = xy(point);
      dot(x,y,5,'#ffd7ee','#ff4cb8');
      dot(x,y,2,'#fff4fb','#ffc3df');
    }
    if (elapsed < 760 && !reducedMotion.matches) {
      ctx.save();
      for (let i=0; i<31; i++) {
        const x=(i*317 % 997)/997*w, y=(i*439 % 991)/991*h;
        ctx.globalAlpha = Math.max(0, Math.sin(elapsed / 125 + i * .73)) * (1 - elapsed / 760);
        dot(x,y,1+(i%3)*.38,'#fff4cf','#ffd875');
      }
      ctx.restore();
      frame = requestAnimationFrame(draw);
    }
  }
  function refresh() {
    status = engine.analyze(points, at().edges);
    document.body.classList.toggle('solved', status.solved);
    $('cross-count').textContent = status.pairs.length;
    $('undo').disabled = history.length === 0;
    $('hint').disabled = status.solved;
    $('show-clear').hidden = !status.solved || active !== undefined || clear.open || Boolean(timer);
    const message = t(status.solved ? 'solved' : status.contacts ? 'overlap' : hint ? teaching ? 'teaching' : 'hintMove' : 'normal');
    if ($('message').textContent !== message) $('message').textContent = message;
    $('target').hidden = !hint || status.solved;
    if (hint) place($('target'), hint.target);
    [...layer.children].forEach((star, i) => {
      place(star, points[i]);
      star.classList.toggle('grabbed', i === active);
      star.classList.toggle('teaching', !status.solved && i === hint?.star);
      star.classList.toggle('invalid', status.badStars.has(i));
    });
    cancelAnimationFrame(frame);
    draw();
  }
  function resizePanel() {
    const view = window.visualViewport;
    const width = view?.width ?? innerWidth, height = view?.height ?? innerHeight;
    const inset = getComputedStyle($('game'));
    const left = parseFloat(inset.paddingLeft) + 8, right = parseFloat(inset.paddingRight) + 8;
    const top = parseFloat(inset.paddingTop) + 8, bottom = parseFloat(inset.paddingBottom) + 8;
    clear.style.setProperty('--panel-x', (view?.offsetLeft ?? 0) + (width + left - right)/2 + 'px');
    clear.style.setProperty('--panel-y', (view?.offsetTop ?? 0) + (height + top - bottom)/2 + 'px');
    clear.style.setProperty('--panel-width', Math.max(0,width-left-right)+'px');
    clear.style.setProperty('--panel-height', Math.max(0,height-top-bottom)+'px');
    clear.classList.toggle('compact', height-top-bottom < 240);
  }
  function showClear() {
    if (settings.open) settings.close();
    resizePanel();
    if (!clear.open) clear.showModal();
    refresh();
    $('clear-heading').focus({ preventScroll: true });
  }
  function closeClear() {
    clear.close();
    refresh();
    $('show-clear').focus({ preventScroll: true });
  }
  function load(index) {
    if (drag) cancelDrag();
    clearTimeout(timer);
    timer = undefined;
    flashStart = undefined;
    if (clear.open) clear.close();
    current = index;
    const data = saved[at().id];
    points = validState(data?.points) ? clone(data.points) : clone(at().start);
    history = Array.isArray(data?.history) ? data.history.filter(validState).slice(-70) : [];
    teaching = current === 0 && (data ? data.teaching === true : true);
    hint = teaching ? engine.suggestion(points,at()) : null;
    layer.replaceChildren(...points.map((_,i) => {
      const star = document.createElement('button');
      star.type = 'button';
      star.className = 'star';
      star.addEventListener('keydown', e => keyboard(e,i));
      return star;
    }));
    labels();
    refresh();
    if (status.solved) {
      completed.add(at().id);
      labels();
      showClear();
    }
    save();
  }
  function commit(previous, crosses) {
    const changed = points.some((p,i) => p[0] !== previous[i][0] || p[1] !== previous[i][1]);
    if (!changed) { refresh(); return; }
    history.push(previous);
    if (history.length > 70) history.shift();
    const final = engine.analyze(points,at().edges);
    if (final.solved) {
      completed.add(at().id);
      hint = null;
      teaching = false;
      labels();
      flashStart = performance.now();
      audio.effect('clear');
      timer = setTimeout(() => { timer = undefined; showClear(); }, reducedMotion.matches ? 0 : 760);
    } else {
      audio.effect(final.pairs.length < crosses ? 'releaseClear' : 'release');
      if (!teaching || final.pairs.length < crosses) { hint = null; teaching = false; }
    }
    refresh();
    save();
  }

  function nearestStar(x, y) {
    const rect = field.getBoundingClientRect();
    let best = 29 ** 2, choice;
    points.forEach((p,i) => {
      const dx = rect.left + rect.width * p[0]/engine.SIZE - x;
      const dy = rect.top + rect.height * p[1]/engine.SIZE - y;
      const d = dx**2 + dy**2;
      if (d < best) { best = d; choice = i; }
    });
    return choice;
  }
  function startDrag(e, input, id, clientX, clientY) {
    if (drag || timer || status.solved) return;
    const star = nearestStar(clientX, clientY);
    if (star === undefined) return;
    e.preventDefault();
    const [x, y] = points[star];
    const rect = field.getBoundingClientRect();
    drag = {
      input, id, star, before: clone(points), crosses: status.pairs.length,
      dx: clientX - (rect.left + rect.width * x / engine.SIZE),
      dy: clientY - (rect.top + rect.height * y / engine.SIZE)
    };
    active = star;
    if (input === 'pointer') board.setPointerCapture(id);
    audio.effect('grab');
    refresh();
  }
  function moveDrag(clientX, clientY) {
    const rect = field.getBoundingClientRect();
    points[drag.star] = [
      clamp((clientX - drag.dx - rect.left) * engine.SIZE / rect.width),
      clamp((clientY - drag.dy - rect.top) * engine.SIZE / rect.height)
    ];
    refresh();
  }
  function releaseDrag() {
    const finished = drag;
    active = drag = undefined;
    if (finished.input === 'pointer' && board.hasPointerCapture(finished.id)) {
      board.releasePointerCapture(finished.id);
    }
    return finished;
  }
  function finishDrag(clientX, clientY) {
    moveDrag(clientX, clientY);
    const { before, crosses } = releaseDrag();
    commit(before, crosses);
  }
  function cancelDrag() {
    if (!drag) return;
    points = releaseDrag().before;
    refresh();
  }

  const isActivePointer = e => drag?.input === 'pointer' && drag.id === e.pointerId;
  board.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' && e.button === 0) {
      startDrag(e, 'pointer', e.pointerId, e.clientX, e.clientY);
    }
  });
  board.addEventListener('pointermove', e => {
    if (isActivePointer(e)) moveDrag(e.clientX, e.clientY);
  });
  board.addEventListener('pointerup', e => {
    if (isActivePointer(e)) finishDrag(e.clientX, e.clientY);
  });
  for (const event of ['pointercancel', 'lostpointercapture']) {
    board.addEventListener(event, e => { if (isActivePointer(e)) cancelDrag(); });
  }

  // Cancel native gestures at touchstart, before the browser can claim the drag.
  board.addEventListener('touchstart', e => {
    if (drag?.input === 'touch') {
      e.preventDefault();
    } else if (e.touches.length === 1) {
      const touch = e.changedTouches[0];
      startDrag(e, 'touch', touch.identifier, touch.clientX, touch.clientY);
    }
  }, { passive: false });
  function changedDragTouch(e) {
    if (drag?.input === 'touch') {
      return Array.from(e.changedTouches).find(touch => touch.identifier === drag.id);
    }
  }
  board.addEventListener('touchmove', e => {
    const touch = changedDragTouch(e);
    if (touch) {
      e.preventDefault();
      moveDrag(touch.clientX, touch.clientY);
    }
  }, { passive: false });
  board.addEventListener('touchend', e => {
    const touch = changedDragTouch(e);
    if (touch) finishDrag(touch.clientX, touch.clientY);
  });
  board.addEventListener('touchcancel', e => {
    if (changedDragTouch(e)) cancelDrag();
  });
  window.addEventListener('blur', cancelDrag);
  window.addEventListener('pagehide', cancelDrag);

  function keyboard(e,i) {
    const moves = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if (!moves[e.key] || drag || status.solved || timer) return;
    e.preventDefault();
    const before = clone(points);
    const step = e.shiftKey ? 180 : 430;
    points[i] = points[i].map((value, axis) => clamp(value+moves[e.key][axis]*step));
    commit(before,status.pairs.length);
  }

  $('undo').onclick = () => {
    if (!history.length || drag || timer) return;
    points = history.pop();
    teaching = false;
    hint = null;
    refresh();
    save();
  };
  $('hint').onclick = () => {
    if (drag || status.solved) return;
    teaching = false;
    hint = hint ? null : engine.suggestion(points,at());
    refresh();
    save();
  };
  $('settings-open').onclick = () => { if (!drag && !timer) settings.showModal(); };
  $('settings-close').onclick = () => settings.close();
  $('stage').onchange = e => { settings.close(); load(Number(e.target.value)); };
  $('reset').onclick = () => { settings.close(); delete saved[at().id]; load(current); };
  $('show-clear').onclick = showClear;
  $('review').onclick = closeClear;
  clear.addEventListener('cancel', e => { e.preventDefault(); closeClear(); });
  $('next').onclick = () => {
    if (current < stages.length - 1) load(current+1);
    else { clear.close(); refresh(); settings.showModal(); $('stage').focus({preventScroll:true}); }
  };
  for (const code of ['en','ja']) {
    $('lang-'+code).onclick = () => {
      lang = code;
      try { localStorage.setItem(langKey,code); } catch {}
      labels();
      refresh();
    };
  }
  for (const [id,name] of [['bgm-toggle','bgm'],['sfx-toggle','sfx']]) {
    $(id).checked = audio.settings[name];
    $(id).onchange = e => audio.set(name,e.target.checked);
  }
  for (const [id,name] of [['music-volume','volume'],['sfx-volume','effects']]) {
    $(id).value = audio.settings[name];
    $(id).oninput = e => audio.set(name,Number(e.target.value));
  }
  audio.onStatus(value => {
    musicStatus = value;
    $('music-note').textContent = value === 'blocked' ? t('blocked') : '';
  });
  new ResizeObserver(() => { if (points) refresh(); }).observe(board);
  window.visualViewport?.addEventListener('resize', resizePanel);
  window.visualViewport?.addEventListener('scroll', resizePanel);
  window.addEventListener('resize', resizePanel);
  load(current);
})();
