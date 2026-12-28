/* КотоКоробка — процедурные звуки на Web Audio API (без файлов). */
(function () {
  'use strict';
  let ctx = null, master = null, enabled = true;

  function ensure() {
    if (!enabled) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { return null; }
    return ctx;
  }

  function tone(freq, start, dur, opts) {
    const c = ensure(); if (!c) return;
    const o = opts || {};
    const t0 = c.currentTime + (start || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.to), t0 + dur);
    const vol = (o.vol == null ? 0.12 : o.vol);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.025, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  const SOUNDS = {
    click: () => { tone(560, 0, 0.06, { type: 'triangle', vol: 0.055, to: 680 }); },
    select: () => { tone(620, 0, 0.08, { type: 'triangle', vol: 0.085, to: 880 }); },
    rotate: () => { tone(430, 0, 0.07, { type: 'triangle', vol: 0.08, to: 640 }); tone(640, 0.055, 0.07, { type: 'sine', vol: 0.06, to: 760 }); },
    place: () => { tone(180, 0, 0.13, { type: 'sine', vol: 0.2, to: 92 }); tone(520, 0.02, 0.12, { type: 'triangle', vol: 0.09, to: 780 }); tone(1040, 0.07, 0.14, { type: 'sine', vol: 0.045 }); },
    invalid: () => { tone(170, 0, 0.16, { type: 'sawtooth', vol: 0.045, to: 120 }); tone(150, 0.08, 0.14, { type: 'square', vol: 0.02, to: 105 }); },
    undo: () => { tone(520, 0, 0.09, { type: 'triangle', vol: 0.075, to: 330 }); },
    return: () => { tone(380, 0, 0.1, { type: 'sine', vol: 0.075, to: 240 }); },
    land: () => { tone(155, 0, 0.13, { type: 'sine', vol: 0.16, to: 66 }); tone(360, 0.012, 0.06, { type: 'triangle', vol: 0.04, to: 190 }); },
    hint: () => { [660, 880, 1100].forEach((f, i) => tone(f, i * 0.075, 0.16, { type: 'sine', vol: 0.085 })); tone(1320, 0.24, 0.25, { type: 'triangle', vol: 0.05 }); },
    win: () => {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
      notes.forEach((f, i) => tone(f, i * 0.11, 0.3, { type: 'triangle', vol: 0.12 }));
      [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, 0.66, 0.75, { type: 'sine', vol: 0.07 }));
      tone(1318.5, 0.68, 0.9, { type: 'sine', vol: 0.045 });
    }
  };

  window.KotoSound = {
    init(on) { enabled = on !== false; },
    setEnabled(on) { enabled = !!on; if (enabled) ensure(); },
    isEnabled() { return enabled; },
    play(name) { if (!SOUNDS[name]) return; try { SOUNDS[name](); } catch (e) { /* звук не критичен */ } }
  };
})();
