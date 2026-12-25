import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import NotificationsDropdown from './NotificationsDropdown';

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const Navbar = () => {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const token = localStorage.getItem('token');
  const user = getStoredUser();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setMobileOpen(false);
    navigate('/login');
  };

  const getBranding = () => {
    if (!token || !user) return <span className="text-primary-600">CivicFix</span>;
    if (user.role === 'citizen') {
      return (
        <>
          <span className="text-primary-600">CivicFix</span>
          <span className="hidden sm:inline text-slate-400 font-normal text-base">| Citizen Portal</span>
        </>
      );
    }
    if (user.role === 'authority') {
      return (
        <>
          <span className="text-amber-600">CivicFix</span>
          <span className="hidden sm:inline text-slate-400 font-normal text-base">| Authority Portal</span>
        </>
      );
    }
    if (user.role === 'admin') {
      return (
        <>
          <span className="text-purple-600">CivicFix</span>
          <span className="hidden sm:inline text-slate-400 font-normal text-base">| Admin Portal</span>
        </>
      );
    }
    return <span className="text-primary-600">CivicFix</span>;
  };

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-40">
      <nav aria-label="Main navigation" className="container mx-auto px-4 py-3 flex justify-between items-center">
        <Link to="/" onClick={closeMenu} className="text-xl font-bold flex items-center gap-2">
          {getBranding()}
        </Link>

        {/* Desktop navigation */}
        <div className="hidden md:flex items-center gap-5">
          {token ? (
            <>
              {user?.role === 'citizen' && (
                <>
                  <Link to="/citizen/dashboard" className="text-slate-600 hover:text-primary-600 text-sm font-medium">Dashboard</Link>
                  <Link to="/citizen/report" className="text-slate-600 hover:text-primary-600 text-sm font-medium">Report Issue</Link>
                  <Link to="/citizen/map" className="text-slate-600 hover:text-primary-600 text-sm font-medium">Map</Link>
                </>
              )}
              {user?.role === 'authority' && (
                <Link to="/authority/dashboard" className="text-amber-700 font-medium text-sm hover:text-amber-800">Authority Panel</Link>
              )}
              {user?.role === 'admin' && (
                <Link to="/admin/dashboard" className="text-purple-700 font-medium text-sm hover:text-purple-800">Admin Panel</Link>
              )}
              <NotificationsDropdown />
              <button
                type="button"
                onClick={handleLogout}
                className="text-red-600 hover:text-red-800 text-sm font-medium"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-slate-600 hover:text-primary-600 text-sm font-medium">Login</Link>
              <Link to="/register" className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700 transition-colors">Register</Link>
            </>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 md:hidden">
          {token && <NotificationsDropdown />}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            className="p-2 rounded-md text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div id="mobile-nav-menu" className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          {token ? (
            <>
              {user?.role === 'citizen' && (
                <>
                  <Link to="/citizen/dashboard" onClick={closeMenu} className="block py-2 text-slate-700 hover:text-primary-600 font-medium">Dashboard</Link>
                  <Link to="/citizen/report" onClick={closeMenu} className="block py-2 text-slate-700 hover:text-primary-600 font-medium">Report Issue</Link>
                  <Link to="/citizen/map" onClick={closeMenu} className="block py-2 text-slate-700 hover:text-primary-600 font-medium">Map</Link>
                </>
              )}
              {user?.role === 'authority' && (
                <Link to="/authority/dashboard" onClick={closeMenu} className="block py-2 text-amber-700 font-medium">Authority Panel</Link>
              )}
              {user?.role === 'admin' && (
                <Link to="/admin/dashboard" onClick={closeMenu} className="block py-2 text-purple-700 font-medium">Admin Panel</Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full text-left py-2 text-red-600 font-medium border-t border-slate-100 pt-3"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={closeMenu} className="block py-2 text-slate-700 hover:text-primary-600 font-medium">Login</Link>
              <Link to="/register" onClick={closeMenu} className="block text-center bg-primary-600 text-white px-4 py-2 rounded-md font-medium hover:bg-primary-700">Register</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
