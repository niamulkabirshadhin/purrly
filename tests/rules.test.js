/* Unit tests for firestore.rules (SRS 1.5 "Verification"). These check the permission rules, which are the part
   a user cannot bypass. Run:  npm install && npm run test:rules   (needs Java for the Firestore emulator).
   NOTE: written without access to the emulator, so run it once and fix any typo before you rely on it. */
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { test, before, after, beforeEach } = require('node:test');
const fs = require('fs'), path = require('path');
const FS = 'firebase/firestore';
let env;
const em = phone => ({ email: phone + '@phone.purrly.app' });
const as = (uid, phone) => env.authenticatedContext(uid, em(phone)).firestore();

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-purrly', firestore: { rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8080 } });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore(), put = (p, v) => d.doc(p).set(v);
    await put('users/owner1', { name: 'Rahim', phone: '01711111111', district: 'Dhaka', role: 'owner', enabled: true });
    await put('users/owner2', { name: 'Farhana', phone: '01644444444', district: 'Dhaka', role: 'owner', enabled: true });
    await put('users/vet1', { name: 'Dr. Nusrat', phone: '01822222222', district: 'Dhaka', role: 'vet', vetStatus: 'approved', enabled: true });
    await put('users/vet2', { name: 'Dr. New', phone: '01555555555', district: 'Dhaka', role: 'vet', vetStatus: 'pending', enabled: true });
    await put('users/admin1', { name: 'Admin', phone: '01933333333', district: 'Dhaka', role: 'admin', enabled: true });
    await put('users/off', { name: 'Off', phone: '01366666666', district: 'Dhaka', role: 'owner', enabled: false });
    await put('pets/PET-0001', { ownerId: 'owner1', ownerName: 'Rahim', ownerDistrict: 'Dhaka', name: 'Mimi', species: 'cat', dob: '2024-01-01', createdAt: 1 });
    await put('pets/PET-0002', { ownerId: 'owner2', ownerName: 'Farhana', ownerDistrict: 'Dhaka', name: 'Tiger', species: 'dog', dob: '2022-01-01', createdAt: 1 });
    await put('pets/PET-0001/vaccines/va', { name: 'Rabies', given: '2026-01-01', due: '', status: 'unverified', createdAt: 1 });
    await put('pets/PET-0001/vaccines/vb', { name: 'FVRCP', given: '2026-01-01', due: '', status: 'verified', verifiedBy: 'Dr. Nusrat', verifiedById: 'vet1', verifiedAt: '2026-01-02', createdAt: 1 });
    await put('donors/PET-0002', { petId: 'PET-0002', ownerId: 'owner2', species: 'dog', district: 'Dhaka', weight: 30, lastDonation: '', active: true });
    await put('requests/r1', { requesterId: 'vet1', requesterName: 'Dr. Nusrat', species: 'dog', district: 'Dhaka', clinic: 'Green Paws', notes: '', status: 'open', createdAt: 1 });
    await put('requests/r1/private/contact', { requesterId: 'vet1', phone: '01822222222' });
    await put('meta/counters', { petSeq: 2 });
  });
});

/* ---- FR-01 / FR-19: nobody can make themselves admin or approve themselves ---- */
test('a new user cannot register as admin', async () => {
  const d = env.authenticatedContext('new1', em('01712345678')).firestore();
  await assertFails(d.doc('users/new1').set({ name: 'Eve', phone: '01712345678', district: 'Dhaka', role: 'admin', enabled: true, createdAt: 1 }));
  await assertSucceeds(d.doc('users/new1').set({ name: 'Eve', phone: '01712345678', district: 'Dhaka', role: 'owner', enabled: true, createdAt: 1 }));
});
test('a vet cannot register as already approved', async () => {
  const d = env.authenticatedContext('new2', em('01812345678')).firestore();
  await assertFails(d.doc('users/new2').set({ name: 'Vet', phone: '01812345678', district: 'Dhaka', role: 'vet', regNo: 'B1', vetStatus: 'approved', enabled: true, createdAt: 1 }));
});
test('a user cannot change their own role or vet status', async () => {
  await assertFails(as('owner1', '01711111111').doc('users/owner1').update({ role: 'admin' }));
  await assertFails(as('vet2', '01555555555').doc('users/vet2').update({ vetStatus: 'approved' }));
});
test('only an admin can approve a vet or disable an account', async () => {
  await assertSucceeds(as('admin1', '01933333333').doc('users/vet2').update({ vetStatus: 'approved' }));
  await assertSucceeds(as('admin1', '01933333333').doc('users/owner2').update({ enabled: false }));
  await assertFails(as('owner1', '01711111111').doc('users/owner2').update({ enabled: false }));
});
test('a disabled account can do nothing', async () => {
  await assertFails(as('off', '01366666666').doc('requests/r1').get());
});

/* ---- FR-05 / FR-18: pets and vaccines ---- */
test('owners read only their own pets; vets may open a pet by ID but not list all pets', async () => {
  await assertSucceeds(as('owner1', '01711111111').doc('pets/PET-0001').get());
  await assertFails(as('owner1', '01711111111').doc('pets/PET-0002').get());
  await assertSucceeds(as('vet1', '01822222222').doc('pets/PET-0001').get());
  await assertFails(as('vet1', '01822222222').collection('pets').get());
  await assertFails(as('vet2', '01555555555').doc('pets/PET-0001').get());          // pending vet
});
test('FR-06 owners add Unverified records only', async () => {
  const d = as('owner1', '01711111111');
  await assertSucceeds(d.doc('pets/PET-0001/vaccines/new').set({ name: 'X', given: '2026-01-01', due: '', status: 'unverified', createdAt: 1 }));
  await assertFails(d.doc('pets/PET-0001/vaccines/new2').set({ name: 'X', given: '2026-01-01', due: '', status: 'verified', createdAt: 1 }));
});
test('FR-06 owners can edit Unverified but never Verified records', async () => {
  const d = as('owner1', '01711111111');
  await assertSucceeds(d.doc('pets/PET-0001/vaccines/va').update({ name: 'Rabies 2' }));
  await assertFails(d.doc('pets/PET-0001/vaccines/vb').update({ name: 'Hacked' }));
  await assertFails(d.doc('pets/PET-0001/vaccines/vb').delete());
  await assertFails(d.doc('pets/PET-0001/vaccines/va').update({ status: 'verified' }));
});
test('FR-18 only an approved vet can verify, and only the verification fields change', async () => {
  const v = as('vet1', '01822222222');
  await assertFails(v.doc('pets/PET-0001/vaccines/va').update({ status: 'verified', verifiedBy: 'Dr. Nusrat', verifiedById: 'vet1', verifiedAt: '2026-02-01', name: 'Changed' }));
  await assertSucceeds(v.doc('pets/PET-0001/vaccines/va').update({ status: 'verified', verifiedBy: 'Dr. Nusrat', verifiedById: 'vet1', verifiedAt: '2026-02-01' }));
  await assertFails(as('vet2', '01555555555').doc('pets/PET-0001/vaccines/va').update({ status: 'verified', verifiedBy: 'Dr. New', verifiedById: 'vet2', verifiedAt: '2026-02-01' }));
});
test('FR-19 an admin cannot edit pet or vaccine records', async () => {
  const a = as('admin1', '01933333333');
  await assertFails(a.doc('pets/PET-0001').update({ name: 'X' }));
  await assertFails(a.doc('pets/PET-0001/vaccines/va').update({ name: 'X' }));
});
test('FR-04 the Pet ID counter can only go up by one', async () => {
  const d = as('owner1', '01711111111');
  await assertFails(d.doc('meta/counters').set({ petSeq: 10 }));
  await assertFails(d.doc('meta/counters').set({ petSeq: 1 }));
  await assertSucceeds(d.doc('meta/counters').set({ petSeq: 3 }));
});

/* ---- FR-16 / FR-17: phone privacy and responses ---- */
test('FR-16 the requester phone is visible only to the requester, admin or an accepted donor', async () => {
  await assertFails(as('owner2', '01644444444').doc('requests/r1/private/contact').get());          // has not accepted
  await assertSucceeds(as('vet1', '01822222222').doc('requests/r1/private/contact').get());          // requester
  await assertSucceeds(as('admin1', '01933333333').doc('requests/r1/private/contact').get());        // admin
  await as('owner2', '01644444444').doc('requests/r1/responses/owner2').set({ userId: 'owner2', status: 'accepted', petId: 'PET-0002', petName: 'Tiger', ownerName: 'Farhana', ownerPhone: '01644444444', createdAt: 2 });
  await assertSucceeds(as('owner2', '01644444444').doc('requests/r1/private/contact').get());        // after accepting
  await assertFails(as('owner1', '01711111111').doc('requests/r1/private/contact').get());           // another user
});
test('FR-16 a donor phone is readable only by the donor, the requester and admins', async () => {
  await env.withSecurityRulesDisabled(c => c.firestore().doc('requests/r1/responses/owner2').set({ userId: 'owner2', status: 'accepted', petId: 'PET-0002', petName: 'Tiger', ownerName: 'Farhana', ownerPhone: '01644444444', createdAt: 2 }));
  await assertSucceeds(as('vet1', '01822222222').doc('requests/r1/responses/owner2').get());
  await assertFails(as('owner1', '01711111111').doc('requests/r1/responses/owner2').get());
});
test('FR-15/17 a donor can only accept with their own active donor pet of the right species, and not for their own request', async () => {
  const ok = { userId: 'owner2', status: 'accepted', petId: 'PET-0002', petName: 'Tiger', ownerName: 'Farhana', ownerPhone: '01644444444', createdAt: 2 };
  await assertFails(as('owner1', '01711111111').doc('requests/r1/responses/owner1').set({ ...ok, userId: 'owner1', petId: 'PET-0002', ownerName: 'Rahim', ownerPhone: '01711111111' }));   // not his pet
  await assertFails(as('owner2', '01644444444').doc('requests/r1/responses/owner2').set({ ...ok, ownerPhone: '01000000000' }));                                                           // spoofed phone
  await assertSucceeds(as('owner2', '01644444444').doc('requests/r1/responses/owner2').set(ok));
  await env.withSecurityRulesDisabled(c => c.firestore().doc('requests/r2').set({ requesterId: 'owner2', species: 'dog', district: 'Dhaka', clinic: 'X', status: 'open', createdAt: 1 }));
  await assertFails(as('owner2', '01644444444').doc('requests/r2/responses/owner2').set({ ...ok }));                                                                                      // own request
});
test('only the requester or an admin can close a request; only an admin can delete it', async () => {
  await assertFails(as('owner1', '01711111111').doc('requests/r1').update({ status: 'closed', closedAt: 5 }));
  await assertSucceeds(as('vet1', '01822222222').doc('requests/r1').update({ status: 'closed', closedAt: 5 }));
  await assertFails(as('vet1', '01822222222').doc('requests/r1').delete());
  await assertSucceeds(as('admin1', '01933333333').doc('requests/r1').delete());
});

/* ---- notifications, audit log, settings ---- */
test('notifications: readable only by their owner; cannot be overwritten', async () => {
  const n = { userId: 'owner1', type: 'urgent', title: 'T', body: '', key: 'k', vaccineId: null, read: false, createdAt: 1 };
  await assertSucceeds(as('vet1', '01822222222').doc('notifications/owner1_k').set(n));
  await assertFails(as('vet1', '01822222222').doc('notifications/owner1_k').set({ ...n, title: 'Again' }));
  await assertSucceeds(as('owner1', '01711111111').doc('notifications/owner1_k').get());
  await assertFails(as('owner2', '01644444444').doc('notifications/owner1_k').get());
  await assertSucceeds(as('owner1', '01711111111').doc('notifications/owner1_k').update({ read: true }));
  await assertFails(as('owner1', '01711111111').doc('notifications/owner1_k').update({ title: 'x' }));
});
test('FR-19 audit log and settings are admin-only to write', async () => {
  await assertFails(as('owner1', '01711111111').doc('auditLogs/a').set({ at: 1, by: 'x', text: 'x' }));
  await assertSucceeds(as('admin1', '01933333333').doc('auditLogs/a').set({ at: 1, by: 'Admin', actorId: 'admin1', text: 'x' }));
  await assertFails(as('owner1', '01711111111').doc('meta/settings').set({ maxOpenRequests: 99 }));
  await assertSucceeds(as('admin1', '01933333333').doc('meta/settings').set({ maxOpenRequests: 5 }));
  await assertSucceeds(as('owner1', '01711111111').doc('meta/settings').get());
});
