# CivicFix — Civic Issue Reporting & Resolution Platform

CivicFix is a modern, full-stack civic engagement platform that connects citizens, municipal authorities, and system administrators to report, manage, track, and resolve local community issues (potholes, streetlights, garbage, water leakages, and road hazards) in real time.

---

## Monorepo Architecture

CivicFix is organized as a decoupled monorepo powered by **npm workspaces**, separating concerns between the client user interface, the backend REST & real-time API server, and shared project documentation.

```
civicfix/
├── client/                     # Frontend Application (React 19 + Vite + Tailwind CSS)
│   ├── public/                 # Static public assets
│   ├── src/
│   │   ├── api/                # Axios HTTP client configuration & interceptors
│   │   ├── assets/             # Images and local styles
│   │   ├── components/         # Reusable UI components (Navbar, ProtectedRoute, Map, etc.)
│   │   ├── pages/              # Role-specific pages & dashboards
│   │   ├── App.jsx             # Top-level routing & role protection
│   │   ├── main.jsx            # React root entry point
│   │   └── index.css           # Global Tailwind CSS styles
│   ├── .env.example            # Scoped frontend environment template
│   ├── package.json            # Frontend-only dependencies and scripts
│   ├── tailwind.config.js      # Tailwind CSS design system configuration
│   └── vite.config.js          # Vite build and dev server configuration
│
├── server/                     # Backend API & WebSocket Engine (Node.js + Express + Socket.io)
│   ├── config/                 # Cloudinary & MongoDB database connection logic
│   ├── controllers/            # Route controllers (Auth, Complaints, Authority, Admin, Notifs)
│   ├── middleware/             # Auth guards (JWT verification, role filters, Multer upload)
│   ├── models/                 # Mongoose schemas (User, Department, Complaint, Notification)
│   ├── routes/                 # Express API routes (/api/auth, /api/complaints, /api/admin, etc.)
│   ├── sockets/                # Real-time WebSocket room routing & dispatch
│   ├── .env.example            # Scoped backend environment template
│   ├── package.json            # Backend-only dependencies and scripts
│   ├── server.js               # HTTP + Socket.io server bootstrapper
│   └── test_acceptance.js      # Multi-user automated acceptance testing suite
│
├── docs/                       # Project Documentation & Architecture
│   ├── PROJECT_CONTEXT.md      # Core specifications, roles, categories, and architecture
│   ├── walkthrough_admin.md    # Admin portal design & security specifications
│   └── walkthrough_phase10_final.md # Phase 10 end-to-end acceptance verification report
│
├── .gitignore                  # Top-level monorepo gitignore
├── package.json                # Root monorepo orchestration & npm workspaces config
└── README.md                   # Project overview, setup, and command guide
```

---

## Technology Stack

### Frontend (`/client`)
- **Framework:** React 19 + Vite
- **Styling:** Tailwind CSS + PostCSS
- **Routing:** React Router DOM (v7) with role-guarded `ProtectedRoute`
- **Mapping & Geospatial:** Mapbox GL + React Map GL
- **Data Visualization:** Recharts
- **Real-Time Communications:** Socket.io Client
- **Icons:** Lucide React

### Backend (`/server`)
- **Runtime:** Node.js + Express.js
- **Database:** MongoDB Atlas + Mongoose ODM (with 2dsphere geospatial indexing)
- **Real-Time Engine:** Socket.io (WebSocket rooms for users, departments, and roles)
- **Authentication:** JWT (JSON Web Tokens) + bcryptjs password hashing
- **Media CDN Storage:** Cloudinary SDK + Multer memory storage + Streamifier

---

## Getting Started

### Prerequisites
- **Node.js:** v18 or higher (v20+ recommended)
- **MongoDB:** Active MongoDB Atlas URI or local MongoDB instance
- **Cloudinary:** Cloudinary Cloud Name, API Key, and API Secret
- **Mapbox (Optional):** Public Mapbox access token for interactive map view

---

### Environment Configuration

#### 1. Backend Environment (`server/.env`)
Copy the template from `server/.env.example`:
```bash
cp server/.env.example server/.env
```
Fill in your credentials:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=30d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

#### 2. Frontend Environment (`client/.env`)
Copy the template from `client/.env.example`:
```bash
cp client/.env.example client/.env
```
Configure your Mapbox public token:
```env
VITE_MAPBOX_TOKEN=your_mapbox_public_token
```

---

## Monorepo Command Reference

All daily development commands can be run directly from the project root:

| Command | Action |
| :--- | :--- |
| `npm run dev` | **Runs both Client & Server concurrently** with labeled output |
| `npm run dev:client` | Starts only the Vite frontend development server (`http://localhost:5173`) |
| `npm run dev:server` | Starts only the backend Express API with Nodemon (`http://localhost:5000`) |
| `npm run build` | Builds the frontend for production into `client/dist/` |
| `npm run start` | Starts the production backend server |
| `npm run test:acceptance` | Executes the 47-check multi-role automated acceptance test suite |

---

## Role-Based Access Overview

CivicFix enforces strict multi-tenant role separation:

1. **Citizen:**
   - Registers publicly or logs in.
   - Submits geotagged complaints with photo proofs.
   - Automatically maps complaint categories to appropriate municipal departments.
   - Upvotes issues and tracks status transitions in real time.
2. **Authority (Department-Scoped):**
   - Cannot register publicly (created by Admin).
   - Strictly isolated to complaints within their assigned department (e.g. Road Authority cannot access Water complaints).
   - Claims and handles department complaints (`Reported` → `Assigned` → `In Progress` → `Resolved`).
   - Requires mandatory resolution photo proof upload before resolving issues.
3. **Admin:**
   - Full global visibility across all departments and complaints.
   - Accesses system-wide performance analytics and average resolution times.
   - Creates, manages, and reassigns authority personnel.
   - Creates and manages municipal departments.

---

## License

ISC © CivicFix Team
