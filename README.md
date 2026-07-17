# Curo (prototype)

A private, general-wellness companion for people living with HSV-1 and HSV-2.
Track your amino-acid intake, log your days, and surface **your own** patterns over time.

> _Purpose over profit._
>
> _Building community with unity._

Created by **Michael J. Ruffolo**. © Michael J. Ruffolo. All rights reserved.

**Curo is general-wellness software, not a medical device.** No risk scores, no predictions,
no "avoid/safe" framing. See `AUDIT.md` for the full rationale and the hard regulatory constraints.

---

## Stack

Next.js 14 (App Router) · React 18 · Tailwind CSS · lucide-react · deployed on Vercel.
Food scanning uses Claude vision (`claude-haiku-4-5-20251001`) through an Edge function at
`/api/scan` — **not** a barcode lookup, because most food labels don't carry lysine/arginine data.

---

## Run it locally

```bash
npm install
npm run dev
# http://localhost:3000
```

The scanner works without any setup, but falls back to **demo mode** (it returns a plausible
food instead of actually reading your photo) until you add an API key:

```bash
cp .env.local.example .env.local
# then paste your key into .env.local:
# ANTHROPIC_API_KEY=sk-ant-...
```

Get a key at <https://console.anthropic.com/settings/keys>.

---

## Deploy

The project deploys as-is. The recommended path is GitHub → Vercel, which gives you a live URL
and automatic deploys on every change:

1. Create a repo at **github.com/new**, then upload the contents of this folder
   (drag-and-drop works — no terminal needed).
2. Go to **vercel.com/new**, import the repo.
3. Add the environment variable below when prompted.
4. Deploy.

From then on, every commit deploys itself.

If you prefer the CLI:

```bash
vercel --prod
```

### Required environment variable

| Key | Where | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | Vercel → Project → Settings → Environment Variables (Production, Preview, Development) | Powers `/api/scan`. Without it, scanning falls back to demo mode. |

### Own your infrastructure

Deploy to **an account you control**. The Vercel project, the domain, the API keys, and the
App Store listing should all sit under the owner's accounts, not a collaborator's or an
advisor's. Anything deployed to someone else's team means the URL, the deploy history, and the
ability to ship are outside your control — that becomes expensive to unwind later, and it's
much cheaper to get right at the start than to migrate after launch.

---

## What's real vs stubbed (prototype)

**Real:** camera capture, vision scanning (with a key), the lysine:arginine math, the
three-band classification, meal logging, and local persistence.

**Stubbed by design:** payments (Support buttons don't charge), the Foundation ledger figures,
the community-post backend (nothing is stored or sent), the 8-week pattern heatmap (a seeded
sample), and the 24-item food database.

Data persists in the browser via `localStorage` — this is **not** a database and doesn't sync
across devices. `AUDIT.md` lists the sequenced path to a real beta (Neon Postgres, magic-link
auth, scan caching, Stripe).

---

## Project layout

```
curo-app/
├── app/
│   ├── layout.jsx          Root layout, loads Fraunces + DM Sans
│   ├── globals.css         Design tokens + base styles
│   ├── page.jsx            The whole app UI (Track / Support / Learn)
│   └── api/scan/route.js   Edge function — Claude vision food scan
├── AUDIT.md                Audit & progress report
├── .env.local.example      The one required env var
└── (next / tailwind / postcss config, .gitignore)
```
