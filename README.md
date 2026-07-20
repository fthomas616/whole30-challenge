# 🥑 Whole30 Team Challenge

A group [Whole30](https://whole30.com/) food-challenge tracker with a **live leaderboard**, built for you and your coworkers.

- 🔒 Private to your team — everyone joins with a **4-digit access code**
- 📅 One shared **start date** so the whole team is on the same 30 days
- 🔥 Tracks compliant days, current streak, and best streak
- 🏆 Live leaderboard that refreshes every few seconds
- 🗓️ 30-day calendar tracker per person — tap a day to mark it compliant / slip
- 🌗 **Light & dark theme** (remembers your choice)
- 📖 Whole30 **rules on their own page**
- 🛠️ **Admin page** (just you): set the start date, regenerate the code, send invites, and reset the challenge

Built with **Next.js (App Router) + TypeScript + Tailwind**, backed by **Supabase (Postgres)**, deployed on **Vercel**. The database is only ever touched server-side through API routes using the Supabase service-role key.

---

## Roles

- **Everyone**: enters the 4-digit team code, adds their name, and checks in daily.
- **Admin (you)**: unlocks the `/admin` page with a private admin key (`ADMIN_SECRET`). Only the admin can set the start date, regenerate the team code, copy invites, and reset.

## Pages

| Route | What it is |
|-------|------------|
| `/` | The challenge — join, your tracker, and the live leaderboard |
| `/rules` | The Whole30 rules |
| `/admin` | Admin controls (start date, invites, reset) — needs the admin key |

---

## Setup

> The fastest path is [`DEPLOY_PROMPT.md`](DEPLOY_PROMPT.md), a ready-made prompt for the Claude Chrome extension that walks the whole GitHub → Supabase → Vercel setup. The manual steps are below.

### 1. Database (Supabase)
1. In your Supabase account, create a new project (e.g. `whole30-challenge`).
2. Open **SQL Editor → New query**, paste [`supabase/schema.sql`](supabase/schema.sql), and **Run**. This creates the `challenge`, `participants`, and `check_ins` tables and seeds the team access code **`1001`** (change it anytime from `/admin`).
3. Go to **Project Settings → API** and copy the **Project URL** and the **`service_role` secret key**.

### 2. Environment variables
Copy `.env.local.example` to `.env.local` and fill in:

```
SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...          # the service_role secret (server-side only)
ADMIN_SECRET=choose-a-long-private-key    # your admin password
```

### 3. Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000. At the code screen, enter **`1001`** (the seeded team code; change it later from `/admin`).

### 4. Deploy (GitHub + Vercel)
```bash
git init && git add . && git commit -m "Whole30 team challenge"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/whole30-challenge.git
git push -u origin main
```
Then import the repo at [vercel.com/new](https://vercel.com/new), add the same three environment variables, and **Deploy**.

---

## Using it as admin

1. Go to `your-app.vercel.app/admin` and sign in with your `ADMIN_SECRET`.
2. **Set the start date** — day 1 for the whole team.
3. **Invite** — copy the team code, the join link, or a ready-made invite message, and paste it into Teams / Slack / email.
4. **Reset** — wipes all participants + check-ins to start a new challenge (keeps your code and start date).

Changing the code (**Generate new code**) invalidates the old one, so re-send the invite afterward.

## Resetting from SQL (alternative)
```sql
truncate check_ins, participants restart identity cascade;
```

## Notes & limitations
- Identity is lightweight (a name + a browser secret) — appropriate for a trusted coworker group, not hardened auth. The 4-digit code keeps out casual passers-by.
- There's a no-backend marketing demo at `public/preview.html` (sample data) you can delete if you don't want it deployed.
- Not affiliated with or endorsed by the official Whole30® program.
