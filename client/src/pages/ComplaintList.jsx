import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import ComplaintCard from '../components/ComplaintCard';

const ComplaintList = () => {
  const { tab } = useParams();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const activeTab = tab || 'dashboard';
  const [loading, setLoading] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const handleTabChange = (newTab) => {
      navigate(`/citizen/${newTab}`);
  };

  useEffect(() => {
    const fetchComplaints = async () => {
      if (activeTab === 'profile') return;
      
      setLoading(true);
      try {
        let endpoint = '/complaints';
        if (activeTab === 'mine' && user) {
          endpoint = `/complaints?createdBy=${user.id}`;
        }
        
        if (activeTab === 'nearby') {
           if (!navigator.geolocation) {
               alert('Geolocation is not supported by your browser');
               setLoading(false);
               return;
           }
           navigator.geolocation.getCurrentPosition(async (pos) => {
              try {
                  const res = await api.get(`/complaints/nearby?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&radius=10`);
                  setComplaints(res.data.data);
              } catch (err) {
                  console.error(err);
              }
              setLoading(false);
           }, () => {
              alert('Location access denied or failed. Showing recent instead.');
              handleTabChange('dashboard');
              setLoading(false);
           });
           return; 
        }

        const res = await api.get(endpoint);
        setComplaints(res.data.data);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    
    fetchComplaints();
  }, [activeTab, user?.id]);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-slate-800">Dashboard</h2>
          {activeTab === 'dashboard' && user && user.role === 'citizen' && (
              <Link to="/citizen/report" className="bg-primary-600 text-white px-5 py-2.5 rounded-lg shadow-sm hover:bg-primary-700 font-medium">Report Issue</Link>
          )}
      </div>

      <div className="flex border-b mb-8 space-x-8 overflow-x-auto">
         <button className={`pb-3 whitespace-nowrap ${activeTab === 'dashboard' ? 'border-b-2 border-primary-600 text-primary-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('dashboard')}>Overview</button>
         {user && user.role === 'citizen' && (
           <>
             <button className={`pb-3 whitespace-nowrap ${activeTab === 'mine' ? 'border-b-2 border-primary-600 text-primary-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('mine')}>My Complaints</button>
             <button className={`pb-3 whitespace-nowrap ${activeTab === 'nearby' ? 'border-b-2 border-primary-600 text-primary-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('nearby')}>Nearby Complaints</button>
             <button className={`pb-3 whitespace-nowrap ${activeTab === 'profile' ? 'border-b-2 border-primary-600 text-primary-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`} onClick={() => handleTabChange('profile')}>Profile</button>
           </>
         )}
      </div>

      {activeTab === 'profile' && user ? (
          <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 max-w-2xl">
             <div className="flex items-center space-x-4 mb-6">
                <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-2xl font-bold uppercase">
                    {user.name.charAt(0)}
                </div>
                <div>
                    <h3 className="text-2xl font-bold">{user.name}</h3>
                    <p className="text-slate-500 capitalize">{user.role} Portal</p>
                </div>
             </div>
             <div className="space-y-4 border-t pt-6">
                 <div>
                     <p className="text-sm text-slate-500">Email Address</p>
                     <p className="font-medium">{user.email}</p>
                 </div>
                 <div>
                     <p className="text-sm text-slate-500">Account ID</p>
                     <p className="font-mono text-sm">{user.id}</p>
                 </div>
             </div>
          </div>
      ) : (
          <>
              {activeTab === 'dashboard' && !loading && complaints.length > 0 && (
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 text-center">
                    <p className="text-slate-500 text-sm font-semibold uppercase tracking-wider mb-2">Total Public Complaints</p>
                    <p className="text-4xl font-bold text-slate-800">{complaints.length}</p>
                  </div>
                  <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 text-center">
                    <p className="text-green-500 text-sm font-semibold uppercase tracking-wider mb-2">Community Resolutions</p>
                    <p className="text-4xl font-bold text-green-600">{complaints.filter(c => c.status === 'Resolved').length}</p>
                  </div>
                </div>
              )}

              {loading ? (
                  <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>
              ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {complaints.length === 0 ? (
                        <p className="text-slate-500 col-span-full py-8 text-center bg-white rounded-lg border border-dashed border-slate-300">No complaints found in this category.</p>
                    ) : (
                        complaints.map(complaint => (
                          <ComplaintCard key={complaint._id} complaint={complaint} userRole="citizen" basePath="/citizen/complaints" />
                        ))
                    )}
                  </div>
              )}
          </>
      )}
    </div>
  );
};

export default ComplaintList;
