// Kodo, maskot robot GymBuilder. Gambar asli, datar, tanpa gradien.
// Bagian bergerak: .k-look (mata mengikuti kursor), .k-eyes (berkedip), .k-arm-l/.k-arm-r (melambai).
window.mascot = (mood = 'idle', size = 120) => {
  const ink = '#10201D';
  const eyes = {
    idle: `<rect x="40" y="46" width="12" height="16" rx="6" fill="#fff"/><rect x="68" y="46" width="12" height="16" rx="6" fill="#fff"/>`,
    happy: `<path d="M39 57q7-10 14 0M67 57q7-10 14 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    alert: `<rect x="40" y="44" width="12" height="20" rx="6" fill="#FABD02"/><rect x="68" y="44" width="12" height="20" rx="6" fill="#FABD02"/>`,
    sad: `<path d="M40 51l12 4M80 51l-12 4" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="41" y="57" width="10" height="7" rx="3.5" fill="#fff"/><rect x="69" y="57" width="10" height="7" rx="3.5" fill="#fff"/>`,
    sleep: `<path d="M40 56h12M68 56h12" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    wink: `<rect x="40" y="46" width="12" height="16" rx="6" fill="#fff"/><path d="M67 56q7-8 14 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`
  }[mood] || '';
  const mouth = mood === 'sad' ? '<path d="M53 71q7-5 14 0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>'
    : mood === 'alert' ? '<rect x="55" y="67" width="10" height="6" rx="3" fill="#fff"/>'
    : '<path d="M53 68q7 5 14 0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>';
  return `<svg class="kodo kodo-${mood}" viewBox="0 0 120 150" width="${size}" height="${Math.round(size * 1.25)}" role="img" aria-label="Kodo, robot pemandu">
  <g class="k-all">
  <g class="k-antenna"><path d="M60 24V10" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
  <circle cx="60" cy="9" r="6.5" fill="${mood === 'alert' ? '#F63341' : '#FABD02'}" stroke="${ink}" stroke-width="3"/></g>
  <g class="k-arm-l"><rect x="16" y="108" width="14" height="22" rx="7" fill="#02C8A7" stroke="${ink}" stroke-width="3"/></g>
  <g class="k-arm-r"><rect x="90" y="108" width="14" height="22" rx="7" fill="#02C8A7" stroke="${ink}" stroke-width="3"/></g>
  <rect x="52" y="94" width="16" height="8" fill="${ink}"/>
  <rect x="30" y="101" width="60" height="40" rx="12" fill="#fff" stroke="${ink}" stroke-width="4"/>
  <rect x="44" y="111" width="32" height="13" rx="4" fill="#7CDDD3" stroke="${ink}" stroke-width="2.5"/>
  <circle cx="51" cy="117.5" r="2.6" fill="${ink}"/><circle class="k-led" cx="60" cy="117.5" r="2.6" fill="#FABD02"/><circle cx="69" cy="117.5" r="2.6" fill="${ink}"/>
  <g class="k-head">
  <rect x="7" y="44" width="12" height="28" rx="5" fill="#7CDDD3" stroke="${ink}" stroke-width="3"/>
  <rect x="101" y="44" width="12" height="28" rx="5" fill="#7CDDD3" stroke="${ink}" stroke-width="3"/>
  <rect x="17" y="24" width="86" height="70" rx="22" fill="#fff" stroke="${ink}" stroke-width="4"/>
  <rect x="28" y="35" width="64" height="46" rx="14" fill="#02C8A7" stroke="${ink}" stroke-width="3"/>
  <g class="k-look"><g class="k-eyes">${eyes}</g>${mouth}</g>
  </g>
  </g>
</svg>`;
};

// Kodo yang bisa disentuh: mata mengikuti kursor, berkedip, bereaksi saat ditekan, tidur saat diam.
window.Kodo = (() => {
  const LINES = {
    poke: ['Hai! Siap naik level hari ini?', 'Satu quest lagi dan kamu makin kuat.', 'Jangan lupa minum air ya.', 'Tarik napas, bahu turun, mulai pelan.', 'Konsisten lebih penting dari berat.', 'Aku menghitung setiap repetisimu.'],
    tickle: ['Hehe, geli!', 'Oke oke, aku menari dulu.', 'Energimu tinggi sekali hari ini.']
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let taps = 0, tapTimer, idleTimer, raf, px = 0, py = 0;

  function play(el, cls, ms = 900) {
    if (!el) return;
    el.classList.remove('k-hop', 'k-spin', 'k-wave', 'k-dance', 'k-shake');
    void el.getBoundingClientRect(); // ulang animasi yang sama
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }

  function look() {
    raf = null;
    document.querySelectorAll('.kodo .k-look').forEach(g => {
      const r = g.ownerSVGElement.getBoundingClientRect();
      if (!r.width) return;
      const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height * 0.35), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260);
      g.style.transform = `translate(${(dx / d) * 5 * k}px, ${(dy / d) * 3.5 * k}px)`;
    });
  }

  function wake() {
    document.body.classList.remove('k-sleepy');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.body.classList.add('k-sleepy'), 45000);
  }

  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; wake(); if (!raf) raf = requestAnimationFrame(look); }, { passive: true });
  addEventListener('keydown', wake);
  wake();

  return {
    // dipanggil saat Kodo ditekan; mengembalikan kalimat untuk gelembung bicara
    poke(svg) {
      taps += 1;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => { taps = 0; }, 1400);
      if (taps >= 5) { taps = 0; play(svg, 'k-dance', 1600); Sound.dance?.(); return pick(LINES.tickle); }
      play(svg, pick(['k-hop', 'k-wave', 'k-spin']));
      Sound.chirp?.();
      return pick(LINES.poke);
    },
    react(type) {
      const svg = document.querySelector('#buddy .kodo');
      play(svg, { happy: 'k-hop', level: 'k-dance', alert: 'k-shake', wave: 'k-wave' }[type] || 'k-hop', type === 'level' ? 1600 : 900);
    },
    pick
  };
})();
