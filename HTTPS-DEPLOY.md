# HTTPS Setup Guide — FrostLine Agencies (Jivan Billing)

This project supports **both local HTTPS** (for testing) and **free production HTTPS** (for sharing a real green-padlock URL with retailers and customers).

---

## 1. Local HTTPS (on your PC)

`vite.config.js` enables HTTPS automatically for both `npm run dev` and `npm run preview` using `@vitejs/plugin-basic-ssl`:

```bash
npm run build
npm run preview -- --port 4173 --host 127.0.0.1
```

Open **`https://127.0.0.1:4173`** (or `https://localhost:5173` when running `npm run dev`).

> **Browser warning?** Self-signed certificates show *"Your connection is not private"* on first visit. Click **Advanced → Proceed to 127.0.0.1 (unsafe)** to open locally.

### Optional: Green padlock locally (no warning) with `mkcert`

If you want a fully trusted local certificate:

```powershell
# Install mkcert (Windows, run once)
choco install mkcert   # or: winget install FiloSottile.mkcert

# Trust local CA and create certs/localhost.pem
mkcert -install
mkdir certs
mkcert -key-file certs/localhost-key.pem -cert-file certs/localhost.pem localhost 127.0.0.1
```

`vite.config.js` automatically detects `certs/localhost.pem` and `certs/localhost-key.pem` — restart `npm run dev` or `npm run preview` and the padlock will be trusted with zero warnings.

*(Note: Keep `certs/` private and do not commit private key files to public Git repositories.)*

---

## 2. Live Public HTTPS (Free Valid SSL Certificate)

All three hosts below automatically issue and renew free HTTPS certificates (Let's Encrypt / Cloudflare Universal SSL) and already have ready-to-use config files included in this repo:

### Option A — Vercel (`vercel.json` included)
```bash
npm install -g vercel
vercel --prod
```
You'll get a live URL like `https://frostline-ice-cream-agency.vercel.app` (and you can attach your own custom domain under **Project → Settings → Domains**).

### Option B — Netlify (`netlify.toml` + `public/_redirects` included)
1. Run `npm run build`.
2. Drag-and-drop the `dist/` folder at https://app.netlify.com/drop (or run `npx netlify-cli deploy --prod --dir=dist`).
3. Netlify automatically serves your site over HTTPS with HSTS and security headers.

### Option C — Cloudflare Pages (`public/_headers` + `public/_redirects` included)
1. Connect your Git repository at Cloudflare Dashboard → **Workers & Pages → Create → Pages**.
2. Set:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
3. Deploy to get a global `https://<project>.pages.dev` URL.

---

## Important Note Before Going Live

- Change the default **Jivan Admin** password (`jivan123`) inside **Settings & Backup** before sharing your public URL — and remember this current version stores data in each browser's `localStorage` with a client-side login gate. For multi-device/multi-staff production usage with server-enforced authentication and a shared database, connect a backend such as Supabase or Firebase.
