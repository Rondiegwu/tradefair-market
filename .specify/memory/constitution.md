<!--
Sync Impact Report
- Version change: unratified template → 1.0.0
- Modified principles: template placeholders replaced with ratified principles
  - [PRINCIPLE_1_NAME] → I. Spec-Driven Delivery
  - [PRINCIPLE_2_NAME] → II. Type Safety
  - [PRINCIPLE_3_NAME] → III. Next.js Platform Conventions
  - [PRINCIPLE_4_NAME] → IV. Simplicity
  - [PRINCIPLE_5_NAME] → V. Accessible, Responsive UI
  - (added) VI. Security and Privacy
- Added sections: Marketplace Requirements, Development Workflow, Governance
- Removed sections: none
- Follow-up TODOs: none
-->

# Tradefair Market Constitution

## Core Principles

### I. Spec-Driven Delivery
Every product feature MUST start as a Spec Kit specification and proceed through
plan, tasks, and implementation. Code changes that add or alter user-facing
marketplace behavior MUST trace to an approved spec. The spec is the source of
truth for scope, acceptance, and independent user journeys.

Rationale: Tradefair Market is a buyer–seller marketplace. Spec-driven delivery
keeps listing, discovery, trade, and account work explicit before implementation.

### II. Type Safety
Application code MUST use TypeScript with `strict` mode enabled. Public
functions, React props, route data, and marketplace domain objects MUST have
explicit types. `any`, unchecked assertions, and other untyped escape hatches
MUST NOT be introduced unless a spec or plan records the justification.

Rationale: Listings, ownership, and payments fail in costly ways when types are
loose. Strict typing makes those contracts reviewable.

### III. Next.js Platform Conventions
Features MUST follow the App Router conventions of the Next.js version installed
in this repository. Before writing Next.js code, implementers MUST read the
relevant guide in `node_modules/next/dist/docs/` and MUST heed deprecation
notices. Server and Client Component boundaries, routing, caching, and data
fetching MUST match those installed docs.

Rationale: This Next.js release has breaking changes versus older training
material. The installed docs are the authority for platform behavior.

### IV. Simplicity
Implementations MUST start with the smallest design that satisfies the current
spec. Extra services, abstractions, state libraries, and infrastructure MUST NOT
be added until a spec requires them. Complexity that remains MUST be justified
in the plan.

Rationale: The product is early. YAGNI keeps the marketplace understandable and
avoids architecture that no current journey needs.

### V. Accessible, Responsive UI
User-facing pages MUST be usable on desktop and mobile viewports. Interactive
controls MUST be keyboard reachable, MUST expose accessible names, and MUST
preserve visible focus. Text and controls MUST remain readable against their
background. Images that convey listing or account meaning MUST have text
alternatives.

Rationale: Buyers and sellers discover and trade goods through the UI. Access
and layout failures block the core marketplace journeys.

### VI. Security and Privacy
Authentication, authorization, listing ownership, and payment flows MUST fail
closed. Secrets MUST stay in server-side configuration and MUST NOT appear in
client bundles, logs, or committed files. Personal data MUST be collected only
for a stated marketplace purpose and MUST NOT be exposed to unauthorized users.

Rationale: A marketplace holds account, listing, and payment data. Default-deny
security protects buyers and sellers.

## Marketplace Requirements

Tradefair Market is a marketplace where buyers and sellers list, discover, and
trade goods. These domain rules are mandatory for every related feature:

- Listing truth: Every listing MUST identify its owning seller and MUST present
  the goods accurately. Title, description, price, availability, and media MUST
  match the seller's submitted offer. Anonymous or unowned listings MUST NOT be
  published.
- Authorization: A user MUST only create, edit, or remove their own listings and
  account data. Buyer actions MUST NOT mutate another user's listing or account.
  Server-side checks MUST enforce this even when the UI hides the action.
- Payments: Charges, refunds, and payouts MUST be explicit to the parties
  involved, MUST be recorded in an auditable ledger or equivalent record, and
  MUST NOT fail silently. A payment error MUST surface a recoverable state to
  the user and MUST leave balances consistent.
- Trust and safety: The product MUST provide a way to report listings or users
  that appear fraudulent, prohibited, or abusive. Reported items MUST be
  reviewable by an authorized operator. The platform MUST NOT facilitate trade
  that the product rules mark as prohibited.

## Development Workflow

Feature work MUST follow Spec Kit: specify, clarify when needed, plan, tasks,
then implement. Plans MUST include a Constitution Check and MUST record any
justified exception.

A feature is done only when all of the following are true:

- The implementation matches the approved spec and this constitution.
- `npm run lint` passes.
- `npm run build` passes.

Reviews MUST reject changes that skip the spec trail, weaken type safety, ignore
installed Next.js docs, add unjustified complexity, regress accessibility, or
violate marketplace security and domain rules.

## Governance

This constitution supersedes other project practices when they conflict.
Amendments MUST update this file, MUST include a Sync Impact Report for review,
and MUST bump `CONSTITUTION_VERSION` using semantic versioning:

- MAJOR: Backward incompatible principle removals or redefinitions.
- MINOR: New principle or section, or materially expanded guidance.
- PATCH: Clarifications, wording, typo fixes, and other non-semantic edits.

`RATIFICATION_DATE` is the original adoption date. `LAST_AMENDED_DATE` MUST be
updated on every amendment. Compliance review is required on every feature plan
and on every change that touches listings, accounts, authorization, payments, or
trust and safety. Complexity MUST be justified against Principle IV. Runtime
Next.js guidance lives in `AGENTS.md` and the installed Next.js docs.

**Version**: 1.0.0 | **Ratified**: 2026-12-30 | **Last Amended**: 2026-12-30
