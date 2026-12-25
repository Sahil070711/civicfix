import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import ComplaintCard from '../components/ComplaintCard';

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const ComplaintList = () => {
  const { tab } = useParams();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const activeTab = tab || 'dashboard';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const user = getStoredUser();

  const handleTabChange = (newTab) => {
    navigate(`/citizen/${newTab}`);
  };

  const fetchComplaints = useCallback(async () => {
    if (activeTab === 'profile') return;

    setLoading(true);
    setError(null);
    try {
      let endpoint = '/complaints';
      if (activeTab === 'mine' && user?.id) {
        endpoint = `/complaints?createdBy=${user.id}`;
      }

      if (activeTab === 'nearby') {
        if (!navigator.geolocation) {
          setError('Geolocation is not supported by your browser.');
          setLoading(false);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              const res = await api.get(
                `/complaints/nearby?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&radius=10`
              );
              setComplaints(res.data.data || []);
            } catch (err) {
              setError(err.userMessage || 'Failed to load nearby complaints.');
            } finally {
              setLoading(false);
            }
          },
          () => {
            setError('Location access denied or unavailable. Please enable location or view all complaints.');
            setLoading(false);
          },
          { timeout: 10000 }
        );
        return;
      }

      const res = await api.get(endpoint);
      setComplaints(res.data.data || []);
    } catch (err) {
      setError(err.userMessage || 'Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, user?.id]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">Citizen Dashboard</h1>
        {activeTab === 'dashboard' && user?.role === 'citizen' && (
          <Link
            to="/citizen/report"
            className="bg-primary-600 text-white px-5 py-2.5 rounded-lg shadow-sm hover:bg-primary-700 font-medium text-sm text-center"
          >
            Report Issue
          </Link>
        )}
      </div>

      <div role="tablist" aria-label="Complaint views" className="flex border-b mb-8 space-x-6 sm:space-x-8 overflow-x-auto">
        {[
          { key: 'dashboard', label: 'Overview', public: true },
          { key: 'mine', label: 'My Complaints', public: false },
          { key: 'nearby', label: 'Nearby Complaints', public: false },
          { key: 'profile', label: 'Profile', public: false },
        ]
          .filter((t) => t.public || user?.role === 'citizen')
          .map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              className={`pb-3 whitespace-nowrap text-sm ${
                activeTab === t.key
                  ? 'border-b-2 border-primary-600 text-primary-700 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              onClick={() => handleTabChange(t.key)}
            >
              {t.label}
            </button>
          ))}
      </div>

      {activeTab === 'profile' && user ? (
        <div className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-slate-200 max-w-2xl">
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-16 h-16 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-2xl font-bold uppercase shrink-0">
              {user.name?.charAt(0) || '?'}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{user.name}</h2>
              <p className="text-slate-500 capitalize">{user.role} Portal</p>
            </div>
          </div>
          <div className="space-y-4 border-t pt-6">
            <div>
              <p className="text-sm text-slate-500">Email Address</p>
              <p className="font-medium break-all">{user.email}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Account ID</p>
              <p className="font-mono text-sm break-all">{user.id}</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {error && (
            <div role="alert" className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={fetchComplaints}
                className="text-sm font-semibold text-red-700 bg-white border border-red-300 px-3 py-1.5 rounded-md hover:bg-red-100 self-start sm:self-auto"
              >
                Retry
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && !loading && !error && complaints.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 text-center">
                <p className="text-slate-500 text-xs sm:text-sm font-semibold uppercase tracking-wider mb-2">Total Public Complaints</p>
                <p className="text-3xl sm:text-4xl font-bold text-slate-800">{complaints.length}</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 text-center">
                <p className="text-green-600 text-xs sm:text-sm font-semibold uppercase tracking-wider mb-2">Community Resolutions</p>
                <p className="text-3xl sm:text-4xl font-bold text-green-700">{complaints.filter((c) => c.status === 'Resolved').length}</p>
              </div>
            </div>
          )}

          {loading ? (
            <div role="status" aria-live="polite" className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mb-2"></div>
              <span className="text-sm text-slate-500">Loading complaints...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {complaints.length === 0 ? (
                <p className="text-slate-500 col-span-full py-8 text-center bg-white rounded-lg border border-dashed border-slate-300">
                  No complaints found in this view.
                </p>
              ) : (
                complaints.map((complaint) => (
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
