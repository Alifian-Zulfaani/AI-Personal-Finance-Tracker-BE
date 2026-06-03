# 🚀 FinAI - AI Personal Finance Tracker (Backend API)

Selamat datang di repositori Backend API untuk **FinAI - AI Personal Finance Tracker**. Server ini dibangun menggunakan **Node.js**, **Express.js**, dan **TypeScript**, serta memanfaatkan **Prisma ORM** dengan database **PostgreSQL** (Supabase). Untuk fitur kecerdasan buatan (AI), project ini diintegrasikan langsung dengan **Google Gemini API (Gemini 2.5 Flash)** guna melakukan kategorisasi otomatis dan menyediakan chatbot asisten keuangan personal yang cerdas.

---

## 🛠️ Tech Stack & Library Utama

Backend ini menggunakan teknologi modern untuk menjamin performa, keamanan, dan kemudahan pengembangan:

*   **Runtime & Language:** Node.js & TypeScript
*   **Web Framework:** Express.js
*   **Database & ORM:** PostgreSQL (Supabase) & Prisma ORM
*   **AI Integration:** `@google/generative-ai` (Gemini 2.5 Flash)
*   **Validation:** Zod (Request Schema Validation)
*   **Security & Auth:** JSON Web Tokens (JWT) & bcryptjs (Password Hashing)
*   **Development Tools:** `tsx` (TypeScript Execute & Watcher)

---

## ✨ Fitur Utama

1.  **Sistem Autentikasi (JWT):** Registrasi, login, dan manajemen sesi pengguna yang aman menggunakan JWT token.
2.  **Manajemen Transaksi (CRUD):** Pencatatan pemasukan (`INCOME`) dan pengeluaran (`EXPENSE`) lengkap dengan deskripsi, kategori, jumlah, dan tanggal transaksi.
3.  **Kategorisasi Otomatis Berbasis AI:** Menggunakan Gemini AI untuk menganalisis deskripsi transaksi secara real-time dan secara otomatis memetakan transaksi ke kategori yang paling sesuai (seperti *Makanan & Minuman*, *Transportasi*, *Investasi*, dll).
4.  **FinAI Chatbot (Asisten Keuangan):** Chatbot interaktif yang menganalisis riwayat transaksi terbaru pengguna, menghitung saldo aktif (pemasukan vs pengeluaran), dan memberikan saran keuangan personal serta praktis yang disesuaikan dengan pola pengeluaran pengguna.
5.  **Dashboard Summary:** Menghitung total pemasukan, pengeluaran, saldo bersih, serta visualisasi pengeluaran berdasarkan kategori untuk dikonsumsi oleh aplikasi frontend.

---

## 📋 Daftar API Endpoints

Semua endpoint API diawali dengan `/api`. Endpoint dengan tanda gembok (🔒) membutuhkan header `Authorization: Bearer <token_jwt>`.

### 🔑 Autentikasi (`/api/auth`)

| Metode | Endpoint | Auth | Deskripsi |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Bebas | Mendaftarkan pengguna baru (Name, Email, Password) |
| `POST` | `/api/auth/login` | Bebas | Login ke aplikasi dan mendapatkan token JWT |
| `GET` | `/api/auth/profile` | 🔒 JWT | Mengambil profil pengguna yang sedang login |

### 💰 Transaksi (`/api/transactions`)

| Metode | Endpoint | Auth | Deskripsi |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/transactions/summary` | 🔒 JWT | Mengambil ringkasan keuangan (Total Income, Expense, Balance) |
| `GET` | `/api/transactions/categories` | 🔒 JWT | Mengambil daftar kategori transaksi yang tersedia |
| `GET` | `/api/transactions` | 🔒 JWT | Mengambil daftar semua transaksi pengguna |
| `GET` | `/api/transactions/:id` | 🔒 JWT | Mengambil detail transaksi berdasarkan ID |
| `POST` | `/api/transactions` | 🔒 JWT | Membuat transaksi baru |
| `PUT` | `/api/transactions/:id` | 🔒 JWT | Memperbarui data transaksi |
| `DELETE` | `/api/transactions/:id` | 🔒 JWT | Menghapus transaksi |

### 🤖 Kecerdasan Buatan / AI (`/api/ai`)

| Metode | Endpoint | Auth | Deskripsi |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/ai/categorize` | 🔒 JWT | Menganalisis deskripsi transaksi untuk memprediksi kategori secara otomatis |
| `POST` | `/api/ai/chat` | 🔒 JWT | Mengirim pesan ke asisten FinAI (mengirimkan riwayat transaksi untuk analisis kontekstual) |
| `GET` | `/api/ai/chat/sessions` | 🔒 JWT | Mengambil daftar riwayat sesi obrolan dengan FinAI |
| `GET` | `/api/ai/chat/sessions/:sessionId` | 🔒 JWT | Mengambil pesan obrolan dalam sesi tertentu |

---

## ⚙️ Persyaratan Sistem (Prerequisites)

Sebelum menjalankan aplikasi, pastikan Anda telah menginstal:
*   [Node.js](https://nodejs.org/) (versi 18 ke atas)
*   NPM (bawaan dari Node.js) atau Yarn
*   Database PostgreSQL (disarankan menggunakan Supabase gratis)
*   **Google Gemini API Key** (dapat diperoleh secara gratis melalui [Google AI Studio](https://aistudio.google.com/))

---

## 🚀 Panduan Instalasi & Konfigurasi

1.  **Pindah ke direktori server:**
    ```bash
    cd server
    ```

2.  **Instalasi dependencies:**
    ```bash
    npm install
    ```

3.  **Konfigurasi Environment Variables:**
    Buat file `.env` di root direktori `/server` (atau edit file yang sudah ada), kemudian sesuaikan isinya:
    ```env
    # Database (Contoh menggunakan Supabase)
    DATABASE_URL="postgresql://username:password@host:6543/postgres?pgbouncer=true"
    DIRECT_URL="postgresql://username:password@host:5432/postgres"

    # JWT Authentication
    JWT_SECRET="isi-dengan-kunci-rahasia-jwt-anda"
    JWT_EXPIRES_IN="7d"

    # Server Configuration
    PORT=5000
    NODE_ENV=development

    # Google Gemini AI API Key
    GEMINI_API_KEY="AIzaSy..."

    # Client URL (Untuk CORS)
    CLIENT_URL="http://localhost:3000"
    ```

4.  **Database Migration & Setup:**
    Buat skema tabel database berdasarkan skema Prisma:
    ```bash
    npm run db:generate
    npm run db:push
    ```

5.  **Seeding Database (Opsional):**
    Jalankan perintah berikut untuk mengisi database dengan user demo (`demo@example.com`) dan data transaksi dummy berformat Rupiah/Indonesia:
    ```bash
    npx prisma db seed
    ```

---

## 🏃 Memulai Menjalankan Server

### Mode Pengembangan (Development)
Jalankan server dengan watcher otomatis (`tsx`) yang mendeteksi perubahan file secara instan:
```bash
npm run dev
```
Server akan berjalan di: **`http://localhost:5000`**

### Mode Produksi (Production)
Untuk menjalankan server di lingkungan production, lakukan build TypeScript terlebih dahulu:
```bash
# 1. Compile TypeScript ke JavaScript
npm run build

# 2. Jalankan aplikasi hasil build
npm run start
```

---

## 📁 Struktur Folder Proyek

```text
server/
├── prisma/
│   ├── schema.prisma   # Skema database (User, Transaction, ChatSession, dll)
│   └── seed.ts         # Data transaksi dummy berbahasa Indonesia
├── src/
│   ├── controllers/    # Handler logika dari masing-masing endpoint
│   │   ├── ai.controller.ts
│   │   ├── auth.controller.ts
│   │   └── transaction.controller.ts
│   ├── middleware/     # Middleware Express (Autentikasi JWT & validasi schema)
│   │   ├── auth.ts
│   │   └── validate.ts
│   ├── routes/         # Definisi router API Express
│   │   ├── ai.routes.ts
│   │   ├── auth.routes.ts
│   │   └── transaction.routes.ts
│   ├── services/       # Logika bisnis inti & Integrasi Gemini API (aiService.ts)
│   ├── utils/          # Fungsi utility & skema Zod (validators.ts)
│   └── index.ts        # Entry point utama server
├── .env                # File konfigurasi lingkungan (sensitif)
├── tsconfig.json       # Konfigurasi TypeScript compiler
└── package.json        # Dependencies dan script build server
```

---

## 🧠 Integrasi Gemini AI

Project ini mengintegrasikan Gemini AI secara cerdas dengan dua fungsi utama:
1.  **`categorizeTx`:** Memanfaatkan Gemini (`gemini-2.5-flash`) untuk mencocokkan kata kunci dalam deskripsi pembayaran (seperti "nasi padang", "gojek", atau "token PLN") dengan salah satu kategori resmi.
2.  **`chatWithAI`:** Mengirimkan ringkasan total pemasukan, pengeluaran, saldo, serta 30 riwayat transaksi terakhir sebagai *system context* (FinAI) kepada model Gemini. Hal ini memungkinkan asisten AI memberikan saran yang sangat personal sesuai dengan kondisi keuangan nyata dari pengguna tersebut tanpa melupakan riwayat obrolan (chat history).
