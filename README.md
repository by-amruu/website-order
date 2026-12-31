# Rekap Pesanan

Aplikasi web pribadi untuk mencatat pesanan dan pembayaran.

## Tech Stack

- **Frontend:** Vue 3, Vite, TypeScript, Tailwind CSS
- **Backend / API:** Cloudflare Pages Functions + Hono
- **Database:** Cloudflare D1 (SQLite) + Drizzle ORM
- **Zona Waktu & Mata Uang:** `Asia/Jakarta` (WIB), Rupiah (IDR)

## Menjalankan Secara Lokal

```bash
npm install
npm run db:migrate:local
npm run dev
```

Fullstack lokal (Cloudflare Pages + D1):

```bash
npm run build
npm run cf:dev
```

Typecheck & build:

```bash
npm run typecheck
npm run build
```
