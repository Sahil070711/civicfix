import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Link, useParams, useNavigate } from 'react-router-dom';

const COLORS = ['#0d9488', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const AdminDashboard = () => {
  const { tab } = useParams();
  const navigate = useNavigate();
  const activeTab = tab || 'dashboard';

  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionMsg, setActionMsg] = useState(null);

  const handleTabChange = (newTab) => {
    setActionMsg(null);
    navigate(`/admin/${newTab}`);
  };

  // Form states
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptDesc, setNewDeptDesc] = useState('');
  const [newAuthName, setNewAuthName] = useState('');
  const [newAuthEmail, setNewAuthEmail] = useState('');
  const [newAuthPassword, setNewAuthPassword] = useState('');
  const [newAuthDept, setNewAuthDept] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTabData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'dashboard') {
        const res = await api.get('/admin/analytics');
        setAnalytics(res.data.data);
      } else if (activeTab === 'users') {
        const [uRes, dRes] = await Promise.all([
          api.get('/admin/users'),
          api.get('/admin/departments'),
        ]);
        setUsers(uRes.data.data || []);
        setDepartments(dRes.data.data || []);
      } else if (activeTab === 'departments') {
        const res = await api.get('/admin/departments');
        setDepartments(res.data.data || []);
      } else if (activeTab === 'complaints') {
        const res = await api.get('/admin/complaints');
        setComplaints(res.data.data || []);
      }
    } catch (err) {
      setError(err.userMessage || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchTabData();
  }, [fetchTabData]);

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setActionMsg(null);
    try {
      await api.post('/admin/departments', { name: newDeptName.trim(), description: newDeptDesc.trim() });
      setNewDeptName('');
      setNewDeptDesc('');
      setActionMsg({ type: 'success', text: 'Department created successfully.' });
      await fetchTabData();
    } catch (err) {
      setActionMsg({ type: 'error', text: err.userMessage || 'Failed to create department.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSeedStandardDepts = async () => {
    setSubmitting(true);
    setActionMsg(null);
    try {
      const standards = [
        { name: 'Road Department', description: 'Handles potholes, road maintenance, and damaged sidewalks.' },
        { name: 'Water Department', description: 'Handles water leakage, pipeline repairs, and drainage overflow.' },
        { name: 'Electricity Department', description: 'Handles broken street lights, electrical poles, and power wiring.' },
        { name: 'Sanitation Department', description: 'Handles garbage pile clearance, waste dumping, and street sweeping.' },
        { name: 'Traffic & Transport Department', description: 'Handles malfunctioning traffic signals, road signs, and hazards.' },
        { name: 'Public Health & Drainage Department', description: 'Handles open sewage, clogged drains, and pest fumigation.' },
      ];
      for (const s of standards) {
        if (!departments.some((d) => d.name.toLowerCase() === s.name.toLowerCase())) {
          await api.post('/admin/departments', s);
        }
      }
      await fetchTabData();
      setActionMsg({ type: 'success', text: 'Standard municipal departments synced successfully.' });
    } catch (err) {
      setActionMsg({ type: 'error', text: err.userMessage || 'Failed to sync standard departments.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDepartment = async (id) => {
    if (!window.confirm('Delete this department?')) return;
    setActionMsg(null);
    try {
      await api.delete(`/admin/departments/${id}`);
      await fetchTabData();
    } catch (err) {
      setActionMsg({ type: 'error', text: err.userMessage || 'Failed to delete department.' });
    }
  };

  const handleCreateAuthority = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setActionMsg(null);
    try {
      await api.post('/admin/users', {
        name: newAuthName.trim(),
        email: newAuthEmail.trim(),
        password: newAuthPassword,
        role: 'authority',
        department: newAuthDept,
      });
      setNewAuthName('');
      setNewAuthEmail('');
      setNewAuthPassword('');
      setNewAuthDept('');
      setActionMsg({ type: 'success', text: 'Authority account created successfully.' });
      await fetchTabData();
    } catch (err) {
      setActionMsg({ type: 'error', text: err.userMessage || 'Failed to create authority account.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    setActionMsg(null);
    try {
      await api.delete(`/admin/users/${id}`);
      await fetchTabData();
    } catch (err) {
      setActionMsg({ type: 'error', text: err.userMessage || 'Failed to delete user.' });
    }
  };

  const handleUpdateUserDept = async (userId, deptId) => {
    setActionMsg(null);
    try {
      await api.put(`/admin/users/${userId}`, { department: deptId });
      await fetchTabData();
      setActionMsg({ type: 'success', text: 'Department assignment updated.' });
    } catch (err) {
      setActionMsg({ type: 'error', text: err.userMessage || 'Failed to update user department.' });
    }
  };

  const handleDeleteComplaint = async (id) => {
    if (!window.confirm('Delete complaint permanently?')) return;
    setActionMsg(null);
    try {
      await api.delete(`/admin/complaints/${id}`);
      await fetchTabData();
    } catch (err) {
      setActionMsg({ type: 'error', text: err.userMessage || 'Failed to delete complaint.' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto mt-4 sm:mt-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">Admin Portal</h1>
      </div>

      <div role="tablist" aria-label="Admin sections" className="flex border-b mb-8 space-x-6 overflow-x-auto">
        {[
          { key: 'dashboard', label: 'System Overview' },
          { key: 'users', label: 'Users & Authorities' },
          { key: 'departments', label: 'Departments' },
          { key: 'complaints', label: 'All Complaints' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            className={`pb-3 whitespace-nowrap text-sm ${
              activeTab === t.key
                ? 'border-b-2 border-purple-600 text-purple-700 font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            onClick={() => handleTabChange(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={fetchTabData}
            className="text-sm font-semibold text-red-700 bg-white border border-red-300 px-3 py-1.5 rounded-md hover:bg-red-100 self-start sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {actionMsg && (
        <div
          role={actionMsg.type === 'error' ? 'alert' : 'status'}
          className={`mb-6 p-3 rounded-lg border text-sm ${
            actionMsg.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-green-50 border-green-200 text-green-800'
          }`}
        >
          {actionMsg.text}
        </div>
      )}

      {loading && (
        <div role="status" aria-live="polite" className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mb-2"></div>
          <span className="text-sm text-slate-500">Loading data...</span>
        </div>
      )}

      {!loading && activeTab === 'dashboard' && analytics && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h2 className="text-slate-500 text-sm font-medium mb-1">Total Complaints</h2>
              <p className="text-4xl font-bold text-slate-800">{analytics.totalComplaints}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h2 className="text-slate-500 text-sm font-medium mb-1">Resolved Complaints</h2>
              <p className="text-4xl font-bold text-green-700">{analytics.resolvedComplaints}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h2 className="text-slate-500 text-sm font-medium mb-1">Avg Resolution Time</h2>
              <p className="text-4xl font-bold text-blue-700">
                {analytics.averageResolutionTimeHours} <span className="text-lg">hrs</span>
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold text-slate-800 mb-6">Complaints by Category</h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byCategory}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="_id" />
                    <YAxis allowDecimals={false} />
                    <Tooltip cursor={{ fill: '#f1f5f9' }} />
                    <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold text-slate-800 mb-6">Status Breakdown</h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.byStatus}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={110}
                      paddingAngle={2}
                      dataKey="count"
                      nameKey="_id"
                      label={({ _id, percent }) => `${_id} ${(percent * 100).toFixed(0)}%`}
                    >
                      {analytics.byStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}

      {!loading && activeTab === 'departments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <div>
                <h2 className="font-bold text-slate-800">Active Municipal Departments</h2>
                <p className="text-xs text-slate-500">Authorities are assigned to these departments to resolve complaints.</p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSeedStandardDepts}
                className="text-xs bg-purple-100 text-purple-800 hover:bg-purple-200 disabled:opacity-50 font-semibold px-3 py-1.5 rounded-lg transition-colors self-start sm:self-auto"
              >
                Sync Standard 6 Departments
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Department Name</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Scope / Description</th>
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {departments.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-sm text-slate-500">No departments found.</td>
                    </tr>
                  ) : (
                    departments.map((dept) => (
                      <tr key={dept._id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-800">{dept.name}</td>
                        <td className="px-6 py-4 text-xs text-slate-600 max-w-xs">{dept.description || 'General municipal oversight'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button type="button" onClick={() => handleDeleteDepartment(dept._id)} className="text-red-600 hover:text-red-900 font-medium">Delete</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 h-fit">
            <h2 className="font-bold text-lg mb-2 text-slate-800">Add Department</h2>
            <p className="text-xs text-slate-500 mb-4">Create a custom department or select a standard template below:</p>

            <div className="mb-4">
              <p className="block text-xs font-semibold text-slate-600 mb-1.5">Quick Suggestions:</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { name: 'Electricity Department', desc: 'Handles broken street lights, electrical poles, and power wiring.' },
                  { name: 'Sanitation Department', desc: 'Handles garbage pile clearance, waste dumping, and street sweeping.' },
                  { name: 'Traffic & Transport Department', desc: 'Handles malfunctioning traffic signals, road signs, and hazards.' },
                  { name: 'Public Health & Drainage Department', desc: 'Handles open sewage, clogged drains, and pest fumigation.' },
                ].map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => { setNewDeptName(s.name); setNewDeptDesc(s.desc); }}
                    className="text-[11px] bg-slate-100 hover:bg-purple-100 hover:text-purple-700 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200 transition-colors"
                  >
                    + {s.name.replace(' Department', '')}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateDepartment} className="space-y-4">
              <div>
                <label htmlFor="dept-name" className="block text-sm font-medium text-slate-700 mb-1">Department Name</label>
                <input
                  id="dept-name"
                  type="text"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={100}
                  className="w-full border p-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                  placeholder="e.g. Electricity Department"
                />
              </div>
              <div>
                <label htmlFor="dept-desc" className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  id="dept-desc"
                  value={newDeptDesc}
                  onChange={(e) => setNewDeptDesc(e.target.value)}
                  maxLength={500}
                  className="w-full border p-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                  rows="2"
                  placeholder="e.g. Handles street lights, wires, and power transformers..."
                />
              </div>
              <button type="submit" disabled={submitting} className="w-full bg-purple-600 text-white py-2.5 rounded-lg hover:bg-purple-700 disabled:opacity-50 font-bold transition-colors shadow-sm text-sm">
                {submitting ? 'Creating...' : 'Create Department'}
              </button>
            </form>
          </div>
        </div>
      )}

      {!loading && activeTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Name / Email</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Role</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Department (Auth Only)</th>
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-sm text-slate-500">No users found.</td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u._id}>
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-900">{u.name}</div>
                          <div className="text-sm text-slate-500">{u.email}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            u.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                            u.role === 'authority' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'
                          }`}>{u.role}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {u.role === 'authority' ? (
                            <select
                              aria-label={`Assign department for ${u.name}`}
                              value={u.department?._id || ''}
                              onChange={(e) => handleUpdateUserDept(u._id, e.target.value)}
                              className="border rounded p-1.5 text-sm"
                            >
                              <option value="">Select Dept</option>
                              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                            </select>
                          ) : <span className="text-slate-400">-</span>}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          {u.role !== 'admin' && (
                            <button type="button" onClick={() => handleDeleteUser(u._id)} className="text-red-600 hover:text-red-900">
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 h-fit">
            <h2 className="font-bold text-lg mb-4">Create Authority Account</h2>
            <form onSubmit={handleCreateAuthority} className="space-y-4">
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input id="auth-name" type="text" value={newAuthName} onChange={(e) => setNewAuthName(e.target.value)} placeholder="Officer name" required minLength={2} maxLength={80} className="w-full border p-2 rounded text-sm" />
              </div>
              <div>
                <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                <input id="auth-email" type="email" value={newAuthEmail} onChange={(e) => setNewAuthEmail(e.target.value)} placeholder="officer@example.com" required className="w-full border p-2 rounded text-sm" />
              </div>
              <div>
                <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <input id="auth-password" type="password" value={newAuthPassword} onChange={(e) => setNewAuthPassword(e.target.value)} placeholder="At least 8 characters" required minLength={8} maxLength={128} className="w-full border p-2 rounded text-sm" />
              </div>
              <div>
                <label htmlFor="auth-dept" className="block text-sm font-medium text-slate-700 mb-1">Department</label>
                <select id="auth-dept" value={newAuthDept} onChange={(e) => setNewAuthDept(e.target.value)} required className="w-full border p-2 rounded text-sm">
                  <option value="">Select Department</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
              <button type="submit" disabled={submitting} className="w-full bg-purple-600 text-white py-2 rounded hover:bg-purple-700 disabled:opacity-50 font-medium text-sm">
                {submitting ? 'Creating...' : 'Create Authority'}
              </button>
            </form>
          </div>
        </div>
      )}

      {!loading && activeTab === 'complaints' && (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Title</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Category</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Creator</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {complaints.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500">No complaints found.</td>
                  </tr>
                ) : (
                  complaints.map((c) => (
                    <tr key={c._id}>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{c.title}</div>
                        <div className="text-xs text-slate-500">{new Date(c.createdAt).toLocaleDateString()}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{c.category}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          c.status === 'Resolved' ? 'bg-green-100 text-green-800' :
                          c.status === 'In Progress' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'
                        }`}>{c.status}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{c.createdBy?.name || 'Unknown'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                        <Link to={`/admin/complaints/${c._id}`} className="text-purple-700 hover:text-purple-900 hover:underline">View</Link>
                        <button type="button" onClick={() => handleDeleteComplaint(c._id)} className="text-red-600 hover:text-red-900">Delete</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
