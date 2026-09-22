import { useState, useEffect } from 'react';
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

  const handleTabChange = (newTab) => {
      navigate(`/admin/${newTab}`);
  };

  // Form states
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptDesc, setNewDeptDesc] = useState('');
  const [newAuthName, setNewAuthName] = useState('');
  const [newAuthEmail, setNewAuthEmail] = useState('');
  const [newAuthPassword, setNewAuthPassword] = useState('');
  const [newAuthDept, setNewAuthDept] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/analytics');
      setAnalytics(res.data.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/departments');
      setDepartments(res.data.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/complaints');
      setComplaints(res.data.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'dashboard') fetchAnalytics();
    else if (activeTab === 'users') { fetchUsers(); fetchDepartments(); }
    else if (activeTab === 'departments') fetchDepartments();
    else if (activeTab === 'complaints') fetchComplaints();
  }, [activeTab]);

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/departments', { name: newDeptName, description: newDeptDesc });
      setNewDeptName('');
      setNewDeptDesc('');
      fetchDepartments();
    } catch (err) { alert('Failed to create department'); }
  };

  const handleSeedStandardDepts = async () => {
    try {
      const standards = [
        { name: 'Road Department', description: 'Handles potholes, road maintenance, and damaged sidewalks.' },
        { name: 'Water Department', description: 'Handles water leakage, pipeline repairs, and drainage overflow.' },
        { name: 'Electricity Department', description: 'Handles broken street lights, electrical poles, and power wiring.' },
        { name: 'Sanitation Department', description: 'Handles garbage pile clearance, waste dumping, and street sweeping.' },
        { name: 'Traffic & Transport Department', description: 'Handles malfunctioning traffic signals, road signs, and hazards.' },
        { name: 'Public Health & Drainage Department', description: 'Handles open sewage, clogged drains, and pest fumigation.' }
      ];
      for (const s of standards) {
        if (!departments.some(d => d.name.toLowerCase() === s.name.toLowerCase())) {
          await api.post('/admin/departments', s);
        }
      }
      fetchDepartments();
      alert('Standard municipal departments synced successfully!');
    } catch (err) {
      alert('Failed to sync standard departments');
    }
  };

  const handleDeleteDepartment = async (id) => {
    if (!window.confirm('Delete department?')) return;
    try {
      await api.delete(`/admin/departments/${id}`);
      fetchDepartments();
    } catch (err) { alert('Failed to delete'); }
  };

  const handleCreateAuthority = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', {
        name: newAuthName, email: newAuthEmail, password: newAuthPassword, role: 'authority', department: newAuthDept
      });
      setNewAuthName(''); setNewAuthEmail(''); setNewAuthPassword(''); setNewAuthDept('');
      fetchUsers();
    } catch (err) { alert(err.response?.data?.message || 'Failed to create authority'); }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete user?')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      fetchUsers();
    } catch (err) { alert('Failed to delete user'); }
  };

  const handleUpdateUserDept = async (userId, deptId) => {
    try {
      await api.put(`/admin/users/${userId}`, { department: deptId });
      fetchUsers();
    } catch (err) { alert('Failed to update user'); }
  };

  const handleDeleteComplaint = async (id) => {
    if (!window.confirm('Delete complaint permanently?')) return;
    try {
      await api.delete(`/admin/complaints/${id}`);
      fetchComplaints();
    } catch (err) { alert('Failed to delete complaint'); }
  };

  return (
    <div className="max-w-7xl mx-auto mt-6">
      <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-slate-800">Admin Portal</h2>
      </div>

      <div className="flex border-b mb-8 space-x-6 overflow-x-auto">
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'dashboard' ? 'border-b-2 border-purple-600 text-purple-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('dashboard')}>System Overview</button>
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'users' ? 'border-b-2 border-purple-600 text-purple-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('users')}>Users & Authorities</button>
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'departments' ? 'border-b-2 border-purple-600 text-purple-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('departments')}>Departments</button>
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'complaints' ? 'border-b-2 border-purple-600 text-purple-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('complaints')}>All Complaints</button>
      </div>

      {loading && <div className="text-center py-10">Loading...</div>}

      {!loading && activeTab === 'dashboard' && analytics && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h3 className="text-slate-500 font-medium mb-1">Total Complaints</h3>
              <p className="text-4xl font-bold text-slate-800">{analytics.totalComplaints}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h3 className="text-slate-500 font-medium mb-1">Resolved Complaints</h3>
              <p className="text-4xl font-bold text-green-600">{analytics.resolvedComplaints}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h3 className="text-slate-500 font-medium mb-1">Avg Resolution Time</h3>
              <p className="text-4xl font-bold text-blue-600">{analytics.averageResolutionTimeHours} <span className="text-lg">hrs</span></p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h3 className="text-xl font-bold text-slate-800 mb-6">Complaints by Category</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byCategory}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="_id" />
                    <YAxis allowDecimals={false} />
                    <Tooltip cursor={{fill: '#f1f5f9'}} />
                    <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
              <h3 className="text-xl font-bold text-slate-800 mb-6">Status Breakdown</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.byStatus} cx="50%" cy="50%" innerRadius={80} outerRadius={120} paddingAngle={2} dataKey="count" nameKey="_id" label={({ _id, percent }) => `${_id} ${(percent * 100).toFixed(0)}%`}>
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
            <div className="p-4 bg-slate-50 border-b flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800">Active Municipal Departments</h3>
                <p className="text-xs text-slate-500">Authorities are assigned to these departments to resolve complaints.</p>
              </div>
              <button
                type="button"
                onClick={handleSeedStandardDepts}
                className="text-xs bg-purple-100 text-purple-700 hover:bg-purple-200 font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
              >
                <span>⚡</span>
                <span>Sync Standard 6 Departments</span>
              </button>
            </div>
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Department Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Scope / Description</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {departments.map(dept => (
                  <tr key={dept._id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-800">{dept.name}</td>
                    <td className="px-6 py-4 text-xs text-slate-600 max-w-xs">{dept.description || 'General municipal oversight'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button onClick={() => handleDeleteDepartment(dept._id)} className="text-red-600 hover:text-red-900 font-medium">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 h-fit">
            <h3 className="font-bold text-lg mb-2 text-slate-800">Add Department</h3>
            <p className="text-xs text-slate-500 mb-4">Create a custom department or select a standard template below:</p>

            {/* Quick Suggestions Chips */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Quick Suggestions:</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { name: 'Electricity Department', desc: 'Handles broken street lights, electrical poles, and power wiring.' },
                  { name: 'Sanitation Department', desc: 'Handles garbage pile clearance, waste dumping, and street sweeping.' },
                  { name: 'Traffic & Transport Department', desc: 'Handles malfunctioning traffic signals, road signs, and hazards.' },
                  { name: 'Public Health & Drainage Department', desc: 'Handles open sewage, clogged drains, and pest fumigation.' }
                ].map(s => (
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
                <label className="block text-sm font-medium text-slate-700 mb-1">Department Name</label>
                <input
                  type="text"
                  value={newDeptName}
                  onChange={e => setNewDeptName(e.target.value)}
                  required
                  className="w-full border p-2 rounded-lg outline-purple-500 text-sm"
                  placeholder="e.g. Electricity Department"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  value={newDeptDesc}
                  onChange={e => setNewDeptDesc(e.target.value)}
                  className="w-full border p-2 rounded-lg outline-purple-500 text-sm"
                  rows="2"
                  placeholder="e.g. Handles street lights, wires, and power transformers..."
                />
              </div>
              <button type="submit" className="w-full bg-purple-600 text-white py-2.5 rounded-lg hover:bg-purple-700 font-bold transition-colors shadow-sm">
                Create Department
              </button>
            </form>
          </div>
        </div>
      )}

      {!loading && activeTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Name/Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Department (Auth Only)</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {users.map(u => (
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
                          value={u.department?._id || ''} 
                          onChange={(e) => handleUpdateUserDept(u._id, e.target.value)}
                          className="border rounded p-1"
                        >
                          <option value="">Select Dept</option>
                          {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                        </select>
                      ) : <span className="text-slate-400">-</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {u.role !== 'admin' && <button onClick={() => handleDeleteUser(u._id)} className="text-red-600 hover:text-red-900">Delete</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 h-fit">
            <h3 className="font-bold text-lg mb-4">Create Authority Account</h3>
            <form onSubmit={handleCreateAuthority} className="space-y-4">
              <input type="text" value={newAuthName} onChange={e=>setNewAuthName(e.target.value)} placeholder="Full Name" required className="w-full border p-2 rounded" />
              <input type="email" value={newAuthEmail} onChange={e=>setNewAuthEmail(e.target.value)} placeholder="Email" required className="w-full border p-2 rounded" />
              <input type="password" value={newAuthPassword} onChange={e=>setNewAuthPassword(e.target.value)} placeholder="Password" required className="w-full border p-2 rounded" />
              <select value={newAuthDept} onChange={e=>setNewAuthDept(e.target.value)} required className="w-full border p-2 rounded">
                <option value="">Select Department</option>
                {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
              <button type="submit" className="w-full bg-purple-600 text-white py-2 rounded hover:bg-purple-700">Create Authority</button>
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Creator</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {complaints.map(c => (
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
                      <Link to={`/complaints/${c._id}`} className="text-purple-600 hover:text-purple-900">View</Link>
                      <button onClick={() => handleDeleteComplaint(c._id)} className="text-red-600 hover:text-red-900">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
