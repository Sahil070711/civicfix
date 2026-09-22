import { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import ComplaintCard from '../components/ComplaintCard';

const AuthorityDashboard = () => {
  const { tab } = useParams();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const activeTab = tab || 'dashboard'; // overview, reported, assigned, in_progress, resolved, profile
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const handleTabChange = (newTab) => {
      navigate(`/authority/${newTab}`);
  };

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await api.get('/authority/complaints');
      setComplaints(res.data.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleAssign = async (id) => {
    try {
      await api.put(`/authority/complaints/${id}/assign`);
      fetchComplaints();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign');
    }
  };

  const handleUpdateStatus = async (id, status, file = null) => {
    try {
      const formData = new FormData();
      formData.append('status', status);
      const fileToUpload = file || selectedFile;
      if (status === 'Resolved' && fileToUpload) {
        formData.append('resolutionImage', fileToUpload);
      }

      await api.put(`/authority/complaints/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSelectedFile(null); // Reset
      fetchComplaints();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  // Filter complaints based on status
  const reported = useMemo(() => complaints.filter(c => c.status === 'Reported'), [complaints]);
  const assigned = useMemo(() => complaints.filter(c => c.status === 'Assigned'), [complaints]);
  const inProgress = useMemo(() => complaints.filter(c => c.status === 'In Progress'), [complaints]);
  const resolved = useMemo(() => complaints.filter(c => c.status === 'Resolved'), [complaints]);

  // Determine which list to show
  let displayedComplaints = complaints;
  if (activeTab === 'reported') displayedComplaints = reported;
  if (activeTab === 'assigned') displayedComplaints = assigned;
  if (activeTab === 'in_progress') displayedComplaints = inProgress;
  if (activeTab === 'resolved') displayedComplaints = resolved;

  const renderComplaintCard = (complaint) => (
    <ComplaintCard 
      key={complaint._id} 
      complaint={complaint} 
      userRole="authority" 
      basePath="/authority/complaints" 
      onAssign={handleAssign} 
      onUpdateStatus={handleUpdateStatus} 
    />
  );

  return (
    <div className="max-w-6xl mx-auto mt-6">
      <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-slate-800">
            Authority Panel <span className="text-xl text-slate-400 font-normal ml-2">| Dept: {user?.department || 'System'}</span>
          </h2>
      </div>

      <div className="flex border-b mb-8 space-x-6 overflow-x-auto">
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'dashboard' ? 'border-b-2 border-amber-600 text-amber-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('dashboard')}>Overview</button>
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'reported' ? 'border-b-2 border-amber-600 text-amber-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('reported')}>Reported ({reported.length})</button>
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'assigned' ? 'border-b-2 border-amber-600 text-amber-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('assigned')}>Assigned ({assigned.length})</button>
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'in_progress' ? 'border-b-2 border-amber-600 text-amber-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('in_progress')}>In Progress ({inProgress.length})</button>
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'resolved' ? 'border-b-2 border-amber-600 text-amber-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('resolved')}>Resolved ({resolved.length})</button>
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'profile' ? 'border-b-2 border-amber-600 text-amber-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('profile')}>Profile</button>
      </div>

      {loading ? (
          <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div></div>
      ) : activeTab === 'profile' && user ? (
          <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 max-w-2xl">
             <div className="flex items-center space-x-4 mb-6">
                <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center text-2xl font-bold uppercase">
                    {user.name.charAt(0)}
                </div>
                <div>
                    <h3 className="text-2xl font-bold">{user.name}</h3>
                    <p className="text-slate-500 capitalize">{user.role} Account</p>
                </div>
             </div>
             <div className="space-y-4 border-t pt-6">
                 <div>
                     <p className="text-sm text-slate-500">Email Address</p>
                     <p className="font-medium">{user.email}</p>
                 </div>
                 <div>
                     <p className="text-sm text-slate-500">Department ID</p>
                     <p className="font-mono text-sm">{user.department}</p>
                 </div>
             </div>
          </div>
      ) : activeTab === 'dashboard' ? (
          <div className="space-y-8">
              {/* Department Analytics */}
              <div>
                  <h3 className="text-xl font-bold mb-4">Department Analytics</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 text-center">
                          <p className="text-slate-500 text-sm font-semibold uppercase tracking-wider mb-2">Total</p>
                          <p className="text-4xl font-bold text-slate-800">{complaints.length}</p>
                      </div>
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 text-center">
                          <p className="text-blue-500 text-sm font-semibold uppercase tracking-wider mb-2">New</p>
                          <p className="text-4xl font-bold text-blue-600">{reported.length}</p>
                      </div>
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 text-center">
                          <p className="text-amber-500 text-sm font-semibold uppercase tracking-wider mb-2">Active</p>
                          <p className="text-4xl font-bold text-amber-600">{assigned.length + inProgress.length}</p>
                      </div>
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 text-center">
                          <p className="text-green-500 text-sm font-semibold uppercase tracking-wider mb-2">Resolved</p>
                          <p className="text-4xl font-bold text-green-600">{resolved.length}</p>
                      </div>
                  </div>
              </div>

              {/* All Complaints Grid */}
              <div>
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xl font-bold">All Department Complaints</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {displayedComplaints.length === 0 ? <p className="text-slate-500">No complaints found.</p> : displayedComplaints.map(renderComplaintCard)}
                  </div>
              </div>
          </div>
      ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
             {displayedComplaints.length === 0 ? (
                 <p className="text-slate-500 col-span-full py-8 text-center bg-white rounded-lg border border-dashed border-slate-300">No complaints currently in this state.</p>
             ) : (
                 displayedComplaints.map(renderComplaintCard)
             )}
          </div>
      )}
    </div>
  );
};

export default AuthorityDashboard;

