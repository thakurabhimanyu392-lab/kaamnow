# KaamNow — Project Bible

> **One-line pitch:** Uber for day-jobs. Students/young people find work for 1 hour – 1 day near them, get paid the same day. Businesses post an urgent shift and the nearest suitable worker gets it — like a cab driver gets a ride.
>
> Working name only. Rename anytime (DayWork, ShiftSetu, KaamDay…) — nothing in the code/docs depends on it except branding.

## Start here (in this order)

| Step | File | What it is |
|---|---|---|
| 1 | [`prototype/index.html`](prototype/index.html) | **Open this first.** Clickable prototype — landing page + worker/employer dashboard. Double-click it, no install/server needed. |
| 2 | [`docs/01-PRD.md`](docs/01-PRD.md) | Product: problem, users, features, MVP scope, pricing |
| 3 | [`docs/06-VIBE-CODING-PROMPTS.md`](docs/06-VIBE-CODING-PROMPTS.md) | Copy-paste prompts to build it with an AI agent, in order |
| 4 | [`docs/03-DATABASE.md`](docs/03-DATABASE.md) | Tables, fields, matching logic |
| 5 | [`docs/02-SECURITY-AUTH.md`](docs/02-SECURITY-AUTH.md) | Login, roles, verification, payments safety |
| 6 | [`docs/04-BACKEND.md`](docs/04-BACKEND.md) | Stack, APIs, how matching + payment works |
| 7 | [`docs/05-FRONTEND-UXUI.md`](docs/05-FRONTEND-UXUI.md) | Screens, colors, components, UX rules |

## The idea in 30 seconds

1. **Worker (student):** "I'm free today, I need ₹600." Opens app → sees shifts near their locality → taps Apply → works → **paid same day (UPI)** → gets rated.
2. **Employer (restaurant/shop/event/home):** "My waiter is off tomorrow." Posts shift (role, hours, pay, location) → app offers it to the **closest suitable workers first** (Uber-style dispatch) → someone accepts → done.
3. **Learn → Work:** Short 2–7 day courses (barista, waiter service, billing/POS, delivery, retail). Finish course → skill badge → **partner businesses give you real shifts.** Learn once, earn many times.
4. **Skill + Tool help:** "I have a drill / ladder / speaker / bike and I know how to use it." List it → neighbour books you for a few hours for extra pay.

## Stack decision (locked for MVP — don't re-decide per prompt)

- **Frontend + Backend:** Next.js (App Router) on Vercel — one codebase, fast to vibe-code
- **Database + Auth + Storage:** Supabase (Postgres)
- **Payments:** Razorpay (UPI/card) — India-first; pay held safely, released after shift check-in/out
- **OTP:** Phone OTP via Supabase/Twilio; Google login as second option
- **Maps/location:** Browser geolocation + OpenStreetMap/Leaflet for MVP (free), Google Maps later
- **Notifications:** WhatsApp/SMS for urgent shifts, in-app + email otherwise

Why not separate backend/mobile app yet? One web app works on phones (responsive), is cheapest, and one agent can build the whole MVP. Native app is a Phase-2 decision.

## Run the Next.js prototype (Prompt 1 — done)

```powershell
cd C:\Users\asus\kaamnow
npm install   # first time only (already installed once)
npm run dev   # then open http://localhost:3000
```

**Production/share mode (no dev bubble):** stop the dev server first, then `npm run build && npm run start`. Share tunnel (stable name while this PC/session runs): `npx localtunnel --port 3000 --subdomain kaamnow-preview-2026` → https://kaamnow-preview-2026.loca.lt

Landing page + worker/employer dashboards with mock data (apply, check-in demo code `4821`, post-a-shift dispatch simulation). The standalone `prototype/index.html` is kept as the visual reference.

**P2 + P3 code done (awaiting your Supabase keys):** full DB schema in `supabase/migrations/001_kaamnow_schema.sql` + `supabase/seed.sql`, and real phone-OTP/Google login at `/auth` with a server-gated `/dashboard`. Until keys are in `.env.local` the app runs in clearly-labelled **demo mode**. Follow `docs/SETUP-SUPABASE.md` (~10 min, free project) to go live. Payments are Prompt 9.

## Folder map

```
kaamnow/
├── README.md                  ← you are here
├── prototype/
│   └── index.html             ← open in browser, no server
└── docs/
    ├── 01-PRD.md
    ├── 02-SECURITY-AUTH.md
    ├── 03-DATABASE.md
    ├── 04-BACKEND.md
    ├── 05-FRONTEND-UXUI.md
    └── 06-VIBE-CODING-PROMPTS.md
```

## Rules when vibe-coding (tell every agent this)

1. Build **one prompt at a time** from `06-VIBE-CODING-PROMPTS.md`, in order. Run it, test it, commit (git) before the next.
2. Paste the *stack decision above* + the relevant doc into every new chat — agents have no memory between sessions.
3. MVP first: no chat app, no native mobile app, no fancy AI matching. Distance + rating + skill tag is enough.
4. Never paste real API keys/passwords into prompts or git. Keys live in `.env` (see `02-SECURITY-AUTH.md`).

*Skipped on purpose: real backend, real login, real payments in this step — prototype is front-end only with mock data. Risk: prices/localities in prototype are demo examples for one city (₹, Bengaluru) — confirm your launch city in the PRD before building.*
