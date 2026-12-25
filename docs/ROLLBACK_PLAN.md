# CivicFix — Production Rollback Plan

This runbook defines exact steps to safely roll back CivicFix if a production deployment introduces critical bugs, security issues, downtime, or data corruption.

---

## 1. Rollback Triggers (Decision Criteria)

Initiate rollback immediately if any of the following occurs after deployment:
- `GET /api/health` fails or returns `database !== "connected"` for > 2 minutes.
- Spike in HTTP 5xx errors (> 2% of requests over 5 minutes).
- Authentication / authorization regression (e.g., valid logins fail or unauthorized requests succeed).
- Critical frontend crash (blank page or `ErrorBoundary` triggered on core routes).
- Corrupt or unintended database writes.

---

## 2. Application Code Rollback (Backend & Frontend)

### Option A — Platform Rollback (Recommended, < 2 minutes)
- **Vercel / Netlify (Frontend):** Open the hosting dashboard → Deployments → select the previous healthy deployment → click **Promote to Production** / **Rollback**.
- **Render / Railway / Fly.io (Backend):** Open the service dashboard → Deploys → select the previous healthy commit/image → click **Redeploy / Rollback**.

### Option B — Git Revert Rollback
```bash
# 1. Inspect recent commits
git log --oneline -n 10

# 2. Revert the bad commit safely (preserves history)
git revert <BAD_COMMIT_SHA> --no-edit

# 3. Push to trigger redeploy
git push origin main
```

---

## 3. Environment Variable & Secret Rollback

1. Never commit `.env` files to Git.
2. Keep a record of the previous environment configuration in your secret manager (hosting dashboard / password vault).
3. If a bad `ALLOWED_ORIGINS`, `VITE_API_URL`, or `JWT_SECRET` causes outages:
   - Restore the previous value in the hosting dashboard and restart/redeploy.
   - Note: rotating `JWT_SECRET` immediately invalidates all active user sessions (users simply log in again).

---

## 4. Database Rollback & Recovery

### Option A — MongoDB Atlas Automated Backup / Point-in-Time Restore (Primary)
1. Open **MongoDB Atlas** → Cluster → **Backup**.
2. Select **Restore** from the latest clean snapshot (or exact timestamp before the incident).
3. Restore to a **new temporary cluster** first to verify record integrity before swapping `MONGO_URI`.

### Option B — Local JSON Snapshot Restore (Secondary)
CivicFix includes a portable read-only snapshot utility:
```bash
# Take snapshot before every major release or migration
npm run backup:db
```
Snapshots are stored in `backups/civicfix-<timestamp>/` (gitignored). To restore a specific collection:
```bash
mongoimport --uri="$MONGO_URI" --collection=<name> --file="backups/civicfix-<timestamp>/<name>.json" --jsonArray --drop
```
> **Warning:** Always take a fresh snapshot of the *current* database before running any `--drop` restore so nothing is permanently lost.

---

## 5. Post-Rollback Verification Checklist

- [ ] `GET /api/health` returns `200 OK` with `database: "connected"`.
- [ ] Security headers (`X-Content-Type-Options`, `X-Frame-Options`, CSP) are present.
- [ ] Citizen, Authority, and Admin logins succeed on their respective portals.
- [ ] Unauthorized calls to `/api/admin/*` return `401`/`403`.
- [ ] Public registration with `role: "admin"` is rejected (`403`).
- [ ] Real-time notifications (Socket.io) connect cleanly.
- [ ] Error monitoring webhook / logs show zero unexpected 5xx errors for 15 minutes.
- [ ] Document incident root cause and follow-up action items before re-attempting the release.
