# Skill Bridge

A complete full-stack MERN application connecting people who want to teach skills with people who want to learn new skills.

## Tech Stack
- **Frontend:** React.js, Vite, JavaScript, Material UI, React Router DOM, Axios, Socket.IO Client, Recharts, Firebase Client Auth (Georgia typography)
- **Backend:** Node.js, Express.js, JavaScript, MongoDB Atlas, Mongoose, JWT, bcryptjs, Socket.IO, Multer, Cloudinary, Nodemailer, Firebase Admin, Razorpay, Zod

## Quick Start (Local Development)

### 1. Environment Variables
Copy the example files (already done locally in `server/.env` and `client/.env`):
- `server/.env` — MongoDB Atlas URI, `JWT_SECRET`, plus optional Firebase Admin, SMTP, Cloudinary, and Razorpay keys.
- `client/.env` — API/Socket URLs, plus optional `VITE_FIREBASE_*` and `VITE_RAZORPAY_KEY_ID`.

### 2. Install Dependencies (local only)
```bash
cd server && npm install
cd ../client && npm install
```

### 3. Run in Development
Start Backend (`http://localhost:5000`):
```bash
cd server && npm run dev
```
Start Frontend (`http://localhost:5173`):
```bash
cd client && npm run dev
```

### 4. Seed Initial Admin Account (optional)
Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `server/.env`, then run:
```bash
cd server && node src/scripts/seedAdmin.js
```

## Completed Modules
1. Project Setup (React + Vite, Express, MongoDB Atlas, Socket.IO)
2. Authentication (Email/password + email verification, password reset, Firebase Google Login & Phone OTP, JWT + RBAC)
3. User Profiles & Skills (Avatar & certificate uploads, 7 predefined categories, custom skills, no skill-level requirement, no follow/save)
4. Skill Discovery & Automatic Matching (Mutual & one-way matches with no match percentages, filtered manual search)
5. Exchange Requests (Mutual & one-way, pending/accepted/rejected, re-request after rejection, accepted exchanges locked from user cancellation)
6. Real-Time Chat (Socket.IO, text/image/voice messages, blocking & reporting, authorized rooms only)
7. Online Learning Sessions (Online-only scheduling, meeting links, reminders, no completed-session tracking)
8. Reviews, Teaching Points & Badges (Anytime 1–5 star reviews, points only for teaching, configurable rewards, live notifications bell)
9. Paid Learning Services (INR listings, bookings, Razorpay Orders + signature verification + failure handling + payout tracking)
10. Admin Dashboard (Recharts analytics, user suspension/activation, categories/skills, exchanges, reports, paid services & payouts)
11. Deployment Ready (`client/vercel.json` for Vercel, `render.yaml` for Render, MongoDB Atlas)

## Deployment
- **Database:** MongoDB Atlas (set `MONGODB_URI` in Render)
- **Backend:** Render using `render.yaml` (`rootDir: server`, `npm start`)
- **Frontend:** Vercel (`rootDir: client`, `npm run build`, output `dist`, SPA rewrites in `client/vercel.json`; set `VITE_API_URL` and `VITE_SOCKET_URL` to your Render URL)
