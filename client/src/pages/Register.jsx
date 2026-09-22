import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api/axios';

const Register = () => {
  const navigate = useNavigate();
  const { type } = useParams();

  const activeRole = type && ['citizen', 'authority', 'admin'].includes(type) ? type : 'citizen';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    department: '',
  });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingDepts, setFetchingDepts] = useState(false);

  const roleMeta = {
    citizen: {
      title: 'Citizen',
      theme: 'bg-blue-600 hover:bg-blue-700 text-white',
      badge: 'bg-blue-50 text-blue-700 border-blue-200',
      activeTab: 'border-blue-600 text-blue-600 font-bold',
      desc: 'Join to report issues and track resolutions in your area'
    },
    authority: {
      title: 'Department Authority',
      theme: 'bg-amber-600 hover:bg-amber-700 text-white',
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      activeTab: 'border-amber-600 text-amber-600 font-bold',
      desc: 'Register as an authorized official for your municipal department'
    },
    admin: {
      title: 'System Admin',
      theme: 'bg-purple-600 hover:bg-purple-700 text-white',
      badge: 'bg-purple-50 text-purple-700 border-purple-200',
      activeTab: 'border-purple-600 text-purple-600 font-bold',
      desc: 'Create an administrative management account'
    },
  };

  // Fetch departments when registering as authority
  useEffect(() => {
    const fetchDepts = async () => {
      setFetchingDepts(true);
      try {
        const res = await api.get('/auth/departments');
        setDepartments(res.data.data || []);
      } catch (err) {
        console.error('Failed to load departments', err);
      } finally {
        setFetchingDepts(false);
      }
    };

    fetchDepts();
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (activeRole === 'authority' && !formData.department) {
      alert('Please select your assigned department');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: activeRole,
        department: activeRole === 'authority' ? formData.department : undefined,
      };

      const res = await api.post('/auth/register', payload);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      if (activeRole === 'citizen') {
        navigate('/citizen/dashboard');
      } else if (activeRole === 'authority') {
        navigate('/authority/dashboard');
      } else if (activeRole === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Registration failed');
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
            onClick={() => navigate(`/register/${roleKey}`)}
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
          {roleMeta[activeRole].title} Registration
        </span>
        <h2 className="text-2xl font-bold text-slate-800">Create Account</h2>
        <p className="text-xs text-slate-500 mt-1">{roleMeta[activeRole].desc}</p>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        <div>
          <label className="block text-slate-700 text-sm font-medium mb-1">Full Name</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full p-2.5 border rounded-lg outline-primary-500 text-sm bg-slate-50"
            required
            placeholder="John Doe"
          />
        </div>

        <div>
          <label className="block text-slate-700 text-sm font-medium mb-1">Email Address</label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full p-2.5 border rounded-lg outline-primary-500 text-sm bg-slate-50"
            required
            placeholder="official@civicfix.com"
          />
        </div>

        <div>
          <label className="block text-slate-700 text-sm font-medium mb-1">Password</label>
          <input
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full p-2.5 border rounded-lg outline-primary-500 text-sm bg-slate-50"
            required
            placeholder="••••••••"
          />
        </div>

        {/* Department dropdown for Authority */}
        {activeRole === 'authority' && (
          <div>
            <label className="block text-slate-700 text-sm font-medium mb-1">
              Municipal Department <span className="text-red-500">*</span>
            </label>
            {fetchingDepts ? (
              <p className="text-xs text-slate-400">Loading departments...</p>
            ) : (
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full p-2.5 border rounded-lg outline-primary-500 text-sm bg-slate-50 text-slate-800"
                required
              >
                <option value="">-- Select Your Department --</option>
                {departments.map((dept) => (
                  <option key={dept._id} value={dept._id}>
                    {dept.name} {dept.description ? `(${dept.description})` : ''}
                  </option>
                ))}
              </select>
            )}
            <p className="text-xs text-slate-500 mt-1">
              Complaints under this department will be routed to your dashboard.
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-colors shadow-sm disabled:opacity-50 ${roleMeta[activeRole].theme}`}
        >
          {loading ? 'Creating Account...' : `Register as ${roleMeta[activeRole].title}`}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-slate-100 text-center">
        <p className="text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to={`/login/${activeRole}`}
            className="font-semibold text-primary-600 hover:underline"
          >
            Login as {activeRole}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
