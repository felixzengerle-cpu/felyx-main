# OperAI — BillForge Dashboard

## Local Dev

```bash
npm install
npm run dev
```

## Deploy to Vercel

1. Push to GitHub: `git init && git add . && git commit -m "init" && git push`
2. Go to vercel.com → "Add New Project" → Import your repo
3. Add Environment Variables:
   - `VITE_SUPABASE_URL` = `https://rbwzppbisvatjctilczc.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = your publishable key
4. Deploy — done!

## CSV Import Format

Semicolon-separated, first row = headers:

```
invoice_nr;net;vat;date;due;status
RE-2026-010;1500.00;19;2026-04-01;2026-04-15;open
```
