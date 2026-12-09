/* Purrly data layer on Firebase (Authentication + Cloud Firestore). All calls are async.
   Rules that must be trusted (who may read what, verified records are read-only, phone privacy) are enforced in firestore.rules.
   Convenience rules (limits, reminders, auto-close) run in this file because there is no server. */
(function () {
  const CFG = window.PURRLY_FIREBASE;
  firebase.initializeApp(CFG || {});
  const auth = firebase.auth(), fs = firebase.firestore();
  const IS_MOCK = !!firebase.__mock;

  const DISTRICTS = ['Bagerhat','Bandarban','Barguna','Barishal','Bhola','Bogura','Brahmanbaria','Chandpur','Chapainawabganj','Chattogram','Chuadanga','Cumilla','Cox\'s Bazar','Dhaka','Dinajpur','Faridpur','Feni','Gaibandha','Gazipur','Gopalganj','Habiganj','Jamalpur','Jashore','Jhalokathi','Jhenaidah','Joypurhat','Khagrachhari','Khulna','Kishoreganj','Kurigram','Kushtia','Lakshmipur','Lalmonirhat','Madaripur','Magura','Manikganj','Meherpur','Moulvibazar','Munshiganj','Mymensingh','Naogaon','Narail','Narayanganj','Narsingdi','Natore','Netrokona','Nilphamari','Noakhali','Pabna','Panchagarh','Patuakhali','Pirojpur','Rajbari','Rajshahi','Rangamati','Rangpur','Satkhira','Shariatpur','Sherpur','Sirajganj','Sunamganj','Sylhet','Tangail','Thakurgaon'];
  const SPECIES = [['dog','Dog'],['cat','Cat'],['cow','Cow'],['goat','Goat'],['bird','Bird'],['horse','Horse'],['other','Other']];
  // PLACEHOLDER donor rules, to be confirmed by a licensed vet before launch (SRS FR-10)
  const CONFIG = { donorMinAgeMonths: 12, donorMaxAgeYears: 8, minWeightKg: { dog: 25, cat: 4 }, restDays: { dog: 56, cat: 84 }, maxOpenRequests: 3, autoCloseHours: 48, reminderDays: 3, maxFails: 5, lockMinutes: 15 };
  const DAY = 864e5;

  /* ---------- helpers ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => iso(new Date());
  const addDays = (n, from) => { const d = from ? new Date(from + 'T00:00') : new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const diffDays = (a, b) => Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / DAY);
  const fmtDate = s => s ? new Date(s + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const ageMonths = dob => Math.floor(diffDays(dob, today()) / 30.44);
  function age(dob) {
    if (!dob) return '';
    const m = Math.max(0, ageMonths(dob));
    if (m < 12) return m + ' mo';
    const y = Math.floor(m / 12), r = m % 12;
    return y + ' yr' + (y > 1 ? 's' : '') + (r && y < 3 ? ' ' + r + ' mo' : '');
  }
  function ago(ts) {
    const m = Math.max(0, Math.round((Date.now() - ts) / 6e4));
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60); if (h < 48) return h + ' hour' + (h > 1 ? 's' : '') + ' ago';
    return Math.round(h / 24) + ' days ago';
  }
  const ok = d => Object.assign({ ok: true }, d || {});
  const fail = (error, field) => ({ ok: false, error, field });
  const friendly = e => !e ? 'Something went wrong.' : e.code === 'permission-denied' ? 'You do not have permission to do that.' : e.code === 'unavailable' ? 'No connection. Check your internet and try again.' : 'Something went wrong. ' + (e.message || '');
  const safe = fn => async (...a) => { try { return await fn(...a); } catch (e) { console.error(e); return fail(friendly(e)); } };
  const col = n => fs.collection(n);
  const list = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
  const validPhone = p => /^01[3-9]\d{8}$/.test(p);
  const cleanPhone = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('880')) d = d.slice(3); if (d.length === 10 && d[0] === '1') d = '0' + d; return d; };
  // Firebase Auth has no phone+password sign-in, so each phone number maps to a private email-style ID. No email is ever sent.
  const loginId = phone => phone + '@phone.purrly.app';
  const expired = r => Date.now() - r.createdAt > CONFIG.autoCloseHours * 36e5;

  /* ---------- admin-editable settings (FR-10, FR-17: limits are configurable) ---------- */
  function applySettings(x) {
    if (!x) return;
    const n = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);
    CONFIG.donorMinAgeMonths = n(x.donorMinAgeMonths, CONFIG.donorMinAgeMonths); CONFIG.donorMaxAgeYears = n(x.donorMaxAgeYears, CONFIG.donorMaxAgeYears);
    CONFIG.minWeightKg = { dog: n(x.minWeightDog, CONFIG.minWeightKg.dog), cat: n(x.minWeightCat, CONFIG.minWeightKg.cat) };
    CONFIG.restDays = { dog: n(x.restDaysDog, CONFIG.restDays.dog), cat: n(x.restDaysCat, CONFIG.restDays.cat) };
    CONFIG.maxOpenRequests = n(x.maxOpenRequests, CONFIG.maxOpenRequests); CONFIG.autoCloseHours = n(x.autoCloseHours, CONFIG.autoCloseHours); CONFIG.reminderDays = n(x.reminderDays, CONFIG.reminderDays);
    CONFIG.vetConfirmedBy = x.vetConfirmedBy || ''; CONFIG.vetConfirmedOn = x.vetConfirmedOn || '';
  }
  const flatSettings = () => ({ donorMinAgeMonths: CONFIG.donorMinAgeMonths, donorMaxAgeYears: CONFIG.donorMaxAgeYears, minWeightDog: CONFIG.minWeightKg.dog, minWeightCat: CONFIG.minWeightKg.cat,
    restDaysDog: CONFIG.restDays.dog, restDaysCat: CONFIG.restDays.cat, maxOpenRequests: CONFIG.maxOpenRequests, autoCloseHours: CONFIG.autoCloseHours, reminderDays: CONFIG.reminderDays,
    vetConfirmedBy: CONFIG.vetConfirmedBy || '', vetConfirmedOn: CONFIG.vetConfirmedOn || '' });
  const getSettings = flatSettings;
  const saveSettings = safe(async f => {
    const need = ['donorMinAgeMonths', 'donorMaxAgeYears', 'minWeightDog', 'minWeightCat', 'restDaysDog', 'restDaysCat', 'maxOpenRequests', 'autoCloseHours', 'reminderDays'];
    for (const k of need) if (!(Number(f[k]) > 0)) return fail('Every number must be greater than zero.', k);
    if (Number(f.donorMinAgeMonths) >= Number(f.donorMaxAgeYears) * 12) return fail('Minimum donor age must be lower than the maximum age.', 'donorMinAgeMonths');
    if (f.vetConfirmedBy && !f.vetConfirmedOn) return fail('Enter the date the veterinarian confirmed these limits.', 'vetConfirmedOn');
    const data = {}; need.forEach(k => data[k] = Number(f[k])); data.vetConfirmedBy = (f.vetConfirmedBy || '').trim(); data.vetConfirmedOn = f.vetConfirmedOn || '';
    await col('meta').doc('settings').set(data);
    applySettings(data); await audit('Changed system settings' + (data.vetConfirmedBy ? ' (limits confirmed by ' + data.vetConfirmedBy + ')' : ''));
    return ok();
  });
  async function loadSettings() { try { const s = await col('meta').doc('settings').get(); if (s.exists) applySettings(s.data()); } catch (e) { console.warn('settings not loaded', e); } }

  /* ---------- session ---------- */
  let profile = null, notes = [];
  const me = () => profile;
  async function loadProfile(uid) { const s = await col('users').doc(uid).get(); return s.exists ? { id: uid, ...s.data() } : null; }

  async function init() {
    const u = await new Promise(res => { const off = auth.onAuthStateChanged(x => { off(); res(x); }); });
    profile = u ? await loadProfile(u.uid) : null;
    if (u && (!profile || profile.enabled === false)) { await auth.signOut(); profile = null; }
    if (profile) { await loadSettings(); await maintenance(); await refreshNotes(); }
    return profile;
  }

  /* ---------- notifications ---------- */
  async function refreshNotes() {
    if (!profile) { notes = []; return; }
    notes = list(await col('notifications').where('userId', '==', profile.id).get()).sort((a, b) => b.createdAt - a.createdAt).slice(0, 50);
  }
  const notesOf = () => notes;
  function markRead(userId, id) {
    const ids = notes.filter(n => !n.read && (!id || n.id === id)).map(n => n.id);
    notes.forEach(n => { if (!id || n.id === id) n.read = true; });
    if (!ids.length) return;
    const b = fs.batch(); ids.forEach(i => b.update(col('notifications').doc(i), { read: true })); b.commit().catch(console.error);
  }
  /* One notification per (user, key). The document id is deterministic, so duplicates are refused by the rules and ignored here. */
  async function notify(userId, type, title, body, key, extra) {
    const ref = key ? col('notifications').doc((userId + '_' + key).replace(/\//g, '_')) : col('notifications').doc();
    if (key && userId === (profile && profile.id) && (await ref.get()).exists) return;
    try { await ref.set({ userId, type, title, body: body || '', key: key || null, vaccineId: (extra && extra.vaccineId) || null, read: false, createdAt: Date.now() }); } catch (e) { if (e && e.code !== 'permission-denied') console.warn('notify failed', e); }
  }

  /* ---------- scheduled work, done when a user opens the site (no server) ---------- */
  async function maintenance() {
    if (profile.role === 'owner') {
      const pets = await petsOf(profile.id);
      await Promise.all(pets.map(async p => (await vaccinesOf(p.id)).forEach(v => reminder(p, v))));
    }
    if (profile.role === 'owner' || profile.role === 'vet') {
      const mine = list(await col('requests').where('requesterId', '==', profile.id).get());
      for (const r of mine) if (r.status === 'open' && expired(r)) await closeInternal(r, 'Closed automatically after ' + CONFIG.autoCloseHours + ' hours');
    }
  }
  async function reminder(p, v) {
    if (!v.due) return;
    const d = diffDays(today(), v.due); if (d < 0 || d > CONFIG.reminderDays) return;
    await notify(p.ownerId, 'reminder', d === 0 ? 'Booster due today' : 'Booster due in ' + d + ' day' + (d > 1 ? 's' : ''), p.name + ': ' + v.name, 'rem:' + v.id + ':' + v.due, { vaccineId: v.id });
  }
  async function dropReminders(vid) {
    const s = await col('notifications').where('userId', '==', profile.id).where('vaccineId', '==', vid).get();
    await Promise.all(s.docs.map(d => d.ref.delete()));
  }

  /* ---------- auth ---------- */
  const failKey = p => 'purrly_fails_' + p;
  function lockInfo(p) { try { return JSON.parse(localStorage.getItem(failKey(p)) || '{}'); } catch (e) { return {}; } }
  function setLock(p, v) { try { localStorage.setItem(failKey(p), JSON.stringify(v)); } catch (e) {} }

  const register = safe(async f => {
    const name = (f.name || '').trim(), phone = cleanPhone(f.phone);
    if (name.length < 2) return fail('Enter your full name.', 'name');
    if (!validPhone(phone)) return fail('Enter a valid mobile number, for example 01XXXXXXXXX.', 'phone');
    if (!f.district) return fail('Choose your district.', 'district');
    if (!f.password || f.password.length < 8) return fail('Password must be at least 8 characters.', 'password');
    const role = f.role === 'vet' ? 'vet' : 'owner';
    if (role === 'vet' && !(f.regNo || '').trim()) return fail('Vets must enter a registration number.', 'regNo');
    let cred;
    try { cred = await auth.createUserWithEmailAndPassword(loginId(phone), f.password); }
    catch (e) { if (e.code === 'auth/email-already-in-use') return fail('This phone number already has an account. Log in instead.', 'phone'); throw e; }
    const data = { name, phone, district: f.district, role, enabled: true, createdAt: Date.now() };
    if (role === 'vet') Object.assign(data, { regNo: f.regNo.trim(), vetStatus: 'pending' });
    await col('users').doc(cred.user.uid).set(data);
    profile = { id: cred.user.uid, ...data };
    await loadSettings(); return ok({ user: profile });
  });

  const login = safe(async (phone, password) => {
    phone = cleanPhone(phone);
    const li = lockInfo(phone);
    if (li.until && li.until > Date.now()) return fail('Too many failed attempts. Try again in ' + Math.ceil((li.until - Date.now()) / 6e4) + ' minutes.');
    try { await auth.signInWithEmailAndPassword(loginId(phone), password); }
    catch (e) {
      if (e.code === 'auth/too-many-requests') return fail('Too many failed attempts. Try again later.');
      const n = (li.n || 0) + 1;
      if (n >= CONFIG.maxFails) { setLock(phone, { n: 0, until: Date.now() + CONFIG.lockMinutes * 6e4 }); return fail('Too many failed attempts. Locked for ' + CONFIG.lockMinutes + ' minutes.'); }
      setLock(phone, { n }); return fail('Phone number or password is incorrect.');
    }
    setLock(phone, {});
    profile = await loadProfile(auth.currentUser.uid);
    if (!profile) { await auth.signOut(); return fail('This account has no profile. Contact an administrator.'); }
    if (profile.enabled === false) { await auth.signOut(); profile = null; return fail('This account is disabled. Contact an administrator.'); }
    return ok({ user: profile });
  });

  async function logout() { await auth.signOut(); profile = null; notes = []; }
  async function reset() { if (firebase.__reset) { firebase.__reset(); } }

  /* ---------- pets ---------- */
  async function petsOf(uid) { return list(await col('pets').where('ownerId', '==', uid).get()).sort((a, b) => a.id.localeCompare(b.id)); }
  async function petById(id) { const s = await col('pets').doc(String(id || '').trim().toUpperCase()).get(); return s.exists ? { id: s.id, ...s.data() } : null; }
  function petCheck(f) {
    if (!(f.name || '').trim()) return fail('Enter the pet\'s name.', 'name');
    if (!SPECIES.some(s => s[0] === f.species)) return fail('Choose a species.', 'species');
    if (!f.dob) return fail('Enter the birth date.', 'dob');
    if (f.dob > today()) return fail('Birth date cannot be in the future.', 'dob');
    return null;
  }
  const addPet = safe(async f => {
    const e = petCheck(f); if (e) return e;
    // FR-04: the Pet ID comes from a counter that only goes up, so an ID is never reused
    const id = await fs.runTransaction(async tx => {
      const ref = col('meta').doc('counters'), s = await tx.get(ref), n = (s.exists ? s.data().petSeq : 0) + 1, code = 'PET-' + String(n).padStart(4, '0');
      tx.set(ref, { petSeq: n });
      tx.set(col('pets').doc(code), { ownerId: profile.id, ownerName: profile.name, ownerDistrict: profile.district, name: f.name.trim(), species: f.species, dob: f.dob, createdAt: Date.now() });
      return code;
    });
    return ok({ id });
  });
  const updatePet = safe(async (id, f) => {
    const e = petCheck(f); if (e) return e;
    await col('pets').doc(id).update({ name: f.name.trim(), species: f.species, dob: f.dob });
    if (!['dog', 'cat'].includes(f.species)) { const d = col('donors').doc(id); if ((await d.get()).exists) await d.update({ active: false }); }
    return ok();
  });
  const deletePet = safe(async id => {
    const vs = await vaccinesOf(id), b = fs.batch();
    for (const v of vs) { await dropReminders(v.id); b.delete(col('pets').doc(id).collection('vaccines').doc(v.id)); }
    if ((await col('donors').doc(id).get()).exists) b.delete(col('donors').doc(id));
    b.delete(col('pets').doc(id));
    await b.commit(); return ok();
  });

  /* ---------- vaccines ---------- */
  const vcol = petId => col('pets').doc(petId).collection('vaccines');
  async function vaccinesOf(petId) { return list(await vcol(petId).get()).sort((a, b) => (b.given || '').localeCompare(a.given || '')); }
  function vacCheck(f) {
    if (!(f.name || '').trim()) return fail('Enter the vaccine name.', 'name');
    if (!f.given) return fail('Enter the date given.', 'given');
    if (f.given > today()) return fail('Date given cannot be in the future.', 'given');
    if (f.due && f.due <= f.given) return fail('Next due date must be after the date given.', 'due');
    return null;
  }
  const addVaccine = safe(async (petId, f) => {
    const e = vacCheck(f); if (e) return e;
    const pet = await petById(petId), ref = vcol(petId).doc();
    const v = { name: f.name.trim(), given: f.given, due: f.due || '', status: 'unverified', createdAt: Date.now() };   // FR-06: always starts Unverified
    await ref.set(v); await reminder(pet, { id: ref.id, ...v }); return ok();
  });
  const updateVaccine = safe(async (petId, vid, f) => {
    const e = vacCheck(f); if (e) return e;
    const pet = await petById(petId), v = { name: f.name.trim(), given: f.given, due: f.due || '' };
    await vcol(petId).doc(vid).update(v);          // the rules refuse this once the record is Verified
    await dropReminders(vid); await reminder(pet, { id: vid, ...v }); return ok();
  });
  const deleteVaccine = safe(async (petId, vid) => { await vcol(petId).doc(vid).delete(); await dropReminders(vid); return ok(); });

  function petStatus(vs) {
    const ver = vs.filter(v => v.status === 'verified').length, un = vs.length - ver;
    const dues = vs.filter(v => v.due).map(v => diffDays(today(), v.due)).sort((a, b) => a - b), next = dues[0];
    let label = 'No vaccines yet', tone = 'lav';
    if (next !== undefined) {
      if (next < 0) { label = 'Overdue'; tone = 'red'; }
      else if (next <= 3) { label = next === 0 ? 'Due today' : 'Due in ' + next + ' day' + (next > 1 ? 's' : ''); tone = 'yellow'; }
      else if (next <= 30) { label = 'Due in ' + next + ' days'; tone = 'mint'; }
      else { label = 'Up to date'; tone = 'mint'; }
    } else if (vs.length) { label = 'Up to date'; tone = 'mint'; }
    return { label, tone, ver, un, total: vs.length };
  }
  function remindersFrom(pets, vsl) {
    const out = [];
    pets.forEach((p, i) => vsl[i].filter(v => v.due).forEach(v => out.push({ pet: p, v, days: diffDays(today(), v.due) })));
    return out.filter(r => r.days <= 30).sort((a, b) => a.days - b.days);
  }

  /* ---------- vets ---------- */
  const verifyVaccine = safe(async (petId, vid) => {
    if (!profile || profile.role !== 'vet' || profile.vetStatus !== 'approved') return fail('Only approved vets can verify records.');
    const ref = vcol(petId).doc(vid), s = await ref.get();
    if (!s.exists) return fail('Record not found.');
    if (s.data().status === 'verified') return fail('This record is already verified.');
    await ref.update({ status: 'verified', verifiedBy: profile.name, verifiedById: profile.id, verifiedAt: today() });
    const pet = await petById(petId);
    await notify(pet.ownerId, 'verified', 'Record verified', profile.name + ' verified ' + s.data().name + ' for ' + pet.name, 'ver:' + vid);
    return ok();
  });
  async function vetSearch(code) {
    const pet = await petById(code); if (!pet) return null;
    // a vet sees the pet, the owner's name and district, and its vaccines: never the owner's phone or other pets
    return { pet, ownerName: pet.ownerName, ownerDistrict: pet.ownerDistrict, vaccines: await vaccinesOf(pet.id) };
  }

  /* ---------- donors ---------- */
  const donorOf = async petId => { const s = await col('donors').doc(petId).get(); return s.exists ? { id: s.id, ...s.data() } : null; };
  function eligibility(pet, f, vs) {
    const c = CONFIG, sp = pet && pet.species, isDC = sp === 'dog' || sp === 'cat', m = pet ? ageMonths(pet.dob) : 0;
    const minW = isDC ? c.minWeightKg[sp] : 0, rest = isDC ? c.restDays[sp] : 0;
    const items = [
      { ok: isDC, text: 'Species is a dog or cat' },
      { ok: isDC && m >= c.donorMinAgeMonths && m <= c.donorMaxAgeYears * 12, text: 'Age is within ' + (c.donorMinAgeMonths / 12) + '–' + c.donorMaxAgeYears + ' years' },
      { ok: isDC && Number(f.weight) >= minW, text: 'Weight is at least ' + (minW || '—') + ' kg' },
      { ok: vs.length > 0 && vs.every(v => !v.due || v.due >= today()), text: 'Vaccines are up to date' },
      { ok: !!f.healthy, text: 'Pet is healthy today' },
      { ok: !f.lastDonation || diffDays(f.lastDonation, today()) >= rest, text: 'Rest period since the last donation has passed' }
    ];
    return { items, pass: items.every(i => i.ok) };
  }
  const registerDonor = safe(async (petId, f) => {
    const pet = await petById(petId); if (!pet || pet.ownerId !== profile.id) return fail('Choose one of your pets.', 'pet');
    if (!f.district) return fail('Choose a district.', 'district');
    if (f.lastDonation && f.lastDonation > today()) return fail('Last donation date cannot be in the future.', 'last');
    if (!eligibility(pet, f, await vaccinesOf(petId)).pass) return fail('This pet has not passed every checklist item yet.');
    await col('donors').doc(petId).set({ petId, ownerId: profile.id, species: pet.species, district: f.district, weight: Number(f.weight), lastDonation: f.lastDonation || '', active: true, updatedAt: Date.now() });
    return ok();
  });
  const withdrawDonor = safe(async petId => { await col('donors').doc(petId).update({ active: false }); return ok(); });
  async function activeDonorPets(uid, species) {
    const ds = list(await col('donors').where('ownerId', '==', uid).where('active', '==', true).get()).filter(d => !species || d.species === species);
    const pets = await Promise.all(ds.map(d => petById(d.id)));
    return pets.filter(Boolean);
  }

  /* ---------- urgent requests ---------- */
  const req = d => ({ id: d.id, ...d.data() });
  const createRequest = safe(async f => {
    if (profile.role === 'vet' && profile.vetStatus !== 'approved') return fail('Your vet account must be approved before you can post requests.');
    if (!['dog', 'cat'].includes(f.species)) return fail('Urgent requests are for dogs and cats.', 'species');
    if (!f.district) return fail('Choose a district.', 'district');
    if (!(f.clinic || '').trim()) return fail('Enter the clinic name.', 'clinic');
    const phone = cleanPhone(f.phone); if (!validPhone(phone)) return fail('Enter a valid contact phone, for example 01XXXXXXXXX.', 'phone');
    const mine = (await col('requests').where('requesterId', '==', profile.id).get()).docs.map(req).filter(r => r.status === 'open' && !expired(r));
    if (mine.length >= CONFIG.maxOpenRequests) return fail('You already have ' + CONFIG.maxOpenRequests + ' open requests. Close one first.');
    const ref = col('requests').doc(), b = fs.batch();
    const r = { requesterId: profile.id, requesterName: profile.name, species: f.species, district: f.district, clinic: f.clinic.trim(), notes: (f.notes || '').trim(), status: 'open', createdAt: Date.now() };
    b.set(ref, r);
    b.set(ref.collection('private').doc('contact'), { requesterId: profile.id, phone });   // the phone lives apart so the rules can hide it
    await b.commit();
    // alert owners with an active donor pet of the same species in the same district, once per owner (FR-14)
    const ds = list(await col('donors').where('district', '==', f.district).where('species', '==', f.species).where('active', '==', true).get());
    const owners = [...new Set(ds.map(d => d.ownerId))].filter(o => o !== profile.id);
    await Promise.all(owners.map(o => notify(o, 'urgent', 'Urgent request in ' + r.district, (r.species === 'dog' ? 'Dog' : 'Cat') + ' needs blood · ' + r.clinic, 'req:' + ref.id)));
    return ok({ id: ref.id, alerted: owners.length });
  });
  /* Open requests from other people. For ones I accepted, the requester's phone is read (the rules allow that only after accepting). */
  async function openRequests() {
    const rs = list(await col('requests').where('status', '==', 'open').get()).filter(r => !expired(r) && r.requesterId !== profile.id).sort((a, b) => b.createdAt - a.createdAt);
    return Promise.all(rs.map(async r => {
      const s = await col('requests').doc(r.id).collection('responses').doc(profile.id).get();
      r.mine = s.exists ? s.data() : null; r.phone = null;
      if (r.mine && r.mine.status === 'accepted') { const c = await col('requests').doc(r.id).collection('private').doc('contact').get(); r.phone = c.exists ? c.data().phone : null; }
      return r;
    }));
  }
  async function myRequests() {
    const rs = list(await col('requests').where('requesterId', '==', profile.id).get()).sort((a, b) => b.createdAt - a.createdAt);
    return Promise.all(rs.map(async r => {
      const resp = list(await col('requests').doc(r.id).collection('responses').get());
      r.accepted = resp.filter(x => x.status === 'accepted'); if (r.status === 'open' && expired(r)) r.status = 'closed'; return r;
    }));
  }
  const respond = safe(async (rid, petId, status) => {
    const rs = await col('requests').doc(rid).get(); if (!rs.exists) return fail('Request not found.');
    const r = { id: rid, ...rs.data() };
    if (r.status !== 'open' || expired(r)) return fail('This request is closed.');
    if (r.requesterId === profile.id) return fail('You cannot respond to your own request.');
    const data = { userId: profile.id, status, petId: null, petName: null, ownerName: profile.name, ownerPhone: profile.phone, createdAt: Date.now() };
    if (status === 'accepted') {
      const pet = await petById(petId), d = pet && await donorOf(petId);
      if (!pet || pet.ownerId !== profile.id || !d || !d.active || pet.species !== r.species) return fail('Choose one of your registered ' + r.species + ' donors.');
      Object.assign(data, { petId, petName: pet.name });
    }
    await col('requests').doc(rid).collection('responses').doc(profile.id).set(data);
    if (status === 'accepted') await notify(r.requesterId, 'accepted', 'A donor accepted your request', data.petName + ' (' + r.species + ') · ' + profile.name, 'acc:' + rid + ':' + profile.id);
    return ok();
  });
  async function closeInternal(r, why) {
    await col('requests').doc(r.id).update({ status: 'closed', closedAt: Date.now() });
    const resp = list(await col('requests').doc(r.id).collection('responses').get()).filter(x => x.status === 'accepted');
    const label = (r.species === 'dog' ? 'Dog' : 'Cat') + ' · ' + r.clinic;
    await Promise.all(resp.map(x => notify(x.userId, 'closed', 'Request closed', label, 'cls:' + r.id + ':' + x.userId)));
    await notify(r.requesterId, 'closed', 'Your request was closed', label + (why ? ' · ' + why : ''), 'cls:' + r.id + ':self');
  }
  const closeRequest = safe(async (id, why) => {
    const s = await col('requests').doc(id).get(); if (!s.exists) return fail('Request not found.');
    const r = { id, ...s.data() };
    if (r.requesterId !== profile.id && profile.role !== 'admin') return fail('Only the requester can close this request.');
    if (r.status !== 'open') return fail('Already closed.');
    await closeInternal(r, profile.role === 'admin' ? 'Closed by an administrator' : why);
    if (profile.role === 'admin') await audit('Closed blood request at ' + r.clinic);
    return ok();
  });

  /* ---------- admin ---------- */
  const audit = text => col('auditLogs').doc().set({ at: Date.now(), by: profile.name, actorId: profile.id, text });
  async function adminData() {
    const [u, r, a] = await Promise.all([col('users').get(), col('requests').get(), col('auditLogs').get()]);
    return { users: list(u), requests: list(r).sort((x, y) => y.createdAt - x.createdAt).map(x => (x.status === 'open' && expired(x) ? { ...x, status: 'closed' } : x)), audit: list(a).sort((x, y) => y.at - x.at).slice(0, 8) };
  }
  const vetDecision = safe(async (id, decision) => {
    const s = await col('users').doc(id).get(); if (!s.exists || s.data().role !== 'vet') return fail('Vet not found.');
    await col('users').doc(id).update({ vetStatus: decision });
    await notify(id, 'vet', 'Your vet account was ' + decision, decision === 'approved' ? 'You can now confirm vaccine records.' : 'Contact an administrator for details.');
    await audit(decision[0].toUpperCase() + decision.slice(1) + ' vet ' + s.data().name); return ok();
  });
  const setEnabled = safe(async (id, enabled) => {
    const s = await col('users').doc(id).get(); if (!s.exists || s.data().role === 'admin') return fail('Cannot change this account.');
    await col('users').doc(id).update({ enabled }); await audit((enabled ? 'Enabled ' : 'Disabled ') + 'account of ' + s.data().name); return ok();
  });
  const removeRequest = safe(async id => {
    const ref = col('requests').doc(id), s = await ref.get(); if (!s.exists) return fail('Not found.');
    const b = fs.batch(), resp = await ref.collection('responses').get();
    resp.docs.forEach(d => b.delete(d.ref)); b.delete(ref.collection('private').doc('contact')); b.delete(ref);
    await b.commit(); await audit('Removed blood request at ' + s.data().clinic); return ok();
  });

  window.P = {
    isMock: IS_MOCK, DISTRICTS, SPECIES, today, addDays, fmtDate, age, ago, diffDays,
    init, me, register, login, logout, reset, notesOf, markRead, refreshNotes,
    petsOf, petById, addPet, updatePet, deletePet,
    vaccinesOf, addVaccine, updateVaccine, deleteVaccine, petStatus, remindersFrom, verifyVaccine, vetSearch,
    donorOf, eligibility, registerDonor, withdrawDonor, activeDonorPets,
    createRequest, openRequests, myRequests, respond, closeRequest,
    adminData, vetDecision, setEnabled, removeRequest, getSettings, saveSettings
  };
})();
