# CivicFix - Phase 6: Admin Portal Walkthrough

I have successfully completed the implementation of the Admin Portal. The admin experience is now completely separated into its own robust workspace with extensive management capabilities, firmly secured by backend role validation.

## Changed Files
1. **`server/controllers/adminController.js`**: Added extensive controller logic for managing users (`getUsers`, `updateUser`, `deleteUser`), departments (`getDepartments`, `createDepartment`, `deleteDepartment`), and complaints (`getAllComplaints`, `deleteComplaint`).
2. **`server/routes/adminRoutes.js`**: Registered the new CRUD endpoints under the `/api/admin` path.
3. **`client/src/pages/AdminDashboard.jsx`**: Completely refactored from a simple charts page into a powerful, multi-tab management interface.

## Admin Dashboard Sections
1. **System Overview**: Retains the high-level analytics, showing complaint counts, resolution times, and visual charts breaking down issues by category and status.
2. **Users & Authorities**: 
   - A master list of all registered users.
   - Distinct badges for `admin`, `authority`, and `citizen` roles.
   - For `authority` accounts, the admin can use a dropdown menu to dynamically reassign them to different departments.
   - A dedicated form for creating new Authority accounts (bypassing the public registration, as requested).
3. **Departments**:
   - Allows the admin to view all available departments and delete obsolete ones.
   - Includes a form to quickly create a new department (e.g., "Parks and Recreation").
4. **All Complaints**:
   - A global, unfiltered view of every complaint in the system.
   - Quick links to view the details or permanently delete inappropriate complaints.

## Admin Permissions & Security

### Capabilities
- **CAN:** View all citizens, create/manage authorities, assign departments to authorities, create/delete departments, view all complaints globally, delete complaints, and access system-wide data analytics.
- **CANNOT:** Admin registration is completely hidden from the frontend. The only way an admin can be created is directly in the database or via a secured setup script.

### Backend Authorization
Every single endpoint under `/api/admin` is guarded by two critical middlewares in `adminRoutes.js`:
1. `protect`: Verifies that a valid JWT token exists and belongs to a real user.
2. `requireAdmin`: Extracts the user's role from the token and throws a `403 Forbidden` error if the role is anything other than `admin`.

## Manual Security Tests

To verify the robust security of the admin portal, perform the following tests:

1. **Frontend Shielding**:
   - Log in as a **Citizen**.
   - Attempt to manually navigate to `http://localhost:5173/admin` in your browser.
   - **Expected:** You are instantly redirected to the `/complaints` citizen dashboard.
2. **API Penetration Attempt**:
   - Open Postman or a similar API tool.
   - Extract the `token` from localStorage while logged in as a **Citizen** or **Authority**.
   - Make a `GET` request to `http://localhost:5000/api/admin/users` using that token in the `Authorization: Bearer <token>` header.
   - **Expected:** The backend intercepts the request and responds with a `403 Forbidden: Not authorized as admin`. No user data is leaked.
