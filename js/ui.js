/* Purrly UI helpers: animal avatars, shared header/footer, modal, toast. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---- cartoon animal faces (original drawings), 100x100 ---- */
  const S = 'stroke="#4A2410" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
  const FACES = {
    cat: `<path d="M20 44 L24 12 L46 28Z" fill="#FF9F3D" ${S}/><path d="M80 44 L76 12 L54 28Z" fill="#FF9F3D" ${S}/><path d="M26 34 L28 21 L38 29Z" fill="#FF7FA8"/><path d="M74 34 L72 21 L62 29Z" fill="#FF7FA8"/><ellipse cx="50" cy="58" rx="34" ry="29" fill="#FF9F3D" ${S}/><circle cx="38" cy="54" r="3.4" fill="#4A2410"/><circle cx="62" cy="54" r="3.4" fill="#4A2410"/><ellipse cx="29" cy="65" rx="6" ry="4" fill="#FF7FA8" opacity=".7"/><ellipse cx="71" cy="65" rx="6" ry="4" fill="#FF7FA8" opacity=".7"/><path d="M46 63h8l-4 4z" fill="#FF5C8A"/><path d="M50 67v3M50 70q-4 4-8 1M50 70q4 4 8 1" fill="none" ${S}/><path d="M22 60l-12-2M22 66l-12 3M78 60l12-2M78 66l12 3" ${S} fill="none" stroke-width="1.6"/>`,
    dog: `<ellipse cx="24" cy="48" rx="13" ry="25" fill="#9A4F22" ${S} transform="rotate(14 24 48)"/><ellipse cx="76" cy="48" rx="13" ry="25" fill="#9A4F22" ${S} transform="rotate(-14 76 48)"/><ellipse cx="50" cy="54" rx="29" ry="31" fill="#E4964F" ${S}/><ellipse cx="50" cy="66" rx="17" ry="13" fill="#F7C897"/><circle cx="39" cy="48" r="3.4" fill="#4A2410"/><circle cx="61" cy="48" r="3.4" fill="#4A2410"/><ellipse cx="50" cy="59" rx="6.5" ry="4.5" fill="#3a1d0e"/><path d="M50 63v5M50 68q-5 4-9 0M50 68q5 4 9 0" fill="none" ${S}/><path d="M46 71q4 9 8 0z" fill="#FF7FA8" ${S} stroke-width="1.8"/>`,
    cow: `<path d="M26 30 L16 14M74 30 L84 14" ${S} fill="none" stroke-width="3.5"/><ellipse cx="15" cy="40" rx="13" ry="7" fill="#fff" ${S} transform="rotate(-18 15 40)"/><ellipse cx="85" cy="40" rx="13" ry="7" fill="#fff" ${S} transform="rotate(18 85 40)"/><ellipse cx="50" cy="46" rx="28" ry="30" fill="#fff" ${S}/><ellipse cx="38" cy="26" rx="11" ry="8" fill="#3a2320"/><circle cx="38" cy="47" r="3" fill="#4A2410"/><circle cx="62" cy="47" r="3" fill="#4A2410"/><ellipse cx="50" cy="70" rx="20" ry="14" fill="#FF9DBE" ${S}/><ellipse cx="42" cy="70" rx="3" ry="4.5" fill="#B5446E"/><ellipse cx="58" cy="70" rx="3" ry="4.5" fill="#B5446E"/>`,
    goat: `<path d="M34 28 Q28 8 18 12 Q24 22 28 32M66 28 Q72 8 82 12 Q76 22 72 32" fill="#C9A66B" ${S}/><ellipse cx="14" cy="44" rx="14" ry="6" fill="#F4EBD3" ${S} transform="rotate(20 14 44)"/><ellipse cx="86" cy="44" rx="14" ry="6" fill="#F4EBD3" ${S} transform="rotate(-20 86 44)"/><path d="M28 36 Q50 20 72 36 Q74 62 58 76 Q50 82 42 76 Q26 62 28 36Z" fill="#F4EBD3" ${S}/><ellipse cx="40" cy="48" rx="4" ry="3" fill="#E1A93B" ${S} stroke-width="1.6"/><ellipse cx="60" cy="48" rx="4" ry="3" fill="#E1A93B" ${S} stroke-width="1.6"/><circle cx="46" cy="68" r="1.8" fill="#4A2410"/><circle cx="54" cy="68" r="1.8" fill="#4A2410"/><path d="M50 78 L46 92 L54 92Z" fill="#C9A66B" ${S}/>`,
    bird: `<path d="M44 20 Q48 6 52 14 Q56 4 58 18" fill="#12A58A" ${S}/><ellipse cx="50" cy="56" rx="31" ry="33" fill="#20C9A6" ${S}/><ellipse cx="50" cy="66" rx="19" ry="21" fill="#D3F5EC"/><circle cx="38" cy="44" r="6" fill="#fff" ${S} stroke-width="2"/><circle cx="62" cy="44" r="6" fill="#fff" ${S} stroke-width="2"/><circle cx="39" cy="45" r="2.8" fill="#4A2410"/><circle cx="61" cy="45" r="2.8" fill="#4A2410"/><path d="M43 54 L57 54 L50 66Z" fill="#FFA62B" ${S}/>`,
    horse: `<path d="M38 22 L36 6 L48 18M62 22 L64 6 L52 18" fill="#9A5A2B" ${S}/><path d="M50 14 Q34 12 34 40 Q30 66 40 88 H62 Q70 66 66 40 Q66 14 50 14Z" fill="#B16C37" ${S}/><path d="M50 12 Q60 4 70 24 Q74 44 66 54 Q64 30 54 20Z" fill="#4A2410" ${S}/><path d="M50 40 Q50 58 50 62" stroke="#FFF1E5" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="40" cy="76" rx="9" ry="10" fill="#F1B88C" ${S}/><circle cx="37" cy="76" r="1.8" fill="#4A2410"/><circle cx="44" cy="76" r="1.8" fill="#4A2410"/><circle cx="40" cy="36" r="3.2" fill="#4A2410"/>`,
    other: `<ellipse cx="50" cy="64" rx="19" ry="16" fill="#7A5CC4" ${S}/><ellipse cx="25" cy="42" rx="8" ry="11" fill="#7A5CC4" ${S}/><ellipse cx="42" cy="30" rx="8" ry="11" fill="#7A5CC4" ${S}/><ellipse cx="58" cy="30" rx="8" ry="11" fill="#7A5CC4" ${S}/><ellipse cx="75" cy="42" rx="8" ry="11" fill="#7A5CC4" ${S}/>`
  };
  const BG = { cat: '#FFE0B8', dog: '#FFD6B8', cow: '#D6E4FF', goat: '#E3F6EA', bird: '#CFF5EC', horse: '#FFD6E8', other: '#EDE7FA' };
  function avatar(species, size) {
    const sp = FACES[species] ? species : 'other';
    return `<span class="av" style="width:${size}px;height:${size}px;background:${BG[sp]}" role="img" aria-label="${esc(sp)}"><svg viewBox="0 0 100 100" aria-hidden="true">${FACES[sp]}</svg></span>`;
  }
  const spName = s => (P.SPECIES.find(x => x[0] === s) || ['', 'Other'])[1];
  const speciesOptions = (sel, only) => P.SPECIES.filter(s => !only || only.includes(s[0])).map(s => `<option value="${s[0]}"${s[0] === sel ? ' selected' : ''}>${s[1]}</option>`).join('');
  const districtOptions = (sel, ph) => `<option value="">${ph || 'Choose district'}</option>` + P.DISTRICTS.map(d => `<option${d === sel ? ' selected' : ''}>${esc(d)}</option>`).join('');
  const tone = t => 'b-' + t;

  /* ---- toast & modal ---- */
  function toast(msg, bad) {
    $$('.toast').forEach(t => t.remove());
    const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
  }
  function modal(html, onMount) {
    const ov = document.createElement('div'); ov.className = 'ov';
    ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
    $$('[data-close]', ov).forEach(b => b.addEventListener('click', close));
    if (onMount) onMount(ov, close);
    const f = ov.querySelector('input,select,button'); if (f) f.focus();
    return close;
  }
  function confirmBox(title, text, yes) {
    return new Promise(res => {
      modal(`<h2>${esc(title)}</h2><p class="sub" style="font-size:1rem">${esc(text)}</p><div class="btns"><button class="btn" data-close id="no">Cancel</button><button class="btn red" id="yes">${esc(yes || 'Confirm')}</button></div>`, (ov, close) => {
        $('#no', ov).onclick = () => { close(); res(false); }; $('#yes', ov).onclick = () => { close(); res(true); };
      });
    });
  }

  /* ---- page shell ---- */
  const BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="#2A1B4E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/></svg>';
  const NAVS = {
    owner: [['index.html', 'Home', 'home'], ['pets.html', 'My pets', 'pets'], ['donor.html', 'Donors', 'donor'], ['urgent.html', 'Urgent requests', 'urgent']],
    vet: [['vet.html', 'Confirm records', 'vet'], ['urgent.html', 'Urgent requests', 'urgent']],
    admin: [['admin.html', 'Admin', 'admin']],
    guest: [['index.html', 'Home', 'home'], ['pets.html', 'My pets', 'pets'], ['donor.html', 'Donors', 'donor'], ['urgent.html', 'Urgent requests', 'urgent']]
  };
  const HOME = { owner: 'index.html', vet: 'vet.html', admin: 'admin.html', guest: 'login.html' };

  function mount(opts) {
    const u = P.me();
    if (opts.public) { if (u) { location.replace(HOME[u.role]); return false; } }
    else {
      if (!u) { location.replace('login.html'); return false; }
      if (opts.roles && !opts.roles.includes(u.role)) { location.replace(HOME[u.role]); return false; }
    }
    const role = u ? u.role : 'guest';
    const nav = !u ? '' : NAVS[role].map(n => `<a href="${u || opts.public ? n[0] : n[0]}" class="${n[2] === opts.page ? 'on' : ''}"${n[2] === opts.page ? ' aria-current="page"' : ''}>${n[1]}</a>`).join('');
    const unread = u ? P.notesOf().filter(n => !n.read).length : 0;
    const right = u ? `
      ${role !== 'admin' ? `<button class="bell" id="bellBtn" aria-label="Notifications" aria-expanded="false">${BELL}${unread ? `<span class="cnt">${unread}</span>` : ''}</button>` : ''}
      <button class="pillbtn" id="userBtn" aria-expanded="false">${esc(u.name.split(' ').slice(0, 2).join(' '))} ▾</button>
      <div class="pop" id="bellPop" hidden></div>
      <div class="pop menu" id="userPop" hidden><div class="who">${esc(u.phone)} · ${role === 'owner' ? 'Pet owner' : role === 'vet' ? 'Vet · ' + esc(u.vetStatus) : 'Administrator'}</div><button id="logoutBtn">Log out</button></div>`
      : `<a class="pillbtn" href="login.html">Log in</a>`;
    document.body.insertAdjacentHTML('afterbegin', `<div class="blobs"><div class="blob pink"></div><div class="blob teal"></div></div>
      <header class="top"><div class="top-in"><a class="logo" href="${HOME[role]}" aria-label="Purrly home">purrly <span>♥</span></a>${nav ? `<nav class="nav" aria-label="Main">${nav}</nav>` : ''}<div class="top-r">${right}</div></div></header>`);
    document.body.insertAdjacentHTML('beforeend', `<footer class="foot"><div class="foot-in"><div class="fl">purrly <span>♥</span></div><div>Pet health passport and urgent blood donation</div>${P.isMock ? '<button id="resetBtn" title="Restore the demo data">Reset demo data</button>' : ''}</div></footer>`);
    const rb = $('#resetBtn');
    if (rb) { rb.style.cssText = 'margin-left:auto;background:none;border:0;color:#e9e2f7;text-decoration:underline;cursor:pointer;font:600 .85rem inherit;font-family:inherit';
      rb.onclick = async () => { if (await confirmBox('Reset demo data?', 'This restores the sample accounts and removes anything you added in this browser.', 'Reset')) { await P.reset(); location.href = 'login.html'; } }; }
    if (u) {
      const bp = $('#bellPop'), up = $('#userPop');
      const renderBell = () => {
        const ns = P.notesOf().slice(0, 8);
        bp.innerHTML = `<h3>Notifications <button class="link" id="markAll">Mark all read</button></h3>` + (ns.length ? ns.map(n => `<div class="note ${n.read ? '' : 'unread'}"><b>${esc(n.title)}</b><small>${esc(n.body)} · ${P.ago(n.createdAt)}</small></div>`).join('') : '<div class="empty">No notifications yet. Reminders and alerts will appear here.</div>');
        const m = $('#markAll', bp); if (m) m.onclick = () => { P.markRead(u.id); const c = $('.cnt'); if (c) c.remove(); renderBell(); };
      };
      const toggle = (pop, btn) => { const open = pop.hidden; bp.hidden = up.hidden = true; pop.hidden = !open; btn.setAttribute('aria-expanded', open); };
      const bb = $('#bellBtn'); if (bb) bb.onclick = async e => { e.stopPropagation(); await P.refreshNotes(); renderBell(); toggle(bp, bb); };
      const setCount = () => { const b = $('#bellBtn'); if (!b) return; const n = P.notesOf().filter(x => !x.read).length; let c = $('.cnt', b); if (!n) { if (c) c.remove(); return; } if (!c) { c = document.createElement('span'); c.className = 'cnt'; b.appendChild(c); } c.textContent = n; };
      if (bb) setInterval(async () => { try { await P.refreshNotes(); setCount(); if (!bp.hidden) renderBell(); } catch (e) { /* offline: try again next time */ } }, 20000);
      $('#userBtn').onclick = e => { e.stopPropagation(); toggle(up, $('#userBtn')); };
      document.addEventListener('click', e => { if (!e.target.closest('.pop')) { bp.hidden = up.hidden = true; } });
      $('#logoutBtn').onclick = async () => { await P.logout(); location.href = 'login.html'; };
    }
    return u || true;
  }
  window.U = { esc, $, $$, avatar, spName, speciesOptions, districtOptions, tone, toast, modal, confirmBox, mount };
})();
