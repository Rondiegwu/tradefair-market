# Feature Specification: Vendor Shop Profiles

**Feature Branch**: `002-vendor-shop-profiles`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Core Functionality: Enable vendor shop profiles tied to physical market plazas. Key Attributes: Track plaza names, shop numbers, market zones (Trade Fair or Balogun), and admin toggle switches for verification status. Operational Flow: Ensure verification badges are restricted to admin controls to prevent trader self-verification."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and update a shop profile (Priority: P1)

A signed-in vendor records the physical shop tied to their marketplace account.
The profile names the plaza, shop number, and market zone, which must be either
Trade Fair or Balogun. The vendor can later correct those details. A vendor
cannot create or change another vendor's shop profile.

**Why this priority**: Shop profiles are the core of this feature. Without a
plaza, shop number, and zone, buyers cannot place the vendor in a real market.

**Independent Test**: Sign in as a vendor, save a shop profile with plaza name,
shop number, and zone Trade Fair, then change the shop number and confirm the
updated profile. Sign in as a second vendor and confirm they cannot change the
first vendor's profile.

**Acceptance Scenarios**:

1. **Given** a signed-in vendor with no shop profile, **When** they enter a
   plaza name, shop number, and zone Trade Fair or Balogun and save, **Then**
   the profile is stored as owned by that vendor and starts unverified.
2. **Given** a signed-in vendor with a shop profile, **When** they change the
   plaza name, shop number, or zone and save, **Then** the profile shows the
   updated details and stays unverified unless an admin has already verified it.
3. **Given** a signed-in vendor, **When** they try to save a profile with a
   missing plaza name, shop number, or zone, or with a zone other than Trade
   Fair or Balogun, **Then** the profile is not saved and the vendor is told
   which details are missing or invalid.
4. **Given** a visitor who is not signed in, **When** they try to create or
   edit a shop profile, **Then** they are refused and no profile is created or
   changed.
5. **Given** a signed-in vendor on a desktop or mobile screen, **When** they
   create or update a shop profile using the keyboard or on-screen controls,
   **Then** they can complete the flow and every control has a readable label.

---

### User Story 2 - Admin verification toggle (Priority: P2)

An admin reviews vendor shop profiles and turns verification on or off. Only an
admin can change verification. A verified shop shows a verification badge. A
vendor cannot verify their own shop, even if they try to submit a verification
change themselves.

**Why this priority**: Verification is a trust signal. If traders can award
their own badge, the badge has no meaning.

**Independent Test**: As an admin, verify a vendor shop and confirm the badge
appears. As that vendor, attempt to change verification and confirm the status
and badge stay under admin control. As the admin, turn verification off and
confirm the badge disappears.

**Acceptance Scenarios**:

1. **Given** a signed-in admin viewing an unverified shop profile, **When**
   they turn verification on, **Then** the shop is verified and a verification
   badge is shown on that shop.
2. **Given** a signed-in admin viewing a verified shop profile, **When** they
   turn verification off, **Then** the shop is unverified and the verification
   badge is no longer shown.
3. **Given** a signed-in vendor, **When** they try to verify or unverify their
   own shop or another vendor's shop, **Then** the change is refused and the
   verification status stays unchanged.
4. **Given** a visitor or a signed-in vendor who is not an admin, **When** they
   try to open admin verification controls, **Then** they are refused and no
   verification status changes.

---

### User Story 3 - View a vendor shop profile (Priority: P3)

A visitor opens a vendor's shop profile and sees the plaza name, shop number,
and market zone. If an admin has verified the shop, the visitor also sees the
verification badge. Unverified shops remain visible without a badge.

**Why this priority**: Buyers need to see where the shop sits in the physical
market and whether the marketplace has verified it.

**Independent Test**: Open a verified shop as a visitor and confirm plaza, shop
number, zone, and badge. Open an unverified shop and confirm the same location
details appear without a badge.

**Acceptance Scenarios**:

1. **Given** a verified shop profile, **When** a visitor opens it, **Then**
   they see the vendor, plaza name, shop number, market zone, and verification
   badge.
2. **Given** an unverified shop profile, **When** a visitor opens it, **Then**
   they see the vendor, plaza name, shop number, and market zone, and they do
   not see a verification badge.
3. **Given** a vendor with no shop profile, **When** a visitor tries to open
   that vendor's shop profile, **Then** they are told the shop profile is not
   available.

---

### Edge Cases

- What happens when plaza name or shop number is only spaces? The profile is
  treated as missing that detail and cannot be saved.
- What happens when a vendor already has a shop profile and tries to create a
  second one? The existing profile is kept, and the vendor is directed to edit
  that profile.
- What happens when a vendor edits plaza, shop number, or zone after the shop
  was verified? The location details update. Verification stays as the admin
  last set it, unless an admin turns it off.
- What happens when an admin toggles verification for a shop that does not
  exist? The change is refused and no profile is created.
- What happens when two admin verification changes overlap? The shop shows the
  last successfully saved verification status and badge state.
- What happens when a vendor tries to set verification through a hidden or
  altered form field? The verification status does not change.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow only signed-in vendors to create a shop
  profile for their own account.
- **FR-002**: The system MUST allow a vendor to own at most one shop profile.
- **FR-003**: A shop profile MUST record plaza name, shop number, and market
  zone.
- **FR-004**: Market zone MUST be either Trade Fair or Balogun.
- **FR-005**: Vendors MUST be able to update the plaza name, shop number, and
  market zone of their own shop profile.
- **FR-006**: The system MUST refuse any create or edit of a shop profile by
  someone who does not own it.
- **FR-007**: A new shop profile MUST start unverified.
- **FR-008**: Only a signed-in admin MUST be able to turn verification on or
  off.
- **FR-009**: The system MUST refuse any verification change submitted by a
  vendor, visitor, or other non-admin.
- **FR-010**: A verified shop MUST show a verification badge to visitors and
  to the owning vendor.
- **FR-011**: An unverified shop MUST NOT show a verification badge.
- **FR-012**: Visitors MUST be able to view a saved shop profile's vendor,
  plaza name, shop number, and market zone.
- **FR-013**: The system MUST tell the user, in plain language, when a save or
  verification change cannot be completed and MUST keep previously saved
  details.
- **FR-014**: Shop profile and admin verification screens MUST be usable on
  desktop and mobile, including keyboard use and readable labels for controls
  and the verification badge.

### Key Entities

- **Vendor**: A signed-in marketplace seller who may own one shop profile. Key
  attributes: identity shown on the shop profile.
- **Admin**: A signed-in operator who can change shop verification. Key
  attributes: admin authority, distinct from vendor accounts.
- **Shop profile**: A vendor's physical market stall. Key attributes: owning
  vendor, plaza name, shop number, market zone, verification status.
- **Market zone**: The market area of the shop. Allowed values: Trade Fair,
  Balogun.
- **Verification badge**: A visible mark shown only while an admin has the
  shop verified.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A signed-in vendor can create a complete shop profile in under 3
  minutes.
- **SC-002**: 90% of vendors can save a complete shop profile on the first
  attempt without help.
- **SC-003**: After an admin turns verification on or off, the badge state on
  the shop profile matches that choice on the next view.
- **SC-004**: 100% of vendor or visitor attempts to change verification are
  refused, and the verification status remains unchanged.
- **SC-005**: 100% of saved shop profiles show the plaza name, shop number,
  and market zone submitted by the owning vendor.
- **SC-006**: Vendors and admins can complete profile and verification actions
  on both a desktop viewport and a mobile viewport.

## Assumptions

- Vendors are the existing signed-in sellers; vendor registration is out of
  scope.
- Each vendor has at most one shop profile in this feature.
- Plaza names and shop numbers are free-text values supplied by the vendor;
  this feature does not maintain a separate plaza directory.
- Unverified shop profiles are visible to visitors, without a verification
  badge.
- Editing location details after verification does not by itself remove
  verification; only an admin can change verification.
- Admin accounts already exist or can be seeded for this feature; admin
  registration and a full admin console beyond verification toggles are out of
  scope.
- Linking shop profiles onto listing pages is out of scope except that a shop
  profile must be viewable on its own.
- Search, maps, payments, and listing create/edit remain outside this feature.
- Standard web session sign-in is sufficient.
- Users have a stable internet connection while managing or viewing shop
  profiles.
