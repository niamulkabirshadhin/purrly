# Data model (database design, SRS 1.5 and section 4.2)

Purrly stores data in Cloud Firestore. The SRS names MySQL; the same entities and relationships are kept, written as Firestore collections.
The Laravel + MySQL version in `alternative-laravel-mysql/` implements the relational form of the same model.

| Entity (relational table) | Firestore path | Key fields | Relationship |
|---|---|---|---|
| USER | `users/{uid}` | name, phone (unique, via Auth login ID), district, role (owner/vet/admin), regNo, vetStatus, enabled | 1 user has many pets, requests, notifications |
| (credentials) | Firebase Authentication | login ID `phone@phone.purrly.app`, hashed password | 1 per user; stores no passwords in Firestore |
| PET | `pets/{PET-0001}` | ownerId, name, species, dob, ownerName, ownerDistrict | belongs to USER; has many VACCINE; has 0..1 DONOR |
| VACCINE | `pets/{petId}/vaccines/{id}` | name, given, due, status (unverified/verified), verifiedBy, verifiedById, verifiedAt | belongs to PET |
| DONOR | `donors/{petId}` | ownerId, species, district, weight, lastDonation, active | 1:1 with PET |
| BLOOD_REQUEST | `requests/{id}` | requesterId, species, district, clinic, notes, status (open/closed), createdAt, closedAt | belongs to USER (owner or vet) |
| (protected contact) | `requests/{id}/private/contact` | requesterId, phone | 1:1 with BLOOD_REQUEST; rules hide it (FR-16) |
| REQUEST_RESPONSE | `requests/{id}/responses/{donorUid}` | userId, status (accepted/declined), petId, petName, ownerName, ownerPhone | one per donor per request |
| NOTIFICATION | `notifications/{userId_key}` | userId, type, title, body, key, vaccineId, read, createdAt | belongs to USER; deterministic id prevents duplicates (FR-07, FR-14) |
| AUDIT_LOG | `auditLogs/{id}` | actorId, by, text, at | written only by admins (FR-19) |
| SETTINGS | `meta/settings` | donor limits, maxOpenRequests, autoCloseHours, reminderDays, vetConfirmedBy/On | edited by admins (FR-10, FR-17) |
| ID COUNTER | `meta/counters` | petSeq | only ever +1, so a Pet ID is never reused (FR-04) |

## Rules that protect the data
See `firestore.rules`. Summary: owners reach only their own pets; Verified records are read-only; approved vets open a pet by ID
(no owner phone, no listing of other pets); the requester's phone is readable only by the requester, an admin or an accepted donor;
only admins approve vets, enable/disable accounts, change settings and write the audit log; nobody can create an admin from the website.

## Scheduled jobs (SRS 1.5)
No server means no timer. These run in the browser when someone opens the site: vaccine reminders (3 days before due), closing
requests older than the auto-close limit, and removing duplicate alerts. The Laravel version runs them as a real scheduled command.
