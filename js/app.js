{
  // ---------- util ----------
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const fmtDay = d => new Date(d + 'T12:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtTime = ms => new Date(Number(ms)).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const clock = s => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  const unitLabel = u => ({ reps: 'kali', detik: 'detik', menit: 'menit' }[u] || u);
  const exName = id => (S.st?.exercises || S.exList || []).find(e => e.id === id)?.name || id;

  const I = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    quest: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 9l2 2 4-4M8 16h8"/>',
    dumbbell: '<path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/>',
    flag: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
    bars: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.4-4 4.4-6 8-6s6.6 2 8 6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.2 3.7 5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>',
    swap: '<path d="M4 7h14l-3-3M20 17H6l3 3"/>'
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[n] || ''}</svg>`;

  const USER_NAV = [['home', 'Beranda', 'home'], ['quest', 'Quest', 'quest'], ['builder', 'Builder', 'dumbbell'], ['challenge', 'Tantangan', 'flag'], ['board', 'Peringkat', 'bars'], ['profile', 'Profil', 'user']];
  const ADMIN_NAV = [['admin', 'Dasbor', 'grid'], ['a-users', 'Pengguna', 'users'], ['a-ex', 'Latihan', 'dumbbell'], ['a-ch', 'Tantangan', 'flag'], ['a-news', 'Pengumuman', 'bell'], ['profile', 'Profil', 'user']];

  const S = { token: Store.get('gb_token'), user: null, st: null, mode: Store.get('gb_mode') || 'admin', authTab: 'login', edit: null, play: null, timer: null, q: '', prev: {}, installEvt: null };
  const isAdmin = () => S.user?.role === 'admin';
  const nav = () => (isAdmin() && S.mode === 'admin' ? ADMIN_NAV : USER_NAV);
  const route = () => { const r = location.hash.slice(1); const n = nav(); return n.some(x => x[0] === r) ? r : n[0][0]; };

  // ---------- toast, modal ----------
  function toast(msg, kind = 'ok') {
    const el = document.createElement('div');
    el.className = `toast t-${kind}`;
    el.innerHTML = `<span class="toast-kodo">${mascot(kind === 'bad' ? 'alert' : 'happy', 28)}</span><span>${esc(msg)}</span>`;
    $('#toasts').append(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 3600);
  }
  let mv = 0; // versi modal, supaya animasi tutup tidak menghapus modal baru
  function modal(html, cls = '') {
    const m = $('#modal'); mv++;
    const live = m.classList.contains('open') && !m.classList.contains('closing') && m.dataset.cls === cls;
    m.dataset.cls = cls;
    if (live) { m.querySelector('.sheet').innerHTML = html; return; } // timer berdetak: ganti isi tanpa animasi ulang
    m.className = `modal open ${cls}`;
    m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    m.querySelector('button, input, select')?.focus({ preventScroll: true });
  }
  function closeModal() {
    const m = $('#modal'); if (!m.classList.contains('open')) return;
    const v = ++mv; m.classList.add('closing');
    setTimeout(() => { if (v === mv) { m.className = 'modal'; m.innerHTML = ''; } }, 200);
  }
  function floatXP(rect, text) {
    if (!rect) return;
    const el = document.createElement('span');
    el.className = 'floatxp'; el.textContent = text;
    el.style.left = rect.left + rect.width / 2 + 'px'; el.style.top = rect.top + 'px';
    document.body.append(el); setTimeout(() => el.remove(), 1100);
  }
  const mq = q => !!window.matchMedia?.(q)?.matches;
  const standalone = () => mq('(display-mode: standalone)') || navigator.standalone === true;
  const inFrame = () => { try { return window.top !== window; } catch (e) { return true; } };

  // Kodo melayang di pojok layar: bicara sesuai keadaan dan memberi jalan pintas
  const Buddy = {
    mood: null, t: 0,
    sync() {
      const b = $('#buddy');
      if (!S.user || route() === 'home') { b.hidden = true; return; }
      b.hidden = false;
      const st = S.st, mood = !st ? 'idle' : st.missed ? 'sad' : st.quests.every(q => q.done) ? 'happy' : 'idle';
      if (mood !== this.mood || !b.firstChild) {
        b.innerHTML = `<div class="buddy-bubble" hidden></div><button class="buddy-btn" data-act="buddy" aria-label="Kodo, robot pemandu">${mascot(mood, 58)}</button>`;
        this.mood = mood;
      }
    },
    say(text, actions = '') {
      const bub = $('#buddy .buddy-bubble'); if (!bub) return;
      bub.innerHTML = `<button class="x" data-act="buddy-close" aria-label="Tutup">×</button><p>${esc(text)}</p>${actions ? `<div class="row">${actions}</div>` : ''}`;
      bub.hidden = false; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
      clearTimeout(this.t); if (!actions) this.t = setTimeout(() => { bub.hidden = true; }, 5000);
    },
    hide() { const bub = $('#buddy .buddy-bubble'); if (bub) bub.hidden = true; },
    context() {
      const next = S.st?.quests.find(q => !q.done);
      if (next) this.say(`Quest berikutnya: ${next.name} ${next.target} ${unitLabel(next.unit)}. Kamu pasti bisa.`,
        `<button class="btn sm" data-act="nav" data-href="quest">Buka quest</button>${next.unit !== 'reps' ? `<button class="btn ghost sm" data-act="qtimer" data-id="${next.id}">Mulai timer</button>` : ''}<button class="btn ghost sm" data-act="buddy-tip">Tips</button>`);
      else this.say('Semua quest hari ini tuntas. Mau tambah sesi dari builder?', '<button class="btn sm" data-act="nav" data-href="builder">Buka builder</button><button class="btn ghost sm" data-act="buddy-tip">Tips</button>');
    }
  };

  function ask(text, ok = 'Ya, lanjut', danger = false) {
    return new Promise(res => {
      modal(`<p class="ask">${esc(text)}</p><div class="row end"><button class="btn ghost" id="ask-no">Batal</button><button class="btn ${danger ? 'danger' : ''}" id="ask-yes">${esc(ok)}</button></div>`);
      $('#ask-no').onclick = () => { closeModal(); res(false); };
      $('#ask-yes').onclick = () => { closeModal(); res(true); };
    });
  }

  async function run(fn) {
    try { return await fn(); } catch (e) {
      Sound.warn(); toast(e.message || 'Terjadi galat.', 'bad');
      if (/Sesi berakhir|dinonaktifkan/.test(e.message)) { localLogout(); }
    }
  }

  async function notify(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) return reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'gymbuilder', vibrate: [200, 100, 200] });
      new Notification(title, { body, icon: 'icons/icon-192.png' });
    } catch (e) { /* notifikasi tidak didukung di sini */ }
  }

  // ---------- data ----------
  async function refresh() {
    S.st = await API.call('state', { token: S.token, today: today() });
    S.user = S.st.user;
    if (S.st.missed) { Sound.warn(); Kodo.react('alert'); toast('Quest kemarin tidak tuntas. Streak kembali ke 0.', 'bad'); }
  }
  function applyGain(r, label) {
    S.st = r.state; S.user = r.state.user;
    if (r.gained) { Sound.done(); Kodo.react('happy'); toast(`${label} +${r.gained} XP`, 'gold'); }
    if (r.levelUp) {
      setTimeout(() => {
        Sound.level(); Kodo.react('level');
        notify('Level naik', `Kamu sekarang level ${S.user.level}, rank ${S.user.rank}.`);
        modal(`<div class="lvlup">${mascot('happy', 120)}<p class="muted">Kodo mendeteksi peningkatan.</p><h2>Level ${S.user.level}</h2><div class="rank big r-${S.user.rank}">${S.user.rank}</div><p>Statistikmu naik. Terus selesaikan quest harian.</p><button class="btn" data-act="close">Lanjut</button></div>`);
      }, 350);
    }
  }
  function localLogout() {
    Store.del('gb_token'); S.token = null; S.user = null; S.st = null; S.edit = null; S.play = null; S.prev = {};
    render();
  }

  // ---------- views: auth ----------
  function vAuth() {
    const login = S.authTab === 'login';
    const cats = Core.CATEGORIES.map((c, i) => `<label class="opt"><input type="radio" name="category" value="${c.id}" ${i === 0 ? 'checked' : ''}><span><b>${c.name}</b><small>${c.desc}</small></span></label>`).join('');
    const fits = Object.entries(Core.FITNESS).map(([k, f], i) => `<label class="seg-i"><input type="radio" name="fitness" value="${k}" ${i === 0 ? 'checked' : ''}><span>${f.name}</span></label>`).join('');
    const goals = Object.entries(Core.GOALS).map(([k, g]) => `<option value="${k}">${g}</option>`).join('');
    return `<div class="auth">
      <section class="auth-hero">
        <div class="brand">${mascot('idle', 34)}<b>${esc(CONFIG.APP_NAME)}</b></div>
        <h1>Latihan harian yang terasa seperti naik level.</h1>
        <p>Kodo memberimu 4 quest setiap hari, disesuaikan dengan pekerjaan dan kemampuanmu. Selesaikan, kumpulkan XP, dan naik dari rank E sampai S.</p>
        <div class="hero-art">
          <div class="hero-kodo"><p class="bubble" id="hero-say">Sentuh aku!</p><button class="kodo-tap" data-act="kodo" data-say="hero-say" aria-label="Sentuh Kodo">${mascot('idle', 132)}</button></div>
          <div class="sys card">
            <div class="sys-head"><span>Quest harian</span><span class="badge">+30 XP bonus</span></div>
            ${[['Push-up', '16 kali', 1], ['Jumping jack', '48 kali', 1], ['Plank', '48 detik', 0], ['Peregangan', '8 menit', 0]].map(([n, t, d]) => `<div class="sys-row ${d ? 'done' : ''}"><i></i><span>${n}</span><b>${t}</b></div>`).join('')}
            <p class="warn-line">Lewatkan quest dan streak kembali ke 0.</p>
          </div>
        </div>
      </section>
      <section class="auth-card card">
        <div class="tabs" role="tablist">
          <button role="tab" aria-selected="${login}" data-act="tab" data-tab="login">Masuk</button>
          <button role="tab" aria-selected="${!login}" data-act="tab" data-tab="register">Daftar</button>
        </div>
        ${login ? `<form data-form="login" class="stack-f">
            <label>Email<input id="l-email" name="email" type="email" autocomplete="email" required></label>
            <label>Password<input id="l-pass" name="pass" type="password" autocomplete="current-password" required></label>
            <button class="btn wide">Masuk</button>
          </form>` : `<form data-form="register" class="stack-f">
            <label>Nama panggilan<input id="r-name" name="name" required maxlength="40" autocomplete="nickname"></label>
            <label>Email<input id="r-email" name="email" type="email" required autocomplete="email"></label>
            <label>Password<input id="r-pass" name="pass" type="password" minlength="6" required autocomplete="new-password"></label>
            <fieldset><legend>Kategori pekerjaan</legend><div class="opts">${cats}</div></fieldset>
            <fieldset><legend>Tingkat kebugaran</legend><div class="seg">${fits}</div></fieldset>
            <label>Tujuan utama<select id="r-goal" name="goal">${goals}</select></label>
            <button class="btn wide">Buat akun dan mulai</button>
            <p class="muted small">Akun pertama yang terdaftar otomatis menjadi admin.</p>
          </form>`}
        ${S.installEvt ? '<button class="btn ghost wide install-auth" data-act="install">Pasang aplikasi di perangkat ini</button>' : ''}
        ${API.demo ? `<div class="demo-note"><b>Mode demo.</b> Data tersimpan di browser ini saja.<br>Admin: admin@demo.id / admin123<br>Pemain: user@demo.id / user123</div>` : ''}
      </section>
    </div>`;
  }

  // ---------- views: user ----------
  function vHome() {
    const u = S.user, st = S.st, cat = Core.catOf(u.category);
    const done = st.quests.filter(q => q.done).length, all = st.quests.length, next = st.quests.find(q => !q.done);
    const span = Math.max(1, u.next - u.cur), pct = Math.min(100, ((u.xp - u.cur) / span) * 100);
    const from = S.prev.pct ?? 0; S.prev.pct = pct;
    const mood = st.missed ? 'sad' : done === all ? 'happy' : 'idle';
    const say = st.missed ? 'Kemarin terlewat. Tidak apa, kita mulai lagi hari ini.' : next ? `Berikutnya: ${next.name} ${next.target} ${unitLabel(next.unit)}.` : 'Semua quest tuntas. Istirahat yang cukup ya.';
    return `${S.installEvt && !standalone() && !Store.get('gb_noinstall') ? `<div class="install-bar"><span>Pasang GymBuilder di HP supaya terbuka seperti aplikasi.</span><div class="row"><button class="btn sm" data-act="install">Pasang</button><button class="btn ghost sm" data-act="install-hide">Nanti</button></div></div>` : ''}
    <div class="home">
      <section class="hello">
        <div><p class="muted">${fmtDay(today())}</p><h1>Halo, ${esc(u.name)}</h1><p class="muted">${cat.name} · ${Core.FITNESS[u.fitness]?.name || ''} · ${Core.GOALS[u.goal] || ''}</p></div>
        <div class="kodo-say"><p class="bubble" id="home-say">${esc(say)}</p><button class="kodo-tap" data-act="kodo" data-say="home-say" aria-label="Sentuh Kodo">${mascot(mood, 96)}</button></div>
      </section>
      ${st.missed ? `<div class="alert">Quest kemarin tidak tuntas, jadi streak kembali ke 0.</div>` : ''}
      <section class="card level">
        <div class="lv-top">
          <span class="rank big r-${u.rank}" title="Rank">${u.rank}</span>
          <div><span class="muted small">Level</span><b class="lv-num" data-count="${u.level}" data-key="lv">${u.level}</b></div>
          <div class="lv-xp"><b data-count="${u.xp - u.cur}" data-key="xpc">${u.xp - u.cur}</b><span class="muted"> / ${span} XP</span></div>
        </div>
        <div class="xpbar" role="progressbar" aria-label="XP menuju level berikutnya" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><i style="--from:${from}%;width:${pct}%"></i></div>
        <div class="stats">${Object.entries(Core.STATS).map(([k, n]) => `<div><span>${n}</span><b data-count="${u.stats[k] || 0}" data-key="st-${k}">${u.stats[k] || 0}</b></div>`).join('')}</div>
      </section>
      <section class="card today">
        <div class="row between"><h3>Quest hari ini</h3><span class="chip">${u.streak} hari streak</span></div>
        <div class="big"><span data-count="${done}" data-key="done">${done}</span><small>/${all}</small></div>
        <div class="segs">${st.quests.map(q => `<i class="${q.done ? 'on' : ''}"></i>`).join('')}</div>
        <p class="muted small">Tuntas semua: +${30 + Math.min(u.streak + 1, 10) * 2} XP bonus.</p>
        <a class="btn" href="#quest">${done === all ? 'Lihat quest' : 'Lanjutkan quest'}</a>
      </section>
      ${st.announcement ? `<section class="card news"><span class="chip">Pengumuman</span><p>${esc(st.announcement)}</p></section>` : ''}
      <section class="card tip">
        <h3>Untuk ${cat.name.toLowerCase()}</h3>
        <p class="muted">${cat.desc}</p>
        <p class="tipline">${cat.tip}</p>
        <p class="muted small">Durasi ideal ${cat.minutes} menit · alarm ${u.alarms.length ? u.alarms.join(', ') : 'belum diatur'}</p>
      </section>
      <section class="card ladder">
        <h3>Tangga rank</h3>
        <div class="ranks">${Core.RANKS.map(r => `<div class="${r.r === u.rank ? 'cur' : ''}"><span class="rank r-${r.r}">${r.r}</span><small>Lv ${r.min}+</small></div>`).join('')}</div>
      </section>
    </div>`;
  }

  function vQuest() {
    const qs = S.st.quests, done = qs.filter(q => q.done).length;
    return `<header class="page-h"><div><h1>Quest harian</h1><p class="muted">${fmtDay(today())}. Quest baru muncul setiap tengah malam.</p></div><span class="badge">${done}/${qs.length} selesai</span></header>
    <div class="quests">${qs.map(q => `<article class="card quest ${q.done ? 'is-done' : ''}" data-q="${q.id}">
      <div class="q-top"><span class="chip">${Core.STATS[q.type]}</span><span class="badge">+${q.xp} XP</span></div>
      <h3>${esc(q.name)}</h3>
      <div class="q-target">${q.target}<small> ${unitLabel(q.unit)}</small></div>
      ${q.done ? `<p class="ok-line">Selesai</p>` : `<div class="row">
        ${q.unit !== 'reps' ? `<button class="btn ghost" data-act="qtimer" data-id="${q.id}">Mulai timer</button>` : ''}
        <button class="btn" data-act="qdone" data-id="${q.id}">Tandai selesai</button></div>`}
    </article>`).join('')}</div>
    <p class="warn-line">Tuntaskan keempat quest untuk bonus XP dan menjaga streak. Kalau terlewat sehari, streak kembali ke 0.</p>`;
  }

  function vBuilder() {
    if (S.edit) return vEditor();
    const rs = S.st.routines;
    return `<header class="page-h"><div><h1>Builder rutinitas</h1><p class="muted">Susun latihanmu sendiri: set, repetisi, dan waktu istirahat. Maksimal 3 sesi berhadiah XP per hari.</p></div>
      <div class="row"><button class="btn ghost" data-act="r-fromquest">Dari quest hari ini</button><button class="btn" data-act="r-new">Rutinitas baru</button></div></header>
    ${rs.length ? `<div class="routines">${rs.map(r => {
      const sets = r.items.reduce((s, i) => s + i.sets, 0);
      const mins = Math.round(r.items.reduce((s, i) => s + i.sets * (i.rest + 40), 0) / 60);
      return `<article class="card routine"><h3>${esc(r.name)}</h3>
        <p class="muted">${r.items.length} latihan · ${sets} set · sekitar ${mins} menit</p>
        <ul>${r.items.map(i => `<li><span>${esc(exName(i.exId))}</span><b>${i.sets} × ${i.reps}</b></li>`).join('')}</ul>
        <div class="row"><button class="btn" data-act="r-play" data-id="${r.id}">Mulai</button><button class="btn ghost" data-act="r-edit" data-id="${r.id}">Ubah</button><button class="btn ghost danger-t" data-act="r-del" data-id="${r.id}">Hapus</button></div>
      </article>`;
    }).join('')}</div>` : `<div class="empty card">${mascot('idle', 90)}<div><h3>Belum ada rutinitas</h3><p class="muted">Mulai dari quest hari ini atau susun sendiri dari pustaka latihan.</p></div></div>`}`;
  }

  function vEditor() {
    const e = S.edit, opts = sel => S.st.exercises.map(x => `<option value="${esc(x.id)}" ${x.id === sel ? 'selected' : ''}>${esc(x.name)} (${unitLabel(x.unit)})</option>`).join('');
    return `<header class="page-h"><div><h1>${e.id ? 'Ubah rutinitas' : 'Rutinitas baru'}</h1></div></header>
    <form data-form="routine" class="card editor">
      <label>Nama rutinitas<input id="re-name" value="${esc(e.name)}" maxlength="40" required placeholder="Contoh: Pagi sebelum kerja"></label>
      <div class="ed-head"><span>Latihan</span><span>Set</span><span>Repetisi / durasi</span><span>Istirahat (detik)</span><span></span></div>
      ${e.items.map((it, i) => `<div class="ed-row" data-i="${i}">
        <select id="re-${i}-ex" aria-label="Latihan">${opts(it.exId)}</select>
        <input id="re-${i}-sets" type="number" min="1" max="10" value="${it.sets}" aria-label="Set">
        <input id="re-${i}-reps" type="number" min="1" max="500" value="${it.reps}" aria-label="Repetisi atau durasi">
        <input id="re-${i}-rest" type="number" min="0" max="600" step="5" value="${it.rest}" aria-label="Istirahat detik">
        <button type="button" class="btn ghost danger-t" data-act="re-rm" data-i="${i}" aria-label="Hapus baris">Hapus</button>
      </div>`).join('')}
      <button type="button" class="btn ghost" data-act="re-add">Tambah latihan</button>
      <div class="row end"><button type="button" class="btn ghost" data-act="re-cancel">Batal</button><button class="btn">Simpan rutinitas</button></div>
    </form>`;
  }

  function vChallenge() {
    const cs = S.st.challenges;
    return `<header class="page-h"><div><h1>Tantangan</h1><p class="muted">Target besar dari admin. Catat progresmu setiap selesai berlatih.</p></div></header>
    ${cs.length ? `<div class="challenges">${cs.map(c => {
      const pct = Math.min(100, (c.progress / c.target) * 100);
      return `<article class="card ch ${c.done ? 'is-done' : ''}">
        <div class="q-top"><span class="chip">${esc(exName(c.exId))}</span><span class="badge">+${c.xp} XP</span></div>
        <h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p>
        <p class="muted">Sampai ${fmtDay(c.endDate)}</p>
        ${c.joined ? `<div class="lvl"><b>${c.progress} / ${c.target}</b><span>${Math.round(pct)}%</span></div><div class="xpbar"><i style="width:${pct}%"></i></div>
          ${c.done ? `<p class="ok-line">Tantangan selesai</p>` : `<form data-form="ch-add" data-id="${c.id}" class="row"><input id="ch-${c.id}" type="number" min="1" max="1000" required placeholder="Jumlah" aria-label="Tambah progres"><button class="btn">Catat</button></form>`}`
          : `<button class="btn" data-act="ch-join" data-id="${c.id}">Ikuti tantangan</button>`}
      </article>`;
    }).join('')}</div>` : `<div class="empty card">${mascot('sleep', 90)}<div><h3>Belum ada tantangan aktif</h3><p class="muted">Admin bisa membuatnya dari panel admin.</p></div></div>`}`;
  }

  function vBoard() {
    const b = S.board || [];
    return `<header class="page-h"><div><h1>Papan peringkat</h1><p class="muted">50 pemain dengan XP tertinggi.</p></div></header>
    <div class="card"><table class="tbl"><thead><tr><th>#</th><th>Pemain</th><th>Rank</th><th>Level</th><th>XP</th></tr></thead>
    <tbody>${b.map((x, i) => `<tr class="${x.me ? 'me' : ''}"><td>${i + 1}</td><td><b>${esc(x.name)}</b><small class="muted"> ${Core.catOf(x.category).name}</small></td><td><span class="rank r-${x.rank}">${x.rank}</span></td><td>${x.level}</td><td>${x.xp}</td></tr>`).join('')}</tbody></table></div>
    ${API.demo ? '<p class="muted small">Mode demo: Rina, Dimas, Sari, Yoga, Pak Hadi, dan Nadia adalah pemain contoh.</p>' : ''}`;
  }

  function vProfile() {
    const u = S.user, perm = 'Notification' in window ? Notification.permission : 'unsupported';
    const permText = { granted: 'Notifikasi aktif.', denied: 'Notifikasi diblokir. Izinkan lewat pengaturan situs di browser.', default: 'Notifikasi belum diizinkan.', unsupported: 'Browser ini tidak mendukung notifikasi.' }[perm];
    const sel = (id, obj, cur) => `<select id="${id}">${Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(v.name || v)}</option>`).join('')}</select>`;
    return `<header class="page-h"><div><h1>Profil dan pengaturan</h1><p class="muted">${esc(u.email)} · ${u.role === 'admin' ? 'Admin' : 'Pemain'}</p></div>
      ${isAdmin() ? `<button class="btn ghost" data-act="mode">${icon('swap')} ${S.mode === 'admin' ? 'Mode pemain' : 'Panel admin'}</button>` : ''}</header>
    <div class="cols">
      <form data-form="profile" class="card stack-f">
        <h3>Data diri</h3>
        <label>Nama<input id="p-name" value="${esc(u.name)}" maxlength="40" required></label>
        <label>Kategori pekerjaan${sel('p-cat', Object.fromEntries(Core.CATEGORIES.map(c => [c.id, c.name])), u.category)}</label>
        <label>Tingkat kebugaran${sel('p-fit', Core.FITNESS, u.fitness)}</label>
        <label>Tujuan${sel('p-goal', Core.GOALS, u.goal)}</label>
        <p class="muted small">Mengubah kategori atau kebugaran mengubah quest mulai besok, dan juga quest hari ini yang belum selesai.</p>
        <button class="btn">Simpan</button>
      </form>
      <section class="card stack-f">
        <h3>Alarm latihan</h3>
        <div class="alarms">${u.alarms.map(t => `<span class="chip">${t}<button data-act="al-rm" data-t="${t}" aria-label="Hapus alarm ${t}">×</button></span>`).join('') || '<span class="muted">Belum ada alarm.</span>'}</div>
        <form data-form="alarm" class="row"><input id="al-time" type="time" required aria-label="Jam alarm"><button class="btn">Tambah</button></form>
        <p class="muted small">Alarm berbunyi saat aplikasi terbuka atau berjalan di latar. Notifikasi saat aplikasi tertutup penuh butuh server push (lihat README).</p>
        <div class="row"><button class="btn ghost" data-act="al-test">Uji alarm</button><button class="btn ghost" data-act="notif">Izinkan notifikasi</button></div>
        <p class="small ${perm === 'denied' ? 'danger-t' : 'muted'}">${permText}</p>
        <h3>Suara</h3>
        <label class="switch"><input id="snd" type="checkbox" ${Sound.on ? 'checked' : ''} data-act="snd"><span>Efek suara saat quest, level naik, dan timer</span></label>
      </section>
      ${vInstall()}
      <section class="card">
        <h3>Riwayat XP</h3>
        <ul class="hist">${(S.hist || []).map(l => `<li><span>${esc(l.note)}</span><small class="muted">${fmtTime(l.createdAt)}</small><b>+${l.xp}</b></li>`).join('') || '<li class="muted">Belum ada aktivitas.</li>'}</ul>
      </section>
    </div>
    <div class="row">${API.demo ? '<button class="btn ghost danger-t" data-act="demo-reset">Reset data demo</button>' : ''}<button class="btn ghost" data-act="logout">Keluar</button></div>`;
  }

  function vInstall() {
    const on = standalone();
    return `<section class="card stack-f">
      <h3>Pasang aplikasi</h3>
      <p class="muted small">${on ? 'GymBuilder sudah berjalan sebagai aplikasi di perangkat ini.' : 'Pasang GymBuilder ke layar utama supaya terbuka penuh layar, lebih cepat, dan tetap bisa dibuka saat offline.'}</p>
      ${on ? '' : '<button class="btn" data-act="install">Pasang aplikasi</button>'}
      <button class="btn ghost" data-act="pwa-check">Periksa kesiapan PWA</button>
    </section>`;
  }
  function installHelp() {
    return `<h2>Pasang GymBuilder</h2>
      ${inFrame() ? '<p class="alert">Kamu sedang membuka pratinjau di dalam Claude. Pratinjau tidak bisa dipasang. Buka alamat GitHub Pages aplikasimu di Chrome atau Safari.</p>' : ''}
      <ol class="steps">
        <li><b>Android (Chrome):</b> menu titik tiga, lalu <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li>
        <li><b>iPhone (Safari):</b> tombol Bagikan, lalu <b>Tambah ke Layar Utama</b>.</li>
        <li><b>Laptop (Chrome atau Edge):</b> ikon pasang di ujung kanan kolom alamat.</li>
      </ol>
      <div class="row end"><button class="btn ghost" data-act="pwa-check">Periksa kesiapan</button><button class="btn" data-act="close">Tutup</button></div>`;
  }
  async function pwaCheck() {
    const reg = await navigator.serviceWorker?.getRegistration?.().catch(() => null);
    const man = await fetch('manifest.webmanifest', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
    const rows = [
      ['Dibuka langsung, bukan di pratinjau', !inFrame(), 'Buka alamat GitHub Pages di tab browser biasa, bukan di dalam Claude.'],
      ['Alamat https', window.isSecureContext === true, 'Jangan buka index.html langsung dari folder. GitHub Pages sudah https.'],
      ['Manifest terbaca', !!(man && man.icons), 'Pastikan manifest.webmanifest ada di folder yang sama dengan index.html.'],
      ['Service worker aktif', !!reg?.active, 'Muat ulang halaman sekali. Pastikan sw.js ada di folder yang sama dengan index.html.'],
      ['Terpasang sebagai aplikasi', standalone(), 'Tekan Pasang aplikasi, atau pakai menu browser.']
    ];
    modal(`<h2>Kesiapan PWA</h2><ul class="checks">${rows.map(([t, ok, hint]) => `<li class="${ok ? 'ok' : 'no'}"><span class="ck">${ok ? '✓' : '!'}</span><div><b>${t}</b>${ok ? '' : `<small>${hint}</small>`}</div></li>`).join('')}</ul>
      <div class="row end"><button class="btn" data-act="close">Tutup</button></div>`);
  }

  // ---------- views: admin ----------
  function vAdmin() {
    const a = S.adm || { byCat: {}, byRank: {}, recent: [] };
    const maxC = Math.max(1, ...Object.values(a.byCat)), maxR = Math.max(1, ...Object.values(a.byRank));
    return `<header class="page-h"><div><h1>Dasbor admin</h1><p class="muted">${fmtDay(today())}</p></div></header>
    <div class="figs">${[['Pemain terdaftar', a.users], ['Aktif hari ini', a.active], ['Aktivitas hari ini', a.logsToday], ['Total XP', a.xpTotal]].map(([l, v]) => `<div class="card fig"><span>${l}</span><b>${v ?? 0}</b></div>`).join('')}</div>
    <div class="cols">
      <section class="card"><h3>Pemain per kategori pekerjaan</h3>
        <div class="hbars">${Core.CATEGORIES.map(c => `<div><span>${c.name}</span><i style="width:${(a.byCat[c.id] || 0) / maxC * 100}%"></i><b>${a.byCat[c.id] || 0}</b></div>`).join('')}</div></section>
      <section class="card"><h3>Sebaran rank</h3>
        <div class="hbars rank-bars">${Core.RANKS.map(r => `<div><span class="rank r-${r.r}">${r.r}</span><i style="width:${(a.byRank[r.r] || 0) / maxR * 100}%"></i><b>${a.byRank[r.r] || 0}</b></div>`).join('')}</div></section>
      <section class="card"><h3>Aktivitas terbaru</h3>
        <ul class="hist">${a.recent.map(l => `<li><span><b>${esc(l.name)}</b> ${esc(l.note)}</span><small class="muted">${fmtTime(l.createdAt)}</small><b>+${l.xp}</b></li>`).join('') || '<li class="muted">Belum ada aktivitas.</li>'}</ul></section>
    </div>`;
  }

  function vUsers() {
    const q = S.q.toLowerCase(), list = (S.users || []).filter(u => !q || (u.name + ' ' + u.email).toLowerCase().includes(q));
    return `<header class="page-h"><div><h1>Pengguna</h1><p class="muted">${(S.users || []).length} akun</p></div>
      <input id="u-search" type="search" placeholder="Cari nama atau email" value="${esc(S.q)}" aria-label="Cari pengguna"></header>
    <div class="card"><table class="tbl stack"><thead><tr><th>Nama</th><th>Kategori</th><th>Rank</th><th>Peran</th><th>Status</th><th>Aksi</th></tr></thead>
    <tbody>${list.map(u => `<tr><td><b>${esc(u.name)}</b><br><small class="muted">${esc(u.email)}</small></td><td>${Core.catOf(u.category).name}</td>
      <td><span class="rank r-${u.rank}">${u.rank}</span> Lv ${u.level}</td><td>${u.role === 'admin' ? '<span class="badge">Admin</span>' : 'Pemain'}</td>
      <td>${u.banned ? '<span class="danger-t">Nonaktif</span>' : 'Aktif'}</td>
      <td>${u.id === S.user.id ? '<span class="muted">Kamu</span>' : `<div class="row"><button class="btn ghost sm" data-act="u-role" data-id="${u.id}" data-role="${u.role === 'admin' ? 'user' : 'admin'}">${u.role === 'admin' ? 'Jadikan pemain' : 'Jadikan admin'}</button>
        <button class="btn ghost sm ${u.banned ? '' : 'danger-t'}" data-act="u-ban" data-id="${u.id}" data-ban="${u.banned ? 0 : 1}">${u.banned ? 'Aktifkan' : 'Nonaktifkan'}</button></div>`}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function vEx() {
    const e = S.exEdit || { name: '', type: 'str', unit: 'reps', base: 10, active: true };
    const opt = (o, cur) => Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${v}</option>`).join('');
    return `<header class="page-h"><div><h1>Pustaka latihan</h1><p class="muted">Dipakai untuk quest harian, builder, dan tantangan. Target dasar berlaku untuk level pemula dan disesuaikan otomatis per kategori.</p></div></header>
    <div class="cols wide-first">
      <div class="card"><table class="tbl"><thead><tr><th>Latihan</th><th>Stat</th><th>Target dasar</th><th>Status</th><th></th></tr></thead>
      <tbody>${(S.exList || []).map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${Core.STATS[x.type]}</td><td>${esc(x.base)} ${unitLabel(x.unit)}</td>
        <td>${String(x.active) === 'true' || x.active === true ? 'Aktif' : '<span class="muted">Nonaktif</span>'}</td><td><button class="btn ghost sm" data-act="ex-edit" data-id="${esc(x.id)}">Ubah</button></td></tr>`).join('')}</tbody></table></div>
      <form data-form="ex" class="card stack-f">
        <h3>${e.id ? 'Ubah latihan' : 'Latihan baru'}</h3>
        <label>Nama<input id="ex-name" value="${esc(e.name)}" maxlength="40" required></label>
        <label>Stat yang dilatih<select id="ex-type">${opt(Core.STATS, e.type)}</select></label>
        <label>Satuan<select id="ex-unit">${opt({ reps: 'Repetisi', detik: 'Detik', menit: 'Menit' }, e.unit)}</select></label>
        <label>Target dasar (pemula)<input id="ex-base" type="number" min="1" max="1000" value="${esc(e.base)}" required></label>
        <label class="switch"><input id="ex-active" type="checkbox" ${String(e.active) === 'true' || e.active === true ? 'checked' : ''}><span>Aktif</span></label>
        <div class="row end">${e.id ? '<button type="button" class="btn ghost" data-act="ex-new">Batal</button>' : ''}<button class="btn">Simpan</button></div>
      </form>
    </div>`;
  }

  function vCh() {
    const t = today(), end = new Date(Date.now() + 30 * 864e5);
    const c = S.chEdit || { title: '', desc: '', exId: (S.exList || [])[0]?.id, target: 100, xp: 200, startDate: t, endDate: `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`, active: true };
    return `<header class="page-h"><div><h1>Kelola tantangan</h1></div></header>
    <div class="cols wide-first">
      <div class="card"><table class="tbl stack"><thead><tr><th>Tantangan</th><th>Periode</th><th>Peserta</th><th>Status</th><th></th></tr></thead>
      <tbody>${(S.chList || []).map(x => `<tr><td><b>${esc(x.title)}</b><br><small class="muted">${esc(exName(x.exId))} · target ${esc(x.target)} · +${esc(x.xp)} XP</small></td>
        <td>${esc(x.startDate)} sampai ${esc(x.endDate)}</td><td>${x.joined} ikut, ${x.finished} selesai</td><td>${x.active ? 'Aktif' : '<span class="muted">Nonaktif</span>'}</td>
        <td><div class="row"><button class="btn ghost sm" data-act="ch-edit" data-id="${esc(x.id)}">Ubah</button><button class="btn ghost sm danger-t" data-act="ch-del" data-id="${esc(x.id)}">Hapus</button></div></td></tr>`).join('')}</tbody></table></div>
      <form data-form="ch" class="card stack-f">
        <h3>${c.id ? 'Ubah tantangan' : 'Tantangan baru'}</h3>
        <label>Judul<input id="c-title" value="${esc(c.title)}" maxlength="60" required></label>
        <label>Deskripsi<textarea id="c-desc" maxlength="200" rows="2">${esc(c.desc)}</textarea></label>
        <label>Latihan<select id="c-ex">${(S.exList || []).map(x => `<option value="${esc(x.id)}" ${x.id === c.exId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <div class="row2"><label>Target total<input id="c-target" type="number" min="1" value="${esc(c.target)}" required></label><label>Hadiah XP<input id="c-xp" type="number" min="0" max="2000" value="${esc(c.xp)}" required></label></div>
        <div class="row2"><label>Mulai<input id="c-start" type="date" value="${esc(c.startDate)}" required></label><label>Selesai<input id="c-end" type="date" value="${esc(c.endDate)}" required></label></div>
        <label class="switch"><input id="c-active" type="checkbox" ${c.active === true || String(c.active) === 'true' ? 'checked' : ''}><span>Aktif</span></label>
        <div class="row end">${c.id ? '<button type="button" class="btn ghost" data-act="ch-new">Batal</button>' : ''}<button class="btn">Simpan</button></div>
      </form>
    </div>`;
  }

  function vNews() {
    return `<header class="page-h"><div><h1>Pengumuman</h1><p class="muted">Tampil di beranda semua pemain. Kosongkan untuk menyembunyikan.</p></div></header>
    <form data-form="news" class="card stack-f narrow">
      <label>Isi pengumuman<textarea id="n-text" rows="4" maxlength="500">${esc(S.st.announcement)}</textarea></label>
      <div class="row end"><button class="btn">Simpan pengumuman</button></div>
    </form>`;
  }

  const VIEWS = {
    home: { html: vHome }, quest: { html: vQuest }, builder: { html: vBuilder }, challenge: { html: vChallenge },
    board: { html: vBoard, load: async () => { S.board = await API.call('board', { token: S.token }); } },
    profile: { html: vProfile, load: async () => { S.hist = await API.call('history', { token: S.token }); } },
    admin: { html: vAdmin, load: async () => { S.adm = await API.call('adminStats', { token: S.token, today: today() }); } },
    'a-users': { html: vUsers, load: async () => { S.users = await API.call('adminUsers', { token: S.token }); } },
    'a-ex': { html: vEx, load: async () => { S.exList = await API.call('adminExList', { token: S.token }); } },
    'a-ch': { html: vCh, load: async () => { [S.exList, S.chList] = await Promise.all([API.call('adminExList', { token: S.token }), API.call('adminChList', { token: S.token })]); } },
    'a-news': { html: vNews }
  };

  // ---------- render ----------
  function shell() {
    const links = nav().map(([id, label, ic]) => `<a href="#${id}" data-r="${id}">${icon(ic)}<span>${label}</span></a>`).join('');
    return `<div class="shell">
      <aside class="side">
        <div class="brand">${mascot('idle', 30)}<b>${esc(CONFIG.APP_NAME)}</b></div>
        <nav class="nav" aria-label="Menu ${S.mode === 'admin' && isAdmin() ? 'admin' : 'pemain'}">${links}</nav>
        <div class="side-foot" id="side-foot"></div>
      </aside>
      <header class="topbar">
        <div class="brand">${mascot('idle', 26)}<b>${esc(CONFIG.APP_NAME)}</b></div>
        <div class="row" id="top-right"></div>
      </header>
      <main id="main" class="main"></main>
    </div>`;
  }

  // bagian yang berubah tanpa membangun ulang kerangka, supaya menu tidak berkedip
  function chrome() {
    const r = route();
    document.querySelectorAll('.nav a').forEach(a => { const on = a.dataset.r === r; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    const swap = S.mode === 'admin' ? 'Mode pemain' : 'Panel admin';
    $('#side-foot').innerHTML = `${isAdmin() ? `<button class="btn ghost sm wide" data-act="mode">${icon('swap')} ${swap}</button>` : ''}
      <button class="btn ghost sm wide" data-act="snd-toggle">${icon(Sound.on ? 'sound' : 'mute')} Suara ${Sound.on ? 'aktif' : 'mati'}</button>
      <div class="me"><span class="rank r-${S.user.rank}">${S.user.rank}</span><span><b>${esc(S.user.name)}</b><small>Level ${S.user.level}</small></span></div>`;
    $('#top-right').innerHTML = `${isAdmin() ? `<button class="icon-btn" data-act="mode" aria-label="${swap}">${icon('swap')}</button>` : ''}
      <button class="icon-btn" data-act="snd-toggle" aria-label="Suara ${Sound.on ? 'aktif' : 'mati'}">${icon(Sound.on ? 'sound' : 'mute')}</button>
      <span class="rank r-${S.user.rank}">${S.user.rank}</span>`;
  }

  function afterRender(root) {
    const reduce = mq('(prefers-reduced-motion: reduce)');
    root.querySelectorAll('[data-count]').forEach(el => {
      const key = 'c_' + el.dataset.key, to = +el.dataset.count, from = S.prev[key] ?? 0;
      S.prev[key] = to;
      if (reduce || from === to) return;
      const t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 700), e = 1 - (1 - k) ** 3; el.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
      el.textContent = from; requestAnimationFrame(step);
    });
  }

  function render(enter = false, body = null) {
    const app = $('#app');
    if (!S.token || !S.user) { delete app.dataset.shell; app.innerHTML = vAuth(); Buddy.sync(); return; }
    const key = isAdmin() && S.mode === 'admin' ? 'admin' : 'user';
    if (app.dataset.shell !== key || !$('#main')) { app.innerHTML = shell(); app.dataset.shell = key; }
    chrome();
    const main = $('#main');
    main.innerHTML = (API.demo ? '<div class="demo-strip">Mode demo. Data hanya tersimpan di browser ini.</div>' : '') + (body ?? VIEWS[route()].html());
    if (enter) { main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter'); }
    if (!body) afterRender(main);
    Buddy.sync();
  }

  async function go() {
    if (!S.token || !S.user) return render();
    const v = VIEWS[route()];
    Buddy.hide();
    if (v.load) {
      render(false, '<div class="skel" aria-label="Memuat"><i></i><i></i><i></i></div>');
      await run(v.load);
    }
    if (S.token) render(true);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }

  // ---------- quest timer ----------
  function openTimer(q) {
    const total = q.unit === 'menit' ? q.target * 60 : q.target;
    clearInterval(S.timer?.iv);
    S.timer = { q, total, left: total, iv: null, paused: false };
    drawTimer();
    S.timer.iv = setInterval(() => {
      const t = S.timer;
      if (!t || t.paused) return;
      t.left -= 1;
      if (t.left > 0 && t.left <= 3) Sound.tick();
      if (t.left <= 0) { clearInterval(t.iv); Sound.go(); notify('Timer selesai', `${t.q.name} tuntas.`); }
      drawTimer();
    }, 1000);
  }
  function drawTimer() {
    const t = S.timer, pct = (1 - t.left / t.total) * 100, end = t.left <= 0;
    modal(`<div class="timer">
      <p class="chip">${Core.STATS[t.q.type]}</p><h2>${esc(t.q.name)}</h2>
      <div class="clock">${clock(Math.max(0, t.left))}</div>
      <div class="xpbar"><i style="width:${pct}%"></i></div>
      <div class="row center">${end ? `<button class="btn" data-act="qdone" data-id="${t.q.id}">Tandai selesai</button>`
        : `<button class="btn ghost" data-act="t-pause">${t.paused ? 'Lanjut' : 'Jeda'}</button>`}<button class="btn ghost" data-act="t-close">Tutup</button></div>
    </div>`);
  }
  function stopTimer() { clearInterval(S.timer?.iv); S.timer = null; }

  // ---------- workout player ----------
  function startPlay(r) {
    const steps = [];
    r.items.forEach(it => { const ex = S.st.exercises.find(e => e.id === it.exId) || { name: it.exId, unit: 'reps' }; for (let s = 1; s <= it.sets; s++) steps.push({ name: ex.name, unit: ex.unit, reps: it.reps, set: s, sets: it.sets, rest: it.rest }); });
    S.play = { r, steps, i: 0, phase: 'work', left: 0, started: Date.now(), done: 0, iv: null };
    drawPlay();
  }
  function drawPlay() {
    const p = S.play; if (!p) return;
    const s = p.steps[p.i], next = p.steps[p.i + 1];
    const body = p.phase === 'rest'
      ? `<p class="chip">Istirahat</p><div class="clock">${clock(Math.max(0, p.left))}</div><p class="muted">Berikutnya: ${esc(next ? next.name : '')}</p>
         <div class="row center"><button class="btn" data-act="p-skip">Lewati istirahat</button></div>`
      : `<p class="chip">Set ${s.set} dari ${s.sets}</p><h2>${esc(s.name)}</h2><div class="clock">${s.reps}<small> ${unitLabel(s.unit)}</small></div>
         <div class="row center"><button class="btn" data-act="p-set">Set selesai</button></div>`;
    modal(`<div class="player">
      <div class="row between"><b>${esc(p.r.name)}</b><span class="muted">${p.done}/${p.steps.length} set</span></div>
      <div class="segs">${p.steps.map((x, i) => `<i class="${i < p.done ? 'on' : ''}"></i>`).join('')}</div>
      ${body}
      <div class="row center"><button class="btn ghost danger-t" data-act="p-end">Akhiri latihan</button></div>
    </div>`, 'full');
  }
  function playSetDone() {
    const p = S.play, s = p.steps[p.i];
    p.done += 1; Sound.done();
    if (p.i >= p.steps.length - 1) return finishPlay();
    if (s.rest > 0) {
      p.phase = 'rest'; p.left = s.rest; drawPlay();
      clearInterval(p.iv);
      p.iv = setInterval(() => {
        if (p.asking) return;
        p.left -= 1;
        if (p.left > 0 && p.left <= 3) Sound.tick();
        if (p.left <= 0) { clearInterval(p.iv); Sound.go(); p.phase = 'work'; p.i += 1; }
        drawPlay();
      }, 1000);
    } else { p.i += 1; drawPlay(); }
  }
  async function finishPlay() {
    const p = S.play; if (!p) return;
    clearInterval(p.iv); S.play = null; closeModal();
    if (!p.done) return;
    const r = await run(() => API.call('workout', { token: S.token, today: today(), routineId: p.r.id, sets: p.done, seconds: Math.round((Date.now() - p.started) / 1000) }));
    if (!r) return;
    applyGain(r, 'Latihan selesai.');
    if (r.capped) toast('Latihan tercatat. XP latihan hari ini sudah mencapai batas.', 'ok');
    render();
  }

  // ---------- alarm ----------
  let lastCheck = Date.now();
  function alarmCheck() {
    if (!S.user) return;
    const now = Date.now(), d = new Date(), base = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    S.user.alarms.forEach(t => {
      const [h, m] = t.split(':').map(Number), at = base + (h * 60 + m) * 60000, key = `gb_al_${today()}_${t}`;
      if (at > lastCheck && at <= now && !Store.get(key)) { Store.set(key, '1'); ring(t); }
    });
    lastCheck = now;
  }
  function ring(t) {
    Sound.alarm(true); Kodo.react('alert');
    const left = S.st ? S.st.quests.filter(q => !q.done).length : 0;
    notify('Waktunya latihan', left ? `Masih ada ${left} quest hari ini.` : 'Saatnya rutinitas latihanmu.');
    modal(`<div class="lvlup">${mascot('alert', 110)}<h2>Alarm ${esc(t)}</h2><p>${left ? `Masih ada ${left} quest yang menunggu.` : 'Waktunya bergerak.'}</p>
      <div class="row center"><button class="btn ghost" data-act="al-snooze">Tunda 5 menit</button><button class="btn" data-act="al-stop">Matikan</button></div></div>`);
  }

  // ---------- actions ----------
  const readEditor = () => {
    S.edit.name = $('#re-name')?.value ?? S.edit.name;
    S.edit.items = S.edit.items.map((it, i) => ({ exId: $(`#re-${i}-ex`).value, sets: +$(`#re-${i}-sets`).value || 1, reps: +$(`#re-${i}-reps`).value || 1, rest: +$(`#re-${i}-rest`).value || 0 }));
  };
  const saveAlarms = alarms => run(async () => { S.user = await API.call('profile', { token: S.token, alarms }); render(); });

  const ACT = {
    close: closeModal,
    kodo: el => {
      const line = Kodo.poke(el.querySelector('svg')), b = el.dataset.say && document.getElementById(el.dataset.say);
      if (b) { b.textContent = line; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    },
    buddy: el => {
      const bub = $('#buddy .buddy-bubble'), svg = el.querySelector('svg');
      if (!bub || bub.hidden) { Kodo.poke(svg); Buddy.context(); } else Buddy.say(Kodo.poke(svg));
    },
    'buddy-close': () => Buddy.hide(),
    'buddy-tip': () => Buddy.say(Core.catOf(S.user.category).tip),
    nav: el => {
      const h = el.dataset.href;
      if (!nav().some(x => x[0] === h)) { S.mode = 'user'; Store.set('gb_mode', S.mode); }
      Buddy.hide(); closeModal();
      if (location.hash === '#' + h) go(); else location.hash = h;
    },
    install: async () => {
      const ev = S.installEvt;
      if (!ev) return modal(installHelp());
      ev.prompt();
      const c = await ev.userChoice.catch(() => ({}));
      S.installEvt = null;
      if (c.outcome === 'accepted') toast('GymBuilder sedang dipasang.', 'gold');
      render();
    },
    'install-hide': () => { Store.set('gb_noinstall', '1'); render(); },
    'pwa-check': pwaCheck,
    tab: el => { S.authTab = el.dataset.tab; render(); },
    mode: () => { S.mode = S.mode === 'admin' ? 'user' : 'admin'; Store.set('gb_mode', S.mode); home(); },
    'snd-toggle': () => { Sound.on = !Sound.on; Sound.tap(); render(); },
    snd: el => { Sound.on = el.checked; Sound.tap(); },
    qtimer: el => { const q = S.st.quests.find(x => x.id === el.dataset.id); if (q) openTimer(q); },
    't-pause': () => { S.timer.paused = !S.timer.paused; drawTimer(); },
    't-close': () => { stopTimer(); closeModal(); },
    qdone: el => run(async () => {
      const rect = el.getBoundingClientRect?.(), card = document.querySelector(`[data-q="${el.dataset.id}"]`);
      card?.classList.add('completing');
      const r = await API.call('quest', { token: S.token, today: today(), questId: el.dataset.id }).catch(e => { card?.classList.remove('completing'); throw e; });
      floatXP(rect, `+${r.gained} XP`);
      stopTimer(); closeModal();
      applyGain(r, 'Quest selesai.');
      if (r.allDone) { toast('Semua quest harian tuntas. Bonus diberikan.', 'gold'); notify('Quest harian tuntas', `Streak ${S.user.streak} hari.`); }
      render();
    }),
    'r-new': () => { S.edit = { name: '', items: [{ exId: S.st.exercises[0]?.id, sets: 3, reps: 10, rest: 60 }] }; render(); },
    'r-fromquest': () => { S.edit = { name: 'Quest ' + fmtDay(today()), items: S.st.quests.map(q => ({ exId: q.exId, sets: 1, reps: q.target, rest: 45 })) }; render(); },
    'r-edit': el => { const r = S.st.routines.find(x => x.id === el.dataset.id); S.edit = JSON.parse(JSON.stringify(r)); render(); },
    'r-del': el => run(async () => {
      if (!(await ask('Hapus rutinitas ini? Tindakan ini tidak bisa dibatalkan.', 'Hapus', true))) return;
      await API.call('routineDelete', { token: S.token, id: el.dataset.id }); await refresh(); render();
    }),
    'r-play': el => { const r = S.st.routines.find(x => x.id === el.dataset.id); if (r) startPlay(r); },
    're-add': () => { readEditor(); S.edit.items.push({ exId: S.st.exercises[0]?.id, sets: 3, reps: 10, rest: 60 }); render(); },
    're-rm': el => { readEditor(); S.edit.items.splice(+el.dataset.i, 1); render(); },
    're-cancel': () => { S.edit = null; render(); },
    'p-set': playSetDone,
    'p-skip': () => { const p = S.play; clearInterval(p.iv); p.phase = 'work'; p.i += 1; drawPlay(); },
    'p-end': async () => { S.play.asking = true; const ok = await ask('Akhiri latihan sekarang? Set yang sudah selesai tetap dihitung.', 'Akhiri'); if (!S.play) return; S.play.asking = false; if (ok) finishPlay(); else drawPlay(); },
    'ch-join': el => run(async () => { S.st = await API.call('challengeJoin', { token: S.token, today: today(), id: el.dataset.id }); Sound.done(); toast('Kamu ikut tantangan ini.'); render(); }),
    'al-rm': el => saveAlarms(S.user.alarms.filter(t => t !== el.dataset.t)),
    'al-test': () => ring('uji'),
    'al-stop': () => { Sound.alarm(false); closeModal(); },
    'al-snooze': () => { Sound.alarm(false); closeModal(); toast('Alarm ditunda 5 menit.'); setTimeout(() => ring('tunda'), 5 * 60000); },
    notif: async () => {
      if (!('Notification' in window)) return toast('Browser ini tidak mendukung notifikasi.', 'bad');
      const p = await Notification.requestPermission().catch(() => 'denied');
      if (p === 'granted') { toast('Notifikasi aktif.'); notify('Notifikasi aktif', 'Kodo akan mengingatkan jadwal latihanmu.'); } else toast('Izin notifikasi tidak diberikan.', 'bad');
      render();
    },
    'demo-reset': async () => { if (await ask('Hapus semua data demo di browser ini?', 'Reset', true)) { API.resetDemo(); Store.del('gb_token'); location.reload(); } },
    logout: async () => { await run(() => API.call('logout', { token: S.token })); localLogout(); },
    'u-role': el => run(async () => {
      const toAdmin = el.dataset.role === 'admin';
      if (!(await ask(toAdmin ? 'Jadikan pengguna ini admin? Ia bisa mengelola semua pengguna dan tantangan.' : 'Cabut akses admin pengguna ini?', toAdmin ? 'Jadikan admin' : 'Cabut akses'))) return;
      S.users = await API.call('adminUserSet', { token: S.token, id: el.dataset.id, role: el.dataset.role }); render();
    }),
    'u-ban': el => run(async () => {
      const ban = el.dataset.ban === '1';
      if (ban && !(await ask('Nonaktifkan akun ini? Pengguna langsung keluar dan tidak bisa masuk.', 'Nonaktifkan', true))) return;
      S.users = await API.call('adminUserSet', { token: S.token, id: el.dataset.id, banned: ban }); render();
    }),
    'ex-edit': el => { S.exEdit = S.exList.find(x => x.id === el.dataset.id); render(); },
    'ex-new': () => { S.exEdit = null; render(); },
    'ch-edit': el => { S.chEdit = S.chList.find(x => x.id === el.dataset.id); render(); },
    'ch-new': () => { S.chEdit = null; render(); },
    'ch-del': el => run(async () => {
      if (!(await ask('Hapus tantangan ini beserta progres semua peserta?', 'Hapus', true))) return;
      S.chList = await API.call('adminChDelete', { token: S.token, id: el.dataset.id }); S.chEdit = null; await refresh(); render();
    })
  };

  const FORMS = {
    login: f => run(async () => {
      const email = f.elements.email.value.trim();
      const r = await API.call('login', { email, pass: await API.hashPass(email, f.elements.pass.value) });
      await signedIn(r);
    }),
    register: f => run(async () => {
      if (f.elements.pass.value.length < 6) throw new Error('Password minimal 6 karakter.');
      const email = f.elements.email.value.trim();
      const r = await API.call('register', { name: f.elements.name.value, email, pass: await API.hashPass(email, f.elements.pass.value), category: f.elements.category.value, fitness: f.elements.fitness.value, goal: f.elements.goal.value });
      await signedIn(r);
      toast(r.user.role === 'admin' ? 'Akun admin pertama dibuat.' : 'Akun dibuat. Selamat datang.', 'gold');
    }),
    routine: () => run(async () => {
      readEditor();
      await API.call('routineSave', { token: S.token, id: S.edit.id, name: S.edit.name, items: S.edit.items });
      S.edit = null; await refresh(); Sound.done(); toast('Rutinitas tersimpan.'); render();
    }),
    'ch-add': f => run(async () => {
      const id = f.dataset.id;
      const r = await API.call('challengeAdd', { token: S.token, today: today(), id, amount: +$(`#ch-${CSS.escape(id)}`).value });
      applyGain(r, 'Tantangan selesai.');
      if (!r.done) { Sound.tap(); toast('Progres dicatat.'); }
      render();
    }),
    profile: () => run(async () => {
      S.user = await API.call('profile', { token: S.token, name: $('#p-name').value, category: $('#p-cat').value, fitness: $('#p-fit').value, goal: $('#p-goal').value });
      await refresh(); Sound.done(); toast('Profil tersimpan.'); render();
    }),
    alarm: () => { const t = $('#al-time').value; if (t) saveAlarms([...S.user.alarms, t]).then(() => toast(`Alarm ${t} ditambahkan.`)); },
    ex: () => run(async () => {
      const e = S.exEdit || {};
      S.exList = await API.call('adminExSave', { token: S.token, id: e.id, name: $('#ex-name').value, type: $('#ex-type').value, unit: $('#ex-unit').value, base: +$('#ex-base').value, active: $('#ex-active').checked });
      S.exEdit = null; await refresh(); toast('Latihan tersimpan.'); render();
    }),
    ch: () => run(async () => {
      const c = S.chEdit || {};
      S.chList = await API.call('adminChSave', { token: S.token, id: c.id, title: $('#c-title').value, desc: $('#c-desc').value, exId: $('#c-ex').value, target: +$('#c-target').value, xp: +$('#c-xp').value, startDate: $('#c-start').value, endDate: $('#c-end').value, active: $('#c-active').checked });
      S.chEdit = null; await refresh(); toast('Tantangan tersimpan.'); render();
    }),
    news: () => run(async () => {
      await API.call('adminAnnounce', { token: S.token, text: $('#n-text').value }); await refresh(); toast('Pengumuman tersimpan.'); render();
    })
  };

  function home() { const h = '#' + nav()[0][0]; if (location.hash === h) go(); else location.hash = h; }

  async function signedIn(r) {
    S.token = r.token; Store.set('gb_token', r.token); S.user = r.user;
    S.mode = r.user.role === 'admin' ? 'admin' : 'user'; Store.set('gb_mode', S.mode);
    await refresh();
    Sound.level();
    home();
  }

  // ---------- events ----------
  document.addEventListener('click', e => {
    Sound.unlock();
    const el = e.target.closest('[data-act]');
    if (!el || !ACT[el.dataset.act]) return;
    if (el.tagName !== 'INPUT') e.preventDefault();
    if (!['snd', 'snd-toggle', 'kodo', 'buddy'].includes(el.dataset.act)) Sound.tap();
    ACT[el.dataset.act](el, e);
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    const btn = f.querySelector('button:not([type=button])');
    if (btn) { btn.disabled = true; setTimeout(() => { btn.disabled = false; }, 1200); }
    FORMS[f.dataset.form]?.(f);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'u-search') {
      S.q = e.target.value; const pos = e.target.selectionStart; render();
      const s = $('#u-search'); s.focus(); s.setSelectionRange(pos, pos);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#modal').classList.contains('open') && !S.play) { stopTimer(); Sound.alarm(false); closeModal(); }
  });
  window.addEventListener('hashchange', () => { S.edit = null; go(); });

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); S.installEvt = e;
    if (S.user && ['home', 'profile'].includes(route()) && !document.activeElement?.matches('input, textarea, select')) render(); // jangan hapus isian yang sedang diketik
  });
  window.addEventListener('appinstalled', () => { S.installEvt = null; toast('GymBuilder terpasang di perangkat ini.', 'gold'); render(); });

  // ---------- boot ----------
  (async () => {
    if (S.token) {
      try { await refresh(); } catch (e) { Store.del('gb_token'); S.token = null; toast(e.message, 'bad'); }
    }
    await go();
    setInterval(alarmCheck, 15000);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => { /* tidak tersedia di pratinjau */ });
  })();
}
