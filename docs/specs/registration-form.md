# Spec: Registration form (goal 4: the registration behind a personal link)

> Status: Draft, 2026-12-09; amended 2026-12-10 with the knotum API's answers, three rounds, and 2026-12-12 with its
> answers to A-R14 and A-R15 (its `registration.md`, draft, knotum/api #329); the maintainer answered the open questions
> on 2026-12-12 ([_Decided by the maintainer_](#decided-by-the-maintainer)). No slice started. This spec is the decision
> record for the website's forms of goal 4. Can start now: F1; F2 waits for the admin app's U2. Phase R waits for the
> knotum API: R2 and R3 for its RG-4 (lookup and submit), R3 also for its RG-13 (the required consents; RG-4b and RG-4c
> add the answers back and the answer to a lost first submit), R4 for its RG-6 (the takeover), its RG-20 (the subject
> aliases, A-R14, which the maintainer enters before R4) and its own questions Q4, Q13 and Q14, before which no client
> gets `registration:submit`; RG-1 to RG-4 start before the roadmap's goal 3 only with a yes to its Q12. Phase R also
> waits for S1 and S4 of the [admin app](admin-app.md), and R4 for the admin's goal-4 amendment, which creates
> registrations and sends their links (next step after this spec), for the privacy policy's draft PR (Q7), and for the
> maintainer's check of Traefik's access logs and Cloudflare's retention of request URLs (Q6).
> Builds on the maintainer's [roadmap](../admin/roadmap.md) (goal 4, "knotum Site - forms" and "Modular"), the D1
> mockup `F-Anmeldungen.dc.html` (the answers the maintainer reads) and A1's first-meeting card, the booking's field
> definition (`apps/marketing/src/modules/booking/model/`), [`documents.md`](documents.md) E-15 for legal-text
> versions, and the admin app's `@knotum/server` and `@knotum/api-client`.

## Problem statement

A new family reaches the first invoice today through the first-meeting booking, a third-party form (Microsoft Forms,
named in the privacy policy) and the maintainer retyping its answers. The roadmap's goal 4 ends that: the family
fills in one form on the website, the knotum API stores the answers in full, and the maintainer takes them over into
a student without retyping.

- **No form asks the school year or the school type.** The maintainer asks them in the first meeting's call or reads
  them from its note; the first-meeting form stays as it is (Q10), so the registration is where the site asks them.
- **The field definition is bound to the booking.** `FieldDef.target` is a required `CalTarget`, the value schemas
  are a hard-coded map of the two booking events, a value is a string or a list of strings, and the renderers,
  `FieldControl` and the form hook live in the booking module, whose internals no other module may import.
- **The form lacks parts a registration needs:** a checkbox with a boolean value, a consent that knows its legal
  text, fields shown on a condition, a select with an empty state, error messages on every widget, form sections.
- **No version of a consent is recorded.** The booking sends `agbVersion` to Cal.com as metadata; nothing records
  the privacy policy or the withdrawal notice the family saw.
- **A personal link has no counterpart.** The site sets no cookie (its privacy policy says so), Umami counts every
  path of every page (`components/analytics/umami.tsx` in the root layout), and the knotum API logs every request
  path, so a token in any URL would reach the analytics or a log.

## Goals

1. The registration form behind a personal link: student (school year and school type included), contact, billing
   address, Discord or Teams, and the consents to the AGB, the privacy policy and the withdrawal notice, each stored
   with the version of its legal text.
2. Modular: every field is one entry in one definition, read by rendering, validation and the stored answers. A new
   field with an existing target, or with none, reaches the knotum API without a change there; a new target is a new
   value of the API's enum.
3. "du" in the form, "Sie" in the legal texts.
4. After the link's first request the token is in no URL, no log line of the site or the API, no analytics event and
   no referrer.

**Done when** (roadmap, goal 4, with D1 in the admin): a new family goes from the first meeting to its first invoice
without a third-party form and without retyping. Accepted gaps: the maintainer types the first meeting's data into the
registration's prefill (A-R5; a prefill from the Cal.com booking is the API's P2); until the API's RG-11 (after its
RG-SP1, RG-9, RG-10 and SF-PAY, pending its Q1) the maintainer creates the payer's sevDesk contact by hand (name,
address, e-mail) and links it, as billing writes no draft without a linked contact; the invoice e-mail reaches the CRM
at takeover already, labelled `invoices`, which billing's proposed M13 takes as the recipient (A-R12); school year and
school type stay in the answers, until goal 5 if the API's Q2 is answered as proposed.

## Non-goals

- D1, D2, taking a registration over and confirming the contract: the admin app's goal-4 amendment. This spec fixes
  only the answers the admin reads and what it hands over (_Hand-off to the admin_).
- Creating a registration and sending its link (the maintainer, in A1 or D1); e-mail sending (the roadmap's optional
  Microsoft 365 mail, the API's RG-P1-1, pending its Q5).
- A family login or account.
- Changing the legal texts in a slice: the privacy policy's changes (Q7) are a draft PR of their own in
  `packages/documents`, whose wording the maintainer approves.
- Prices, rates and billing modes: the maintainer sets them at takeover; the family is never asked.
- A booking change: the first-meeting form (`kennenlernen`) and the paid-lesson form (`nachhilfe`) stay as they are,
  and no Cal.com setting changes (Q10); only their form core moves (RF-03).

## Decisions

| #     | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Date                                                   |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| RF-01 | One definition per form, read by rendering, validation and the stored answers; a new field is one entry plus its label and target (roadmap, "Modular").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 2026-12-09, maintainer (roadmap)                       |
| RF-02 | "du" in every text of the form; the legal texts keep "Sie" and are linked, never quoted or paraphrased. Consent labels speak in the first person, so neither form of address meets the other. The one exception to "never paraphrased" is a statutory declaration the form must state itself (the early-start request, Q3).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-12-09, roadmap; labels maintainer 2026-12-12 (Q3) |
| RF-03 | The form core moves out of the booking: the field model and the generic schema into `apps/marketing/src/lib/forms/`, the renderers, `FieldControl`, `groupFields` and the event-agnostic part of the form hook into `components/forms/`; `FieldDef` becomes generic over its target. The booking keeps `CalTarget`, its configuration, its checks, its mapping, its anti-spam and its submission hook. A refactor: nothing a visitor sees changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-12-09, this spec                                  |
| RF-04 | New in the core: the kinds `select`, `checkbox` and `consent`; `FieldValue = string \| string[] \| boolean`, `emptyValueFor(checkbox) = false`, `required` on a checkbox or consent means `=== true`; `when: { key, is }` with `is` a string, a list of strings or a boolean; a field whose controller is hidden is hidden too, and a hidden field is neither validated nor sent; sections with a heading; per-field messages through a form-level `showErrors`, off by default, so the booking passes nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-12-09, this spec                                  |
| RF-05 | A module `apps/marketing/src/modules/registration/` after the module rules; its definition in `model/form.ts`, its texts in `content/registration.ts`, the route `registration: "/anmeldung"` in `routes` and `unlistedRoutes`; the form's id is `anmeldung` (the API's pattern `^[a-z0-9][a-z0-9-]{0,63}$`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-12-09, this spec; amended 2026-12-10              |
| RF-06 | The stored answers are a snapshot: per visible field its key, section, label, value, the value's display text and its target, plus the form's id and version. The admin reads labels and targets from the snapshot, never from the site's code, so an old registration still reads right after the form changed; no package shares the definition. Every field of the registration has a section, as the API requires one (1 to 100 characters; `section` stays optional for the booking); an empty value (an empty string or list) goes with `target: null`, so the API's check of a target's kind never sees one; the site's `maxLength` and `maxItems` stay within the API's bounds in `openapi.json` (a value of 2000 characters, a list of 20 times 200, label 300, display 2000, 100 answers, 64 KiB), and each field's within its target's kind: a name 200 characters, `student.grade` and `payer.address.postal_code` 20, `student.school_type`, `student.discord_name` and `payer.address.city` 100, `payer.address.street` 200, `student.subjects` 10 titles. **Amended 2026-12-10** (A-R2).                                                                                                   | 2026-12-10, this spec; A-R2                            |
| RF-07 | The target vocabulary ("where it goes when the student is created") is part of the API's contract, an enum in `openapi.json` named by the API (`RegistrationTarget`, its decision K); a field without a target is kept in the answers only. `model/form.ts` is client-safe and takes the type with `import type` only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-12-10, the API's draft; A-R3                      |
| RF-08 | The form version is computed: the first 12 hex digits of SHA-256 over the definition's canonical JSON (keys, kinds, labels, options, conditions, targets), on the server; no version to bump by hand. It pins the wording of every label, the consent labels included.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-12-09, this spec                                  |
| RF-09 | A consent is `{kind: accepted \| acknowledged \| requested_early_start, document, version, effective_date}`, `document` a slug of `@knotum/documents/meta` except `impressum`, read on the server at submit; the early-start request records the `widerruf` version. The form sends the versions it showed, the early-start request only when the family ticked it in this submit (Q3); a mismatch sends nothing. The API appends a consent per pair of kind and document when its version or date changed, and never replaces or withdraws one: a pair a submit leaves out stays current, so an early-start request ticked once stays; taking it back before takeover is a message to the maintainer, who declines the registration and creates a new one, as no consent kind withdraws it (Q3). No IP address, no user agent.                                                                                                                                                                                                                                                                                                                                                                           | amended 2026-12-10; maintainer 2026-12-12 (Q3)         |
| RF-10 | The personal link `/anmeldung/<token>` is a catch-all route handler (`app/anmeldung/[...token]/route.ts`): with exactly one segment of the token's shape (`^rg_[A-Za-z0-9_-]{43}$`, A-R7) it looks the token up at the API and sets the cookie (`__Secure-knotum-anmeldung` in production, `knotum-anmeldung` in development; `HttpOnly`, `Secure` in production, `SameSite=Lax`, `Path=/anmeldung`, no `Max-Age`) when the API answers `200` or `409 registration_closed`, never on `409 registration_submitted` (from the API's RG-4c), which would replace the submitting browser's rotated token; then it answers an explicit `303` with the relative `Location: /anmeldung?link=ok` when it set the cookie, `/anmeldung?link=eingegangen` for `409 registration_submitted` (an existing cookie stays), `/anmeldung?link=ungueltig` for a malformed token, a `404` or a `422`, and `/anmeldung?link=fehler` for a `401`, a `403`, a `429`, a `5xx`, a timeout or the site's own lookup limit, with `Cache-Control: no-store` and `Referrer-Policy: no-referrer`. No HTML renders under `/anmeldung/`. Without the API's environment the handler sets no cookie, so the cookie goes live only with R4. | amended 2026-12-10; maintainer 2026-12-12 (Q6)         |
| RF-11 | `/anmeldung` is unlisted (`unlistedRoutes`, `pageMetadata({ unlisted: true })`: `noindex`, robots `Disallow`, outside the sitemap), its title and Open Graph data are generic, `Referrer-Policy: no-referrer` comes from a `headers()` entry for `/anmeldung/:path*` after the shared headers, and Next's dynamic default sets `Cache-Control: no-store`. `UmamiAnalytics` becomes a client component that skips its script when `usePathname()` starts with `/anmeldung`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-12-09, this spec                                  |
| RF-12 | The site calls the knotum API on the server only, through `@knotum/api-client` with a client of its own that holds only `registration:submit`; the token travels only in request bodies, never in a URL the site requests; the browser never talks to the API.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-12-09, this spec; A-R1                            |
| RF-13 | No honeypot and no time trap on the registration: the token and the rate limits are the gates, and a hidden field on a long address form invites autofill that would block a real family. Two limiters from `@knotum/server` per client key, one for submits and one for lookups; no window longer than 24 hours, keys in memory only (the privacy policy's promise).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-12-09, this spec                                  |
| RF-14 | Success only once the API confirmed the submit. One `[registration] <outcome>` log line per attempt with the `x-request-id` sent to the API, the `registration_id` when the API returned one, the HTTP status and the API's error `code` - never `detail`, a name, an answer or the token; the catch path logs only the error's class name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-12-09, this spec; amended 2026-12-10              |
| RF-15 | One page with sections, not a multi-step wizard; prefilled first-meeting data is editable; errors name the open fields as the booking does, and each field shows its message after the first submit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-12-12, maintainer (Q1)                            |
| RF-16 | A rejected server-action call (a deploy changed the action's id while the family was filling in) is its own outcome: "the site was updated, reload the page", never a retry. The answers do not survive the reload: no answer is stored in the browser (Q9).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-12-09, this spec; maintainer 2026-12-12 (Q9)      |

## Rules of the arc

- **No personal data outside the API call.** The answers leave the server only to the knotum API; no log line,
  analytics event, error report or cache holds them. Tests and stubs use synthetic families only.
- **The token is a credential.** `readRegistrationToken()` (`server/cookie.ts`) checks the shape
  (`^rg_[A-Za-z0-9_-]{43}$`) on every read, page and action alike, and treats a malformed value as no cookie; the
  token goes to the API in a body, nothing else.
- **The definition is the only place a field is declared.** No field-specific branch in validation, rendering or
  the answers builder; a condition or a consent is a property of the definition.
- **Legal texts are linked, never changed by a slice.** Consents link the PDFs (`TextLink` to `pdfPaths.<slug>`),
  which download and never unmount the form; the privacy policy changes only through Q7's own draft PR, and any other
  wording that touches a legal text goes to the maintainer first.
- **Visible text lives in `content/`** (`registration.ts` for the form; `booking.ts` stays the booking's).
- **The booking does not change** while the core moves (RF-03): its tests pass with import paths changed only, and
  `just ratchet` stays unchanged (the staggered `style` moves once into the shared field list).

## Target shape

```text
apps/marketing/src/
  lib/forms/                        the field model (moved from modules/booking/model, generic)
    fields.ts                       FieldKind, FieldOption, FieldDef<Target>, FieldValue, sections, conditions
    schema.ts                       fieldValueSchema, MalformedSubmissionError, formValuesSchema(fields),
                                    invalidFieldLabels(fields, values), visibleFields(fields, values)
    consent.ts                      consent fields, the versions shown, the stale check
  components/forms/                 moved from modules/booking/components
    field-control.tsx               the kind switch, sections, groupFields, the shared stagger, showErrors
    text-field.tsx, chips-field.tsx, radio-field.tsx, select-field.tsx, checkbox-field.tsx, consent-field.tsx
    use-form-values.ts              values, setValue, missing: the event-agnostic part of useBookingForm
  modules/booking/                  keeps CalTarget, config.ts, its checks, mapping.ts, anti-spam, honeypot, cal-client.ts
  modules/registration/
    index.ts                        RegistrationForm, RegistrationState
    server.ts                       openRegistrationLink (the route handler's work), loadRegistration
    model/form.ts                   the definition: sections, fields, targets, consents
    model/answers.ts                the snapshot builder (RF-06), the form version (RF-08)
    model/outcomes.ts               the submit outcomes
    components/                     registration-form.tsx, registration-state.tsx (StatusPage, CenteredState),
                                    use-registration-submission.ts
    server/actions.ts               submitRegistration ("use server")
    server/api.ts                   lookup and submit through @knotum/api-client
    server/cookie.ts                readRegistrationToken, the cookie's attributes
    server/rate-limit.ts, server/log.ts
  components/analytics/umami.tsx    client component, skips /anmeldung
  app/anmeldung/page.tsx            the form or a state, from the cookie
  app/anmeldung/[...token]/route.ts the exchange (RF-10)
  content/registration.ts           every visible text of the form, "du"
apps/marketing/e2e/                 a second Playwright webServer: the stub of packages/api-client/stub
packages/ui/src/forms/              select (empty state, placeholder, required, error), choice-chips and radio-group
                                    (error slot), checkbox (ReactNode label, required, error)
```

### The definition

```ts
// Sketch, not code to copy. Target is a type from @knotum/api-client (RF-07), imported with `import type`.
type FieldDef<Target> = {
  key: string;
  kind:
    | "text"
    | "email"
    | "tel"
    | "textarea"
    | "chips"
    | "radio"
    | "select"
    | "checkbox"
    | "consent";
  label: string;
  section?: string;
  when?: { key: string; is: string | readonly string[] | boolean };
  consent?: {
    kind: "accepted" | "acknowledged" | "requested_early_start";
    document: "agb" | "datenschutz" | "widerruf";
  };
  target: Target | null; // null: kept in the answers only
  // and the booking's: shortLabel, placeholder, hint, half, autoComplete, options, multiple, maxLength, required, format
};
```

### Proposed fields (Q1, Q2)

All of it is what families see; the maintainer said yes to the list, the labels and the options on 2026-12-12 (Q1, Q2,
Q8), with the subjects changed (Q1, A-R14). Targets are the API's `RegistrationTarget` (A-R3, **amended 2026-12-10**;
the declarations' targets A-R15, 2026-12-12); `null` keeps a value in the answers only, for the maintainer to read in
D1. A target's value must have its kind (text of 1 to n characters, one of a choice's values, an e-mail or phone the CRM
accepts, 1 to 10 titles, a boolean for a flag), so an empty value goes with `null` (RF-06). "Prefilled" is the first
meeting's data, typed by the maintainer into the registration (A-R5), the subjects by the site's titles; a prefill value
outside a field's options leaves the field empty.

| Section    | Key                                            | Kind                                                                    | Required             | Shown when                      | Target                                                              |
| ---------- | ---------------------------------------------- | ----------------------------------------------------------------------- | -------------------- | ------------------------------- | ------------------------------------------------------------------- |
| Anmeldung  | `registrant`                                   | radio: "für mein Kind", "für mich" (Q2), no default                     | yes                  | always                          | `registration.registrant` (`guardian`, `student`)                   |
| Anmeldung  | `adult`                                        | checkbox: "Ich bin volljährig"                                          | yes                  | `registrant` is "für mich"      | `registration.declared_adult`                                       |
| Schüler:in | `studentFirstName`, `studentLastName`          | text                                                                    | yes                  | always; prefilled               | `student.firstname`, `student.lastname`                             |
| Schüler:in | `grade`                                        | select: 1 to 13, "Ausbildung", "Studium", "Sonstiges"                   | yes                  | always; prefilled               | `student.grade` (answers only until goal 5)                         |
| Schüler:in | `schoolType`                                   | select: the school types of Q8                                          | yes                  | `grade` is 1 to 13              | `student.school_type` (answers only until goal 5)                   |
| Schüler:in | `subjects`                                     | chips, several, at most 10; the site's titles as labels and values (Q1) | yes                  | always; prefilled               | `student.subjects` (titles, A-R8; aliases, A-R14)                   |
| Kontakt    | `contactFirstName`, `contactLastName`          | text                                                                    | yes                  | `registrant` is "für mein Kind" | `contact.firstname`, `contact.lastname`                             |
| Kontakt    | `contactRelation`                              | radio: "Mutter", "Vater", "anderer Erziehungsberechtigter"              | yes                  | `registrant` is "für mein Kind" | `contact.relation` (`mother`, `father`, `other`)                    |
| Kontakt    | `guardian`                                     | checkbox: "Ich bin erziehungsberechtigt"                                | yes                  | `registrant` is "für mein Kind" | `registration.declared_guardian`                                    |
| Kontakt    | `phone`                                        | tel                                                                     | yes                  | always; prefilled               | `contact.phone`                                                     |
| Kontakt    | `whatsapp`                                     | checkbox: "per WhatsApp erreichbar"                                     | no                   | always                          | `contact.whatsapp` (sets the phone's label)                         |
| Kontakt    | `email`                                        | email                                                                   | yes                  | always; prefilled               | `contact.email`                                                     |
| Rechnung   | `salutation`                                   | radio: "Frau", "Herr", "keine Angabe" (Q1)                              | no                   | always                          | `payer.salutation` (`female`, `male`, `none`; pending the API's Q6) |
| Rechnung   | `street`, `postalCode`, `city`                 | text; the postal code without a German format check                     | yes                  | always                          | `payer.address.street`, `.postal_code`, `.city`                     |
| Rechnung   | `country`                                      | select: "Deutschland", "Österreich", "Schweiz", "anderes Land" (Q1)     | no                   | always                          | `null` until the API's Q9 adds a target                             |
| Rechnung   | `invoiceEmailOther`                            | checkbox                                                                | no                   | always                          | `null`                                                              |
| Rechnung   | `invoiceEmail`                                 | email                                                                   | yes                  | `invoiceEmailOther` is on       | `payer.invoice_email` (label `invoices`, A-R12)                     |
| Rechnung   | `but`                                          | checkbox: "Ich habe einen BuT-Bescheid"                                 | no                   | always                          | `null`                                                              |
| Unterricht | `meetingTool`                                  | radio: "Discord", "Microsoft Teams", no default                         | yes                  | always                          | `student.preferred_meeting_tool` (`discord`, `microsoft_teams`)     |
| Unterricht | `discordName`                                  | text                                                                    | yes                  | `meetingTool` is "Discord"      | `student.discord_name` (answers only)                               |
| Unterricht | `wish`                                         | textarea: times and frequency only (Q8)                                 | no                   | always                          | `null`                                                              |
| Unterricht | `minutes`                                      | radio: 45, 60, 90                                                       | no                   | always                          | `lesson.minutes`                                                    |
| Zustimmung | `agb`, `datenschutz`, `widerruf`, `earlyStart` | consent (Q3)                                                            | yes; `earlyStart` no | always                          | the consent list (RF-09), not a target                              |

With "für mich" the `contact.*` targets map onto the student, who is the payer; with "für mein Kind" the guardian is
contact, payer and contracting party ([AGB § 1(2)](../../packages/documents/content/agb.md)). A payer of another kind (an
authority for BuT, a company) the maintainer sets at takeover. The API sets `parent_of` for "Mutter" and "Vater"
only; another guardian stays in the answers and still pays (`pays_for`, its decisions O and W; Q2). Its takeover
blockers `registrant_missing` and `meeting_tool_missing` clear only by a resubmit, so both fields are required.

### The link and its states

| Request                                       | The site does                                                                                                                                                                                                                                                                                                                                                                                                | The family sees                                                                                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /anmeldung/<token>`                      | RF-10: shape check, lookup limiter, lookup, cookie for `200` or `409 registration_closed` (none for `409 registration_submitted`), `303`                                                                                                                                                                                                                                                                     | -                                                                                                                                              |
| `GET /anmeldung/<a>/<b>`, malformed token     | `303` to `/anmeldung?link=ungueltig`, no lookup, no cookie                                                                                                                                                                                                                                                                                                                                                   | -                                                                                                                                              |
| `GET /anmeldung`, no cookie                   | nothing; with `?link=ungueltig`, `?link=eingegangen` or `?link=fehler` the matching text; with `?link=ok` but no cookie: "your browser blocks cookies"                                                                                                                                                                                                                                                       | "open the link from your newest message again"; for `eingegangen` "received; for changes, write to me"; for `fehler` "not available right now" |
| `GET /anmeldung`, cookie                      | looks the token up (lookup limiter first)                                                                                                                                                                                                                                                                                                                                                                    | per the API's answer:                                                                                                                          |
| - `200`, `open`                               | renders the form with the prefill                                                                                                                                                                                                                                                                                                                                                                            | the form                                                                                                                                       |
| - `200`, `submitted`                          | while the version of the current `accepted agb` or `acknowledged widerruf` differs from `documentVersions`, whatever the token (the lookup does not tell a rotated token from a new link): only the consent section, sent as a consents-only submit (A-R11, Q3); otherwise the form, with the answers for a rotated token from the API's RG-4b (its Q7), else with the prefill, so a change is typed in full | "received" and the form, or "please confirm the changed terms" with the consents                                                               |
| - a link token another browser submitted with | nothing more: a `404` until the API's RG-4c (its Q8), then `409 registration_submitted`                                                                                                                                                                                                                                                                                                                      | until RG-4c as an unknown link; then "received; for changes, write to me"                                                                      |
| - `409 registration_closed`                   | nothing more                                                                                                                                                                                                                                                                                                                                                                                                 | "already taken over or closed", the contact route                                                                                              |
| - `404`: unknown, replaced or expired         | nothing more; the dead cookie stays harmless (a page cannot delete it; the next exchange overwrites it)                                                                                                                                                                                                                                                                                                      | "this link no longer works (expired or replaced): open the newest message, or write to me for a new link"                                      |
| - API down, not configured, limit reached     | nothing                                                                                                                                                                                                                                                                                                                                                                                                      | "not available right now", try later                                                                                                           |

Answers the API returns (`{key, value}`, from RG-4b) are mapped onto the current definition by key; a key it no longer
has is dropped, and, as with the prefill, a value outside the field's current options leaves the field empty.

### Submit

`submitRegistration` runs, in this order: the submit limiter per client key; `readRegistrationToken()` (none:
`no_session`, with the no-cookie text and the values kept); validation against the definition (the same schema as the
client); the consent versions (RF-09, mismatch: `stale_documents`); building the snapshot; one
`POST /api/v1/registrations/submit`. With only the consent section shown, the definition's check runs on that section
alone, the snapshot is skipped, and the request carries `consents` alone, at least one, with no `answers`, `form_id` or
`form_version` (a consents-only submit, A-R11); the stored answers stay. Outcomes:

- `submitted`; the action replaces the cookie when the answer carries `rotated` (a link token's first submit, Q5).
- `validation`: the definition's check, a request-model `422` whose `errors[].loc` is
  `["body", "answers", <index>, ...]` (`server/api.ts` maps the index to the key of the answer it sent there), and,
  from the API's RG-13, `422 registration_consent_missing`, naming the consent. A request-model `422` at any other
  place is `failed`: the site sent a malformed envelope.
- `stale_documents`, `no_session`, `rate_limited`.
- `expired` (`404`), `closed` (`409 registration_closed`), `submit_limit` (`409 registration_submit_limit`: "too many
  changes; write to me for a new link", the values kept).
- `received` (`409 registration_submitted`, from the API's RG-4c): the link rotated at an earlier submit whose answer
  was lost; "received; for changes, write to me". Until RG-4c the same case is `expired`.
- `failed` keeps the values and offers a retry. Only a submit with a rotated token answers the same way when
  repeated; a link token's first submit rotates it, so the client keeps one submit in flight at a time (a double click
  sends once).
- On the client also `reload` (RF-16).

### Hand-off to the admin

What the admin's goal-4 amendment builds on: the snapshot (RF-06), the consent rows (RF-09), and these proposals for
it:

- D1 shows the current consent per pair of kind and document (the read's `current`) and keeps the history; the
  withdrawal notice keeps a row of its own beside the AGB and the privacy policy (D1 shows three, Q3). A family that
  takes an early-start request back before takeover writes to the maintainer, who declines the registration in D1 and
  creates a new one (Q3).
- Before takeover the admin compares the current `accepted agb` and `acknowledged widerruf` with `documentVersions`, as
  the form does. On a mismatch it does not take over but issues a new link (`POST /api/v1/registrations/{id}/link`,
  which ends the old one and the submitting browser's rotated token), and the family confirms again with a consents-only
  submit (the knotum API's decision M); the registration stays `submitted`. After takeover nothing reopens (Q3).
- After the takeover the admin records that the contract confirmation of Q4 was sent:
  `POST /api/v1/registrations/{registration_id}/confirmation` with the channel and an optional `sent_at` (the knotum
  API's decision DD; whether the record is evidence enough is its Q15).
- A takeover onto a reused payer that holds the invoice e-mail under another label, or another e-mail labelled
  `invoices`, is refused with `422 registration_not_takeable` naming the request code `invoice_email_conflict` (the
  API's decision EE); the maintainer settles the label in the CRM. A reused payer that gains a second, unlabelled e-mail
  from `contact.email` has no invoice recipient under billing's proposed M13 until the maintainer labels one `invoices`;
  while sending is on, billing's preview warns `no_invoice_recipient`.
- D1 or A1 creates the registration (`POST /api/v1/registrations` with its `channel`, `whatsapp`, `email` or
  `other`, the optional `first_meeting_on`, which D1 shows as "Kennenlernen am", and the student's first and last name
  in the prefill, subjects by the site's titles, Q1); the admin builds `/anmeldung/<token>` from the token the create
  answers once. A lost link is a new link.
- Until the API's Q9 the admin offers sevDesk's `create` only when the country answer is Germany: the API cannot tell
  a foreign address with a five-digit postal code from a German one.
- The form asks what D1's mockup does not show: the salutation, the country, the BuT answer and the declarations "Ich
  bin volljährig" and the guardian's role, which outlive the clearing as statements (Q2, A-R15). The goal-4 amendment
  puts them to the maintainer as mockup gaps, as the admin's Q16 does for goal 1.
- The maintainer enters the subject aliases (A-R14) before R4, through `PATCH /api/v1/crm/subjects/{subject_id}`
  (`crm:write`); no admin screen calls the CRM's subject routes yet, so the goal-4 amendment adds one or names the tool.

## Requirements

### Phase F - The form core

**F1 - Move the core.** _(now)_

- _Technique:_ RF-03: `lib/forms/fields.ts` and the generic part of `schema.ts` (`fieldValueSchema`,
  `MalformedSubmissionError`, `formValuesSchema(fields)` in place of the hard-coded `valuesSchemas` map,
  `invalidFieldLabels(fields, values)`); `FieldControl`, `groupFields` (now in `booking-form.tsx`), the renderers
  and `use-form-values.ts` into `components/forms/`; the booking imports them. `docs/testing.md` and `AGENTS.md`
  ("Where to look") name the new places.
- _Check:_ `/kontakt#kennenlernen` and `/termin`: both forms look and behave as before.
- _Tests:_ the moved tests, unchanged apart from import paths; none new.
- _Acceptance criteria:_
  - [ ] `just check` green; the booking's tests pass unchanged; `just ratchet` unchanged.
  - [ ] Nothing in `lib/forms/` or `components/forms/` imports from a module.

**F2 - Form widgets in `@knotum/ui`.** _(after F1 and the admin app's U2)_

- _Technique:_ `forms/select` gets an empty state with a placeholder, `required` and `error` (today an unknown value
  shows and checks the first option); `forms/choice-chips` and `forms/radio-group` get an `error` slot wired through
  `aria-describedby`; `forms/checkbox` takes a `ReactNode` label and has `required` and `error`. Stories.
- _Check:_ Storybook: each widget empty, with an error, filled.
- _Tests:_ widgets: the select's empty state and the error announcement of each widget.
- _Acceptance criteria:_
  - [ ] Existing stories and widget tests pass unchanged; `just check` green.

**F3 - New kinds, conditions and sections.** _(after F2)_

- _Technique:_ RF-04: `select`, `checkbox` and `consent` on F2's widgets (a consent renders its label with
  `TextLink` to `pdfPaths.<slug>`); `when` hides a field and its value; sections render a heading and group their
  fields; `showErrors`.
- _Check:_ `/kontakt#kennenlernen` and `/termin` unchanged; the new kinds are seen first in R2's form.
- _Tests:_ registration form (a hidden field is not validated and not sent; a required consent left `false` is a
  validation outcome, not `failed`).
- _Acceptance criteria:_
  - [ ] A required field behind a false condition never blocks a submit (mutation probe).
  - [ ] The booking's forms are unchanged.

### Phase R - The registration

**R1 - Definition and answers.** _(after F3)_

- _Technique:_ RF-05, RF-06, RF-08: `model/form.ts` with the fields of Q1 (the subject chips send the site's titles,
  which the API maps by title or alias, A-R14); `adult` and `guardian` with the targets `registration.declared_adult`
  and `registration.declared_guardian` (A-R15); `model/answers.ts` (snapshot, form version), `content/registration.ts`;
  the target type `RegistrationTarget` from `@knotum/api-client` once an API release carrying its RG-2 or RG-4 publishes
  it (RG-1 adds the enum, but `openapi.json` holds only what a route uses), until then a local union with its names,
  marked for replacement. The registration's other rows go into `docs/testing.md`.
- _Check:_ none visible.
- _Tests:_ registration answers (the snapshot: every visible field with its label, display text and target, no
  hidden one).
- _Acceptance criteria:_
  - [ ] A new field with an existing target is one entry in `form.ts` and one label in `content/`; no other file
        changes (shown in the PR with a scratch field, not committed).
  - [ ] `adult` and `guardian` carry `registration.declared_adult` and `registration.declared_guardian` (A-R15).

**R2 - The link, the page and the states.** _(after R1, the admin app's S1 and S4 and the API's RG-4)_

- _Technique:_ RF-10, RF-11, RF-12: `app/anmeldung/[...token]/route.ts`, `app/anmeldung/page.tsx`,
  `server/cookie.ts`, `server/api.ts` (lookup), the lookup limiter, the `UmamiAnalytics` change, the `headers()`
  entry; `KNOTUM_API_URL`, `KNOTUM_API_CLIENT_ID` and `KNOTUM_API_CLIENT_SECRET` in `lib/env.ts` (the secret is the
  switch, as in the admin; none: "not available"); `turbo.json` passes them through; `openapi-fetch` becomes a
  runtime dependency of the website (Q11); Playwright gains a second `webServer`, the stub of
  `packages/api-client/stub`, and points the three variables at it. The root layout's navigation and footer stay; a
  click there leaves the form and loses the answers (Q9).
- _Check:_ against the stub: a fresh link, the page reloaded, a closed, an expired and an unknown token, the messaged
  link after a submit, a malformed path, the API down or refusing the client (`?link=fehler`), cookies blocked; the
  address bar after opening the link.
- _Tests:_ registration link (logic: the route handler's `303`, the cookie's attributes, no cookie for an unknown,
  expired or malformed token or an API error, an existing cookie kept on `409 registration_submitted`, a malformed
  cookie never reaches the API, the lookup limiter; page: after the redirect the token is in no URL, HTML or RSC
  payload, and `/anmeldung` has no analytics script).
- _Acceptance criteria:_
  - [ ] After the redirect the token is in no URL, HTML, RSC payload or log line.
  - [ ] Without the API's environment no request to `/anmeldung/<x>` sets a cookie.

**R3 - Submit.** _(after R2 and the API's RG-13 for the required consents)_

- _Technique:_ [_Submit_](#submit): `server/actions.ts`, the submit limiter, `server/log.ts`;
  `use-registration-submission.ts` (keeps the values in memory only, maps a rejected action call to `reload`, no
  analytics event; no answer stored in the browser, Q9); the cookie replaced with the rotated token.
- _Check:_ against the stub: a complete submit, a missing consent, a stale document version, a consents-only
  confirmation through a new link, a deploy in between (the reload message), a double click, the API failing, a 422 at
  an answer's index, the submit limit, reopening the messaged link after submit.
- _Tests:_ registration form, consents, submit, link exposure.
- _Acceptance criteria:_
  - [ ] Mutation probes: dropping the consent-version check, the hidden-field filter, the rate limit or the token
        rotation each fails a test.
  - [ ] Success shows only after the API's answer; every other outcome is a visible message.

**R4 - Go-live.** _(after R3, the admin's goal-4 amendment, the API's RG-6 and RG-20 with the aliases entered, and its
answers to its Q4, Q13 and Q14; the privacy policy's draft PR of Q7 approved; the maintainer's check of the logs named
in Q6)_

- _Technique:_ in code only the env example; with the subject aliases entered (A-R14), the maintainer grants
  `registration:submit` in `application` mode to the website's client (A-R1) and sets its env variables in the Dokploy
  application only (Q11), and the privacy policy's new wording (Q7) ships in the same release; from then the cookie goes
  live.
- _Check:_ the maintainer, on production, with a synthetic registration created in D1: link, form, submit, takeover.
- _Tests:_ none.
- _Acceptance criteria:_
  - [ ] Every subject title of the chips maps to a CRM subject: the synthetic registration's takeover checks show no
        `subject_unknown` (the aliases entered, A-R14).
  - [ ] The PR lists every setting and the privacy policy's PR it ships with.

## Test contract

The registration's rows in `docs/testing.md`: F3 adds "Registration form" with its first test, R1, the module's
first slice, the others.

| Contract             | What a user relies on, or what costs money, rights or data when wrong                                                                                                                                                                                                                                                                                                                         | Layer                                      |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Registration form    | The server rejects what the definition rejects; a hidden field is neither validated nor sent; a required consent left unticked is a validation outcome                                                                                                                                                                                                                                        | logic                                      |
| Registration answers | The snapshot holds every visible field with label, display text and target, and the form version                                                                                                                                                                                                                                                                                              | logic                                      |
| Consents             | Each consent carries its kind and the slug, version and date the server holds; a stale version never submits; a consents-only submit carries neither answers nor form id and version                                                                                                                                                                                                          | logic (mutation probe)                     |
| Registration link    | The exchange answers `303` with the cookie only for a token the API answers `200` or `409 registration_closed`, never replaces a cookie on `409 registration_submitted`, and an API error never reads as an invalid link; a malformed cookie never reaches the API; lookups are limited per client; after the redirect the token is in no URL, page or payload, and no analytics script loads | logic (route handler, cookie); page (stub) |
| Link exposure        | After a submit the messaged link no longer shows the answers                                                                                                                                                                                                                                                                                                                                  | logic (mutation probe)                     |
| Submit               | Success only after the API confirmed; a 422's index maps to its answer's key; limits per client key; a rejected action call asks for a reload; one log line without personal data                                                                                                                                                                                                             | logic; component (the reload outcome)      |

## Timeline / phasing

```text
F1 (now) -> F2 (+ admin U2) -> F3 -> R1 -> R2 (+ admin S1, S4, API RG-4)
  -> R3 (+ API RG-13)
  -> R4 (+ admin goal-4 amendment, API RG-6, RG-20 and the aliases, its Q4, Q13, Q14;
        Q7's privacy-policy PR; Q6's logs checked)
```

Shared files: `modules/booking/**` (F1, and the admin's S1), `lib/forms/` and `components/forms/` (F1, F3),
`packages/ui/src/forms/` (F2, the admin's U2), `next.config.ts` (R2; the admin's S2a moves its headers to
`packages/config/next`), `turbo.json`, `lib/env.ts` and `apps/marketing/package.json` (R2), `content/registration.ts`
(R1 to R3), `packages/documents/content/` (Q7's own PR). The API's slices come from its `registration.md` (draft,
knotum/api #329); R2 and R3 sync the contract from the API release that ships RG-4.

## Open questions

### Decided by the maintainer

The maintainer answered these questions on 2026-12-12; the body of this spec follows the answers.

1. **Fields, options and texts (R1).** **Decided 2026-12-12:** as proposed, except the subjects: the table in [_Proposed
   fields_](#proposed-fields-q1-q2); one page with sections; the submit button stays enabled and shows per-field
   messages after the first submit; radios without a default; an optional "Ich habe einen BuT-Bescheid"; an optional
   salutation of the payer ("Frau", "Herr", "keine Angabe", sent as `female`, `male`, `none`; the API's Q6, without
   which every invoice greets "Sehr geehrte Damen und Herren") and an optional country ("Deutschland", "Österreich",
   "Schweiz", "anderes Land"; the API's Q9; lessons are online); a separate invoice e-mail, which the takeover labels
   `invoices` and billing's proposed M13 takes as the recipient (A-R12); A1's school year and school type come from the
   registration (Q10). The subject chips show and send the site's titles; the knotum API keeps an alias table and maps a
   title or an alias to the CRM's subject ignoring case, and an unknown title stays the blocker `subject_unknown`
   (A-R14, amending its decision S). The maintainer keeps the aliases in the CRM (`aliases` on
   `PATCH /api/v1/crm/subjects/{subject_id}`, A-R14), enters them before R4, and no longer lists the CRM's titles for
   the chips; a prefill names the site's titles too. Reason: families see every word and D1 shows these answers, and an
   alias table keeps the site's titles without renaming the CRM's subjects or blocking a takeover. Proposed had been:
   the chips send the CRM's titles, which the maintainer lists.
2. **Who may fill in, who contracts (R1).** **Decided 2026-12-12:** as proposed: "für mich" only with "Ich bin
   volljährig"; otherwise the guardian section is required, the person filling in declares to be a guardian (Mutter,
   Vater or another guardian; no "Andere"), and the guardian is contact, payer and contracting party. The API sets
   `parent_of` only for "Mutter" and "Vater"; another guardian stays in the answers and pays (`pays_for`, its decisions
   O and W). The declarations ("Ich bin volljährig", the guardian's role) are kept as statements like the consents,
   beyond Q12's clearing of the answers, as the API offers in its P2 (A-R13); as its clearing keeps only answers with a
   target, they need targets of their own before the first family submits (R4): the API's RG-1 adds
   `registration.declared_adult` and `registration.declared_guardian` (A-R15). Reason: a minor must not become the
   contracting party through the form, and the declarations show who contracted, as the consents show on which terms.
3. **Consents (R1, R3).** **Decided 2026-12-12:** as proposed, wording included: "Ich akzeptiere die AGB."
   (accepted); "Ich habe die Datenschutzerklärung zur Kenntnis genommen." and "Ich habe die Widerrufsbelehrung zur
   Kenntnis genommen." (acknowledged; the privacy policy rests on the contract, Art. 6 (1) b GDPR, not on consent);
   the early-start request as an optional checkbox whose label states both statutory elements: "Ich verlange
   ausdrücklich, dass der Unterricht vor Ende der Widerrufsfrist beginnt, und weiß, dass ich mein Widerrufsrecht bei
   vollständiger Erbringung verliere." Stored per consent: kind, slug, version, date; appended per pair of kind and
   document when its version changed; no IP (the API's Q3 proposes the same required set). An early-start request
   cannot be taken back by unticking it, as the API keeps a pair a submit leaves out: once the lookup reports it, the
   form shows the box ticked and fixed and sends it no more (RF-09); after a change of the withdrawal notice it shows
   unticked and active again, so a request on the new version is always one the family ticked. Taking it back before
   the contract: the family writes to the maintainer, who declines the registration and creates a new one; the API's
   alternative, a consent kind `revoked_early_start` that an untick sends, is not chosen. Before takeover a changed AGB
   or withdrawal notice (a version of `accepted agb` or `acknowledged widerruf` that differs from `documentVersions`)
   leads to a new link that shows only the consents, whatever token the browser holds (a consents-only submit,
   A-R11); a current early-start request on an older withdrawal notice then does not count: D1 shows it as such, and
   the box in the form is active again. A changed privacy policy reopens nothing, as it is information, not a term of
   the contract; after takeover nothing reopens (_Hand-off_). The withdrawal notice keeps its own row (D1 shows three).
   Reason: the contract forms at takeover and the AGB in force then governs, so only a changed term asks the family
   again.
4. **Contract confirmation (R4, the admin).** **Decided 2026-12-12:** as proposed: at takeover the maintainer sends a
   confirmation with the PDFs of the stored AGB and withdrawal-notice versions and the early-start choice, by WhatsApp
   or e-mail, and the admin records that it was sent (`POST .../confirmation`, the API's decision DD); whether that
   record suffices as evidence stays the API's Q15. Under the July 2026 AGB the contract could form when the
   maintainer confirmed the registration. The original decision calls for confirmation on a durable medium at the
   latest when teaching starts (§ 312f BGB), while no e-mail sending exists.
   **2027-01-02** The takeover assumption in Q3 and Q4 refers to that earlier edition.
   [AGB § 2(2)](../../packages/documents/content/agb.md) now describes agreement on the service, date and
   price for direct bookings.
5. **What the link may show, and how long (R2, R3).** **Decided 2026-12-12:** as proposed: the link expires after 30
   days, and a new link from the maintainer ends the old one (a reminder only logs; the API's Q14 proposes the same 30
   days and a cap of 20 changed submits); the token rotates at the first submit, so the messaged link then shows only
   "received" (from the API's RG-4c, its Q8; until then it reads as an unknown link) while the submitting browser can
   edit until takeover, at most until the rotated token expires (30 days after the submit, its `expires_at`) and while
   the browser keeps its session cookie (with its answers from RG-4b, its Q7); the prefill, typed by the maintainer,
   holds only what the family itself gave in the first meeting; title and preview data name nobody. Reason: the link
   goes out by WhatsApp and can be forwarded, previewed or planted in another family's browser, so a minor's data needs
   this protection, and the rotation also defeats a planted link.
6. **A cookie on the website (R2).** **Decided 2026-12-12:** as proposed: the token in the link's path and RF-10's
   cookie, `__Secure-` with `Path=/anmeldung`, the site's first cookie, technically necessary, without `Max-Age`, so it
   ends with the browser session. The alternative, the link `/anmeldung#<token>` whose fragment a script posts once, is
   rejected. Still open for the maintainer before R4, not blocking R1 to R3: whether Traefik's access logs are on, and
   how long Cloudflare keeps request URLs. Reason: the token's expiry (Q5) limits what a path logged at the first
   request is worth, while the fragment would make the page need JavaScript first.
7. **Privacy policy (R4).** **Decided 2026-12-12:** the agent drafts the changes as a draft PR of its own in
   `packages/documents` before R4, and the maintainer approves the wording; this answer is the explicit request legal
   texts need. The changes: "Diese Website setzt keine Cookies ein" (the cookie of RF-10); a section for the
   registration form and the knotum API as the place the answers go; the API section's data categories (school year,
   school type, billing address, Discord name, WhatsApp, consent records) and, per Q1, the payer's salutation (sent to
   sevDesk), the country and the BuT answer, which reveals that a family receives social benefits; the Microsoft Forms
   line, which goal 4 retires; the retention line, matching Q12; the billing address and the invoice e-mail going to
   sevDesk at takeover (the API's Q1). The API's Q13 asks the same. Reason: legal texts change only on the maintainer's
   request, and the cookie and the registration must be in the privacy policy before the first family submits.
8. **Data that can reveal more than needed (R1).** **Decided 2026-12-12:** as proposed: no "SBBZ" among the school
   types (it folds into "Sonstige"), so the form never reveals a special educational need; the wish asks for times and
   frequency only; the BuT answer stays an optional yes, with no detail of the decision. School types: Grundschule,
   Werkrealschule, Realschule, Gemeinschaftsschule, Gymnasium, berufliche Schule, Sonstige. A student at university
   picks "Studium" in `grade`, so no school type is asked ([_Proposed fields_](#proposed-fields-q1-q2)). Reason: Art. 9
   GDPR data about a minor.
9. **Answers across a reload (R3).** **Decided 2026-12-12:** no answer is stored in the browser; a reload, a deploy
   while a family fills in or a click on the navigation loses the answers, and the family types them again. Reason: no
   personal data stays in the browser, so the privacy policy need not cover answers stored locally. Proposed had been:
   the tab's `sessionStorage`, consents excluded.
10. **Cal.com booking field.** **Decided 2026-12-12:** the first-meeting form on the website stays as it is, with its
    optional note field only: no grade in the booking, no Cal.com field and no placeholder change; grade and school
    type come only from the registration. Reason: the registration asks both, so the booking and its Cal.com event
    type need no change. Proposed had been: a required "Klasse" in the first-meeting form (the former slice K1), with
    a `klasse` field the maintainer adds to the Cal.com event type.
11. **The API on the website (R2).** **Decided 2026-12-12:** as proposed, adapted to the admin's Q7 decision:
    `openapi-fetch` as a runtime dependency of the website; the real API secret only in the Dokploy application, never
    in a checkout's env file; e2e only against the stub; no guard rule. Reason: a secret no checkout holds cannot reach
    an agent session, as in the admin. Proposed had been: the guard requiring `KNOTUM_API_CLIENT_SECRET=` in front of
    the website's commands.
12. **Retention (R4, with the API).** **Decided 2026-12-12:** as proposed, as the API's Q4: a declined or discarded
    registration is erased 90 days after it closed, and a sent one never filled in 90 days after its link expired; a
    taken-over one keeps its dates, party ids, form id and version and the consents as proof, and its answers and
    prefill are cleared 90 days after the takeover, when the student lives in the CRM. Two additions (A-R13): a
    submitted one nobody takes over or declines is erased 90 days after its last submit (also in the API's Q4), and D1
    marks it after 30; the clearing keeps school year and school type until goal 5 gives them a home on the student
    (the API's Q2, RG-P1-2), and the declarations of Q2 outlive it as statements (A-R15). Reason: data protection;
    nothing is erased before the API's RG-14, and R4 waits for the API's answer to its Q4.

### For the knotum API

Asked of the knotum API's session on 2026-12-09; it answered on 2026-12-10 in its `registration.md` (draft, knotum/api
#329, section "knotum Site's asks"). The body of this spec follows the answers, with an **Amended** line where one
differs from the ask. A-R10 and A-R11 were answered the same day, A-R12 and A-R13 in a third round (#329 at dca5eae),
where the API also aligned its citations with this spec's question numbers. A-R14 and A-R15 follow from the maintainer's
decisions of 2026-12-12 (Q1, Q2) and were answered the same day (#329 at 2d6167c). The maintainer's answers here to the
API's own questions (its Q3, Q4, Q6 to Q9, Q13 and Q14) take effect once the maintainer confirms them in the knotum
API's session (listed on #329).

- **A-R1 Lookup and submit.** Adopted (decisions G, Y, M): `POST /api/v1/registrations/lookup {token}` and
  `POST /api/v1/registrations/submit {token, form_id, form_version, answers, consents}`; `registration:submit` in
  `CLIENT_ONLY_SCOPES`, in no role, granted to the website's client only once the API's Q4, Q13 and Q14 are answered; at
  most `MAX_SUBMITS` changed submits per registration (`409 registration_submit_limit`; 20 proposed, its Q14). The API
  sets no limit per address. **Amended:** R4, _Submit_.
- **A-R2 The answers.** Adopted with one change: the envelope and its bounds as asked, published in `openapi.json`;
  a refusal's `loc` names the answer's index, not its key (the API's shared `RequestValidationError` handler), and
  never the value. **Amended:** RF-06, _Submit_.
- **A-R3 Targets.** Adopted with changes (decision K): `RegistrationTarget` takes the CRM's names where a target is one
  field and states the answer where the takeover derives the field (`student.subjects`, `contact.whatsapp`,
  `contact.relation`); also `registration.registrant`, `student.grade`, `student.school_type`, `student.discord_name`,
  `lesson.minutes` and, pending its Q6, `payer.salutation`, and, from A-R15, `registration.declared_adult` and
  `registration.declared_guardian`. Grade and school type stay in the answers until goal 5; the address and the invoice
  e-mail reach sevDesk with RG-11 (pending its Q1). **Amended:** _Proposed fields_, RF-07, _Done when_.
- **A-R4 Consents.** Adopted with changes (decision L): appended per pair of kind and document when version or date
  changed; a pair a submit leaves out stays current; the lookup returns the current consents, and the site compares
  them with `documentVersions`; the required set waits for its Q3 (RG-13, `422 registration_consent_missing`).
  **Amended:** RF-09, Q3, _Hand-off_.
- **A-R5 Prefill and creation.** Adopted (the revised ask): the maintainer types the prefill as `{target, value}` at the
  create or by a `PATCH` while the registration is sent; a prefill from the first-meeting booking is the API's P2.
  **Amended:** _Done when_, _Proposed fields_, Q5.
- **A-R6 Lifecycle.** Adopted with changes: the lookup answers `registration_id`, `state` (`open`, `submitted`),
  `expires_at`, the prefill and the current consents; answers go back to the rotated token only from RG-4b (its Q7),
  as `{key, value}`; a closed registration is `409 registration_closed`, also after expiry; unknown, replaced and
  expired are one `404 registration_not_found`; the messaged link after a submit is a `404` until RG-4c (its Q8).
  **Amended:** RF-10, _The link and its states_, _Submit_.
- **A-R7 The token.** Adopted: `rg_` plus 32 random bytes in base64url (46 characters), stored as a SHA-256 digest;
  valid `REGISTRATION__TOKEN_EXPIRE_DAYS` (30 proposed, its Q14); a new link (`POST /{id}/link`) ends the live token,
  a rotated one included, and resets the submit count; a reminder only logs. **Amended:** RF-10, Q5.
- **A-R8 Subjects.** Adopted with changes (decision S): `student.subjects` carries the titles; the takeover matches them
  ignoring case, without an alias table; an unknown title is the blocker `subject_unknown`, resolved by choosing
  subjects at takeover. **Amended**, then superseded by A-R14: the site's titles differ from the CRM's ("Mathematik",
  "Mathe"), and the maintainer chose an alias table over sending the CRM's titles (Q1, _Proposed fields_).
- **A-R9 Erasure.** Pending the API's Q4 (RG-14); Q12 follows its proposal.
- **A-R10 The contract confirmation (Q4).** Adapted (decision DD, RG-19):
  `POST /api/v1/registrations/{registration_id}/confirmation` (`registration:write`; `taken_over` only, else
  `409 registration_state`) records `confirmation_sent_at` (the optional `sent_at`, neither in the future nor before
  `submitted_at`, else `422 registration_confirmation_invalid`; a retry without it keeps the stored time) and
  `confirmation_channel` (`whatsapp`, `email`, `other`); no content. Whether the record is evidence enough is its Q15,
  which follows Q4. **Amended:** Q4, _Hand-off_.
- **A-R11 Confirming again without retyping (Q3).** Adopted (decision M): a submit without `answers`, `form_id` and
  `form_version` is allowed in `submitted` only (in `sent` it is `409 registration_state`); it keeps the answers,
  appends changed consent pairs, moves `submitted_at` (a takeover prepared before it is `409 registration_changed`) and
  counts toward `MAX_SUBMITS`. **Amended:** _The link and its states_, _Submit_, Q3, _Hand-off_.
- **A-R12 The invoice e-mail as recipient (Q1).** Adopted (decision EE; billing's M13 still pending): the invoice e-mail
  is the payer's e-mail contact info labelled exactly `invoices`; M13's recipient is that one, else the payer's only
  e-mail, else none (a send is then `409 no_invoice_recipient`). The takeover writes the label only onto a payer from
  the registration and refuses a conflicting reused payer with `invoice_email_conflict`. **Amended:** _Done when_,
  _Proposed fields_, Q1, _Hand-off_.
- **A-R13 Retention gaps (Q2, Q12).** Taken into the API's Q4 proposal, still pending (data protection): a `submitted`
  registration nobody acts on is deleted 90 days after its last submit; grade and school type stay until RG-P1-2 copies
  them onto the student, then the next pass clears them; the declarations become its P2 statement if the maintainer says
  yes to Q2 and they carry targets of their own (its decisions J, K) before the first family submits, else they are
  cleared with the answers. The maintainer said yes to Q2 on 2026-12-12; the targets are A-R15. **Amended:** Q2, Q12,
  _Proposed fields_.
- **Taking back an early start (Q3).** The API took Q3's proposal into its own Q3, with a consent kind
  `revoked_early_start` as the alternative; its RG-13 waits for the answer. The maintainer chose the proposal on
  2026-12-12: a family takes an early-start request back by a message to the maintainer, who declines the registration
  and creates a new one; the alternative was not chosen, so no consent kind withdraws one.
- **A-R14 An alias table for subjects (Q1).** Adopted (decision S amended, RG-20, which waits for goal 3 and lands
  before RG-5): the takeover maps each title of `student.subjects` to a subject by the subject's title, else by one of
  its aliases, case ignored; an unknown title stays the blocker `subject_unknown`. The aliases are CRM reference data
  the maintainer keeps: `core.subject_alias`, `aliases` on `SubjectDetail` of `GET` and `POST /api/v1/crm/subjects` and
  `PATCH /api/v1/crm/subjects/{subject_id}`, set as a whole (at most 20 per subject); titles and aliases are one name
  space, and a clash is `409 subject_already_exists`. The site's titles map once RG-20 and RG-5 are in and the
  maintainer has entered the aliases (R4); until then an unmatched title is `subject_unknown`. **Amended:** Q1, R1, R4.
- **A-R15 Targets for the declarations (Q2).** Adopted for the vocabulary: RG-1 adds `registration.declared_adult` (the
  field `adult`, sent for `student`) and `registration.declared_guardian` (the field `guardian`, sent for `guardian`),
  both of kind flag, answers only, before RG-4 goes live; the API's Q4 proposal keeps their items until its P2 statement
  is recorded from them, pending the maintainer's confirmation there (data protection). **Amended:** _Proposed fields_,
  R1, R4, Q2, _Hand-off_.

## Rules for implementing agents

- [`AGENTS.md`](../../AGENTS.md) applies in full. `Review: deep` (families see it, personal data, legal consent): R2,
  R3 and R4; `Review: evidence`: F1, F2, F3 and R1.
- Never submit to a real knotum API or Cal.com; synthetic families against the stub only; the real
  `KNOTUM_API_CLIENT_SECRET` lives only in the Dokploy application, never in a checkout's env file (Q11).
- A field, an option or a text beyond Q1, Q2, Q3 and Q8 as decided is the maintainer's; the slice proposes, it does not
  decide.
- No change to `packages/documents/content/` from a slice; the privacy policy's changes are Q7's own draft PR, whose
  wording the maintainer approves, and any other wording that touches a legal text goes to the maintainer first.
- A decision here changes only with the maintainer; an API answer that differs from a proposal above gets an
  **Amended** line before code follows it.
