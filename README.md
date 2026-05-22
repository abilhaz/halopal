# 👋 HaloPal — Language Exchange Platform

Platform web komunitas belajar bahasa berbasis **MERN Stack** (MongoDB, Express, React, Node.js).

---

## 🎨 Color Palette

| Warna | Hex | Penggunaan |
|-------|-----|-----------|
| Violet (Primary) | `#9400D3` | Brand color, tombol utama, aksen |
| Lavender | `#D3D3FF` | Background card, border, badge |
| Mauve | `#D8BFD8` | Badge secondary, aksen lembut |
| Pink | `#ED80E9` | Gradient highlight, badge notif |

---

## 🗂️ Struktur Folder

```
halopal/
├── client/                   # React Frontend (Vite)
│   └── src/
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Navbar.jsx         ← Top navigation bar
│       │   │   ├── BottomBar.jsx      ← Bottom navigation (mobile-first)
│       │   │   └── ProtectedRoute.jsx
│       │   └── ui/
│       │       ├── UI.jsx             ← Button, Avatar, Badge, Card, dll
│       │       └── UI.module.css
│       ├── context/
│       │   └── SocketContext.jsx      ← Socket.io provider
│       ├── pages/
│       │   ├── auth/Auth.jsx          ← Login & Register (2-step)
│       │   ├── dashboard/Dashboard.jsx← Beranda + stats + XP
│       │   ├── partners/Partners.jsx  ← Cari & filter partner
│       │   ├── chat/Chat.jsx          ← Chat list + chat window
│       │   ├── sessions/Sessions.jsx  ← Jadwal + rating sesi
│       │   ├── profile/Profile.jsx    ← Profil + edit
│       │   └── video/VideoCall.jsx    ← WebRTC video call
│       ├── store/authStore.js         ← Zustand auth state
│       └── utils/api.js               ← Axios instance
│
└── server/                   # Express Backend
    ├── models/
    │   ├── User.js            ← Schema user
    │   ├── Message.js         ← Schema pesan
    │   ├── Match.js           ← Schema partner match
    │   └── Session.js         ← Schema sesi belajar
    ├── controllers/
    │   ├── authController.js
    │   ├── userController.js
    │   ├── matchController.js
    │   ├── messageController.js
    │   └── sessionController.js
    ├── routes/
    │   ├── auth.js  → POST /api/auth/register, /login, /logout; GET /api/auth/me
    │   ├── users.js → GET/PUT/DELETE /api/users/:id
    │   ├── matches.js → GET/POST /api/matches
    │   ├── messages.js → GET/POST /api/messages
    │   └── sessions.js → GET/POST/PUT /api/sessions
    ├── middleware/authMiddleware.js    ← JWT verification
    ├── socket/socketHandler.js        ← Real-time chat + WebRTC signaling
    └── server.js                      ← Entry point
```

---

## 🚀 Cara Menjalankan

### 1. Clone & Install

```bash
# Install server deps
cd server
npm install

# Install client deps
cd ../client
npm install
```

### 2. Konfigurasi Environment

**`server/.env`**:
```env
PORT=5000
MONGO_URI=mongodb+srv://USER:PASS@cluster0.mongodb.net/halopal
JWT_SECRET=your_secret_key_here
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

**`client/.env`**:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Jalankan

```bash
# Terminal 1 — Backend
cd server
node server.js

# Terminal 2 — Frontend
cd client
npm run dev
```

Buka **http://localhost:5173** di browser.

---

## 📱 Halaman & Fitur

| Halaman | Route | Fitur |
|---------|-------|-------|
| Login | `/login` | Form login dengan validasi |
| Register | `/register` | 2-step: data akun → setup bahasa |
| Dashboard | `/dashboard` | Stats, XP, sesi mendatang, rekomendasi partner |
| Cari Partner | `/partners` | Search + filter bahasa/level, kirim permintaan |
| Chat | `/chat` | Daftar percakapan + real-time chat |
| Chat Window | `/chat/:id` | Chat 1-on-1 dengan typing indicator |
| Sesi | `/sessions` | Jadwalkan, kelola, rating sesi |
| Video Call | `/video/:id` | WebRTC P2P video call dengan kontrol |
| Profil | `/profile` | Lihat & edit profil, logout |

---

## 🛠️ Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Frontend | React 18 + Vite |
| Styling | CSS Modules + Custom Design System |
| State | Zustand (persist) |
| Routing | React Router v6 |
| HTTP | Axios |
| Real-time | Socket.io Client |
| Video | WebRTC (native API) |
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| Real-time | Socket.io |
| Validasi | express-validator |

---

## 🔌 API Endpoints

### Auth
```
POST   /api/auth/register    → Daftar akun baru
POST   /api/auth/login       → Login & dapat JWT
POST   /api/auth/logout      → Logout
GET    /api/auth/me          → Data user aktif
```

### Users
```
GET    /api/users            → List user (+ filter)
GET    /api/users/:id        → Detail profil
PUT    /api/users/:id        → Update profil
POST   /api/users/:id/avatar → Upload foto
DELETE /api/users/:id        → Hapus akun
```

### Matches
```
GET    /api/matches                 → Match saya
GET    /api/matches/recommendations → Rekomendasi partner
POST   /api/matches/request         → Kirim permintaan
PUT    /api/matches/:id/accept      → Terima
PUT    /api/matches/:id/reject      → Tolak
```

### Messages
```
GET    /api/messages/conversations  → Daftar percakapan
GET    /api/messages/:partnerId     → History chat
POST   /api/messages                → Kirim pesan
PATCH  /api/messages/:id/read       → Tandai dibaca
```

### Sessions
```
GET    /api/sessions          → Daftar sesi
POST   /api/sessions          → Buat sesi
PUT    /api/sessions/:id      → Update status
POST   /api/sessions/:id/rate → Beri rating
```

---

## ⚡ Socket.io Events

| Event | Direction | Deskripsi |
|-------|-----------|-----------|
| `user:online` | Client→Server | Daftarkan user online |
| `users:online` | Server→Client | Broadcast list online |
| `message:send` | Client→Server | Kirim pesan |
| `message:receive` | Server→Client | Terima pesan baru |
| `message:typing` | Client→Server | Indikator mengetik |
| `call:offer` | Client→Server | Mulai video call (WebRTC) |
| `call:answer` | Client→Server | Jawab panggilan |
| `call:ice-candidate` | Client→Server | ICE candidate exchange |
| `call:end` | Client→Server | Akhiri panggilan |

---

## 🗺️ Roadmap

- [x] Fase 1: Auth + Profil + Matching
- [x] Fase 2: Real-time Chat + Socket.io
- [x] Fase 3: Video Call + Jadwal Sesi
- [ ] Fase 4: OAuth Google
- [ ] Fase 5: Forum komunitas + notifikasi email
- [ ] Fase 6: Mobile app (React Native)

---

## 💰 Estimasi Biaya MVP

| Layanan | Plan | Biaya |
|---------|------|-------|
| MongoDB Atlas | Free M0 | Rp 0 |
| Render (Backend) | Free | Rp 0 |
| Vercel (Frontend) | Free | Rp 0 |
| Domain .com | — | ~Rp 15rb/bln |
| **Total** | | **~Rp 15rb/bln** |

---

> Dibuat berdasarkan dokumen rancangan LinguaMate v1.0 — Mei 2025
