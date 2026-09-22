# CIVICFIX PROJECT CONTEXT

## Project

CivicFix is a MERN-based platform
for reporting civic issues.

## Stack

Frontend:
React + Vite
React Router
Tailwind CSS

Backend:
Node.js
Express.js

Database:
MongoDB
Mongoose

Authentication:
JWT
bcrypt

Other:
Cloudinary
Mapbox
Socket.io

---

## Roles

citizen
authority
admin

---

## Complaint Categories

Pothole
Streetlight
Garbage
Water Leakage
Road Damage
Other

---

## Complaint Status

Reported
Assigned
In Progress
Resolved

---

## Important Rules

1. Citizens create complaints.
2. Authorities handle complaints.
3. Admin manages the platform.
4. Location uses GeoJSON.
5. Images are stored in Cloudinary.
6. JWT authentication is required.
7. Role-based authorization is required.
8. Complaint status transitions must be validated.

---

## Backend Architecture

routes
↓
controllers
↓
services
↓
models

---

## Code Rules

1. Keep controllers clean.
2. Put reusable logic inside services.
3. Use middleware for authentication.
4. Use consistent API responses.
5. Do not duplicate code.
6. Do not modify unrelated files.

---

## Current Phase

UPDATE THIS AFTER EVERY PHASE.