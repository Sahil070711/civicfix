# CivicFix — Civic Issue Reporting & Resolution Platform

CivicFix is a full-stack civic engagement platform that connects **citizens**, **municipal authorities**, and **system administrators** to report, route, track, and resolve local community issues (potholes, streetlights, garbage, water leakages, traffic signals, and drainage hazards) in real time.

---

## Key Features

- **Citizen Portal:** Public signup (strictly citizen-only), geotagged issue submission with photo proof, automated department routing, duplicate detection within a **100 m** radius (MongoDB `2dsphere`), upvoting, and live status notifications.
- **Interactive Civic Map (Zero API Key Required):** Built with **Leaflet + OpenStreetMap**, featuring status-colored pins, category/status filters, XSS-safe DOM popups, GPS location, Fit All bounds, real-time Socket.io updates, and a **Report on Map** pin picker.
- **Department Authority Portal:** Strictly department-isolated dashboards enforcing a server-side lifecycle (`Reported → Assigned → In Progress → Resolved`) with mandatory resolution photo proof uploaded directly to Cloudinary CDN.
- **System Admin Portal:** Global analytics (Recharts) with concurrent MongoDB aggregation pipelines, authority & user provisioning, municipal department management, and global complaint moderation.
- **Security Hardening:** Role-based JWT auth pinned to `HS256`, `helmet` security headers (CSP, HSTS in production, `nosniff`, `X-Frame-Options`), `ALLOWED_ORIGINS` CORS whitelist, 3-tier rate limiting, NoSQL/regex injection defenses, mass-assignment allowlists, magic-byte image upload validation (JPEG/PNG/WebP only), and secret-redacting structured logging.
- **Production Readiness:** Route-level code splitting (`React.lazy` + `Suspense`), React `ErrorBoundary`, responsive mobile navigation, ARIA accessibility support, Axios timeout/retry UX, portable database snapshot backups (`npm run backup:db`), and a documented rollback plan ([`docs/ROLLBACK_PLAN.md`](docs/ROLLBACK_PLAN.md)).

---

## Screenshots

### Landing & Authentication
| Landing Page | Citizen Registration | Role-Based Login |
| :---: | :---: | :---: |
| ![Landing Page](docs/screenshots/01-landing.png) | ![Citizen Registration](docs/screenshots/02-register.png) | ![Login](docs/screenshots/03-login.png) |

### Citizen Portal
| Citizen Dashboard | Report an Issue | Resolved Complaint & Proof |
| :---: | :---: | :---: |
| ![Citizen Dashboard](docs/screenshots/04-citizen-dashboard.png) | ![Report Issue](docs/screenshots/05-report-issue.png) | ![Resolved Complaint](docs/screenshots/06-resolved-complaint.png) |

### Authority Portal
| Authority Dashboard | In-Progress Issue & Proof Upload |
| :---: | :---: |
| ![Authority Dashboard](docs/screenshots/08-authority-dashboard.png) | ![Authority In Progress](docs/screenshots/09-authority-in-progress.png) |

### System Admin Portal
| System Analytics | Users & Authorities |
| :---: | :---: |
| ![Admin Analytics](docs/screenshots/10-admin-analytics.png) | ![Admin Users](docs/screenshots/11-admin-users.png) |

| Municipal Departments | All Complaints |
| :---: | :---: |
| ![Admin Departments](docs/screenshots/12-admin-departments.png) | ![Admin Complaints](docs/screenshots/13-admin-complaints.png) |

---

## Architecture

CivicFix is organized as a decoupled monorepo powered by **npm workspaces**:

```text
civicfix/
├── client/                     # Frontend Application (React 19 + Vite + Tailwind CSS)
│   ├── public/                 # Static public assets
│   ├── src/
│   │   ├── api/                # Axios client (env-based URL, timeout, 401 handling)
│   │   ├── components/         # Navbar, Map (Leaflet), ComplaintCard, NotificationsDropdown,
│   │   │                       # ProtectedRoute, ErrorBoundary, CivicMotivation
│   │   ├── pages/              # Landing, Login, Register, Citizen/Authority/Admin dashboards,
│   │   │                       # CreateComplaint, ComplaintDetails
│   │   ├── App.jsx             # Code-split routing, role guards & skip-to-content layout
│   │   ├── main.jsx            # React root entry point
│   │   └── index.css           # Global Tailwind CSS styles
│   ├── .env.example            # Frontend environment template
│   └── package.json
│
├── server/                     # Backend API & WebSocket Engine (Node.js + Express + Socket.io)
│   ├── config/                 # MongoDB, Cloudinary & default department seeder
│   ├── controllers/            # Auth, Complaints, Authority, Admin & Notifications logic
│   ├── middleware/             # JWT auth & RBAC, rate limiting, Multer + magic-byte upload checks,
│   │                           # centralized 404/error handler
│   ├── models/                 # User, Department, Complaint (2dsphere), Notification, Comment
│   ├── routes/                 # /api/auth, /api/complaints, /api/authority, /api/admin, /api/notifications
│   ├── scripts/                # backup_db.js (portable snapshot), clean_users.js
│   ├── sockets/                # Authenticated Socket.io room dispatch (user, department, admin)
│   ├── utils/                  # validators.js & secret-redacting logger.js
│   ├── .env.example            # Backend environment template
│   ├── app.js                  # Express app, security headers, CORS, rate limits & routes
│   ├── server.js               # HTTP + Socket.io bootstrapper & process error hooks
│   └── test_acceptance.js      # Automated multi-role acceptance suite (blocked in production)
│
├── docs/
│   ├── screenshots/            # Application screenshots used in this README
│   ├── PROJECT_CONTEXT.md      # Core specifications & rules
│   ├── ROLLBACK_PLAN.md        # Production rollback & recovery runbook
│   ├── walkthrough_admin.md    # Admin portal design & security notes
│   └── walkthrough_phase10_final.md # Phase 10 acceptance report
│
├── .gitignore                  # Excludes .env, node_modules, dist, backups, logs
├── package.json                # Root monorepo scripts & npm workspaces config
└── README.md
```

---

## Technology Stack

### Frontend (`/client`)
- **Framework:** React 19 + Vite
- **Styling:** Tailwind CSS + PostCSS
- **Routing:** React Router DOM (v7) with lazy-loaded routes & role-guarded `ProtectedRoute`
- **Mapping & Geospatial:** Leaflet + OpenStreetMap (no API key required)
- **Data Visualization:** Recharts
- **Real-Time:** Socket.io Client
- **HTTP Client:** Axios (with timeout & normalized error handling)
- **Icons:** Lucide React

### Backend (`/server`)
- **Runtime:** Node.js + Express.js
- **Database:** MongoDB Atlas + Mongoose ODM (`2dsphere` GeoJSON indexing)
- **Real-Time Engine:** Socket.io (authenticated rooms per user, department, and role)
- **Authentication:** JWT (`HS256`) + `bcryptjs` (12 salt rounds)
- **Security:** `helmet`, `cors` allowlist, `express-rate-limit`, magic-byte upload verification
- **Media CDN:** Cloudinary SDK + Multer memory storage + Streamifier (zero local disk writes)

---

## Getting Started

### Prerequisites
- **Node.js:** v18 or higher (v20+ recommended)
- **MongoDB:** Active MongoDB Atlas cluster or local MongoDB instance (TLS recommended)
- **Cloudinary:** Cloud Name, API Key, and API Secret

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/Sahil070711/civicfix.git
cd civicfix
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Environment Configuration

Copy the example templates and supply your own values. **Never commit `.env` files or real credentials.**

#### Backend (`server/.env`)
```bash
cp server/.env.example server/.env
```
```env
NODE_ENV=development
PORT=5000
MONGO_URI=<your_mongodb_connection_string>
# Generate a strong secret:
# node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=<your_32+_char_random_secret>
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=<your_cloud_name>
CLOUDINARY_API_KEY=<your_api_key>
CLOUDINARY_API_SECRET=<your_api_secret>
ALLOWED_ORIGINS=http://localhost:5173
ERROR_MONITORING_WEBHOOK_URL=
```

#### Frontend (`client/.env`) — Optional for local dev
```bash
cp client/.env.example client/.env
```
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

> **Note:** On first boot, the backend automatically seeds the 6 standard municipal departments (`Road`, `Water`, `Electricity`, `Sanitation`, `Traffic & Transport`, `Public Health & Drainage`).

### 3. Provisioning the First System Admin
Public registration only creates **citizen** accounts. To create your initial `admin` account, insert a user document directly in MongoDB with `role: "admin"` and a `bcryptjs`-hashed strong password (12 rounds). Once logged in, the admin can provision department **authority** accounts from **Admin Portal → Users & Authorities**.

---

## Command Reference

Run all commands from the repository root:

| Command | Description |
| :--- | :--- |
| `npm run dev` | Runs both client (`http://localhost:5173`) and server (`http://localhost:5000`) concurrently |
| `npm run dev:client` | Starts only the Vite frontend dev server |
| `npm run dev:server` | Starts only the Express API server with Nodemon |
| `npm run build` | Builds the production frontend bundle into `client/dist/` |
| `npm run start` | Starts the production backend server |
| `npm run backup:db` | Exports a timestamped JSON snapshot of all MongoDB collections to `backups/` (gitignored) |
| `npm run test:acceptance` | Runs the automated multi-role acceptance suite *(disabled when `NODE_ENV=production`)* |

---

## Role-Based Access Overview

| Role | Access |
| :--- | :--- |
| **Citizen** | Registers publicly, submits geotagged complaints with photo proof, views & filters the interactive map, upvotes issues, and receives real-time status notifications. |
| **Authority** *(Department-Scoped)* | Provisioned by Admin only. Strictly isolated to their assigned department; claims complaints, transitions statuses (`Reported → Assigned → In Progress → Resolved`), and uploads mandatory resolution proof. |
| **Admin** | Provisioned directly in the database. Full visibility across all departments and complaints, system-wide analytics, user/authority provisioning, department management, and complaint moderation. |

---

## Security & Operations

- **Strict Public Signup:** `POST /api/auth/register` rejects any non-`citizen` role with `403 Forbidden`.
- **Upload Protection:** Only `image/jpeg`, `image/png`, and `image/webp` files up to `5 MB` are accepted, verified by both file extension and magic-byte header signatures (SVG/HTML spoofing blocked).
- **Rate Limiting:** Global API (`200 / 15m`), authentication (`15 failed / 15m`), and write routes (`40 / 15m`).
- **Least-Privilege DB Access:** In production, connect using a dedicated MongoDB user scoped to `readWrite` on the CivicFix database only (not `atlasAdmin`).
- **Backups & Rollback:** Run `npm run backup:db` before releases and enable MongoDB Atlas automated backups. See [`docs/ROLLBACK_PLAN.md`](docs/ROLLBACK_PLAN.md) for recovery procedures.

---

## License

ISC © CivicFix Team
