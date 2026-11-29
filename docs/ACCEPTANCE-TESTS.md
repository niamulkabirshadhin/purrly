# Acceptance test list (SRS 1.5 "User acceptance")
Run with representative owners, vets and administrators. Tick each line. The automated version of most lines is `tests/e2e.js` (workflows) and `tests/rules.test.js` (permissions).

| # | Requirement | Steps | Expected result | Pass |
|---|---|---|---|---|
| 1 | FR-01 | Sign up as owner with name, phone, district, password | Account created, Home opens | ☐ |
| 2 | FR-01 | Sign up again with the same phone | "This phone number already has an account" | ☐ |
| 3 | FR-01 | Sign up as vet without a registration number | Error asks for the number | ☐ |
| 4 | FR-02 | Log in with a wrong password 5 times | Account locked for 15 minutes | ☐ |
| 5 | FR-02 | Admin disables an account, then that user logs in | "This account is disabled" | ☐ |
| 6 | FR-03 | Owner opens `admin.html` and `vet.html` | Redirected to Home | ☐ |
| 7 | FR-04 | Add a pet of each species (dog, cat, cow, goat, bird, horse, other) | Each gets a unique Pet ID | ☐ |
| 8 | FR-04 | Delete a pet, add another | The new pet gets a new ID; the old ID is not reused | ☐ |
| 9 | FR-05 | Open another owner's passport link | "Pet not found" | ☐ |
| 10 | FR-06 | Add a vaccine | Shows Unverified; Edit and Delete work | ☐ |
| 11 | FR-06 | Vet verifies it, owner tries to edit | No Edit/Delete buttons; the system refuses changes | ☐ |
| 12 | FR-07 | Add a vaccine due in 3 days | Reminder appears on Home and in the bell; editing the date replaces it; deleting removes it; no duplicates | ☐ |
| 13 | FR-08 | Open Home | Pets, upcoming/overdue reminders, recent notifications, newest urgent request in my district | ☐ |
| 14 | FR-09 | Trigger reminder, urgent request, verification, acceptance, closure, vet decision | A notification for each; "Mark all read" works | ☐ |
| 15 | FR-10 | Register a cow as donor | Refused (dogs and cats only) | ☐ |
| 16 | FR-10 | Register a dog that is too light / overdue for vaccines / unwell / donated recently | Each failing item shows unticked; registration refused | ☐ |
| 17 | FR-10 | Admin changes a donor limit in Settings | New limit applies on the next page load | ☐ |
| 18 | FR-11 | Update, then withdraw a donor | Details change; withdrawn pet gets no further alerts | ☐ |
| 19 | FR-12 | Post a request with a missing clinic name or bad phone | Clear error message | ☐ |
| 20 | FR-13 | Open Urgent requests, use district and species filters | Open requests only, newest first, filters work | ☐ |
| 21 | FR-14 | Post a request; check a donor with two matching dogs | That owner gets exactly one notification | ☐ |
| 22 | FR-15 | Owner with two eligible dogs accepts | Asked which pet will respond | ☐ |
| 23 | FR-16 | Before accepting, look at the page | Requester phone not visible anywhere | ☐ |
| 24 | FR-16 | After accepting | Donor sees requester phone; requester sees donor name, pet and phone | ☐ |
| 25 | FR-17 | Requester closes the request | Status Closed; accepted donors notified | ☐ |
| 26 | FR-17 | Post a 4th open request | Refused ("already have 3 open requests") | ☐ |
| 27 | FR-17 | Open a request older than 48 hours | Shown as closed, closed formally when its owner opens the site | ☐ |
| 28 | FR-17 | Try to respond to your own request | No response button; the system refuses | ☐ |
| 29 | FR-18 | Vet searches a Pet ID | Sees pet, owner name and district, vaccines; no owner phone, no other pets | ☐ |
| 30 | FR-18 | Vet verifies a record | Name and date saved; owner notified; record locked | ☐ |
| 31 | FR-19 | Admin approves, rejects, suspends a vet | Status changes; the vet is notified | ☐ |
| 32 | FR-19 | Admin closes and removes a request; enables/disables users | Done and listed in the audit log | ☐ |
| 33 | FR-19 | Admin tries to edit a pet or vaccine | Not possible | ☐ |
| 34 | FR-20 | New owner with no data visits every page | Helpful empty-state messages | ☐ |
| 35 | NFR | Use the site on a phone | No sideways scrolling; usable | ☐ |
