# CivicFix — 20-Point Security, QA & Production-Readiness Audit Report

**Audit Date:** December 23, 2026  
**Scope:** Full-stack monorepo (`client/`, `server/`, `docs/`, MongoDB Atlas)  
**Smoke Tests:** **33 / 33 PASSED** · **Production Build:** **PASSED** · **Client Lint:** **0 errors**

---

## Executive Summary of Critical Fixes Applied

| Severity | Vulnerability / Issue | Location | Fix Applied |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | Public signup allowed self-assigning `role: "admin"` / `"authority"` (privilege escalation) | `server/controllers/authController.js`, `LandingPage.jsx`, `Register.jsx` | Public `/api/auth/register` now strictly enforces `role: 'citizen'` (returns `403` otherwise). Removed public Admin/Authority registration UI. |
| **HIGH** | Raw `req.query` passed to `Complaint.find()` (NoSQL operator injection) | `server/controllers/complaintController.js` | Replaced with strict field allowlist, ObjectId validation, sort allowlist, and clamped pagination. |
| **HIGH** | Unescaped user input in `new RegExp(...)` (ReDoS / regex injection) | `server/controllers/complaintController.js` | Added `escapeRegex()` helper across all dynamic regex queries. |
| **HIGH** | Mass assignment in `updateUser` / `createDepartment` | `server/controllers/adminController.js` | Whitelisted mutable fields (`name`, `role`, `department` / `name`, `description`) and prevented admin self-deletion. |
| **HIGH** | Vulnerable dependencies (2 critical root, 10 client, 14 server) | `package.json`, `client/`, `server/` | Ran `npm audit fix`: **Root 0**, **Client 0**, **Server reduced 14 → 6** (remaining listed below). |
| **MEDIUM** | Unrestricted CORS (`*`), missing security headers, no rate limiting | `server/app.js`, `server/sockets/socket.js`, `rateLimitMiddleware.js` | Added `helmet`, CSP, HSTS (prod), `ALLOWED_ORIGINS` CORS whitelist (403 on blocked origins), body limit (`100kb`), and 3-tier rate limiting. |
| **MEDIUM** | Weak upload filter allowed spoofed MIME types and SVG | `server/middleware/uploadMiddleware.js` | Restricted to JPEG/PNG/WebP + extension check + magic-byte signature verification + clean Multer 400/413 error handling. |
| **MEDIUM** | Broken admin link (`/complaints/:id`) & missing mobile/a11y/error UI | `client/src/` | Fixed link to `/admin/complaints/:id`, added route-level code splitting, `ErrorBoundary`, mobile nav drawer, ARIA labels, error/retry banners, and safe `JSON.parse`. |

---

## Step-by-Step Status (All 20 Items)

1. **Audit env variables — DONE (Action Required on 2 Values)**
   - Verified `server/.env` has `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLOUDINARY_*` set and NOT git-tracked.
   - Added fail-fast production startup checks in [app.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/server/app.js) and documented new vars in `server/.env.example` & `client/.env.example`.
   - **Action required:** Rotate `JWT_SECRET` in `server/.env` to a 32+ char random string (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) — the current value matched a weak/placeholder pattern. Replace the placeholder `VITE_MAPBOX_TOKEN` in `client/.env` if using the interactive map.

2. **Remove exposed secrets — DONE**
   - Confirmed `.env` files are gitignored and absent from git history (only `.env.example` templates are tracked).
   - Removed hardcoded `http://localhost:5000` URLs from [axios.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/api/axios.js) and [NotificationsDropdown.jsx](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/components/NotificationsDropdown.jsx) in favor of `VITE_API_URL` / `VITE_SOCKET_URL`.
   - Guarded [test_acceptance.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/server/test_acceptance.js) so it refuses to run when `NODE_ENV=production`.
   - **Action required:** Change the default `admin@gmail.com` password (`password123`) before deploying publicly.

3. **Review authentication — DONE**
   - Pinned JWT signing/verification to `HS256` (`algorithms: ['HS256']`) in `authController.js`, `authMiddleware.js`, and `socket.js`.
   - Excluded `password` hash from `req.user` (`.select('-password')`).
   - Increased bcrypt salt rounds from `10` to `12`, normalized email to lowercase/trimmed, enforced 8–128 char password length.
   - Changed default JWT expiry fallback from `30d` to `7d`.

4. **Test authorization rules — DONE (Verified)**
   - Fixed critical public privilege escalation (`POST /api/auth/register` with `role: "admin"` now returns `403`).
   - Verified unauthenticated requests to `/api/admin/*`, `/api/authority/*`, `/api/notifications`, `/api/auth/me` return `401`.
   - Verified invalid JWT returns `401`.
   - Verified admin token is rejected on citizen-only `POST /api/complaints` (`403`) and authority-only `GET /api/authority/complaints` (`403`).
   - Added `req.user.department` null checks in `authorityController.js` and admin self-delete protection.

5. **Validate user input — DONE (Verified)**
   - Added [validators.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/server/utils/validators.js) (`escapeRegex`, `isValidObjectId`, `isValidEmail`, `isValidCoordinate`, `validatePassword`, `sanitizeSort`, `clampPagination`).
   - Hardened `authController`, `complaintController`, `authorityController`, `adminController` against invalid IDs, coordinates, radius (> 100 km), regex injection, NoSQL operators, and mass assignment.

6. **Add rate limiting — DONE (Verified)**
   - Added [rateLimitMiddleware.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/server/middleware/rateLimitMiddleware.js) using `express-rate-limit`:
     - Global `/api`: 200 req / 15 min per IP
     - Auth (`/login`, `/register`): 15 failed attempts / 15 min per IP
     - Write endpoints: 40 req / 15 min per IP
   - Verified `ratelimit-limit` headers on responses.

7. **Secure file uploads — DONE (Verified)**
   - Updated [uploadMiddleware.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/server/middleware/uploadMiddleware.js): JPEG/PNG/WebP allowlist, matching extension check, `files: 1`, `5 MB` cap, and magic-byte content verification (`verifyImageContent`).
   - Added Multer error handling in [errorMiddleware.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/server/middleware/errorMiddleware.js) returning `413` / `400` instead of `500`.
   - Added matching client-side validation in [ComplaintCard.jsx](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/components/ComplaintCard.jsx).

8. **Configure security headers — DONE (Verified)**
   - Added `helmet` with CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Referrer-Policy`, `HSTS` (production), disabled `X-Powered-By`, and restricted CORS via `ALLOWED_ORIGINS` (returns `403` for disallowed origins).

9. **Check dependency vulnerabilities — DONE (Partial — Major Upgrade Pending)**
   - **Root:** `2 critical → 0 vulnerabilities`
   - **Client:** `10 (2 mod, 7 high, 1 critical) → 0 vulnerabilities`
   - **Server:** `14 (4 mod, 7 high, 3 critical) → 6 remaining`:
     - 4 moderate (`qs` via `express@4`, `minimatch` via dev-only `nodemon`)
     - 2 critical (`mongodb` driver advisories via `mongoose@8.x` — fix requires breaking upgrade to `mongoose@9.x`).
   - **Action required:** Plan a tested upgrade of `mongoose` (`npm --prefix server audit fix --force` on a separate branch, then run full smoke/acceptance tests).

10. **Review database permissions — DONE (Action Required in Atlas)**
    - Confirmed TLS is enabled (`mongodb+srv://`).
    - **Finding:** Current DB user `jeeonly07_db_user` holds the **`atlasAdmin`** role on `admin`, which is overly permissive.
    - **Action required:** In MongoDB Atlas → Database Access, create a dedicated app user with `readWrite` scoped **only** to the CivicFix database, update `MONGO_URI`, and restrict Network Access IP allowlist for production.

11. **Add error monitoring test — DONE (Verified)**
    - Added structured JSON logger with automatic secret redaction and optional `ERROR_MONITORING_WEBHOOK_URL` alert dispatch in [logger.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/server/utils/logger.js).
    - Added centralized 404/error middleware ([errorMiddleware.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/server/middleware/errorMiddleware.js)), `unhandledRejection`/`uncaughtException` handlers, and frontend [ErrorBoundary.jsx](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/components/ErrorBoundary.jsx).
    - Verified secret redaction and stack-trace suppression via smoke test.

12. **Test mobile responsiveness — DONE (Code Audit & Fixes)**
    - Added responsive mobile hamburger navigation drawer in [Navbar.jsx](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/components/Navbar.jsx).
    - Wrapped Users & Departments tables in `overflow-x-auto` in [AdminDashboard.jsx](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/pages/AdminDashboard.jsx).
    - Adjusted paddings, grid breakpoints, heading sizes, and dropdown widths across dashboards, `Login`, `Register`, `LandingPage`, `ComplaintDetails`.
    - *Note:* Manual visual inspection in a real phone/browser DevTools viewport (`375px`, `768px`, `1280px`) is recommended before launch.

13. **Fix accessibility issues — DONE**
    - Added `<title>` and meta description in [index.html](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/index.html).
    - Added skip-to-content link and `<main id="main-content">` in [App.jsx](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/App.jsx).
    - Added `aria-label`, `aria-expanded`, `aria-haspopup`, Escape-key and outside-click close in [NotificationsDropdown.jsx](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/components/NotificationsDropdown.jsx) and [Navbar.jsx](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/components/Navbar.jsx).
    - Linked `<label htmlFor>` to `<input id>` across `Login`, `Register`, `AdminDashboard`, and `ComplaintCard`.
    - Added `role="tablist"`/`role="tab"`/`aria-selected`, `role="alert"`, `role="status"`, and `scope="col"` on table headers.

14. **Optimize loading performances — DONE (Verified Build)**
    - Added route-level `React.lazy` + `Suspense` code splitting in [App.jsx](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/App.jsx).
    - Added `loading="lazy"` on complaint & resolution images.
    - Verified Vite production build chunks: main `index` bundle is `112.71 kB` gzip; heavy `AdminDashboard` (`109.26 kB` gzip) and `mapbox-gl` (`502.23 kB` gzip) are now split into on-demand chunks.

15. **Add loading states — DONE**
    - Added accessible loading indicators (`role="status"`) for route lazy-loading (`PageLoader`), `ComplaintList`, `ComplaintDetails`, `AuthorityDashboard`, `AdminDashboard`, and disabled button states (`isBusy`, `submitting`, `loading`) on actions and forms.

16. **Handle failed API requests — DONE**
    - Added Axios timeout (`15s`) and response interceptor in [axios.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/client/src/api/axios.js) to normalize network/timeout/5xx error messages and clear expired sessions on `401`.
    - Added inline error banners with **Retry** buttons across `ComplaintList`, `ComplaintDetails`, `AuthorityDashboard`, and `AdminDashboard`, plus inline form errors in `Login`, `Register`, and `NotificationsDropdown`.
    - Fixed broken admin complaint link (`/complaints/:id` → `/admin/complaints/:id`).

17. **Test payment webhooks — N/A**
    - Verified via full repository scan: CivicFix contains **no payment gateway, billing, or webhook endpoints** (`stripe`, `razorpay`, `paypal`, `webhook` = 0 matches). If payments are added later, enforce raw-body HMAC signature verification, idempotency keys, and replay protection.

18. **Configure database backups — DONE (Verified Snapshot)**
    - Created [backup_db.js](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/server/scripts/backup_db.js) (`npm run backup:db`), gitignored `backups/`.
    - Verified backup succeeded: `backups/civicfix-2026-12-23T07-26-04-459Z` (`users: 1, departments: 6, complaints: 5, notifications: 24, comments: 0`).
    - **Action required:** Enable MongoDB Atlas automated continuous/daily backups in your Atlas console for hands-off production protection.

19. **Set up a rollback plan — DONE**
    - Documented triggers, platform/git rollbacks, env rollback, Atlas/JSON restore, and post-rollback verification checklist in [ROLLBACK_PLAN.md](file:///c:/Users/Sahil%20Sharma/Desktop/civicfix/docs/ROLLBACK_PLAN.md).

20. **Run production smoke tests — DONE (33/33 Passed)**
    - Verified production client build (`npm run build`: succeeded in 2.22s).
    - Verified client lint (`oxlint`: 0 errors, 5 non-blocking warnings).
    - Verified live backend security & smoke tests against the real DB (33/33 passed: health/DB, security headers, CORS allow/deny returning 403, rate-limit headers, 404/malformed JSON, privilege escalation blocked, input validation, NoSQL injection blocked, auth/RBAC enforcement, password omission, admin self-delete guard, image magic-byte check, error logger secret redaction).
