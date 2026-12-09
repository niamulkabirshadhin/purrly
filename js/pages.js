/* Purrly page controllers (Firebase version): one async function per screen. */
(function () {
  const { esc, $, $$, avatar, spName, speciesOptions, districtOptions, toast, modal, confirmBox } = U;
  const main = () => $('#main');
  const empty = html => `<div class="empty">${html}</div>`;
  const first = n => (n || '').split(' ')[0];
  const dueBadge = d => d < 0 ? ['b-red', 'Overdue by ' + (-d) + ' day' + (d < -1 ? 's' : '')] : d <= 3 ? ['b-yellow', d === 0 ? 'Due today' : 'In ' + d + ' day' + (d > 1 ? 's' : '')] : ['b-mint', 'In ' + d + ' days'];
  const fieldErr = (root, r) => { $$('.bad', root).forEach(e => e.classList.remove('bad')); const box = $('.err', root); if (box) box.textContent = r && !r.ok ? r.error : ''; if (r && r.field) { const el = $('[name="' + r.field + '"]', root); if (el) { el.classList.add('bad'); el.focus(); } } };
  const val = (root, n) => { const el = $('[name="' + n + '"]', root); return el ? (el.type === 'checkbox' ? el.checked : el.value) : ''; };
  const vals = (root, names) => Object.fromEntries(names.map(n => [n, val(root, n)]));
  /* disables the submit button while a request is running so a double click cannot save twice */
  const busy = async (form, fn) => { const b = $('button[type=submit]', form); if (b) b.disabled = true; try { return await fn(); } finally { if (b) b.disabled = false; } };

  const pages = {
    /* ---------- Login & sign-up ---------- */
    async login() {
      let mode = 'login', role = 'owner';
      const draw = () => {
        const signup = mode === 'signup';
        main().innerHTML = `<div class="hero"><div>
          <span class="eyebrow">Pet health passport</span><h1>Welcome to Purrly.</h1>
          <p class="sub" style="max-width:30ch">Keep your pet's vaccine history in one place and help in urgent blood requests.</p>
          <div class="av-row">${['cat', 'dog', 'cow', 'goat', 'bird', 'horse'].map(s => avatar(s, 76)).join('')}</div></div>
          <div><form class="auth" id="authForm" novalidate>
            <div class="seg"><button type="button" class="chip ${!signup ? 'on' : ''}" data-m="login" style="padding:10px 24px;font-size:.95rem">Log in</button><button type="button" class="chip ${signup ? 'on' : ''}" data-m="signup" style="padding:10px 24px;font-size:.95rem">Sign up</button></div>
            <h2>${signup ? 'Create your account' : 'Welcome back'}</h2>
            ${signup ? `<label for="f-name">Full name</label><input id="f-name" name="name" type="text" placeholder="Your name" autocomplete="name">` : ''}
            <label for="f-phone">Phone number</label><input id="f-phone" name="phone" type="tel" placeholder="+880 | 01XXXXXXXXX" autocomplete="tel">
            ${signup ? `<label for="f-dist">District</label><select id="f-dist" name="district">${districtOptions('', 'Choose your district')}</select>` : ''}
            <label for="f-pw">Password</label><div class="pw-wrap"><input id="f-pw" name="password" type="password" placeholder="${signup ? 'At least 8 characters' : 'Your password'}" autocomplete="${signup ? 'new-password' : 'current-password'}"><button type="button" class="pw-toggle" id="pwToggle" aria-label="Show password" aria-pressed="false">Show</button></div>
            ${signup ? '' : '<p class="forgot"><a href="#" id="forgot">Forgot password?</a></p>'}
            ${signup ? `<label>I am a</label><div class="seg"><button type="button" class="chip ${role === 'owner' ? 'on' : ''}" data-r="owner">Pet owner</button><button type="button" class="chip ${role === 'vet' ? 'on' : ''}" data-r="vet">Vet</button></div>
              ${role === 'vet' ? `<label for="f-reg">Registration number</label><input id="f-reg" name="regNo" type="text" placeholder="e.g. BVC-12345">` : ''}
              <p class="hint">Vets also enter a registration number. An admin approves vets before they can verify records.</p>` : ''}
            <div class="err" role="alert"></div>
            <div style="margin-top:20px"><button class="btn primary" type="submit">${signup ? 'Create account' : 'Log in'}</button></div>
          </form>
          ${P.isMock ? `<div class="demo"><b>Demo mode</b> (no Firebase project connected; data stays in this browser)<br>Owner <code>01711111111</code> [pass1234] · Vet <code>01822222222</code> [pass1234] · Admin <code>01933333333</code> [admin1234]</div>` : ''}</div></div>`;
        $('#pwToggle').onclick = () => { const i = $('#f-pw'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; const b = $('#pwToggle'); b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-pressed', String(show)); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); };
        const fg = $('#forgot'); if (fg) fg.onclick = e => { e.preventDefault(); modal(`<h2>Forgot your password?</h2><p>Purrly accounts use your phone number, not an email, so we cannot send a reset link.</p><ol class="hint" style="padding-left:18px"><li>Contact the Purrly admin and give your registered phone number.</li><li>The admin removes the old login.</li><li>You then sign up again with the same phone number and a new password.</li></ol><p class="hint">Pets and records added under the old login stay with that login.</p><div class="btns"><button class="btn primary" data-close>OK</button></div>`); };
        $$('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
        $$('[data-r]').forEach(b => b.onclick = () => { role = b.dataset.r; const keep = vals($('#authForm'), ['name', 'phone', 'district', 'password']); draw(); Object.entries(keep).forEach(([k, v]) => { const el = $('[name="' + k + '"]'); if (el) el.value = v; }); });
        $('#authForm').onsubmit = async e => {
          e.preventDefault(); const f = $('#authForm');
          const r = await busy(f, () => signup ? P.register({ ...vals(f, ['name', 'phone', 'district', 'password', 'regNo']), role }) : P.login(val(f, 'phone'), val(f, 'password')));
          if (!r.ok) return fieldErr(f, r);
          location.href = { owner: 'index.html', vet: 'vet.html', admin: 'admin.html' }[r.user.role];
        };
      };
      draw();
    },

    /* ---------- Home ---------- */
    async home(u) {
      const [pets, reqs] = await Promise.all([P.petsOf(u.id), P.openRequests()]);
      const vsl = await Promise.all(pets.map(p => P.vaccinesOf(p.id)));
      const rem = P.remindersFrom(pets, vsl).slice(0, 5), notes = P.notesOf().slice(0, 4), req = reqs.find(r => r.district === u.district);
      main().innerHTML = `<h1>Hello, ${esc(first(u.name))}</h1><p class="sub">Your pets, reminders and urgent requests in ${esc(u.district)}.</p>
        <div class="grid g-home"><div class="col">
          <section class="card"><h2>Reminders</h2>${rem.length ? rem.map(r => { const [c, t] = dueBadge(r.days); return `<div class="item">${avatar(r.pet.species, 52)}<div class="grow"><b>${esc(r.pet.name)}</b><small>${esc(r.v.name)} · due ${P.fmtDate(r.v.due)}</small></div><span class="badge ${c}">${t}</span></div>`; }).join('') : empty('No vaccines due in the next 30 days. Add a due date to a vaccine and a reminder appears here.')}</section>
          <section class="card"><div class="card-head"><h2>My pets</h2><a class="btn" href="pets.html#add">Add pet</a></div>
            ${pets.length ? `<div class="petrow">${pets.map(p => `<a class="petmini" href="passport.html?id=${p.id}">${avatar(p.species, 84)}<div>${esc(p.name)}</div></a>`).join('')}</div>` : empty('You have no pets yet. <a href="pets.html#add">Add your first pet</a> to start a passport.')}</section>
        </div><div class="col">
          <section class="card"><h2>Notifications</h2>${notes.length ? notes.map(n => `<div class="note ${n.read ? '' : 'unread'}"><b>${esc(n.title)}</b><small>${esc(n.body)}</small></div>`).join('') : empty('No notifications yet.')}</section>
          <div class="alert-wrap">${req ? `<div class="alert"><h3>Urgent: ${esc(req.species)} needs blood</h3><p>${esc(req.clinic)} · ${esc(req.district)}</p><a class="btn on-red" href="urgent.html">Respond</a></div>` : empty('No open urgent requests in ' + esc(u.district) + ' right now.')}</div>
        </div></div>`;
    },

    /* ---------- My pets ---------- */
    async pets(u) {
      const pets = await P.petsOf(u.id), vsl = await Promise.all(pets.map(p => P.vaccinesOf(p.id)));
      main().innerHTML = `<h1>My pets</h1><p class="sub">Every animal you own, with the next vaccine due.</p>
        <div class="grid g-3">${pets.length ? pets.map((p, i) => { const s = P.petStatus(vsl[i]); return `<article class="card petcard">${avatar(p.species, 110)}<h3>${esc(p.name)}</h3><small>${spName(p.species)} · ${P.age(p.dob)}</small><span class="badge b-${s.tone}">${s.label}</span><small>${[s.ver ? s.ver + ' verified' : '', s.un ? s.un + ' unverified' : ''].filter(Boolean).join(' · ') || 'No records'}</small><a class="btn" href="passport.html?id=${p.id}">Open passport</a></article>`; }).join('') : `<div style="grid-column:1/-1">${empty('You have no pets yet. Fill in the form below to create your first passport.')}</div>`}</div>
        <section class="card" id="add" style="margin-top:20px"><h2>Add a pet</h2><form id="petForm" novalidate><div class="row3">
          <div><label for="p-name">Name</label><input id="p-name" name="name" type="text" placeholder="Pet name"></div>
          <div><label for="p-sp">Species</label><select id="p-sp" name="species">${speciesOptions('dog')}</select></div>
          <div><label for="p-dob">Birth date</label><input id="p-dob" name="dob" type="date" max="${P.today()}"></div></div>
          <p class="hint">Any species can be added: dog, cat, cow, goat, bird, horse or other. Each pet gets a unique Pet ID.</p><div class="err" role="alert"></div>
          <div style="margin-top:16px"><button class="btn primary" type="submit">Save pet</button></div></form></section>`;
      $('#petForm').onsubmit = async e => { e.preventDefault(); const f = e.target, r = await busy(f, () => P.addPet(vals(f, ['name', 'species', 'dob']))); if (!r.ok) return fieldErr(f, r); toast('Pet saved with ID ' + r.id); await pages.pets(u); window.scrollTo(0, 0); };
      if (location.hash === '#add') setTimeout(() => { $('#p-name').focus(); }, 50);
    },

    /* ---------- Pet passport ---------- */
    async passport(u) {
      const id = new URLSearchParams(location.search).get('id'), pet = await P.petById(id);
      if (!pet || pet.ownerId !== u.id) { main().innerHTML = `<h1>Pet not found</h1><p class="sub">This passport does not exist or belongs to another owner.</p><p style="margin-top:20px"><a class="btn primary" href="pets.html">Back to my pets</a></p>`; return; }
      const [vs, d] = await Promise.all([P.vaccinesOf(pet.id), P.donorOf(pet.id)]);
      const canDonate = ['dog', 'cat'].includes(pet.species);
      const status = v => v.status === 'verified' ? `<span class="badge b-teal">✓ Verified</span> <small style="color:var(--ink-soft)">by ${esc(v.verifiedBy)}</small>` : `<span class="badge b-lav">Unverified</span>`;
      main().innerHTML = `<div class="grid g-pass" style="margin-top:0"><div class="col">
          <div class="passport"><div class="pp-head"><span>PURRLY PASSPORT</span><span>✓</span></div>${avatar(pet.species, 150)}<h2>${esc(pet.name)}</h2><p class="sub" style="font-size:1rem">${spName(pet.species)} · ${P.age(pet.dob)} · ${esc(u.district)}</p><div class="pid">Pet ID: ${pet.id}</div>
            <div style="display:flex;gap:10px;justify-content:center;margin-top:16px"><button class="btn sm" id="editPet">Edit pet</button><button class="btn sm" id="delPet">Delete</button></div></div>
          <section class="card"><h2>Blood donor</h2><p>Status: <b>${d && d.active ? 'Registered' : 'Not registered'}</b></p>${!canDonate ? '<p class="hint">Only dogs and cats can register as blood donors.</p>' : `<div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="donor.html?pet=${pet.id}">${d && d.active ? 'Update donor details' : 'Register as donor'}</a>${d && d.active ? '<button class="btn sm" id="wd">Withdraw</button>' : ''}</div>`}</section>
        </div><div class="col">
          <section class="card"><div class="card-head"><h2>Vaccine history</h2><small style="color:var(--ink-soft)">Read-only unless unverified</small></div>
            ${vs.length ? `<div class="scroll"><table class="tbl"><thead><tr><th>Vaccine</th><th>Date given</th><th>Next due</th><th>Status</th><th></th></tr></thead><tbody>${vs.map(v => `<tr><td>${esc(v.name)}</td><td>${P.fmtDate(v.given)}</td><td>${P.fmtDate(v.due)}</td><td>${status(v)}</td><td>${v.status === 'unverified' ? `<div class="acts"><button class="btn sm" data-edit="${v.id}">Edit</button><button class="btn sm" data-del="${v.id}">Delete</button></div>` : ''}</td></tr>`).join('')}</tbody></table></div>` : empty('No vaccine records yet. Add the first one below.')}</section>
          <section class="card"><h2>Add a vaccine</h2><form id="vacForm" novalidate><div class="row3">
            <div><label for="v-name">Vaccine name</label><input id="v-name" name="name" type="text" placeholder="e.g. Rabies"></div>
            <div><label for="v-given">Date given</label><input id="v-given" name="given" type="date" max="${P.today()}"></div>
            <div><label for="v-due">Next due date</label><input id="v-due" name="due" type="date"></div></div>
            <p class="hint">Your entry shows as Unverified until an approved vet confirms it. A reminder is sent 3 days before the due date.</p><div class="err" role="alert"></div>
            <div style="margin-top:16px"><button class="btn primary" type="submit">Save vaccine</button></div></form></section></div></div>`;
      $('#vacForm').onsubmit = async e => { e.preventDefault(); const r = await busy(e.target, () => P.addVaccine(pet.id, vals(e.target, ['name', 'given', 'due']))); if (!r.ok) return fieldErr(e.target, r); await P.init(); toast('Vaccine saved as Unverified'); pages.passport(u); };
      $$('[data-del]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete this record?', 'The vaccine record and its reminder will be removed.', 'Delete')) { const r = await P.deleteVaccine(pet.id, b.dataset.del); r.ok ? (toast('Record deleted'), pages.passport(u)) : toast(r.error, true); } });
      $$('[data-edit]').forEach(b => b.onclick = () => { const v = vs.find(x => x.id === b.dataset.edit);
        modal(`<h2>Edit vaccine</h2><form id="ev" novalidate><label for="e-name">Vaccine name</label><input id="e-name" name="name" type="text" value="${esc(v.name)}"><label for="e-given">Date given</label><input id="e-given" name="given" type="date" max="${P.today()}" value="${v.given}"><label for="e-due">Next due date</label><input id="e-due" name="due" type="date" value="${v.due}"><div class="err" role="alert"></div><div class="btns"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary" type="submit">Save changes</button></div></form>`, (ov, close) => {
          $('#ev', ov).onsubmit = async e => { e.preventDefault(); const r = await P.updateVaccine(pet.id, v.id, vals(e.target, ['name', 'given', 'due'])); if (!r.ok) return fieldErr(e.target, r); close(); toast('Record updated'); pages.passport(u); }; }); });
      $('#editPet').onclick = () => modal(`<h2>Edit pet</h2><form id="ep" novalidate><label for="q-name">Name</label><input id="q-name" name="name" type="text" value="${esc(pet.name)}"><label for="q-sp">Species</label><select id="q-sp" name="species">${speciesOptions(pet.species)}</select><label for="q-dob">Birth date</label><input id="q-dob" name="dob" type="date" max="${P.today()}" value="${pet.dob}"><p class="hint">The Pet ID ${pet.id} never changes.</p><div class="err" role="alert"></div><div class="btns"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary" type="submit">Save changes</button></div></form>`, (ov, close) => {
        $('#ep', ov).onsubmit = async e => { e.preventDefault(); const r = await P.updatePet(pet.id, vals(e.target, ['name', 'species', 'dob'])); if (!r.ok) return fieldErr(e.target, r); close(); toast('Pet updated'); pages.passport(u); }; });
      $('#delPet').onclick = async () => { if (await confirmBox('Delete ' + pet.name + '?', 'This removes the passport, vaccine records and donor registration. The Pet ID will not be reused.', 'Delete pet')) { const r = await P.deletePet(pet.id); r.ok ? (location.href = 'pets.html') : toast(r.error, true); } };
      const wd = $('#wd'); if (wd) wd.onclick = async () => { if (await confirmBox('Withdraw as donor?', pet.name + ' will stop receiving urgent request alerts.', 'Withdraw')) { await P.withdrawDonor(pet.id); toast('Donor registration withdrawn'); pages.passport(u); } };
    },

    /* ---------- Donor sign-up ---------- */
    async donor(u) {
      const cand = (await P.petsOf(u.id)).filter(p => ['dog', 'cat'].includes(p.species));
      const wanted = new URLSearchParams(location.search).get('pet');
      main().innerHTML = `<h1>Register as a blood donor</h1><p class="sub">For dogs and cats. Your pet must pass the checklist first.</p>` + (!cand.length
        ? `<div class="card" style="margin-top:26px">${empty('You have no dogs or cats yet. <a href="pets.html#add">Add a pet</a> first, then come back to register it as a donor.')}</div>`
        : `<div class="grid g-2"><section class="card"><h2>Eligibility checklist</h2><div id="cl"></div>${(() => { const c = P.getSettings(); return c.vetConfirmedBy ? `<p class="hint">Limits confirmed by ${esc(c.vetConfirmedBy)} on ${P.fmtDate(c.vetConfirmedOn)}. The clinic makes the final decision.</p>` : `<p class="info">These limits have not been confirmed by a licensed veterinarian yet. Treat the result as a guide only. The clinic makes the final decision.</p>`; })()}</section>
          <section class="card"><h2>Your donor details</h2><form id="dForm" novalidate>
            <label for="d-pet">Choose pet</label><select id="d-pet" name="pet">${cand.map(p => `<option value="${p.id}"${p.id === wanted ? ' selected' : ''}>${esc(p.name)} (${spName(p.species)})</option>`).join('')}</select>
            <label for="d-dist">District</label><select id="d-dist" name="district">${districtOptions(u.district)}</select>
            <label for="d-w">Weight (kg)</label><input id="d-w" name="weight" type="number" min="0" step="0.1" placeholder="e.g. 28">
            <label for="d-last">Last donation date (optional)</label><input id="d-last" name="last" type="date" max="${P.today()}">
            <label class="check"><input type="checkbox" name="healthy"> My pet is healthy today</label>
            <div class="info">Your phone number is shown to a requester only after you accept their request.</div><div class="err" role="alert"></div>
            <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" type="submit" id="dSubmit">Register as donor</button><button class="btn" type="button" id="dWd" hidden>Withdraw</button></div></form></section></div>`);
      if (!cand.length) return;
      const vmap = {}, dmap = {};
      await Promise.all(cand.map(async p => { vmap[p.id] = await P.vaccinesOf(p.id); dmap[p.id] = await P.donorOf(p.id); }));
      const f = $('#dForm'), cur = () => cand.find(p => p.id === val(f, 'pet')), fv = () => ({ weight: val(f, 'weight'), healthy: val(f, 'healthy'), lastDonation: val(f, 'last') });
      const fillExisting = () => { const d = dmap[val(f, 'pet')]; $('[name="weight"]', f).value = d ? d.weight : ''; $('[name="last"]', f).value = d ? d.lastDonation : ''; if (d && d.district) $('[name="district"]', f).value = d.district; $('#dWd').hidden = !(d && d.active); $('#dSubmit').textContent = d && d.active ? 'Update donor details' : 'Register as donor'; };
      const draw = () => { const e = P.eligibility(cur(), fv(), vmap[cur().id]); $('#cl').innerHTML = e.items.map(i => `<div class="cl ${i.ok ? 'ok' : ''}"><i>${i.ok ? '✓' : ''}</i><span>${esc(i.text)}</span></div>`).join(''); };
      fillExisting(); draw(); $('[name="pet"]', f).onchange = () => { fillExisting(); draw(); };
      f.addEventListener('input', draw); f.addEventListener('change', draw);
      f.onsubmit = async e => { e.preventDefault(); const r = await busy(f, () => P.registerDonor(val(f, 'pet'), { district: val(f, 'district'), ...fv() })); if (!r.ok) return fieldErr(f, r); toast(cur().name + ' is registered as a donor'); setTimeout(() => location.href = 'passport.html?id=' + cur().id, 700); };
      $('#dWd').onclick = async () => { await P.withdrawDonor(val(f, 'pet')); dmap[val(f, 'pet')] = await P.donorOf(val(f, 'pet')); toast('Donor registration withdrawn'); fillExisting(); draw(); };
    },

    /* ---------- Urgent requests ---------- */
    async urgent(u) {
      const st = { dist: u.district, sp: '' };
      main().innerHTML = `<h1>Urgent blood requests</h1><p class="sub">Post a request, or respond if you can help.</p>
        <div class="grid g-urg"><section class="card"><h2>Post an urgent request</h2><form id="rForm" novalidate>
          <label for="r-sp">Species</label><select id="r-sp" name="species">${speciesOptions('dog', ['dog', 'cat'])}</select>
          <label for="r-d">District</label><select id="r-d" name="district">${districtOptions(u.district)}</select>
          <label for="r-c">Clinic name</label><input id="r-c" name="clinic" type="text" placeholder="Clinic name">
          <label for="r-p">Contact phone</label><input id="r-p" name="phone" type="tel" placeholder="01XXXXXXXXX" value="${esc(u.phone)}">
          <label for="r-n">Notes</label><input id="r-n" name="notes" type="text" placeholder="Short note">
          <div class="err" role="alert"></div><div style="margin-top:18px"><button class="btn red" type="submit">Post request</button></div>
          <p class="hint">Donors with the same species in the same district are alerted.</p></form></section>
        <div><div class="chips" id="filters" style="margin-bottom:18px"></div><div id="list"><div class="empty">Loading requests…</div></div></div></div>`;
      const chips = () => { $('#filters').innerHTML = `<button class="chip ${st.dist ? 'on' : ''}" data-f="dist">${esc(u.district)}</button><button class="chip ${st.sp === 'dog' ? 'on' : ''}" data-f="dog">Dogs</button><button class="chip ${st.sp === 'cat' ? 'on' : ''}" data-f="cat">Cats</button>`; $$('[data-f]').forEach(b => b.onclick = () => { const k = b.dataset.f; if (k === 'dist') st.dist = st.dist ? '' : u.district; else st.sp = st.sp === k ? '' : k; chips(); list(); }); };
      const sp = s => s === 'dog' ? 'Dog' : 'Cat';
      const accept = async r => {
        const mine = await P.activeDonorPets(u.id, r.species);
        const go = async petId => { const x = await P.respond(r.id, petId, 'accepted'); x.ok ? (toast('Accepted. The requester\'s phone number is now visible.'), list()) : toast(x.error, true); };
        if (mine.length === 1) return go(mine[0].id);
        modal(`<h2>Which pet will respond?</h2><label for="m-pet">Donor pet</label><select id="m-pet">${mine.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select><div class="btns"><button class="btn" data-close>Cancel</button><button class="btn primary" id="m-ok">Accept request</button></div>`, (ov, close) => { $('#m-ok', ov).onclick = () => { close(); go($('#m-pet', ov).value); }; });
      };
      let cache = [];
      const list = async () => {
        let allOthers, mineAll, donors = [];
        try { [allOthers, mineAll] = await Promise.all([P.openRequests(), P.myRequests()]); if (u.role === 'owner') donors = await P.activeDonorPets(u.id); }
        catch (e) { console.error(e); $('#list').innerHTML = empty('Could not load requests. Check your connection and try again.'); return; }
        cache = allOthers;
        const others = allOthers.filter(r => (!st.dist || r.district === st.dist) && (!st.sp || r.species === st.sp));
        const mineHtml = mineAll.map(r => `<article class="req"><div class="top2">${avatar(r.species, 56)}<div style="flex:1"><h3>Your request: ${sp(r.species)}, ${esc(r.clinic)}</h3><small style="color:var(--ink-soft)">${esc(r.district)} · ${P.ago(r.createdAt)} · <span class="badge ${r.status === 'open' ? 'b-red' : 'b-lav'}">${r.status === 'open' ? 'Open' : 'Closed'}</span></small></div></div>
            <p style="margin-top:10px;font-weight:700">${r.accepted.length} donor${r.accepted.length === 1 ? '' : 's'} accepted</p>
            ${r.accepted.map(x => `<div class="contact"><b>${esc(x.ownerName)}</b> with ${esc(x.petName)} · ${esc(x.ownerPhone)}</div>`).join('')}
            ${r.status === 'open' ? `<div class="btns"><button class="btn" data-close-req="${r.id}">Close request</button></div>` : ''}</article>`).join('');
        const othersHtml = others.map(r => {
          const mine = r.mine, can = donors.some(p => p.species === r.species); let body = '';
          if (mine && mine.status === 'accepted') body = `<div class="contact"><b>Requester contact:</b> ${esc(r.phone || '—')} <span style="color:var(--ink-soft)">(shown after you accept)</span></div>`;
          else if (mine) body = `<p class="hint">You declined this request.</p><div class="btns"><button class="btn sm" data-yes="${r.id}">Change my mind</button></div>`;
          else if (can) body = `<div class="btns"><button class="btn primary" data-yes="${r.id}">I can help</button><button class="btn" data-no="${r.id}">Not now</button></div>`;
          else if (u.role === 'owner') body = `<p class="hint">To respond you need a registered ${r.species} donor. <a href="donor.html" style="color:var(--blue);font-weight:800">Register one</a></p>`;
          const acc = mine && mine.status === 'accepted';
          return `<article class="req ${acc ? '' : 'urgent'}"><div class="top2">${avatar(r.species, 60)}<div style="flex:1"><span class="badge ${acc ? 'b-teal' : 'b-red'}">${acc ? 'Accepted' : 'URGENT'}</span> <b style="font-size:1.05rem">${esc(r.clinic)}</b><br><small style="color:var(--ink-soft)">${esc(r.district)} · ${P.ago(r.createdAt)}${r.notes ? ' · ' + esc(r.notes) : ''}</small></div></div>${body}</article>`; }).join('');
        $('#list').innerHTML = (othersHtml || empty('No open requests match these filters. Remove a filter to see more.')) + (mineHtml ? `<h2 style="margin:26px 0 14px">Your requests</h2>${mineHtml}` : '');
        $$('[data-yes]').forEach(b => b.onclick = () => accept(cache.find(r => r.id === b.dataset.yes)));
        $$('[data-no]').forEach(b => b.onclick = async () => { const x = await P.respond(b.dataset.no, null, 'declined'); x.ok ? toast('Request declined') : toast(x.error, true); list(); });
        $$('[data-close-req]').forEach(b => b.onclick = async () => { if (await confirmBox('Close this request?', 'Donors who accepted will be told the request is closed.', 'Close request')) { const r = await P.closeRequest(b.dataset.closeReq); r.ok ? (toast('Request closed'), list()) : toast(r.error, true); } });
      };
      $('#rForm').onsubmit = async e => { e.preventDefault(); const f = e.target, r = await busy(f, () => P.createRequest(vals(f, ['species', 'district', 'clinic', 'phone', 'notes']))); if (!r.ok) return fieldErr(f, r); toast(r.alerted ? 'Request posted. ' + r.alerted + ' donor' + (r.alerted === 1 ? '' : 's') + ' alerted.' : 'Request posted, but no registered ' + f.species + ' donor in that district has been found yet.'); $('[name="clinic"]', f).value = ''; $('[name="notes"]', f).value = ''; fieldErr(f, null); list(); };
      chips(); await list();
    },

    /* ---------- Vet: confirm records ---------- */
    async vet(u) {
      const approved = u.vetStatus === 'approved';
      main().innerHTML = `<div class="head-row"><div><h1>Confirm vaccine records</h1><p class="sub">Search a pet by ID and mark the records you have checked.</p></div><span class="badge ${approved ? 'b-teal' : 'b-yellow'}" style="font-size:.85rem">${approved ? 'Approved vet' : u.vetStatus === 'pending' ? 'Waiting for approval' : 'Account ' + esc(u.vetStatus)}</span></div>
        ${approved ? '' : `<div class="info" style="margin-top:20px">An administrator must approve your account before you can verify records. You will get a notification when it is decided. Sign in again after approval.</div>`}
        <div class="grid g-vet"><section class="card"><form id="sForm" style="display:flex;gap:12px" novalidate><input name="q" type="text" placeholder="Enter pet ID, for example PET-0001" aria-label="Pet ID" ${approved ? '' : 'disabled'}><button class="btn primary" type="submit" ${approved ? '' : 'disabled'}>Search</button></form><div class="err" role="alert"></div><div id="found"></div></section>
          <section class="card" id="recs"><h2>Records</h2>${empty('Search for a pet to see its vaccine records.')}</section></div>`;
      const show = async id => {
        let r; try { r = await P.vetSearch(id); } catch (e) { r = null; }
        const found = $('#found'), recs = $('#recs');
        if (!r) { found.innerHTML = ''; recs.innerHTML = '<h2>Records</h2>' + empty('No pet found with that ID. Check the ID on the owner\'s passport.'); return; }
        found.innerHTML = `<div style="display:flex;gap:16px;align-items:center;margin-top:22px">${avatar(r.pet.species, 84)}<div><h2>${esc(r.pet.name)}</h2><small style="color:var(--ink-soft)">${spName(r.pet.species)} · ${P.age(r.pet.dob)} · Owner: ${esc(r.ownerName)}, ${esc(r.ownerDistrict)}</small><br><small>${r.pet.id}</small></div></div>`;
        recs.innerHTML = `<h2>Records</h2>${r.vaccines.length ? `<div class="scroll"><table class="tbl"><thead><tr><th>Vaccine</th><th>Date given</th><th>Entered by</th><th>Status</th><th></th></tr></thead><tbody>${r.vaccines.map(v => `<tr><td>${esc(v.name)}</td><td>${P.fmtDate(v.given)}</td><td>Owner</td><td>${v.status === 'verified' ? `<span class="badge b-teal">✓ Verified</span>` : '<span class="badge b-lav">Unverified</span>'}</td><td>${v.status === 'unverified' ? `<button class="btn primary sm" data-v="${v.id}">Verify</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : empty('This pet has no vaccine records yet.')}<p class="hint">Verifying saves your name and the date on the record.</p>`;
        $$('[data-v]').forEach(b => b.onclick = async () => { const x = await P.verifyVaccine(r.pet.id, b.dataset.v); x.ok ? (toast('Record verified'), show(id)) : toast(x.error, true); });
      };
      $('#sForm').onsubmit = async e => { e.preventDefault(); const q = val(e.target, 'q').trim(), box = $('#found').parentNode; if (!q) return fieldErr(box, { ok: false, error: 'Enter a pet ID.' }); fieldErr(box, null); await show(q); };
    },

    /* ---------- Admin ---------- */
    async admin(u) {
      let only = '';
      const draw = async () => {
        const { users: all, requests: reqs, audit } = await P.adminData();
        const vets = all.filter(x => x.role === 'vet'), users = all.filter(x => x.role !== 'admin');
        const show = k => !only || only === k, vb = s => ({ pending: 'b-yellow', approved: 'b-mint', rejected: 'b-lav', suspended: 'b-red' }[s]);
        main().innerHTML = `<div class="head-row"><h1>Admin</h1><div class="chips">${[['users', 'Users'], ['vets', 'Vets'], ['requests', 'Blood requests'], ['settings', 'Settings']].map(c => `<button class="chip ${only === c[0] ? 'on' : ''}" data-tab="${c[0]}">${c[1]}</button>`).join('')}</div></div>
          <div class="grid g-3" style="margin-top:20px"><div class="card stat">${avatar('cat', 52)}<div><b>${users.length}</b><small>Users</small></div></div><div class="card stat">${avatar('dog', 52)}<div><b>${vets.filter(v => v.vetStatus === 'pending').length}</b><small>Vets waiting for approval</small></div></div><div class="card stat">${avatar('cow', 52)}<div><b>${reqs.filter(r => r.status === 'open').length}</b><small>Open blood requests</small></div></div></div>
          <div class="col" style="margin-top:20px">
          ${show('vets') ? `<section class="card"><h2>Vet approvals</h2>${vets.length ? `<div class="scroll"><table class="tbl"><thead><tr><th>Name</th><th>Registration no.</th><th>District</th><th>Status</th><th>Actions</th></tr></thead><tbody>${vets.map(v => `<tr><td>${esc(v.name)}</td><td>${esc(v.regNo)}</td><td>${esc(v.district)}</td><td><span class="badge ${vb(v.vetStatus)}">${v.vetStatus[0].toUpperCase() + v.vetStatus.slice(1)}</span></td><td><div class="acts">${v.vetStatus === 'pending' ? `<button class="btn sm" data-vet="approved:${v.id}">Approve</button><button class="btn sm" data-vet="rejected:${v.id}">Reject</button>` : v.vetStatus === 'approved' ? `<button class="btn sm" data-vet="suspended:${v.id}">Suspend</button>` : `<button class="btn sm" data-vet="approved:${v.id}">Approve</button>`}</div></td></tr>`).join('')}</tbody></table></div>` : empty('No vets have registered yet.')}</section>` : ''}
          ${show('requests') ? `<section class="card"><h2>Blood requests</h2>${reqs.length ? `<div class="scroll"><table class="tbl"><thead><tr><th>Species</th><th>Clinic</th><th>District</th><th>Status</th><th>Actions</th></tr></thead><tbody>${reqs.map(r => `<tr><td>${r.species === 'dog' ? 'Dog' : 'Cat'}</td><td>${esc(r.clinic)}</td><td>${esc(r.district)}</td><td><span class="badge ${r.status === 'open' ? 'b-red' : 'b-lav'}">${r.status === 'open' ? 'Open' : 'Closed'}</span></td><td><div class="acts">${r.status === 'open' ? `<button class="btn sm" data-close="${r.id}">Close</button>` : ''}<button class="btn sm" data-rm="${r.id}">Remove</button></div></td></tr>`).join('')}</tbody></table></div>` : empty('There are no blood requests.')}</section>` : ''}
          ${show('users') ? `<section class="card"><h2>Users</h2><div class="scroll"><table class="tbl"><thead><tr><th>Name</th><th>Role</th><th>District</th><th>Account</th><th>Actions</th></tr></thead><tbody>${users.map(x => `<tr><td>${esc(x.name)}</td><td>${x.role === 'vet' ? 'Vet' : 'Owner'}</td><td>${esc(x.district)}</td><td><span class="badge ${x.enabled ? 'b-mint' : 'b-lav'}">${x.enabled ? 'Active' : 'Disabled'}</span></td><td><button class="btn sm" data-en="${x.id}:${x.enabled ? 0 : 1}">${x.enabled ? 'Disable' : 'Enable'}</button></td></tr>`).join('')}</tbody></table></div></section>` : ''}
          ${show('settings') ? (() => { const c = P.getSettings(); const f = (k, label, step) => `<div><label for="s-${k}">${label}</label><input id="s-${k}" name="${k}" type="number" min="0" step="${step || 1}" value="${esc(c[k])}"></div>`; return `<section class="card"><h2>Settings</h2><form id="setForm" novalidate>
            <h3 style="margin:6px 0 0;font-size:1rem">Blood donor limits</h3><div class="row3">${f('donorMinAgeMonths', 'Minimum age (months)')}${f('donorMaxAgeYears', 'Maximum age (years)')}${f('reminderDays', 'Reminder days before due')}</div>
            <div class="row3">${f('minWeightDog', 'Dog minimum weight (kg)', 0.1)}${f('minWeightCat', 'Cat minimum weight (kg)', 0.1)}<span></span></div>
            <div class="row3">${f('restDaysDog', 'Dog rest period (days)')}${f('restDaysCat', 'Cat rest period (days)')}<span></span></div>
            <h3 style="margin:18px 0 0;font-size:1rem">Urgent requests</h3><div class="row3">${f('maxOpenRequests', 'Open requests per user')}${f('autoCloseHours', 'Auto-close after (hours)')}<span></span></div>
            <h3 style="margin:18px 0 0;font-size:1rem">Veterinarian confirmation</h3><div class="row3"><div><label for="s-by">Confirmed by (licensed vet)</label><input id="s-by" name="vetConfirmedBy" type="text" value="${esc(c.vetConfirmedBy)}" placeholder="Name and registration number"></div><div><label for="s-on">Date confirmed</label><input id="s-on" name="vetConfirmedOn" type="date" value="${esc(c.vetConfirmedOn)}"></div><span></span></div>
            <p class="hint">Donor limits must be confirmed by a licensed veterinarian before launch. Changes apply to everyone the next time they open the site.</p><div class="err" role="alert"></div>
            <div style="margin-top:16px"><button class="btn primary" type="submit">Save settings</button></div></form></section>`; })() : ''}
          ${!only ? `<section class="card"><h2>Audit log</h2>${audit.length ? audit.map(a => `<div class="note"><b>${esc(a.text)}</b><small>${esc(a.by)} · ${P.ago(a.at)}</small></div>`).join('') : empty('Admin actions will be listed here.')}</section>` : ''}</div>`;
        $$('[data-tab]').forEach(b => b.onclick = () => { only = only === b.dataset.tab ? '' : b.dataset.tab; draw(); });
        const sf = $('#setForm'); if (sf) sf.onsubmit = async e => { e.preventDefault(); const r = await busy(sf, () => P.saveSettings(vals(sf, ['donorMinAgeMonths', 'donorMaxAgeYears', 'reminderDays', 'minWeightDog', 'minWeightCat', 'restDaysDog', 'restDaysCat', 'maxOpenRequests', 'autoCloseHours', 'vetConfirmedBy', 'vetConfirmedOn']))); if (!r.ok) return fieldErr(sf, r); toast('Settings saved'); draw(); };
        const run = async (p, msg) => { const r = await p; r.ok ? toast(msg) : toast(r.error, true); draw(); };
        $$('[data-vet]').forEach(b => { const [d, id] = b.dataset.vet.split(':'); b.onclick = () => run(P.vetDecision(id, d), 'Vet ' + d); });
        $$('[data-close]').forEach(b => b.onclick = () => run(P.closeRequest(b.dataset.close), 'Request closed'));
        $$('[data-rm]').forEach(b => b.onclick = async () => { if (await confirmBox('Remove this request?', 'It will be deleted for everyone. The action is saved in the audit log.', 'Remove')) run(P.removeRequest(b.dataset.rm), 'Request removed'); });
        $$('[data-en]').forEach(b => { const [id, en] = b.dataset.en.split(':'); b.onclick = () => run(P.setEnabled(id, en === '1'), en === '1' ? 'Account enabled' : 'Account disabled'); });
      };
      await draw();
    }
  };

  const cfg = { login: { public: true }, home: { roles: ['owner'] }, pets: { roles: ['owner'] }, passport: { roles: ['owner'], nav: 'pets' }, donor: { roles: ['owner'] }, urgent: { roles: ['owner', 'vet'] }, vet: { roles: ['vet'] }, admin: { roles: ['admin'] } };
  document.addEventListener('DOMContentLoaded', async () => {
    const page = document.body.dataset.page, c = cfg[page]; if (!c) return;
    try {
      await P.init();
      const u = U.mount({ page: c.nav || page, roles: c.roles, public: c.public });
      if (u) await pages[page](u === true ? null : u);
    } catch (e) {
      console.error(e);
      const m = main(); if (m) m.innerHTML = `<h1>Something went wrong</h1><p class="sub">The page could not load. Check your internet connection and the Firebase setup, then refresh.</p><p class="hint">${esc(e.message || e)}</p>`;
    }
  });
})();
