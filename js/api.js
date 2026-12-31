// Penyimpanan lokal yang aman (beberapa browser memblokir localStorage).
window.Store = (() => {
  let ls;
  try { localStorage.setItem('__gb', '1'); localStorage.removeItem('__gb'); ls = localStorage; } catch (e) { ls = null; }
  const mem = {};
  return {
    persistent: !!ls,
    get: k => (ls ? ls.getItem(k) : (k in mem ? mem[k] : null)),
    set: (k, v) => { if (ls) ls.setItem(k, String(v)); else mem[k] = String(v); },
    del: k => { if (ls) ls.removeItem(k); else delete mem[k]; }
  };
})();

// Panggilan API: mode demo menjalankan Core di browser, mode sheet memanggil Apps Script.
window.API = (() => {
  const demo = !window.CONFIG.API_URL;
  const clone = o => JSON.parse(JSON.stringify(o));
  let data = null;
  const LocalDB = {
    load() {
      if (!data) { try { data = JSON.parse(Store.get('gb_db')); } catch (e) { data = null; } }
      return (data = data || {});
    },
    save() { Store.set('gb_db', JSON.stringify(data)); },
    all(t) { return (this.load()[t] || []).map(clone); },
    insert(t, o) { (this.load()[t] = this.load()[t] || []).push(clone(o)); this.save(); },
    update(t, id, p) { const r = (this.load()[t] || []).find(x => x.id === id); if (r) { Object.assign(r, clone(p)); this.save(); } },
    remove(t, id) { const a = this.load()[t] || []; const i = a.findIndex(x => x.id === id); if (i >= 0) { a.splice(i, 1); this.save(); } },
    // shortcut: hash sederhana untuk mode demo saja (data tidak keluar dari browser); mode sheet memakai SHA-256 di server
    hash(s) { let a = 0x811c9dc5, b = 0x1000193; for (const c of s) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b ^ c.charCodeAt(0), 2246822507); } return (a >>> 0).toString(16) + (b >>> 0).toString(16); },
    uuid() { return (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, ''); },
    now() { return Date.now(); }
  };

  async function sha256(text) {
    if (crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    if (!demo) throw new Error('Browser ini tidak mendukung enkripsi. Buka lewat https.');
    const h = LocalDB.hash(text);
    return (h + h + h + h + h + h + h + h).slice(0, 64).padEnd(64, '0');
  }
  // password tidak pernah dikirim mentah: klien mengirim SHA-256(email + password)
  const hashPass = (email, pass) => sha256('gymbuilder:' + email.trim().toLowerCase() + ':' + pass);

  async function seedDemo() {
    if (!demo || LocalDB.all('Users').length) return;
    Core.seed(LocalDB);
    Core.handle('register', { name: 'Admin Demo', email: 'admin@demo.id', pass: await hashPass('admin@demo.id', 'admin123'), category: 'kantoran', fitness: 'menengah' }, LocalDB);
    Core.handle('register', { name: 'Pemain Demo', email: 'user@demo.id', pass: await hashPass('user@demo.id', 'user123'), category: 'pelajar', fitness: 'pemula' }, LocalDB);
    // contoh pemain lain untuk papan peringkat (tidak bisa login)
    [['Rina', 'wfh', 1650], ['Dimas', 'atlet', 4200], ['Sari', 'rumahtangga', 900], ['Yoga', 'lapangan', 2300], ['Pak Hadi', 'lansia', 520], ['Nadia', 'shift', 1250]]
      .forEach(([name, category, xp], i) => LocalDB.insert('Users', { id: 'sample' + i, email: `contoh${i}@demo.id`, name, passHash: '-', salt: '-', role: 'user', category, fitness: 'menengah', goal: 'bugar', xp, streak: (i * 3) % 9, lastFull: '', progress: {}, stats: { str: 8 + i, agi: 5 + i, end: 7, vit: 4 + i }, alarms: [], banned: false, createdAt: Date.now() }));
  }
  const ready = seedDemo();

  async function call(action, payload = {}) {
    if (demo) {
      await ready;
      await new Promise(r => setTimeout(r, 60)); // jeda kecil supaya terasa seperti jaringan
      return clone(Core.handle(action, payload, LocalDB));
    }
    let res;
    try {
      res = await fetch(window.CONFIG.API_URL, {
        method: 'POST', redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // text/plain menghindari preflight CORS di Apps Script
        body: JSON.stringify({ action, payload })
      });
    } catch (e) { throw new Error('Tidak bisa terhubung ke server. Periksa internet kamu.'); }
    const j = await res.json().catch(() => ({ ok: false, error: 'Balasan server tidak bisa dibaca.' }));
    if (!j.ok) throw new Error(j.error || 'Terjadi galat.');
    return j.data;
  }

  return {
    demo, call, hashPass,
    resetDemo() { Store.del('gb_db'); data = null; }
  };
})();
