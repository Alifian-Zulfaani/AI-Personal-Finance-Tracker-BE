# 🚀 FinTracker — AI Personal Finance Tracker (Backend API)

Repositori Backend API untuk **FinTracker**. Server ini dibangun menggunakan **Node.js**, **Express.js**, dan **TypeScript**, memanfaatkan **Prisma ORM** dengan database **PostgreSQL (Supabase)**, serta terintegrasi dengan **Google Gemini API** untuk kategorisasi transaksi otomatis dan asisten keuangan personal **FinAI**.

---

## 🛠️ Tech Stack & Library Utama

*   **Runtime & Language:** Node.js & TypeScript
*   **Web Framework:** Express.js (mendukung server lokal & Vercel Serverless Functions)
*   **Database & ORM:** PostgreSQL (Supabase PgBouncer) & Prisma ORM
*   **AI Integration:** `@google/generative-ai` (`gemini-4-hydrogen` & `gemini-3.5-flash-lite` dengan fallback otomatis)
*   **Validation:** Zod (request body & query validation)
*   **Security & Auth:** JWT (`jsonwebtoken`), `bcryptjs`, HTTP security headers, dan rate limiting in-memory
*   **Development Tools:** `tsx` (TypeScript Execute & Watcher)

---

## ✨ Fitur Utama

1.  **Autentikasi JWT:** Registrasi, login (email case-insensitive), dan ambil profil pengguna dengan password ter-hash `bcryptjs` (salt rounds `12`).
2.  **Manajemen Transaksi (CRUD) & Pencarian:** Pencatatan `INCOME` / `EXPENSE` lengkap dengan pagination, filter tipe, filter kategori, filter rentang tanggal, sorting aman (whitelist), serta pencarian `search` di database.
3.  **Dashboard Summary Efisien:** Mengambil ringkasan bulanan (`totalIncome`, `totalExpense`, `categoryBreakdown`), saldo keseluruhan (`balance`), dan tren 6 bulan terakhir dalam query paralel.
4.  **Kategorisasi Otomatis AI:** Memetakan deskripsi transaksi ke kategori resmi Indonesia menggunakan `gemini-3.5-flash-lite` (fallback ke `gemini-flash-latest`).
5.  **FinAI Assistant (Chat + Manajemen Riwayat):** Asisten keuangan kontekstual berbasis `gemini-4-hydrogen` (fallback otomatis ke `gemini-3.5-flash-lite` / `gemini-flash-latest`), dilengkapi endpoint untuk melihat, menghapus satu sesi, maupun menghapus seluruh riwayat chat.
6.  **Keamanan API:** Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), nonaktif `X-Powered-By`, batas ukuran payload JSON (`1mb`), CORS multi-origin, dan rate limiter pada endpoint auth & AI.

---

## 📋 Daftar API Endpoints

Semua endpoint bisnis berada di bawah prefix `/api`. Endpoint dengan ikon 🔒 wajib menyertakan header `Authorization: Bearer <token_jwt>`.

### ❤️ Health Check

| Metode | Endpoint | Auth | Deskripsi |
| :--- | :--- | :---: | :--- |
| `GET` | `/` | Bebas | Status dasar API |
| `GET` | `/api/health` | Bebas | Health check server & timestamp |

### 🔑 Autentikasi (`/api/auth`)

| Metode | Endpoint | Auth | Deskripsi |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Bebas | Registrasi akun baru (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | Bebas | Login & mendapatkan token JWT |
| `GET` | `/api/auth/profile` | 🔒 JWT | Mengambil profil pengguna aktif |

### 💰 Transaksi (`/api/transactions`)

| Metode | Endpoint | Auth | Deskripsi |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/transactions/summary` | 🔒 JWT | Ringkasan bulanan, saldo total, dan tren 6 bulan |
| `GET` | `/api/transactions/categories` | 🔒 JWT | Daftar kategori default + kategori milik pengguna |
| `GET` | `/api/transactions` | 🔒 JWT | Daftar transaksi (mendukung `page`, `limit`, `type`, `category`, `search`, `startDate`, `endDate`, `sortBy`, `sortOrder`) |
| `GET` | `/api/transactions/:id` | 🔒 JWT | Detail transaksi berdasarkan ID |
| `POST` | `/api/transactions` | 🔒 JWT | Membuat transaksi baru |
| `PUT` | `/api/transactions/:id` | 🔒 JWT | Memperbarui transaksi |
| `DELETE` | `/api/transactions/:id` | 🔒 JWT | Menghapus transaksi |

### 🤖 Kecerdasan Buatan / AI (`/api/ai`)

| Metode | Endpoint | Auth | Deskripsi |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/ai/categorize` | 🔒 JWT | Prediksi kategori otomatis dari deskripsi transaksi |
| `POST` | `/api/ai/chat` | 🔒 JWT | Mengirim pesan ke FinAI dengan konteks saldo & 30 transaksi terbaru |
| `GET` | `/api/ai/chat/sessions` | 🔒 JWT | Mengambil daftar riwayat sesi percakapan |
| `DELETE` | `/api/ai/chat/sessions` | 🔒 JWT | Menghapus seluruh riwayat percakapan milik pengguna |
| `GET` | `/api/ai/chat/sessions/:sessionId` | 🔒 JWT | Mengambil isi pesan dalam satu sesi |
| `DELETE` | `/api/ai/chat/sessions/:sessionId` | 🔒 JWT | Menghapus satu sesi percakapan beserta seluruh pesannya |

---

## ⚙️ Persyaratan Sistem (Prerequisites)

*   [Node.js](https://nodejs.org/) (versi 18 ke atas)
*   Database PostgreSQL (disarankan Supabase dengan Transaction Pooler `6543` & Direct `5432`)
*   **Google Gemini API Key** dari [Google AI Studio](https://aistudio.google.com/)

---

## 🚀 Panduan Instalasi & Menjalankan Lokal

1.  **Pindah ke direktori server & install dependencies:**
    ```bash
    cd server
    npm install
    ```

2.  **Konfigurasi Environment Variables:**
    Salin `.env.example` menjadi `.env` lalu isi nilainya:
    ```env
    # Database (Supabase)
    DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
    DIRECT_URL="postgresql://postgres.<ref>:<password>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres"

    # Auth JWT
    JWT_SECRET="isi-dengan-kunci-rahasia-jwt-minimal-32-karakter"
    JWT_EXPIRES_IN="3d"

    # Server
    PORT=5000
    NODE_ENV=development

    # Google Gemini AI
    GEMINI_API_KEY="AIzaSy..."
    # Opsional: override model Gemini
    GEMINI_CHAT_MODEL="gemini-4-hydrogen"
    GEMINI_CHAT_FALLBACK_MODEL="gemini-3.5-flash-lite"
    GEMINI_CATEGORIZE_MODEL="gemini-3.5-flash-lite"

    # CORS (bisa dipisah koma jika lebih dari satu origin)
    CLIENT_URL="http://localhost:3000"
    ```

3.  **Sinkronisasi Schema & Generate Prisma Client:**
    ```bash
    npm run db:generate
    npm run db:push
    ```

4.  **Seeding Database (Opsional):**
    Membuat akun demo (`demo@example.com` / `demo1234`) beserta transaksi dummy berformat Rupiah:
    ```bash
    npx prisma db seed
    ```

5.  **Menjalankan Server:**
    ```bash
    # Mode development
    npm run dev

    # Mode production lokal
    npm run build
    npm run start
    ```

---

## 📁 Struktur Folder Proyek

```text
server/
├── api/
│   └── index.ts              # Entrypoint serverless Express untuk Vercel Functions
├── prisma/
│   ├── schema.prisma         # Skema database (User, Transaction, AiInsight, ChatSession, ChatMessage)
│   └── seed.ts               # Seeder user demo & transaksi Rupiah
├── src/
│   ├── controllers/          # Handler endpoint (ai, auth, transaction)
│   ├── middleware/           # auth.ts, security.ts, validate.ts
│   ├── routes/               # Router Express (ai, auth, transaction)
│   ├── services/             # Integrasi Gemini AI dengan fallback model (aiService.ts)
│   ├── utils/                # Skema validasi Zod (validators.ts)
│   └── index.ts              # Konfigurasi app Express, CORS, Prisma singleton, & server startup
├── .env.example              # Template environment variables
├── tsconfig.json             # Konfigurasi TypeScript
├── vercel.json               # Konfigurasi rewrite & maxDuration Vercel (60s)
└── package.json              # Dependencies & scripts (`postinstall` & `build` menjalankan `prisma generate`)
```

---

## ☁️ Deploy ke Vercel

1. Import repository `server` sebagai project tersendiri di Vercel.
2. Masukkan seluruh Environment Variables dari `.env.example` di Vercel Dashboard:
   *   `NODE_ENV=production`
   *   `CLIENT_URL` diisi domain Vercel Frontend (contoh: `https://nama-fe.vercel.app`, tanpa trailing slash).
3. `vercel.json` dan `api/index.ts` otomatis mengarahkan seluruh request ke aplikasi Express (`export default app`), sementara `postinstall` dan `build` menjalankan `prisma generate`.
