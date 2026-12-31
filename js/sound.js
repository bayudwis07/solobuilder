// Efek suara dibuat langsung dengan Web Audio, jadi tidak perlu file audio.
window.Sound = (() => {
  let ctx, loop;
  let on = Store.get('gb_sound') !== '0';
  function ac() {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function play(notes, type = 'square', vol = 0.06, force = false) {
    if (!on && !force) return;
    try {
      const c = ac(), t0 = c.currentTime;
      notes.forEach(([f, at, dur]) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(vol, t0 + at);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
        o.connect(g).connect(c.destination);
        o.start(t0 + at); o.stop(t0 + at + dur + 0.03);
      });
    } catch (e) { /* audio tidak tersedia */ }
  }
  return {
    get on() { return on; },
    set on(v) { on = !!v; Store.set('gb_sound', on ? '1' : '0'); },
    unlock: () => { try { ac(); } catch (e) {} },
    tap: () => play([[660, 0, 0.05]], 'triangle', 0.05),
    done: () => play([[523, 0, 0.09], [784, 0.09, 0.18]]),
    level: () => play([[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.35]], 'square', 0.07),
    warn: () => play([[240, 0, 0.18], [180, 0.2, 0.28]], 'sawtooth', 0.05),
    tick: () => play([[880, 0, 0.05]], 'triangle', 0.06),
    go: () => play([[988, 0, 0.25]], 'square', 0.07),
    chirp: () => play([[880, 0, 0.06], [1175, 0.06, 0.08]], 'triangle', 0.05),
    dance: () => play([[659, 0, 0.08], [784, 0.1, 0.08], [988, 0.2, 0.08], [784, 0.3, 0.08], [1319, 0.4, 0.2]], 'triangle', 0.06),
    // alarm tetap berbunyi walau efek suara dimatikan
    alarm(start) {
      clearInterval(loop);
      if (!start) return;
      const beep = () => { play([[988, 0, 0.12], [988, 0.18, 0.12], [1318, 0.36, 0.2]], 'square', 0.09, true); navigator.vibrate?.([200, 100, 200]); };
      beep(); loop = setInterval(beep, 1300);
    }
  };
})();
