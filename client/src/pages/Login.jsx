import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api/axios';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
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
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      const role = res.data.user.role;
      if (role === 'citizen') {
        navigate('/citizen/dashboard');
      } else if (role === 'authority') {
        navigate('/authority/dashboard');
      } else if (role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-8 p-8 bg-white rounded-2xl shadow-sm border border-slate-200">
      {/* Role Navigation Tabs */}
      <div className="flex border-b border-slate-200 mb-6">
        {['citizen', 'authority', 'admin'].map((roleKey) => (
          <button
            key={roleKey}
            type="button"
            onClick={() => navigate(`/login/${roleKey}`)}
            className={`flex-1 pb-3 text-center text-sm capitalize transition-all border-b-2 ${
              activeRole === roleKey
                ? roleMeta[roleKey].activeTab
                : 'border-transparent text-slate-400 hover:text-slate-600'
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
        <h2 className="text-2xl font-bold text-slate-800">Welcome Back</h2>
        <p className="text-xs text-slate-500 mt-1">Sign in to your {activeRole} account</p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-slate-700 text-sm font-medium mb-1">Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-2.5 border rounded-lg outline-primary-500 text-sm bg-slate-50"
            required
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-slate-700 text-sm font-medium mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-2.5 border rounded-lg outline-primary-500 text-sm bg-slate-50"
            required
            placeholder="••••••••"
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
        <p className="text-sm text-slate-600">
          Don't have an account?{' '}
          <Link
            to={`/register/${activeRole}`}
            className="font-semibold text-primary-600 hover:underline"
          >
            Register as {activeRole}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
