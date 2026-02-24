# Hector

Personal CrossFit & body recomp training tracker. 5-day program with auto-progression, Zone 2 run tracking, InBody metrics, and WOD logging.

## Stack
- React 18 + Vite
- Recharts for data viz
- localStorage for persistence (offline-first)
- PWA — installs as a native app on iOS/Android

---

## Deploy to Vercel (3 steps)

### Option A — Vercel CLI (fastest)
```bash
npm install
npm run build
npx vercel --prod
```

### Option B — GitHub + Vercel Dashboard

1. Push this folder to a new GitHub repo
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Vercel auto-detects Vite — just click **Deploy**

That's it. Your app will be live at `https://hector-[hash].vercel.app`

> To use a custom domain (e.g. `hector.yourdomain.com`), add it in Vercel → Project → Settings → Domains.

---

## Run locally
```bash
npm install
npm run dev
```
Opens at `http://localhost:5173`

---

## Install as a mobile app

Once deployed:
- **iOS**: Open in Safari → Share → Add to Home Screen
- **Android**: Open in Chrome → menu → Add to Home Screen / Install App

---

## Data & Privacy
All data lives in your browser's `localStorage`. Nothing is sent to any server. Clear browser data to reset.
