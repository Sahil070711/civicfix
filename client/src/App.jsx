import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import ComplaintList from './pages/ComplaintList';
import ComplaintDetails from './pages/ComplaintDetails';
import CreateComplaint from './pages/CreateComplaint';
import AuthorityDashboard from './pages/AuthorityDashboard';
import AdminDashboard from './pages/AdminDashboard';
import MapView from './components/Map';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-grow container mx-auto p-4">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Navigate to="/login/citizen" replace />} />
            <Route path="/login/:type" element={<Login />} />
            <Route path="/register" element={<Navigate to="/register/citizen" replace />} />
            <Route path="/register/:type" element={<Register />} />
            
            {/* Citizen Routes */}
            <Route path="/citizen" element={<ProtectedRoute allowedRoles={['citizen']} />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<ComplaintList />} />
              <Route path="report" element={<CreateComplaint />} />
              <Route path="complaints" element={<Navigate to="dashboard" replace />} />
              <Route path="complaints/:id" element={<ComplaintDetails />} />
              <Route path="nearby" element={<ComplaintList />} />
              <Route path="notifications" element={<ComplaintList />} />
              <Route path="map" element={<MapView />} />
              <Route path=":tab" element={<ComplaintList />} />
            </Route>
            
            {/* Authority Routes */}
            <Route path="/authority" element={<ProtectedRoute allowedRoles={['authority']} />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AuthorityDashboard />} />
              <Route path="complaints" element={<Navigate to="dashboard" replace />} />
              <Route path="complaints/:id" element={<ComplaintDetails />} />
              <Route path="notifications" element={<AuthorityDashboard />} />
              <Route path=":tab" element={<AuthorityDashboard />} />
            </Route>
            
            {/* Admin Routes */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="complaints" element={<Navigate to="dashboard" replace />} />
              <Route path="complaints/:id" element={<ComplaintDetails />} />
              <Route path=":tab" element={<AdminDashboard />} />
            </Route>

            {/* Catch-all fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
