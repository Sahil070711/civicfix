import { Link, useNavigate } from 'react-router-dom';
import NotificationsDropdown from './NotificationsDropdown';

const Navbar = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const getBranding = () => {
    if (!token || !user) return <span className="text-primary-600">CivicFix</span>;
    if (user.role === 'citizen') return <><span className="text-primary-600">CivicFix</span> <span className="text-slate-400 font-normal">| Citizen Portal</span></>;
    if (user.role === 'authority') return <><span className="text-amber-600">CivicFix</span> <span className="text-slate-400 font-normal">| Authority Portal</span></>;
    if (user.role === 'admin') return <><span className="text-purple-600">CivicFix</span> <span className="text-slate-400 font-normal">| Admin Portal</span></>;
    return <span className="text-primary-600">CivicFix</span>;
  };

  return (
    <nav className="bg-white shadow-sm p-4 border-b border-slate-200">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="text-xl font-bold flex items-center space-x-2">
          {getBranding()}
        </Link>
        <div className="space-x-4 flex items-center">
          
          {token ? (
            <>
              {user?.role === 'citizen' && (
                <>
                  <Link to="/citizen/dashboard" className="text-slate-600 hover:text-primary-600">Dashboard</Link>
                  <Link to="/citizen/report" className="text-slate-600 hover:text-primary-600">Report Issue</Link>
                  <Link to="/citizen/map" className="text-slate-600 hover:text-primary-600">Map</Link>
                </>
              )}
              {user?.role === 'authority' && (
                <Link to="/authority/dashboard" className="text-amber-600 font-medium hover:text-amber-700">Authority Panel</Link>
              )}
              {user?.role === 'admin' && (
                <Link to="/admin/dashboard" className="text-purple-600 font-medium hover:text-purple-700">Admin Panel</Link>
              )}
              
              <NotificationsDropdown />
              <button onClick={handleLogout} className="text-red-500 hover:text-red-700 ml-4">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-slate-600 hover:text-primary-600">Login</Link>
              <Link to="/register" className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
