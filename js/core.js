/*
 * GymBuilder core: semua aturan game (quest, XP, level, rank, tantangan, admin).
 * File ini dipakai DUA tempat tanpa diubah:
 *   1) browser, untuk mode demo (data di localStorage)
 *   2) Google Apps Script, sebagai Core.gs (data di Google Spreadsheet)
 * Jadi jangan pakai API browser atau API Apps Script di sini. Akses data lewat `db`:
 *   db.all(table) db.insert(table,row) db.update(table,id,patch) db.remove(table,id)
 *   db.hash(text) db.uuid() db.now()
 */
var Core = (function () {
  'use strict';

  var CATEGORIES = [
    { id: 'pelajar', name: 'Pelajar / mahasiswa', minutes: 20, alarm: '16:00', scale: 1, focus: { str: 1, agi: 2, end: 2, vit: 1 },
      desc: 'Sesi singkat di sela jadwal belajar. Fokus energi dan konsentrasi.', tip: 'Jadwal kuliah padat? Pecah quest jadi dua sesi 10 menit.' },
    { id: 'kantoran', name: 'Pekerja kantoran', minutes: 30, alarm: '18:30', scale: 0.9, focus: { str: 2, agi: 1, end: 1, vit: 2 },
      desc: 'Banyak duduk. Fokus postur, punggung, pinggul, dan kardio ringan.', tip: 'Berdiri dan regangkan pinggul setiap 60 menit kerja.' },
    { id: 'lapangan', name: 'Pekerja lapangan / fisik', minutes: 20, alarm: '19:30', scale: 0.8, focus: { str: 1, agi: 1, end: 1, vit: 3 },
      desc: 'Tubuh sudah lelah dari kerja. Fokus pemulihan, mobilitas, dan otot inti.', tip: 'Setelah hari kerja berat, utamakan quest vitalitas dan peregangan.' },
    { id: 'shift', name: 'Pekerja shift', minutes: 25, alarm: '10:00', scale: 0.9, focus: { str: 2, agi: 1, end: 2, vit: 2 },
      desc: 'Jam tidur berubah-ubah. Latihan fleksibel dengan intensitas sedang.', tip: 'Latihan setelah bangun tidur, bukan menjelang tidur.' },
    { id: 'wfh', name: 'Freelancer / WFH', minutes: 30, alarm: '07:00', scale: 1, focus: { str: 2, agi: 2, end: 2, vit: 1 },
      desc: 'Waktu fleksibel tapi gampang lupa bergerak. Fokus rutinitas harian.', tip: 'Kunci jam latihan di kalender seperti jadwal meeting.' },
    { id: 'rumahtangga', name: 'Ibu / bapak rumah tangga', minutes: 20, alarm: '09:00', scale: 0.9, focus: { str: 2, agi: 1, end: 2, vit: 2 },
      desc: 'Latihan di rumah tanpa alat, bisa dicicil sepanjang hari.', tip: 'Selesaikan satu quest setiap ada jeda 5 menit.' },
    { id: 'atlet', name: 'Atlet / sangat aktif', minutes: 45, alarm: '06:00', scale: 1.4, focus: { str: 3, agi: 2, end: 3, vit: 1 },
      desc: 'Sudah rutin berlatih. Volume dan intensitas lebih tinggi.', tip: 'Sisakan satu hari pemulihan setiap minggu.' },
    { id: 'lansia', name: 'Usia 50+', minutes: 20, alarm: '07:30', scale: 0.6, focus: { str: 1, agi: 1, end: 1, vit: 3 },
      desc: 'Fokus keseimbangan, kekuatan fungsional, dan kesehatan sendi.', tip: 'Gerak pelan dan terkontrol. Berhenti bila terasa nyeri.' }
  ];
  var FITNESS = { pemula: { name: 'Pemula', mult: 1 }, menengah: { name: 'Menengah', mult: 1.6 }, lanjut: { name: 'Lanjut', mult: 2.3 } };
  var GOALS = { lemak: 'Bakar lemak', otot: 'Bangun otot', bugar: 'Tetap bugar', stamina: 'Tambah stamina' };
  var STATS = { str: 'Kekuatan', agi: 'Kelincahan', end: 'Daya tahan', vit: 'Vitalitas' };
  var RANKS = [{ r: 'E', min: 1 }, { r: 'D', min: 5 }, { r: 'C', min: 10 }, { r: 'B', min: 18 }, { r: 'A', min: 28 }, { r: 'S', min: 40 }];
  var UNITS = ['reps', 'detik', 'menit'];
  var SESSION_DAYS = 30;
  var WORKOUT_XP_PER_DAY = 3; // shortcut: batas XP latihan per hari sebagai anti-curang sederhana

  var SCHEMA = {
    Users: ['id', 'email', 'name', 'passHash', 'salt', 'role', 'category', 'fitness', 'goal', 'xp', 'streak', 'lastFull', 'progress', 'stats', 'alarms', 'banned', 'createdAt'],
    Sessions: ['id', 'userId', 'createdAt'],
    Exercises: ['id', 'name', 'type', 'unit', 'base', 'active'],
    Routines: ['id', 'userId', 'name', 'items', 'updatedAt'],
    Logs: ['id', 'userId', 'date', 'kind', 'ref', 'xp', 'note', 'createdAt'],
    Challenges: ['id', 'title', 'desc', 'exId', 'target', 'xp', 'startDate', 'endDate', 'active', 'createdBy'],
    Members: ['id', 'challengeId', 'userId', 'progress', 'done', 'joinedAt'],
    Config: ['id', 'value']
  };

  var SEED_EX = [
    ['pushup', 'Push-up', 'str', 'reps', 10], ['squat', 'Squat', 'str', 'reps', 15], ['lunge', 'Lunge', 'str', 'reps', 10],
    ['jj', 'Jumping jack', 'agi', 'reps', 30], ['highknee', 'High knees', 'agi', 'detik', 30], ['mountain', 'Mountain climber', 'agi', 'detik', 30],
    ['plank', 'Plank', 'end', 'detik', 30], ['wallsit', 'Wall sit', 'end', 'detik', 30], ['walk', 'Jalan cepat', 'end', 'menit', 15],
    ['bridge', 'Glute bridge', 'vit', 'reps', 15], ['stretch', 'Peregangan', 'vit', 'menit', 5], ['superman', 'Superman hold', 'vit', 'detik', 20]
  ];

  // ---------- helpers ----------
  function fail(m) { throw new Error(m); }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); }
  function int(v, lo, hi) { var n = Math.round(num(v, lo)); return Math.max(lo, Math.min(hi, n)); }
  function yes(v) { return v === true || v === 'true' || v === 1 || v === '1'; }
  function str(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 120); }
  function obj(v, d) {
    if (v && typeof v === 'object') return v;
    if (typeof v === 'string' && v) { try { return JSON.parse(v); } catch (e) { /* jatuh ke default */ } }
    return d;
  }
  function find(db, t, f) { var a = db.all(t); for (var i = 0; i < a.length; i++) if (f(a[i])) return a[i]; return null; }
  function catOf(id) { for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].id === id) return CATEGORIES[i]; return CATEGORIES[0]; }
  function isDate(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || ''); }
  function addDays(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function checkDate(d, db) {
    if (!isDate(d)) fail('Tanggal tidak valid.');
    // tanggal dikirim dari perangkat (zona waktu pengguna); tolak bila beda jauh dari jam server
    if (Math.abs(Date.parse(d + 'T12:00:00Z') - db.now()) > 40 * 36e5) fail('Tanggal perangkat tidak sesuai. Periksa jam HP kamu.');
    return d;
  }

  function levelOf(xp) { return Math.floor(Math.sqrt(Math.max(0, num(xp)) / 40)) + 1; }
  function xpFor(level) { return 40 * (level - 1) * (level - 1); }
  function rankOf(level) { var r = 'E'; RANKS.forEach(function (x) { if (level >= x.min) r = x.r; }); return r; }

  function seedOf(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function publicUser(u) {
    var level = levelOf(u.xp);
    return {
      id: u.id, email: u.email, name: u.name, role: u.role, category: u.category, fitness: u.fitness, goal: u.goal,
      xp: num(u.xp), level: level, rank: rankOf(level), cur: xpFor(level), next: xpFor(level + 1),
      streak: num(u.streak), lastFull: u.lastFull || '', stats: obj(u.stats, { str: 0, agi: 0, end: 0, vit: 0 }),
      alarms: obj(u.alarms, []), banned: yes(u.banned), createdAt: u.createdAt
    };
  }

  function quests(user, date, db) {
    var cat = catOf(user.category), fit = (FITNESS[user.fitness] || FITNESS.pemula).mult;
    var ex = db.all('Exercises').filter(function (e) { return yes(e.active); });
    var r = rng(seedOf(user.id + '|' + date));
    return ['str', 'agi', 'end', 'vit'].map(function (type) {
      var pool = ex.filter(function (e) { return e.type === type; });
      if (!pool.length) return null;
      var e = pool[Math.floor(r() * pool.length)], f = num(cat.focus[type], 1);
      return {
        id: type + '-' + e.id, exId: e.id, name: e.name, type: type, unit: e.unit,
        target: Math.max(1, Math.round(num(e.base, 10) * fit * cat.scale * (0.8 + 0.1 * f))), xp: 10 + 5 * f
      };
    }).filter(Boolean);
  }

  function grant(db, u, xp, kind, ref, note, date, patch) {
    var before = levelOf(u.xp), total = num(u.xp) + xp;
    patch = patch || {};
    patch.xp = total;
    db.update('Users', u.id, patch);
    db.insert('Logs', { id: db.uuid(), userId: u.id, date: date, kind: kind, ref: ref, xp: xp, note: note, createdAt: db.now() });
    for (var k in patch) u[k] = patch[k];
    return { gained: xp, levelUp: levelOf(total) > before, level: levelOf(total) };
  }

  function session(db, u) {
    var token = db.uuid() + db.uuid();
    db.insert('Sessions', { id: token, userId: u.id, createdAt: db.now() });
    return { token: token, user: publicUser(u) };
  }

  function auth(p, db) {
    var s = p.token && find(db, 'Sessions', function (x) { return x.id === p.token; });
    if (!s || db.now() - num(s.createdAt) > SESSION_DAYS * 864e5) fail('Sesi berakhir. Silakan masuk lagi.');
    var u = find(db, 'Users', function (x) { return x.id === s.userId; });
    if (!u) fail('Akun tidak ditemukan.');
    if (yes(u.banned)) fail('Akun ini dinonaktifkan admin.');
    return u;
  }

  function cleanEmail(e) {
    e = str(e, 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) fail('Email tidak valid.');
    return e;
  }
  function cleanPass(p) {
    // klien mengirim SHA-256 (hex) dari password, bukan password asli
    p = str(p, 128);
    if (!/^[a-f0-9]{64}$/.test(p)) fail('Password tidak valid.');
    return p;
  }

  // ---------- aksi ----------
  function register(p, db) {
    var email = cleanEmail(p.email), name = str(p.name, 40), pass = cleanPass(p.pass);
    if (name.length < 2) fail('Nama minimal 2 huruf.');
    if (find(db, 'Users', function (u) { return u.email === email; })) fail('Email sudah terdaftar.');
    var hasAdmin = !!find(db, 'Users', function (u) { return u.role === 'admin'; });
    var cat = catOf(p.category), salt = db.uuid();
    var u = {
      id: db.uuid(), email: email, name: name, passHash: db.hash(salt + pass), salt: salt,
      role: hasAdmin ? 'user' : 'admin', // akun pertama otomatis jadi admin
      category: cat.id, fitness: FITNESS[p.fitness] ? p.fitness : 'pemula', goal: GOALS[p.goal] ? p.goal : 'bugar',
      xp: 0, streak: 0, lastFull: '', progress: {}, stats: { str: 0, agi: 0, end: 0, vit: 0 }, alarms: [cat.alarm], banned: false, createdAt: db.now()
    };
    db.insert('Users', u);
    return session(db, u);
  }

  function login(p, db) {
    var email = cleanEmail(p.email), pass = cleanPass(p.pass);
    var u = find(db, 'Users', function (x) { return x.email === email; });
    if (!u || db.hash(u.salt + pass) !== u.passHash) fail('Email atau password salah.');
    if (yes(u.banned)) fail('Akun ini dinonaktifkan admin.');
    return session(db, u);
  }

  function logout(p, db) { if (p.token) db.remove('Sessions', p.token); return true; }

  function state(p, db, u) {
    var date = checkDate(p.today, db), missed = false;
    if (u.lastFull && u.lastFull < addDays(date, -1) && num(u.streak) > 0) {
      db.update('Users', u.id, { streak: 0 }); u.streak = 0; missed = true; // penalti: streak hangus
    }
    var prog = obj(u.progress, {}), done = prog.date === date ? (prog.done || []) : [];
    var cfg = find(db, 'Config', function (c) { return c.id === 'announcement'; });
    var mine = db.all('Members').filter(function (m) { return m.userId === u.id; });
    return {
      user: publicUser(u), missed: missed, announcement: cfg ? str(cfg.value, 500) : '',
      quests: quests(u, date, db).map(function (q) { q.done = done.indexOf(q.id) >= 0; return q; }),
      routines: db.all('Routines').filter(function (r) { return r.userId === u.id; }).map(function (r) { r.items = obj(r.items, []); return r; }),
      exercises: db.all('Exercises').filter(function (e) { return yes(e.active); }),
      challenges: db.all('Challenges').filter(function (c) { return yes(c.active) && c.endDate >= date; }).map(function (c) {
        var m = null; mine.forEach(function (x) { if (x.challengeId === c.id) m = x; });
        return { id: c.id, title: c.title, desc: c.desc, exId: c.exId, target: num(c.target), xp: num(c.xp), startDate: c.startDate, endDate: c.endDate,
          joined: !!m, progress: m ? num(m.progress) : 0, done: m ? yes(m.done) : false };
      })
    };
  }

  function quest(p, db, u) {
    var date = checkDate(p.today, db), qs = quests(u, date, db), q = null;
    qs.forEach(function (x) { if (x.id === p.questId) q = x; });
    if (!q) fail('Quest tidak ditemukan.');
    var prog = obj(u.progress, {});
    if (prog.date !== date) prog = { date: date, done: [] };
    if (prog.done.indexOf(q.id) >= 0) fail('Quest ini sudah selesai.');
    prog.done.push(q.id);
    var stats = obj(u.stats, { str: 0, agi: 0, end: 0, vit: 0 });
    stats[q.type] = num(stats[q.type]) + 1;
    var xp = q.xp, patch = { progress: prog, stats: stats }, allDone = prog.done.length >= qs.length;
    if (allDone) {
      var streak = u.lastFull === addDays(date, -1) ? num(u.streak) + 1 : 1;
      patch.streak = streak; patch.lastFull = date;
      xp += 30 + Math.min(streak, 10) * 2; // bonus harian + bonus streak
    }
    var g = grant(db, u, xp, 'quest', q.id, q.name + ' ' + q.target + ' ' + q.unit, date, patch);
    g.allDone = allDone;
    g.state = state(p, db, u);
    return g;
  }

  function profile(p, db, u) {
    var patch = {};
    if (p.name != null) { var n = str(p.name, 40); if (n.length < 2) fail('Nama minimal 2 huruf.'); patch.name = n; }
    if (p.category != null) patch.category = catOf(p.category).id;
    if (p.fitness != null && FITNESS[p.fitness]) patch.fitness = p.fitness;
    if (p.goal != null && GOALS[p.goal]) patch.goal = p.goal;
    if (p.alarms != null) {
      var a = (Array.isArray(p.alarms) ? p.alarms : []).filter(function (t) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(t); });
      patch.alarms = a.filter(function (t, i) { return a.indexOf(t) === i; }).sort().slice(0, 6);
    }
    db.update('Users', u.id, patch);
    for (var k in patch) u[k] = patch[k];
    return publicUser(u);
  }

  function routineSave(p, db, u) {
    var name = str(p.name, 40); if (!name) fail('Beri nama rutinitas.');
    var ex = db.all('Exercises').map(function (e) { return e.id; });
    var items = (Array.isArray(p.items) ? p.items : []).slice(0, 20).filter(function (i) { return i && ex.indexOf(i.exId) >= 0; }).map(function (i) {
      return { exId: i.exId, sets: int(i.sets, 1, 10), reps: int(i.reps, 1, 500), rest: int(i.rest, 0, 600) };
    });
    if (!items.length) fail('Tambahkan minimal satu latihan.');
    var old = p.id && find(db, 'Routines', function (r) { return r.id === p.id && r.userId === u.id; });
    if (p.id && !old) fail('Rutinitas tidak ditemukan.');
    if (old) db.update('Routines', old.id, { name: name, items: items, updatedAt: db.now() });
    else db.insert('Routines', { id: db.uuid(), userId: u.id, name: name, items: items, updatedAt: db.now() });
    return true;
  }

  function routineDelete(p, db, u) {
    var r = find(db, 'Routines', function (x) { return x.id === p.id && x.userId === u.id; });
    if (!r) fail('Rutinitas tidak ditemukan.');
    db.remove('Routines', r.id);
    return true;
  }

  function workout(p, db, u) {
    var date = checkDate(p.today, db);
    var r = find(db, 'Routines', function (x) { return x.id === p.routineId && x.userId === u.id; });
    if (!r) fail('Rutinitas tidak ditemukan.');
    var sets = int(p.sets, 0, 200), secs = int(p.seconds, 0, 6 * 3600);
    if (!sets) fail('Belum ada set yang selesai.');
    var today = db.all('Logs').filter(function (l) { return l.userId === u.id && l.date === date && l.kind === 'workout' && num(l.xp) > 0; }).length;
    var xp = today >= WORKOUT_XP_PER_DAY ? 0 : Math.min(sets * 4, 80);
    var stats = obj(u.stats, { str: 0, agi: 0, end: 0, vit: 0 }), ex = db.all('Exercises'), seen = {};
    obj(r.items, []).forEach(function (i) { ex.forEach(function (e) { if (e.id === i.exId && !seen[e.type]) { seen[e.type] = 1; stats[e.type] = num(stats[e.type]) + 1; } }); });
    var g = grant(db, u, xp, 'workout', r.id, r.name + ' · ' + sets + ' set · ' + Math.round(secs / 60) + ' menit', date, { stats: stats });
    g.capped = xp === 0;
    g.state = state(p, db, u);
    return g;
  }

  function challengeJoin(p, db, u) {
    var date = checkDate(p.today, db);
    var c = find(db, 'Challenges', function (x) { return x.id === p.id && yes(x.active); });
    if (!c || c.endDate < date) fail('Tantangan tidak tersedia.');
    if (c.startDate > date) fail('Tantangan belum dimulai.');
    if (find(db, 'Members', function (m) { return m.challengeId === c.id && m.userId === u.id; })) fail('Kamu sudah ikut tantangan ini.');
    db.insert('Members', { id: db.uuid(), challengeId: c.id, userId: u.id, progress: 0, done: false, joinedAt: db.now() });
    return state(p, db, u);
  }

  function challengeAdd(p, db, u) {
    var date = checkDate(p.today, db);
    var c = find(db, 'Challenges', function (x) { return x.id === p.id && yes(x.active); });
    if (!c || c.endDate < date) fail('Tantangan tidak tersedia.');
    var m = find(db, 'Members', function (x) { return x.challengeId === c.id && x.userId === u.id; });
    if (!m) fail('Ikuti tantangan dulu.');
    if (yes(m.done)) fail('Tantangan ini sudah selesai.');
    var amount = int(p.amount, 1, 1000), progress = Math.min(num(c.target), num(m.progress) + amount), done = progress >= num(c.target);
    db.update('Members', m.id, { progress: progress, done: done });
    var g = done ? grant(db, u, num(c.xp), 'challenge', c.id, 'Tantangan selesai: ' + c.title, date) : { gained: 0, levelUp: false };
    g.done = done;
    g.state = state(p, db, u);
    return g;
  }

  function board(p, db, u) {
    return db.all('Users').filter(function (x) { return !yes(x.banned); })
      .sort(function (a, b) { return num(b.xp) - num(a.xp); }).slice(0, 50)
      .map(function (x) { var pu = publicUser(x); return { name: pu.name, level: pu.level, rank: pu.rank, xp: pu.xp, streak: pu.streak, category: pu.category, me: x.id === u.id }; });
  }

  function history(p, db, u) {
    return db.all('Logs').filter(function (l) { return l.userId === u.id; })
      .sort(function (a, b) { return num(b.createdAt) - num(a.createdAt); }).slice(0, 30);
  }

  // ---------- admin ----------
  function adminStats(p, db) {
    var date = checkDate(p.today, db), users = db.all('Users'), logs = db.all('Logs'), names = {};
    users.forEach(function (u) { names[u.id] = u.name; });
    var todayLogs = logs.filter(function (l) { return l.date === date; }), active = {};
    todayLogs.forEach(function (l) { active[l.userId] = 1; });
    var byCat = {}, byRank = {};
    CATEGORIES.forEach(function (c) { byCat[c.id] = 0; });
    RANKS.forEach(function (r) { byRank[r.r] = 0; });
    users.forEach(function (u) { byCat[catOf(u.category).id]++; byRank[rankOf(levelOf(u.xp))]++; });
    return {
      users: users.length, active: Object.keys(active).length, logsToday: todayLogs.length,
      xpTotal: users.reduce(function (s, u) { return s + num(u.xp); }, 0), byCat: byCat, byRank: byRank,
      recent: logs.sort(function (a, b) { return num(b.createdAt) - num(a.createdAt); }).slice(0, 12)
        .map(function (l) { return { name: names[l.userId] || '?', kind: l.kind, note: l.note, xp: num(l.xp), createdAt: l.createdAt }; })
    };
  }

  function adminUsers(p, db) { return db.all('Users').map(publicUser).sort(function (a, b) { return b.xp - a.xp; }); }

  function adminUserSet(p, db, me) {
    var u = find(db, 'Users', function (x) { return x.id === p.id; });
    if (!u) fail('Pengguna tidak ditemukan.');
    if (u.id === me.id) fail('Kamu tidak bisa mengubah akunmu sendiri di sini.');
    var patch = {};
    if (p.role === 'admin' || p.role === 'user') patch.role = p.role;
    if (p.banned != null) patch.banned = yes(p.banned);
    db.update('Users', u.id, patch);
    if (patch.banned) db.all('Sessions').forEach(function (s) { if (s.userId === u.id) db.remove('Sessions', s.id); });
    return adminUsers(p, db);
  }

  function adminExSave(p, db) {
    var name = str(p.name, 40); if (!name) fail('Nama latihan wajib diisi.');
    if (!STATS[p.type]) fail('Jenis stat tidak valid.');
    if (UNITS.indexOf(p.unit) < 0) fail('Satuan tidak valid.');
    var row = { name: name, type: p.type, unit: p.unit, base: int(p.base, 1, 1000), active: p.active == null ? true : yes(p.active) };
    var old = p.id && find(db, 'Exercises', function (e) { return e.id === p.id; });
    if (old) db.update('Exercises', old.id, row);
    else { row.id = db.uuid().slice(0, 8); db.insert('Exercises', row); }
    return db.all('Exercises');
  }

  function adminChSave(p, db, me) {
    var title = str(p.title, 60); if (!title) fail('Judul tantangan wajib diisi.');
    if (!find(db, 'Exercises', function (e) { return e.id === p.exId; })) fail('Pilih latihan yang valid.');
    if (!isDate(p.startDate) || !isDate(p.endDate) || p.endDate < p.startDate) fail('Periksa tanggal mulai dan selesai.');
    var row = { title: title, desc: str(p.desc, 200), exId: p.exId, target: int(p.target, 1, 100000), xp: int(p.xp, 0, 2000),
      startDate: p.startDate, endDate: p.endDate, active: p.active == null ? true : yes(p.active) };
    var old = p.id && find(db, 'Challenges', function (c) { return c.id === p.id; });
    if (old) db.update('Challenges', old.id, row);
    else { row.id = db.uuid(); row.createdBy = me.id; db.insert('Challenges', row); }
    return adminChList(p, db);
  }

  function adminChList(p, db) {
    var members = db.all('Members');
    return db.all('Challenges').map(function (c) {
      var m = members.filter(function (x) { return x.challengeId === c.id; });
      c.joined = m.length; c.finished = m.filter(function (x) { return yes(x.done); }).length; c.active = yes(c.active);
      return c;
    });
  }

  function adminChDelete(p, db) {
    if (!find(db, 'Challenges', function (c) { return c.id === p.id; })) fail('Tantangan tidak ditemukan.');
    db.all('Members').forEach(function (m) { if (m.challengeId === p.id) db.remove('Members', m.id); });
    db.remove('Challenges', p.id);
    return adminChList(p, db);
  }

  function adminAnnounce(p, db) {
    var text = str(p.text, 500);
    if (find(db, 'Config', function (c) { return c.id === 'announcement'; })) db.update('Config', 'announcement', { value: text });
    else db.insert('Config', { id: 'announcement', value: text });
    return text;
  }

  var ACTIONS = {
    register: [register, 'none'], login: [login, 'none'], logout: [logout, 'none'],
    state: [state, 'user'], quest: [quest, 'user'], profile: [profile, 'user'],
    routineSave: [routineSave, 'user'], routineDelete: [routineDelete, 'user'], workout: [workout, 'user'],
    challengeJoin: [challengeJoin, 'user'], challengeAdd: [challengeAdd, 'user'], board: [board, 'user'], history: [history, 'user'],
    adminStats: [adminStats, 'admin'], adminUsers: [adminUsers, 'admin'], adminUserSet: [adminUserSet, 'admin'],
    adminExList: [function (p, db) { return db.all('Exercises'); }, 'admin'], adminExSave: [adminExSave, 'admin'],
    adminChList: [adminChList, 'admin'], adminChSave: [adminChSave, 'admin'], adminChDelete: [adminChDelete, 'admin'],
    adminAnnounce: [adminAnnounce, 'admin']
  };

  function handle(action, p, db) {
    p = p || {};
    var a = Object.prototype.hasOwnProperty.call(ACTIONS, action) ? ACTIONS[action] : null;
    if (!a) fail('Aksi tidak dikenal.');
    var u = a[1] === 'none' ? null : auth(p, db);
    if (a[1] === 'admin' && u.role !== 'admin') fail('Menu ini khusus admin.');
    return a[0](p, db, u);
  }

  function seed(db) {
    if (!db.all('Exercises').length) SEED_EX.forEach(function (e) { db.insert('Exercises', { id: e[0], name: e[1], type: e[2], unit: e[3], base: e[4], active: true }); });
    if (!db.all('Challenges').length) {
      var start = new Date(db.now()).toISOString().slice(0, 10);
      db.insert('Challenges', { id: 'c-pushup', title: '1.000 push-up sebulan', desc: 'Cicil setiap hari sampai tembus 1.000.', exId: 'pushup', target: 1000, xp: 300, startDate: start, endDate: addDays(start, 30), active: true, createdBy: 'system' });
      db.insert('Challenges', { id: 'c-walk', title: 'Jalan 600 menit', desc: 'Total jalan cepat 600 menit dalam 30 hari.', exId: 'walk', target: 600, xp: 250, startDate: start, endDate: addDays(start, 30), active: true, createdBy: 'system' });
    }
    if (!find(db, 'Config', function (c) { return c.id === 'announcement'; })) db.insert('Config', { id: 'announcement', value: 'Selamat datang di GymBuilder. Selesaikan 4 quest harian untuk naik level.' });
  }

  return {
    handle: handle, seed: seed, SCHEMA: SCHEMA, CATEGORIES: CATEGORIES, FITNESS: FITNESS, GOALS: GOALS, STATS: STATS, RANKS: RANKS, UNITS: UNITS,
    levelOf: levelOf, xpFor: xpFor, rankOf: rankOf, catOf: catOf
  };
})();

if (typeof module !== 'undefined') module.exports = Core;
