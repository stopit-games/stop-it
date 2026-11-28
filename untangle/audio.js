(() => {
  'use strict';
  const music = document.getElementById('music');
  const key = 'playroom-untangle-audio-v1';
  const settings = { bgm: true, sfx: true, volume: 22, effects: 46 };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const name of ['bgm', 'sfx']) if (typeof saved?.[name] === 'boolean') settings[name] = saved[name];
    for (const name of ['volume', 'effects']) if (Number.isFinite(saved?.[name])) settings[name] = Math.max(0, Math.min(100, saved[name]));
  } catch {}
  const sounds = {
    grab: [[659, 0, .083]],
    release: [[392, 0, .09]],
    releaseClear: [[783, 0, .075], [1047, .068, .11]],
    clear: [[523.25, 0, .44], [659.25, .11, .42], [783.99, .22, .44], [1046.5, .35, .59], [1318.5, .51, .48]]
  };
  let context, unlocked = false, request = false, suspended = false, duck = false, duckTimer;
  let state = 'waiting', onChange = () => {};
  const voices = new Set();
  const last = new Map();
  const running = () => unlocked && !suspended && !document.hidden;
  function showStatus(value) {
    if (state !== value) {
      state = value;
      onChange(state);
    }
  }
  function sync() {
    music.volume = (settings.volume / 100) * (duck ? .42 : 1);
    if (!settings.bgm || !settings.volume) {
      music.pause();
      showStatus('muted');
      return;
    }
    if (!running()) {
      music.pause();
      showStatus('waiting');
      return;
    }
    if (!music.paused || request) return;
    request = true;
    music.play().then(() => {
      if (!running() || !settings.bgm || !settings.volume) sync();
      else showStatus('ready');
    }).catch(() => showStatus('blocked')).finally(() => { request = false; });
  }
  function unlock() {
    if (document.hidden || suspended) return;
    unlocked = true;
    if (settings.sfx && settings.effects) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      try {
        if (Audio && !context) context = new Audio();
        if (context?.state === 'suspended') context.resume().catch(() => {});
      } catch {}
    }
    sync();
  }
  function stopVoices() {
    for (const oscillator of voices) {
      try { oscillator.stop(); } catch {}
    }
    voices.clear();
  }
  function effect(name) {
    if (!running() || !settings.sfx || !settings.effects || context?.state !== 'running') return;
    const now = performance.now();
    if (now - (last.get(name) ?? -1000) < (name === 'releaseClear' ? 130 : 70)) return;
    last.set(name, now);
    if (name === 'clear') {
      duck = true;
      sync();
      clearTimeout(duckTimer);
      duckTimer = setTimeout(() => { duck = false; sync(); }, 1150);
    }
    for (const [frequency, delay, duration] of sounds[name]) {
      const oscillator = context.createOscillator(), gain = context.createGain();
      const begin = context.currentTime + delay;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, begin);
      gain.gain.exponentialRampToValueAtTime((name === 'clear' ? .15 : .09) * settings.effects / 100, begin + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, begin + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
      voices.add(oscillator);
      oscillator.start(begin);
      oscillator.stop(begin + duration + .01);
    }
  }
  function set(name, value) {
    settings[name] = value;
    try { localStorage.setItem(key, JSON.stringify(settings)); } catch {}
    if (!settings.sfx || !settings.effects) stopVoices();
    if (name === 'bgm' && value && music.error) music.load();
    unlock();
    sync();
  }
  function hide() {
    music.pause();
    stopVoices();
    context?.suspend().catch(() => {});
  }
  document.addEventListener('pointerdown', unlock, { capture: true });
  document.addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); else sync(); });
  window.addEventListener('pagehide', () => { suspended = true; hide(); });
  window.addEventListener('pageshow', () => { suspended = false; sync(); });
  music.addEventListener('error', () => showStatus('blocked'));
  window.UntangleAudio = { settings, set, effect, onStatus: fn => { onChange = fn; fn(state); } };
})();
