// Jalankan: node test/core.test.js
const assert = require('assert');
const crypto = require('crypto');
const Core = require('../js/core.js');

const mem = {};
const db = {
  all: t => (mem[t] || []).map(r => JSON.parse(JSON.stringify(r))),
  insert: (t, o) => (mem[t] = mem[t] || []).push(JSON.parse(JSON.stringify(o))),
  update: (t, id, p) => Object.assign((mem[t] || []).find(r => r.id === id) || {}, JSON.parse(JSON.stringify(p))),
  remove: (t, id) => { mem[t] = (mem[t] || []).filter(r => r.id !== id); },
  hash: s => crypto.createHash('sha256').update(s).digest('hex'),
  uuid: () => crypto.randomUUID(),
  now: () => Date.parse('2026-12-30T05:00:00Z')
};
const pass = s => crypto.createHash('sha256').update(s).digest('hex');
const call = (a, p) => Core.handle(a, p, db);
const today = '2026-12-30';

Core.seed(db);
const admin = call('register', { name: 'Admin', email: 'a@x.id', pass: pass('a'), category: 'kantoran' });
assert.equal(admin.user.role, 'admin', 'akun pertama jadi admin');
const user = call('register', { name: 'Budi', email: 'b@x.id', pass: pass('b'), category: 'pelajar', fitness: 'menengah' });
assert.equal(user.user.role, 'user');
assert.throws(() => call('register', { name: 'Dup', email: 'b@x.id', pass: pass('b') }), /sudah terdaftar/);
assert.throws(() => call('login', { email: 'b@x.id', pass: pass('salah') }), /salah/);
const t = call('login', { email: 'b@x.id', pass: pass('b') }).token;

let st = call('state', { token: t, today });
assert.equal(st.quests.length, 4);
assert.throws(() => call('adminStats', { token: t, today }), /khusus admin/);
assert.throws(() => call('state', { token: t, today: '2020-01-01' }), /Tanggal/);

let r;
for (const q of st.quests) r = call('quest', { token: t, today, questId: q.id });
assert.ok(r.allDone);
assert.equal(r.state.user.streak, 1);
assert.throws(() => call('quest', { token: t, today, questId: st.quests[0].id }), /sudah selesai/);
const xpAfterQuests = r.state.user.xp;
assert.ok(xpAfterQuests > 30);

call('routineSave', { token: t, name: 'Pagi', items: [{ exId: 'pushup', sets: 3, reps: 12, rest: 60 }, { exId: 'bogus' }] });
st = call('state', { token: t, today });
assert.equal(st.routines[0].items.length, 1, 'latihan tak dikenal dibuang');
r = call('workout', { token: t, today, routineId: st.routines[0].id, sets: 3, seconds: 600 });
assert.equal(r.gained, 12);

st = call('challengeJoin', { token: t, today, id: 'c-walk' });
r = call('challengeAdd', { token: t, today, id: 'c-walk', amount: 1000 });
assert.ok(r.done && r.gained === 250);

const ban = call('adminUserSet', { token: admin.token, id: user.user.id, banned: true });
assert.ok(ban.find(u => u.id === user.user.id).banned);
assert.throws(() => call('state', { token: t, today }), /Sesi berakhir|dinonaktifkan/);
assert.throws(() => call('adminUserSet', { token: admin.token, id: admin.user.id, role: 'user' }), /sendiri/);

assert.equal(Core.levelOf(0), 1);
assert.equal(Core.levelOf(40), 2);
assert.equal(Core.rankOf(40), 'S');
console.log('core ok');
