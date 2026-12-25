import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';

const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      };

      const res = await api.post('/auth/register', payload);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      navigate('/citizen/dashboard');
    } catch (err) {
      setError(err.userMessage || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-6 sm:mt-8 p-6 sm:p-8 bg-white rounded-2xl shadow-sm border border-slate-200">
      <div className="text-center mb-6">
        <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border mb-2 bg-blue-50 text-blue-700 border-blue-200">
          Citizen Registration
        </span>
        <h1 className="text-2xl font-bold text-slate-800">Create Account</h1>
        <p className="text-xs text-slate-500 mt-1">
          Join to report issues and track resolutions in your area.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleRegister} className="space-y-4">
        <div>
          <label htmlFor="register-name" className="block text-slate-700 text-sm font-medium mb-1">Full Name</label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            minLength={2}
            maxLength={80}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm bg-slate-50"
            required
            placeholder="Your full name"
          />
        </div>

        <div>
          <label htmlFor="register-email" className="block text-slate-700 text-sm font-medium mb-1">Email Address</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm bg-slate-50"
            required
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="register-password" className="block text-slate-700 text-sm font-medium mb-1">Password</label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm bg-slate-50"
            required
            placeholder="At least 8 characters"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg font-semibold text-sm transition-colors shadow-sm disabled:opacity-50 bg-blue-600 hover:bg-blue-700 text-white"
        >
          {loading ? 'Creating Account...' : 'Register as Citizen'}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-slate-100 text-center space-y-2">
        <p className="text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login/citizen" className="font-semibold text-primary-600 hover:underline">
            Login here
          </Link>
        </p>
        <p className="text-xs text-slate-500">
          Authority and Administrator accounts are provisioned by the System Admin.
        </p>
      </div>
    </div>
  );
};

export default Register;
