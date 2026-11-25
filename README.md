# Raga Lega — Marketplace Layanan Pijat & Refleksi

> Auto-generated oleh AI. Diupdate setiap milestone. Lihat `../dev-docs/` untuk dokumentasi development lengkap.

---

## Apa Ini?

Raga Lega menghubungkan pelanggan dengan mitra usaha spa, refleksi, dan pijat. Pelanggan dapat mencari layanan, memesan On-site atau Home Service, memantau status pesanan, dan menggunakan Live Tracking terapis. Mitra mengelola usaha, layanan, terapis, pesanan, dan keuangan. Admin memverifikasi pendaftaran mitra.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Expo SDK 58 |
| Framework | React Native 0.88.1 |
| Bahasa | TypeScript 6 |
| UI | React Native Paper 5 |
| Navigasi | React Navigation 7 + React Context |
| Database | Firebase Firestore |
| Auth | Firebase Auth saat produksi; mode lokal demo saat config belum ada |
| Storage | Firebase Storage |
| Notifikasi | Firebase Cloud Messaging |
| Maps | react-native-maps dengan Google Maps |

---

## Quick Start

### Prerequisites

- Node.js dan npm
- Expo CLI melalui `npx expo`
- Android device atau emulator
- Firebase project untuk environment development
- Google Maps API key untuk fitur peta

### Setup

```bash
git clone <repo_url>
cd apps
npm install --ignore-scripts
cp .env.example .env
```

Isi variabel di `.env` menggunakan credential development Anda. Jangan commit `.env`.

```bash
npm run start
```

### Mode Autentikasi

| Mode | Cara aktif | Perilaku |
|------|-----------|----------|
| Lokal demo | Default, atau `EXPO_PUBLIC_USE_FIREBASE_AUTH=false` | Seed usaha/layanan/terapis dan OTP lokal aktif jika `EXPO_PUBLIC_ALLOW_LOCAL_DEMO=true` |
| Firebase produksi | `EXPO_PUBLIC_USE_FIREBASE_AUTH=true` + config Firebase lengkap | Firebase Auth, Firestore, dan OTP proof gateway dipakai; seed tidak disuntikkan |
| Lokal terkunci | `EXPO_PUBLIC_ALLOW_LOCAL_DEMO=false` tanpa Firebase | Seed dan OTP lokal mati; tidak disarankan untuk UAT normal |

Untuk produksi, set `EXPO_PUBLIC_ALLOW_LOCAL_DEMO=false`. Mode Firebase menolak registrasi tanpa OTP proof.

### Access

| Service | URL |
|---------|-----|
| Dev server | Expo Dev Server yang ditampilkan di terminal |
| Android | Expo Go atau development build |

### Konfigurasi Environment

| Variable | Fungsi | Catatan |
|----------|--------|---------|
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Firebase Web API key | Dari Firebase Console |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Domain Firebase Auth | Dari Firebase Console |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Project ID Firebase | Dari Firebase Console |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket | Dari Firebase Console |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | FCM sender ID | Dari Firebase Console |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Firebase app ID | Dari Firebase Console |
| `EXPO_PUBLIC_USE_FIREBASE_AUTH` | Aktifkan Firebase Auth | `true` untuk produksi |
| `EXPO_PUBLIC_ALLOW_LOCAL_DEMO` | Izinkan seed dan OTP lokal | `false` untuk produksi |
| `EXPO_PUBLIC_WHATSAPP_OTP_ENDPOINT` | Gateway OTP WhatsApp | Harus mengembalikan `{ verified, proof }` saat verifikasi |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps Android SDK key | Dibutuhkan peta Live Tracking |
| `EXPO_PUBLIC_ADMIN_SEED_PHONE` | Nomor admin lokal | Hanya dipakai saat seed lokal diizinkan |
| `EXPO_PUBLIC_ADMIN_SEED_PASSWORD` | Kata sandi admin lokal | Hanya dipakai saat seed lokal diizinkan |

Kontrak endpoint OTP:

| Purpose | Request | Response |
|---------|---------|----------|
| `verification` | `{ phone, purpose: "verification" }` | HTTP 200 saat OTP terkirim |
| `verify` | `{ phone, code, purpose: "verify" }` | `{ verified: boolean, proof?: string }` |

Credential tidak boleh ditulis di file markdown. Semua nilai sensitif hanya di `.env`.

---

## Project Structure

```text
apps/
├── src/
│   ├── components/
│   ├── config/
│   ├── context/
│   ├── features/
│   │   ├── auth/
│   │   ├── customer/
│   │   ├── partner/
│   │   └── admin/
│   ├── hooks/
│   ├── navigation/
│   │   └── guards/
│   ├── repositories/
│   ├── services/
│   ├── theme/
│   ├── types/
│   └── App.tsx
├── assets/
├── app.json
├── app.config.js
├── firebase.json
├── firestore.rules
├── index.ts
├── package.json
└── storage.rules
```

---

## Modules

| Module | Deskripsi | Status |
|--------|----------|--------|
| Core & Theme | Provider Paper, token desain, App shell | Production |
| Auth & Role | Firebase Auth/lokal facade, OTP proof, session, role guard | Config-required |
| Admin Verification | Verifikasi mitra setujui/tolak dengan alasan | Config-required |
| Catalog & Search | Cari usaha dan layanan, filter harga/rating/jarak | Production |
| Booking & Payment | Pemesanan On-site/Home Service, pembayaran, bukti transfer | Production |
| Order Status | Status pesanan lengkap, riwayat, pembatalan, pesanan ulang | Production |
| Live Tracking | Peta posisi terapis dan ETA | Config-required |
| Review | Rating dan ulasan pelanggan | Production |
| Partner Dashboard | Kelola usaha, layanan, terapis, dan pesanan | Production |
| Finance | Ringkasan transaksi dan ekspor CSV/HTML | Production |
| Firebase Rules | Otorisasi Firestore dan Storage | Config-required |

---

## API Documentation

Tidak ada REST API kustom pada MVP. Kontrak data Firestore ada di `../planning/database.md`, dan alur komunikasi ada di `../dev-docs/architecture/api-flow.md`.

---

## Testing

```bash
npm run lint
npm run typecheck
npm run build
```

Unit test runner belum dipilih.

---

## Deployment

```bash
npm run build
```

Build Android diekspor ke folder `dist/` untuk verifikasi bundling. Artefak rilis dibuat dengan EAS Build setelah konfigurasi production siap.

Sebelum produksi, deploy aturan backend:

```bash
firebase deploy --only firestore:rules,storage
```

`firebase.json`, `firestore.rules`, dan `storage.rules` sudah disiapkan di folder `apps/`. Pastikan project Firebase aktif sesuai `EXPO_PUBLIC_FIREBASE_PROJECT_ID`.

---

## Contributing

- Branch: `dev` untuk development, `main` untuk produksi
- Commit: format `type: judul` (contoh: `feat: add catalog screen`)
- Semua perubahan wajib lolos lint, typecheck, dan build sebelum merge

---

**Last Updated:** 2026-11-25
