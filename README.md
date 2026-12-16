# Gassy Watch Repair

Watch repair services website with separate customer and staff portals, email signup/verification, repair tracking, inventory, and accounting. Built with Next.js (App Router), TypeScript, Tailwind CSS, and SQLite via Node’s built-in `node:sqlite` module.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The SQLite database is created automatically on first request:

- Local `next dev`: `~/.gassy-watch-repair/data/gassy.db` (kept outside the project so DB writes don’t refresh the page)
- Production / Docker: `APP_DATA_DIR` (default `./data` or `/data` on Fly/Railway)

Existing `./data` contents are copied into the local external folder once if needed.

## Demo accounts

| Email | Password | Portal |
| --- | --- | --- |
| `user@gassy.local` | `user123` | Customer — submit & track repairs (`/login/user`) |
| `admin@gassy.local` | `admin123` | Staff — repairs queue, admin, inventory, accounting (`/login/staff`) |

## Customer signup & email verification

1. Open **Customer** login → **Sign up**.
2. A verification email is sent (24-hour link).
3. Open the link at `/verify-email?token=...`.
4. Sign in at `/login/user`.

Unverified customers cannot sign in. They can resend the verification email from the login form.

### Email delivery

If SMTP is configured, verification emails are sent for real. If not, the app writes the message to `data/mail-outbox/` and shows the verification link on the signup success screen for local testing.

```bash
APP_URL=http://localhost:3000
AUTH_SECRET=a-long-random-string
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-user
SMTP_PASS=your-password
SMTP_FROM="Gassy Watch Repair <noreply@example.com>"
```

Copy `.env.example` to `.env.local` for local overrides.

## Deploy (free test host)

This app needs a **persistent volume** for SQLite and uploads. Use **Render**, **Fly.io**, or **Railway**.

### Render

Uses the included `Dockerfile` + `render.yaml` Blueprint (Docker web service, disk at `/data`).

1. Open the Blueprint flow: [New Blueprint → this repo](https://dashboard.render.com/blueprints/new?repo=https://github.com/doerrosales-dot/gassy_watch)
2. Apply the Blueprint. Render generates `AUTH_SECRET` and sets `APP_URL` from the service URL.
3. Open the service URL (usually `https://gassy-watch-repair.onrender.com`).

Notes:

- **Persistent disk requires Starter (or higher)** — Free web services cannot attach disks, so SQLite/uploads would be wiped on every spin-down. The Blueprint uses plan `0.5c-512mb` + 1 GB disk.
- `APP_DATA_DIR=/data` matches the Docker/`Dockerfile` defaults.
- Demo logins are listed above (customer / staff).

### Fly.io

1. Install the CLI: https://fly.io/docs/hands-on/install-flyctl/
2. From this project folder:

```bash
fly auth login
fly launch --no-deploy --copy-config --name gassy-watch-repair
fly volumes create gassy_data --region sin --size 1
fly secrets set AUTH_SECRET="change-me-to-a-long-random-string" APP_URL="https://gassy-watch-repair.fly.dev"
fly deploy
```

On Windows PowerShell, if `npm` is blocked by execution policy, use either:

```powershell
npm.cmd run deploy:fly
```

or:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\deploy-fly.ps1
```

To allow `npm` normally in your user profile:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

3. Open the URL Fly prints (usually `https://gassy-watch-repair.fly.dev`).

Notes:

- `APP_DATA_DIR=/data` is set in `fly.toml` / Docker; the volume mounts at `/data`.
- Free allowance machines can auto-stop when idle (`auto_stop_machines`); the first request may be slow while it wakes.
- Change the app name in `fly.toml` if `gassy-watch-repair` is taken.

### Railway

1. Create a project from this repo at https://railway.app
2. Attach a volume mounted to `/data`
3. Set variables: `AUTH_SECRET`, `APP_URL` (your Railway HTTPS URL), `APP_DATA_DIR=/data`
4. Deploy (uses the included `Dockerfile` / `railway.toml`)

### Docker (any host)

```bash
docker build -t gassy-watch-repair .
docker run --rm -p 3000:3000 -v gassy_data:/data -e AUTH_SECRET=change-me -e APP_URL=http://localhost:3000 -e APP_DATA_DIR=/data gassy-watch-repair
```

## Features

- **Home** — branded landing with customer and staff login CTAs
- **Customer signup** — on the customer login page (`/login/user?mode=signup`)
- **Customer portal (`/portal`)** — submit repair requests and track your own history
- **Staff repairs (`/repairs`)** — workshop queue, walk-ins, done/pending close, notes
- **Admin dashboard (`/admin`)** — manage user accounts/credentials
- **Inventory / Accounting** — admin-only workshop tools (₱); done repairs count as sales

Customer accounts cannot use staff login, and staff accounts cannot use customer login.
