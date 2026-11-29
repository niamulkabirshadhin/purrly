/* DEMO MODE ONLY. A tiny in-browser imitation of the parts of Firebase Auth + Firestore that Purrly uses.
   It does NOT enforce firestore.rules. Data lives in this browser's localStorage. */
(function () {
  var KEY = 'purrly_mockfs_v1', AKEY = 'purrly_mockauth_v1';
  var docs = null, acc = null, cur = null, listeners = [];
  var clone = function (x) { return x === undefined ? x : JSON.parse(JSON.stringify(x)); };
  var rand = function () { return Math.random().toString(36).slice(2, 12).padEnd(10, 'x'); };
  var err = function (code) { var e = new Error(code); e.code = code; return e; };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(docs)); localStorage.setItem(AKEY, JSON.stringify({ acc: acc, cur: cur })); } catch (e) {} }
  function load() { try { docs = JSON.parse(localStorage.getItem(KEY) || 'null'); var a = JSON.parse(localStorage.getItem(AKEY) || 'null'); if (a) { acc = a.acc; cur = a.cur; } } catch (e) {} }

  function snap(path) { var d = docs[path]; return { id: path.split('/').pop(), exists: d !== undefined, data: function () { return clone(d); }, ref: DocRef(path) }; }
  function DocRef(path) {
    var r = {
      id: path.split('/').pop(), path: path,
      collection: function (n) { return CollRef(path + '/' + n); },
      get: function () { return Promise.resolve(snap(path)); },
      _set: function (d, o) {
        if (/^notifications\//.test(path) && docs[path] && !(o && o.merge)) throw err('permission-denied'); // mimics the rules: no overwrite
        docs[path] = o && o.merge ? Object.assign({}, docs[path] || {}, clone(d)) : clone(d); },
      _update: function (d) { if (!docs[path]) throw err('not-found'); docs[path] = Object.assign({}, docs[path], clone(d)); },
      _delete: function () { delete docs[path]; },
      set: function (d, o) { try { r._set(d, o); save(); return Promise.resolve(); } catch (e) { return Promise.reject(e); } },
      update: function (d) { try { r._update(d); save(); return Promise.resolve(); } catch (e) { return Promise.reject(e); } },
      delete: function () { r._delete(); save(); return Promise.resolve(); }
    };
    return r;
  }
  function Query(path, filters) {
    return {
      where: function (f, op, v) { return Query(path, filters.concat([[f, op, v]])); },
      get: function () {
        var out = Object.keys(docs).filter(function (k) { return k.indexOf(path + '/') === 0 && k.slice(path.length + 1).indexOf('/') < 0; })
          .filter(function (k) { return filters.every(function (f) { return docs[k][f[0]] === f[2]; }); }).map(snap);
        return Promise.resolve({ docs: out, empty: !out.length, size: out.length, forEach: function (fn) { out.forEach(fn); } });
      }
    };
  }
  function CollRef(path) {
    var q = Query(path, []);
    return { id: path.split('/').pop(), path: path, doc: function (id) { return DocRef(path + '/' + (id || rand())); }, where: q.where, get: q.get,
      add: function (d) { var r = DocRef(path + '/' + rand()); return r.set(d).then(function () { return r; }); } };
  }
  var fsImpl = {
    collection: function (n) { return CollRef(n); },
    batch: function () { var ops = []; var b = {
      set: function (r, d, o) { ops.push(function () { r._set(d, o); }); return b; }, update: function (r, d) { ops.push(function () { r._update(d); }); return b; },
      delete: function (r) { ops.push(function () { r._delete(); }); return b; },
      commit: function () { try { ops.forEach(function (f) { f(); }); save(); return Promise.resolve(); } catch (e) { return Promise.reject(e); } } }; return b; },
    runTransaction: function (fn) { var tx = { get: function (r) { return r.get(); }, set: function (r, d, o) { r._set(d, o); return tx; }, update: function (r, d) { r._update(d); return tx; }, delete: function (r) { r._delete(); return tx; } };
      return Promise.resolve(fn(tx)).then(function (v) { save(); return v; }); }
  };
  function fire() { var u = cur ? { uid: acc[cur].uid, email: cur } : null; listeners.forEach(function (cb) { cb(u); }); }
  var authImpl = {
    get currentUser() { return cur ? { uid: acc[cur].uid, email: cur } : null; },
    createUserWithEmailAndPassword: function (e, p) { if (acc[e]) return Promise.reject(err('auth/email-already-in-use')); var uid = 'u' + rand(); acc[e] = { uid: uid, pw: p }; cur = e; save(); fire(); return Promise.resolve({ user: { uid: uid, email: e } }); },
    signInWithEmailAndPassword: function (e, p) { if (!acc[e] || acc[e].pw !== p) return Promise.reject(err('auth/invalid-credential')); cur = e; save(); fire(); return Promise.resolve({ user: { uid: acc[e].uid, email: e } }); },
    signOut: function () { cur = null; save(); fire(); return Promise.resolve(); },
    onAuthStateChanged: function (cb) { listeners.push(cb); setTimeout(function () { cb(authImpl.currentUser); }, 0); return function () { listeners = listeners.filter(function (x) { return x !== cb; }); }; }
  };

  /* ---- demo data ---- */
  function seed() {
    docs = {}; acc = {}; cur = null;
    var iso = function (n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    var now = Date.now(), put = function (p, d) { docs[p] = d; };
    var users = [
      ['u1', '01711111111', 'pass1234', { name: 'Rahim Uddin', district: 'Dhaka', role: 'owner' }],
      ['u2', '01822222222', 'pass1234', { name: 'Dr. Nusrat Jahan', district: 'Dhaka', role: 'vet', regNo: 'BVC-10234', vetStatus: 'approved' }],
      ['u3', '01933333333', 'admin1234', { name: 'Purrly Admin', district: 'Dhaka', role: 'admin' }],
      ['u4', '01644444444', 'pass1234', { name: 'Farhana Akter', district: 'Dhaka', role: 'owner' }],
      ['u5', '01555555555', 'pass1234', { name: 'Dr. Imran Hossain', district: 'Chattogram', role: 'vet', regNo: 'BVC-20988', vetStatus: 'pending' }]
    ];
    users.forEach(function (u) { var e = u[1] + '@phone.purrly.app'; acc[e] = { uid: u[0], pw: u[2] }; put('users/' + u[0], Object.assign({ phone: u[1], enabled: true, createdAt: now }, u[3])); });
    var owner = { u1: ['Rahim Uddin', 'Dhaka'], u4: ['Farhana Akter', 'Dhaka'] };
    [['PET-0001', 'u1', 'Mimi', 'cat', -820], ['PET-0002', 'u1', 'Bholu', 'dog', -1500], ['PET-0003', 'u1', 'Gouri', 'cow', -1100], ['PET-0004', 'u4', 'Tiger', 'dog', -1300]].forEach(function (p) {
      put('pets/' + p[0], { ownerId: p[1], ownerName: owner[p[1]][0], ownerDistrict: owner[p[1]][1], name: p[2], species: p[3], dob: iso(p[4]), createdAt: now }); });
    put('meta/counters', { petSeq: 4 });
    var vet = 'Dr. Nusrat Jahan';
    [['PET-0001', 'Rabies', -362, 3, 1], ['PET-0001', 'FVRCP', -100, 265, 1], ['PET-0001', 'Feline leukemia', -30, 335, 0], ['PET-0002', 'DHPP', -353, 12, 1], ['PET-0002', 'Rabies', -200, 165, 1],
     ['PET-0002', 'Leptospirosis', -120, 245, 1], ['PET-0003', 'Foot-and-mouth (FMD)', -160, 20, 0], ['PET-0004', 'Rabies', -90, 275, 1], ['PET-0004', 'DHPP', -90, 275, 1]].forEach(function (v, i) {
      var d = { name: v[1], given: iso(v[2]), due: iso(v[3]), status: v[4] ? 'verified' : 'unverified', createdAt: now };
      if (v[4]) { d.verifiedBy = vet; d.verifiedById = 'u2'; d.verifiedAt = iso(v[2] + 2); } put('pets/' + v[0] + '/vaccines/v' + i, d); });
    put('donors/PET-0002', { petId: 'PET-0002', ownerId: 'u1', species: 'dog', district: 'Dhaka', weight: 29, lastDonation: '', active: true });
    put('donors/PET-0004', { petId: 'PET-0004', ownerId: 'u4', species: 'dog', district: 'Dhaka', weight: 31, lastDonation: '', active: true });
    put('requests/r1', { requesterId: 'u2', requesterName: vet, species: 'dog', district: 'Dhaka', clinic: 'Green Paws Vet Clinic', notes: 'Surgery this evening. One donor unit needed.', status: 'open', createdAt: now - 10 * 6e4 });
    put('requests/r1/private/contact', { requesterId: 'u2', phone: '01822222222' });
    put('notifications/u1_req:r1', { userId: 'u1', type: 'urgent', title: 'Urgent request in Dhaka', body: 'Dog needs blood · Green Paws Vet Clinic', key: 'req:r1', vaccineId: null, read: false, createdAt: now - 9 * 6e4 });
    put('notifications/u1_ver:v0', { userId: 'u1', type: 'verified', title: 'Record verified', body: vet + ' verified Rabies for Mimi', key: 'ver:v0', vaccineId: null, read: true, createdAt: now - 360 * 864e5 });
    put('auditLogs/a1', { at: now - 3 * 864e5, by: 'System', text: 'Demo data created' });
    save();
  }
  load(); if (!docs || !acc) seed();
  var fb = { initializeApp: function () {}, auth: function () { return authImpl; }, firestore: function () { return fsImpl; }, __mock: true,
    __reset: function () { try { localStorage.removeItem(KEY); localStorage.removeItem(AKEY); } catch (e) {} seed(); } };
  window.firebase = fb;
})();
