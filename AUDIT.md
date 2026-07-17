# Curo — audit & progress report

_Curo is the work of Michael J. Ruffolo._

_Prepared alongside the v0.2 rebuild._

---

## TL;DR

The file I was handed (`curo_demo.jsx`) is a polished but **partial** build: a three-tab
**Today / Diet / Patterns** experience with a manual food picker. It has **no camera
scanner, no Support tab, and no Learn tab** — so two of the three product surfaces in the
handoff, plus the technical centerpiece (Claude-vision scanning), were missing from it.

I rebuilt to the **handoff spec** (Track / Support / Learn + real vision scanner), folded
in the good parts of the uploaded file, fixed a few correctness bugs, tightened the copy
against the regulatory constraints, and packaged it as a **deployable Next.js app**.

---

## Completion status

Two columns, because "done for the demo" and "done for a real beta" are very different bars.

| Area | Demo-complete | Beta-ready | Notes |
|---|---|---|---|
| **Onboarding / identity** | 100% | ~55% | 4-step flow, privacy promise, alias assignment, optional magic-link email. No real auth backend. |
| **Track** — log, L:A ratio, 3-band | ~95% | ~70% | Needs a real food DB + scan cache; heatmap is sample data |
| **Camera scanner** (vision) | ~90% | ~75% | Real `/api/scan` + graceful fallback; needs caching + cost controls |
| **Outbreak logging** | 100% | ~60% | Timing, severity, duration, notes, history list. Local only. |
| **Profile** | 100% | ~50% | Alias + shuffle, streak, days tracked, avg L:A, giving history, privacy panel, delete-everything |
| **Support** — tiers + fund-flow | 100% | ~40% | UI + real math done; no payments, ledger is illustrative |
| **Learn** — library + community | 100% | ~45% | Library/Community switch, real feed, "this helped me", telehealth referral. Content is demo & not medically reviewed (labeled honestly) |
| **Persistence** | ~95% (localStorage) | ~25% | Survives refresh locally; no DB, no auth, no cross-device |
| **Compliance / copy** | Defensible draft | Pending counsel | Locked language intact; still needs FDA/HC-experienced review before launch |
| **Infra** (git, CI/CD, env) | Deployable project ✅ | Needs git repo | Ships as a clean folder; git + Vercel CI still to be set up |

**Built in v0.3** (closing the gaps against the exec summary): onboarding with the privacy
promise up front; outbreak logging with timing and severity; a profile with streak, giving
history, and working privacy controls; a readable community feed with nature-alias posting and
a "this helped me" reaction instead of likes; and the telehealth referral with an affiliate
disclosure. Nothing was removed to make room.

---

## What the uploaded file did well (kept)

- Clean daily-log model, meal grouping, nutrient bars, and a genuinely nice detail sheet.
- Tasteful motion, good empty states, sensible information density on a phone screen.
- The Patterns insight was already framed **retrospectively** ("we're not predicting") — the
  right instinct. I kept that framing and made it the model for the whole app.

## Gaps found (fixed in the rebuild)

1. **Wrong tab structure.** Today / Diet / Patterns → rebuilt to **Track / Support / Learn**
   (the locked structure). Patterns now lives at the bottom of Track, per the handoff.
2. **No scanner.** Added a real camera scanner backed by `claude-haiku-4-5-20251001` via
   `/api/scan`, with the four states (idle / processing / success / error) and a graceful
   demo fallback when no API key is set.
3. **No Support surface.** Built the three tiers ($1.99 / $5.99 / $10.99), a per-tier
   fund-flow breakdown computed from the price (25% Foundation / 30% app store / 45% ops),
   and a public Foundation ledger — clearly labeled illustrative.
4. **No Learn surface.** Built the Resource Vault (Nutrition / Research / FAQ / Community
   chips), an article reader, and an anonymous community post flow under nature-word aliases.

## Correctness bugs fixed

- **Heatmap re-randomized on every render** (`Math.random()` in the render body), so the
  "your data" grid reshuffled and never matched the insight text. Now a **seeded** grid
  (deterministic, SSR-safe), and the insight sentence is **computed from that same grid** so
  the numbers always agree.
- **`FOODS.push(...)` at runtime** (flagged in the handoff) is gone. Logged meals now carry a
  **snapshot** of the food, so scanned items never mutate the shared reference array and
  everything persists cleanly.
- **Reserved-prop bug:** the old `NutrientRow` used a prop literally named `ref`. Renamed to
  `refv`. (`ref` is reserved by React and silently breaks.)
- Removed dead code (`NutrientPill`, an unused helper) and unused imports.

---

## Regulatory / copy review

The locked translations are all intact and enforced in the UI:

- **Bands:** Lysine-leaning / **Balanced** / Arginine-leaning. (The uploaded file only had two
  bands — it was missing **Balanced**. Now a proper three-band `getBand()` at ≥1.2 / ≥0.8 / below.)
- **Support tier**, never "Donation Hub." Subscriptions are described as subscriptions, with an
  explicit line that they are **not tax-deductible donations**.
- **25% of gross, publicly tracked**, never "100% of profits."

Things I tightened beyond that:

- Replaced a prominent **"2.4× higher"** headline (reads like a risk multiplier) with a plain,
  count-based, retrospective sentence ("X of your Y logged prodrome days fell on nights you
  slept under 6 hours") plus an explicit "this isn't a forecast."
- Heatmap legend now reads **"arginine-leaning / lysine-leaning"** (was "…-heavy") to match the
  locked band language.
- **Removed the false "reviewed by our medical advisory board" claim** from Learn (the handoff
  calls this out as must-fix). Content is now attributed to "Curo editorial," the vault is
  headed **"General wellness education, not medical advice,"** and each article carries a
  not-individually-reviewed note.

None of this substitutes for the actual counsel review, which stays non-negotiable before
any real launch.

---

## Design decisions worth knowing

- **Palette sampled from the live build.** Colors were pulled pixel-by-pixel off screenshots
  of `curo-app-two.vercel.app` rather than guessed: deep moss `#526142` (hero cards), primary
  sage `#5D6B4B`, clay `#BE7C58`, olive-gold `#877A44`, pale sage `#EFF2E5`, paper `#F4F1E7`,
  outer tan `#D2CAB0`, ink `#29261F`. An earlier pass used teal; that was wrong for the brand
  and has been reverted. Every band color is still always paired with a **text label**, so
  nothing relies on hue alone for colorblind users.
- **Hierarchy follows the live app.** The Scan card is the deep-moss hero (scanning is the
  centerpiece), the check-in sits back in pale sage so two heavy greens don't stack, and the
  Foundation ledger is a deep-moss card. Tier cards are white with a clay border and badge on
  "Most popular."
- **Responsive shell.** On a phone the app is full-bleed and usable as a real web app; on a
  desktop it sits inside a subtle device frame for pitch/demo viewing. No fake iOS status bar
  or hardcoded "9:41" — that chrome reads as unfinished in a shipped product.
- **Local persistence.** Added a small `localStorage` layer so the day's log and check-in
  survive a refresh, which makes the demo feel real. It is explicitly **not** a database — see
  next steps.

---

## Findings from the live build (curo-app-two.vercel.app)

Reviewed against the deployed app. Three of these are copy/legal problems, not cosmetics.

1. **"The Curo Foundation is a registered 501(c)(3)."** This is a specific legal and tax
   status claim, and the app follows it with what amounts to tax guidance ("direct charitable
   donations to the Foundation are deductible separately"). Two problems: (a) if the Foundation
   isn't actually registered yet, this is a material misrepresentation that a donor could rely
   on — a worse class of error than the medical-board claim; (b) **501(c)(3) is a US
   designation**, and this is a Toronto-based operation. A Canadian entity would be a CRA
   registered charity, which is a different regime with different donor consequences.
   **This needs an answer before launch, not at launch.** The rebuild does not make this claim.
2. **"UMass Vaccine Lab — $25,000"** in the grants list. The ledger is illustrative demo data,
   but this names a **real institution** in a fabricated grant record. Attributing a funding
   relationship that doesn't exist to a real named third party is its own exposure. The rebuild
   uses generic descriptors ("University immunology lab") instead.
3. **Ledger figures are presented as real.** $12,847 / $284,512 appear with no qualifier under
   a heading that says "Public Foundation Ledger." The rebuild carries an **Illustrative** chip
   until real accounting is connected.
4. **"arginine-heavy / lysine-heavy"** in the heatmap legend — language drift off the locked
   band vocabulary ("-leaning"). Fixed in the rebuild.
5. **Build-time date.** Fetching the page server-side returns a stale date ("Thursday, June 25")
   because it's rendered at build and only corrected once the client hydrates. Cosmetic, but it
   means any static render or link preview shows the wrong day.

**Resolved — the motto.** The slogan is **"Purpose over profit."** (short form: **POP**), with
**"Building community with unity."** as the community line. An earlier candidate, "Not for
profit, but for purpose," was dropped: "not for profit" names a corporate structure Curo does
not have, and placing it above a price list implies charitable status. "Purpose over profit"
makes the same claim as *intent* rather than legal category — same meaning, no exposure.

---

## What's real vs still a stub

**Real:** camera capture, vision scan (with key) + graceful fallback, L:A math, 3-band
classification, meal logging, local persistence, the fund-flow breakdown math.

**Stub (by design, for the prototype):** payments (Support buttons don't charge), the
Foundation ledger figures, the community submission backend (nothing is stored/sent), the
8-week pattern heatmap (seeded sample), and the food database (24 hardcoded items).

---

## Recommended next steps (sequenced)

Mirrors the handoff; nothing here contradicts it.

**Before a second collaborator or any real user:**
1. **Git repo + Vercel CI/CD.** This ships as a folder; the single highest-leverage fix is
   putting it under version control and wiring auto-deploy. (Deploy to an account you own — see README.)
2. Counsel review of all user-facing copy.
3. Confirm the "not medically reviewed" framing is acceptable, or commission real review.

**To reach the 200-person closed beta:**
4. **Neon Postgres** for meals, check-ins, and scan history (replaces localStorage).
5. **Magic-link auth** (avoid social login — it forces a disclosure the user didn't choose).
6. **Scan cache** so repeat scans of common foods are instant and free, and the cache grows
   into a real shared nutrition reference over time.
7. Replace the illustrative ledger with a real source, or keep it explicitly labeled.

**To take real money:**
8. Stripe (web) and/or App Store / Play IAP if wrapped.
9. Real, reviewed Resource Vault content before publishing any review claim.
