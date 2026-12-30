# Quickstart: Vendor Shop Profiles

Validate shop profile create/edit, public view, and admin-only verification.

## Prerequisites

- Node.js 20
- Dependencies installed with `npm install`
- Environment values for the session secret, seeded vendor passwords, and the
  seeded admin password, stored outside version control

See [data-model.md](./data-model.md) for field rules and
[contracts/](./contracts/) for routes and actions.

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Seeded accounts used by these checks:

- Vendor A: creates and edits a shop profile
- Vendor B: used to prove a vendor cannot edit another vendor's profile
- Admin: used to toggle verification

## Validation scenarios

### 1. Create and update a shop profile

1. Sign in as Vendor A.
2. Save plaza name, shop number, and zone Trade Fair.
3. Change the shop number and save again.

Expected: the profile is owned by Vendor A, starts unverified, and later shows
the updated shop number. Completing create takes under 3 minutes.

### 2. Profile validation

1. As Vendor A, try to save with a missing plaza, whitespace-only shop number,
   or a zone other than Trade Fair or Balogun.

Expected: the profile is not saved, or previous details remain, and the vendor
is told what to fix.

### 3. Unsigned and non-owner refusal

1. Sign out and try to open the vendor shop form.
2. Sign in as Vendor B and try to change Vendor A's profile.

Expected: no unauthorized profile is created or changed.

### 4. Admin verification toggle

1. Sign in as Admin.
2. Turn verification on for Vendor A's shop.
3. Open the public shop profile.
4. Turn verification off and open the profile again.

Expected: the badge appears only while the shop is verified.

### 5. Vendor cannot self-verify

1. Sign in as Vendor A.
2. Confirm the vendor shop form has no verification control.
3. Attempt a verification change as Vendor A, including a tampered request if
   available.

Expected: verification stays unchanged and the badge does not appear from a
vendor action.

### 6. Public shop view

1. Open Vendor A's shop as a visitor while unverified, then after admin
   verification.
2. Open a vendor with no shop profile.

Expected: visitors see plaza, shop number, and zone. The badge appears only
when verified. A missing profile is reported as unavailable.

### 7. Desktop, mobile, and keyboard

1. Repeat profile save and admin toggle at a desktop width and a mobile width.
2. Complete the forms with the keyboard.

Expected: the flows work in both viewports, and controls and the badge have
readable labels.

## Done gate

```bash
npm run lint
npm run build
```

Both commands must pass, and the scenarios above must match
[spec.md](./spec.md).
