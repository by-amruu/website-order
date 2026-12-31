# Website Rekap Pesanan Desain Freelance

Aplikasi web pribadi untuk merekap pesanan desain freelance, memantau status pembayaran (DP/Lunas/Piutang), deadline, serta ringkasan omzet dan kas.

## Tech Stack

- **Frontend:** Vue 3, Vite, TypeScript, Vue Router, Pinia, Tailwind CSS, Naive UI
- **Backend / API:** Cloudflare Pages Functions + Hono
- **Database:** Cloudflare D1 (SQLite) + Drizzle ORM & Drizzle Kit
- **Zona Waktu & Mata Uang:** `Asia/Jakarta` (WIB), integer Rupiah (IDR)

## Struktur Proyek

```text
├── src/            # Frontend Vue 3 + Vite + TypeScript
├── functions/api/  # Cloudflare Pages Functions (Hono API entry)
├── server/         # Server logic & Drizzle schema
├── drizzle/        # File migrasi database D1
├── docs/           # Dokumen rencana eksekusi (agy-plan.md)
├── wrangler.toml   # Konfigurasi Cloudflare Pages & D1 binding
└── package.json
```

## Menjalankan Secara Lokal

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Migrasi Database D1 Lokal**
   ```bash
   npm run db:migrate:local
   ```

3. **Jalankan Frontend (Dev Server)**
   ```bash
   npm run dev
   ```

4. **Jalankan Fullstack Lokal (Cloudflare Pages + D1)**
   ```bash
   npm run build
   npm run cf:dev
   ```

5. **Typecheck & Build**
   ```bash
   npm run typecheck
   npm run build
   ```
