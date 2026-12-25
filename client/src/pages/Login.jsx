import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api/axios';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { type } = useParams();

  const activeRole = type && ['citizen', 'authority', 'admin'].includes(type) ? type : 'citizen';

  const roleMeta = {
    citizen: {
      title: 'Citizen',
      theme: 'bg-blue-600 hover:bg-blue-700 text-white',
      badge: 'bg-blue-50 text-blue-700 border-blue-200',
      activeTab: 'border-blue-600 text-blue-600 font-bold',
    },
    authority: {
      title: 'Department Authority',
      theme: 'bg-amber-600 hover:bg-amber-700 text-white',
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      activeTab: 'border-amber-600 text-amber-600 font-bold',
    },
    admin: {
      title: 'System Admin',
      theme: 'bg-purple-600 hover:bg-purple-700 text-white',
      badge: 'bg-purple-50 text-purple-700 border-purple-200',
      activeTab: 'border-purple-600 text-purple-600 font-bold',
    },
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email: email.trim(), password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      const role = res.data.user.role;
      if (role === 'citizen') navigate('/citizen/dashboard');
      else if (role === 'authority') navigate('/authority/dashboard');
      else if (role === 'admin') navigate('/admin/dashboard');
      else navigate('/');
    } catch (err) {
      setError(err.userMessage || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-6 sm:mt-8 p-6 sm:p-8 bg-white rounded-2xl shadow-sm border border-slate-200">
      <div role="tablist" aria-label="Login portal type" className="flex border-b border-slate-200 mb-6">
        {['citizen', 'authority', 'admin'].map((roleKey) => (
          <button
            key={roleKey}
            type="button"
            role="tab"
            aria-selected={activeRole === roleKey}
            onClick={() => { setError(null); navigate(`/login/${roleKey}`); }}
            className={`flex-1 pb-3 text-center text-sm capitalize transition-all border-b-2 ${
              activeRole === roleKey
                ? roleMeta[roleKey].activeTab
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {roleKey}
          </button>
        ))}
      </div>

      <div className="text-center mb-6">
        <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border mb-2 ${roleMeta[activeRole].badge}`}>
          {roleMeta[activeRole].title}
        </span>
        <h1 className="text-2xl font-bold text-slate-800">Welcome Back</h1>
        <p className="text-xs text-slate-500 mt-1">Sign in to your {activeRole} account</p>
      </div>

      {error && (
        <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-slate-700 text-sm font-medium mb-1">Email Address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm bg-slate-50"
            required
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-slate-700 text-sm font-medium mb-1">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm bg-slate-50"
            required
            placeholder="Enter your password"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-colors shadow-sm disabled:opacity-50 ${roleMeta[activeRole].theme}`}
        >
          {loading ? 'Signing in...' : `Login as ${roleMeta[activeRole].title}`}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-slate-100 text-center">
        {activeRole === 'citizen' ? (
          <p className="text-sm text-slate-600">
            Don't have an account?{' '}
            <Link to="/register/citizen" className="font-semibold text-primary-600 hover:underline">
              Register as Citizen
            </Link>
          </p>
        ) : (
          <p className="text-xs text-slate-500">
            {roleMeta[activeRole].title} accounts are provisioned by the System Administrator.
          </p>
        )}
      </div>
    </div>
  );
};

export default Login;
