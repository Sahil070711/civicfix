import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ErrorBoundary from './components/ErrorBoundary';
import ProtectedRoute from './components/ProtectedRoute';

// Route-level code splitting for faster initial page load
const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ComplaintList = lazy(() => import('./pages/ComplaintList'));
const ComplaintDetails = lazy(() => import('./pages/ComplaintDetails'));
const CreateComplaint = lazy(() => import('./pages/CreateComplaint'));
const AuthorityDashboard = lazy(() => import('./pages/AuthorityDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const MapView = lazy(() => import('./components/Map'));

const PageLoader = () => (
  <div role="status" aria-live="polite" className="flex flex-col items-center justify-center py-24">
    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-3"></div>
    <span className="text-sm text-slate-500">Loading page...</span>
  </div>
);

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <div className="min-h-screen flex flex-col bg-slate-50">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:text-primary-700 focus:px-4 focus:py-2 focus:rounded-md focus:shadow"
          >
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content" className="flex-grow container mx-auto px-4 py-4 sm:py-6">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<Navigate to="/login/citizen" replace />} />
                <Route path="/login/:type" element={<Login />} />
                <Route path="/register" element={<Navigate to="/register/citizen" replace />} />
                <Route path="/register/:type" element={<Register />} />

                {/* Citizen Routes */}
                <Route path="/citizen" element={<ProtectedRoute allowedRoles={['citizen']} />}>
                  <Route index element={<Navigate to="/citizen/dashboard" replace />} />
                  <Route path="dashboard" element={<ComplaintList />} />
                  <Route path="report" element={<CreateComplaint />} />
                  <Route path="complaints" element={<Navigate to="/citizen/dashboard" replace />} />
                  <Route path="complaints/:id" element={<ComplaintDetails />} />
                  <Route path="nearby" element={<ComplaintList />} />
                  <Route path="notifications" element={<ComplaintList />} />
                  <Route path="map" element={<MapView />} />
                  <Route path=":tab" element={<ComplaintList />} />
                </Route>

                {/* Authority Routes */}
                <Route path="/authority" element={<ProtectedRoute allowedRoles={['authority']} />}>
                  <Route index element={<Navigate to="/authority/dashboard" replace />} />
                  <Route path="dashboard" element={<AuthorityDashboard />} />
                  <Route path="complaints" element={<Navigate to="/authority/dashboard" replace />} />
                  <Route path="complaints/:id" element={<ComplaintDetails />} />
                  <Route path="notifications" element={<AuthorityDashboard />} />
                  <Route path=":tab" element={<AuthorityDashboard />} />
                </Route>

                {/* Admin Routes */}
                <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="complaints/:id" element={<ComplaintDetails />} />
                  <Route path=":tab" element={<AdminDashboard />} />
                </Route>

                {/* Catch-all fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
