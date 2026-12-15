# AgentFlow Rust

Platform manajemen AI Agent berbasis web yang dibangun menggunakan **Rust (Axum + Tokio + SQLx)** untuk backend REST API, **Supabase (PostgreSQL + Auth + RLS)** untuk database dan autentikasi, **Ollama** sebagai AI Provider lokal, serta **Next.js + TypeScript + Tailwind CSS** untuk frontend.

## Struktur Project

```text
.
├── agentflow-rust/           # Backend Rust (Axum REST API)
│   ├── Cargo.toml
│   ├── .env.example
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql
│   │   └── 0002_api_logs.sql
│   └── src/
│       ├── main.rs
│       ├── state.rs
│       ├── config/mod.rs
│       ├── errors/mod.rs
│       ├── handlers/
│       ├── middleware/
│       ├── models/
│       ├── repositories/
│       ├── routes/
│       └── services/
└── frontend/                 # Frontend Next.js + TypeScript
    ├── .env.example
    └── src/
        ├── app/
        ├── components/
        ├── lib/
        └── types/
```

## Prasyarat

1. **Rust & Cargo** (via [rustup](https://www.rust-lang.org/tools/install))
2. **Node.js & npm** (v20+)
3. **Project Supabase** (PostgreSQL + Supabase Auth)
4. **Ollama** ([ollama.com](https://ollama.com/)) berjalan secara lokal (default: `http://127.0.0.1:11434`)

## Langkah Setup

### 1. Setup Database & Auth Supabase

1. Buka **Supabase Dashboard → SQL Editor**.
2. Jalankan isi file `agentflow-rust/migrations/0001_initial_schema.sql` dan `agentflow-rust/migrations/0002_api_logs.sql`.
   *(Backend Rust juga menjalankan `sqlx::migrate!("./migrations")` secara otomatis saat startup jika tabel migrasi belum tercatat.)*
3. Pastikan **Email Auth** aktif di **Authentication → Providers → Email**.

### 2. Setup Backend Rust (`agentflow-rust`)

1. Salin `.env.example` menjadi `.env`:
   ```powershell
   Copy-Item agentflow-rust\.env.example agentflow-rust\.env
   ```
2. Isi variabel di `agentflow-rust\.env`:
   - `DATABASE_URL`: Connection string PostgreSQL dari **Project Settings → Database**.
   - `SUPABASE_URL`: URL project Supabase Anda (contoh: `https://xyz.supabase.co`).
   - `SUPABASE_JWT_SECRET`: Isi jika project Supabase Anda memakai `HS256` JWT Secret; jika memakai asymmetric JWKS (`ES256`/`RS256`), biarkan kosong karena backend otomatis memverifikasi lewat `{SUPABASE_URL}/auth/v1/.well-known/jwks.json`.
   - `OLLAMA_BASE_URL` & `OLLAMA_DEFAULT_MODEL`: Sesuaikan dengan Ollama lokal Anda (misal `llama3.2`).
3. Pastikan model Ollama tersedia, misalnya:
   ```powershell
   ollama pull llama3.2
   ```
4. Jalankan server Rust:
   ```powershell
   cd agentflow-rust
   cargo run
   ```
   API berjalan di `http://127.0.0.1:8080`. Cek health endpoint di `GET http://127.0.0.1:8080/health`.

### 3. Setup Frontend Next.js (`frontend`)

1. Salin `.env.example` menjadi `.env.local`:
   ```powershell
   Copy-Item frontend\.env.example frontend\.env.local
   ```
2. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` (gunakan **anon/publishable key**, jangan pernah menaruh `service_role` key di frontend).
3. Install dependency & jalankan dev server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
4. Buka `http://localhost:3000`.

## Endpoint REST API Utama

- `GET /health` — Status backend, koneksi database PostgreSQL, dan status Ollama
- `GET /api/v1/dashboard` — Ringkasan agent, percakapan, dan pesan pengguna
- `GET /api/v1/profile`, `PUT /api/v1/profile` — Profil pengguna
- `GET /api/v1/agents`, `POST /api/v1/agents` — Daftar & buat AI Agent
- `GET /api/v1/agents/:id`, `PUT /api/v1/agents/:id`, `DELETE /api/v1/agents/:id` — Detail, ubah, hapus AI Agent
- `GET /api/v1/ollama/models` — Daftar model lokal dari Ollama
- `GET /api/v1/conversations`, `POST /api/v1/conversations` — Daftar & buat sesi percakapan
- `GET /api/v1/conversations/:id`, `DELETE /api/v1/conversations/:id` — Detail percakapan + riwayat pesan & hapus sesi
- `POST /api/v1/conversations/:id/messages` — Kirim pesan ke AI Agent (diteruskan ke Ollama dengan `system_prompt` dan riwayat percakapan)
- `GET /api/v1/monitoring` — Riwayat log aktivitas API & latensi
