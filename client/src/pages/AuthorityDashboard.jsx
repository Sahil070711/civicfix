import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import ComplaintCard from '../components/ComplaintCard';

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const AuthorityDashboard = () => {
  const { tab } = useParams();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const activeTab = tab || 'dashboard';
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const user = getStoredUser();

  const handleTabChange = (newTab) => {
    navigate(`/authority/${newTab}`);
  };

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/authority/complaints');
      setComplaints(res.data.data || []);
    } catch (err) {
      setError(err.userMessage || 'Failed to load department complaints.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleAssign = async (id) => {
    setActionError(null);
    setBusyId(id);
    try {
      await api.put(`/authority/complaints/${id}/assign`);
      await fetchComplaints();
    } catch (err) {
      setActionError(err.userMessage || 'Failed to assign complaint.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateStatus = async (id, status, file = null) => {
    setActionError(null);
    setBusyId(id);
    try {
      const formData = new FormData();
      formData.append('status', status);
      if (status === 'Resolved' && file) {
        formData.append('resolutionImage', file);
      }

      await api.put(`/authority/complaints/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await fetchComplaints();
    } catch (err) {
      setActionError(err.userMessage || 'Failed to update complaint status.');
    } finally {
      setBusyId(null);
    }
  };

  const reported = useMemo(() => complaints.filter((c) => c.status === 'Reported'), [complaints]);
  const assigned = useMemo(() => complaints.filter((c) => c.status === 'Assigned'), [complaints]);
  const inProgress = useMemo(() => complaints.filter((c) => c.status === 'In Progress'), [complaints]);
  const resolved = useMemo(() => complaints.filter((c) => c.status === 'Resolved'), [complaints]);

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
      isBusy={busyId === complaint._id}
    />
  );

  return (
    <div className="max-w-6xl mx-auto mt-4 sm:mt-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">
          Authority Panel{' '}
          <span className="block sm:inline text-sm sm:text-lg text-slate-500 font-normal sm:ml-2">
            Dept ID: {user?.department || 'Unassigned'}
          </span>
        </h1>
      </div>

      <div role="tablist" aria-label="Authority complaint filters" className="flex border-b mb-8 space-x-6 overflow-x-auto">
        {[
          { key: 'dashboard', label: 'Overview' },
          { key: 'reported', label: `Reported (${reported.length})` },
          { key: 'assigned', label: `Assigned (${assigned.length})` },
          { key: 'in_progress', label: `In Progress (${inProgress.length})` },
          { key: 'resolved', label: `Resolved (${resolved.length})` },
          { key: 'profile', label: 'Profile' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            className={`pb-3 whitespace-nowrap text-sm ${
              activeTab === t.key
                ? 'border-b-2 border-amber-600 text-amber-700 font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            onClick={() => handleTabChange(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(error || actionError) && (
        <div role="alert" className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-red-700">{error || actionError}</p>
          {error && (
            <button
              type="button"
              onClick={fetchComplaints}
              className="text-sm font-semibold text-red-700 bg-white border border-red-300 px-3 py-1.5 rounded-md hover:bg-red-100 self-start sm:self-auto"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div role="status" aria-live="polite" className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600 mb-2"></div>
          <span className="text-sm text-slate-500">Loading department complaints...</span>
        </div>
      ) : activeTab === 'profile' && user ? (
        <div className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-slate-200 max-w-2xl">
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-16 h-16 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center text-2xl font-bold uppercase shrink-0">
              {user.name?.charAt(0) || '?'}
            </div>
            <div>
              <h2 className="text-2xl font-bold">{user.name}</h2>
              <p className="text-slate-500 capitalize">{user.role} Account</p>
            </div>
          </div>
          <div className="space-y-4 border-t pt-6">
            <div>
              <p className="text-sm text-slate-500">Email Address</p>
              <p className="font-medium break-all">{user.email}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Department ID</p>
              <p className="font-mono text-sm break-all">{user.department || 'Unassigned'}</p>
            </div>
          </div>
        </div>
      ) : activeTab === 'dashboard' ? (
        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-bold mb-4 text-slate-800">Department Analytics</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200 text-center">
                <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">Total</p>
                <p className="text-3xl sm:text-4xl font-bold text-slate-800">{complaints.length}</p>
              </div>
              <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200 text-center">
                <p className="text-blue-600 text-xs font-semibold uppercase tracking-wider mb-2">New</p>
                <p className="text-3xl sm:text-4xl font-bold text-blue-700">{reported.length}</p>
              </div>
              <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200 text-center">
                <p className="text-amber-600 text-xs font-semibold uppercase tracking-wider mb-2">Active</p>
                <p className="text-3xl sm:text-4xl font-bold text-amber-700">{assigned.length + inProgress.length}</p>
              </div>
              <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200 text-center">
                <p className="text-green-600 text-xs font-semibold uppercase tracking-wider mb-2">Resolved</p>
                <p className="text-3xl sm:text-4xl font-bold text-green-700">{resolved.length}</p>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold mb-4 text-slate-800">All Department Complaints</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedComplaints.length === 0 ? (
                <p className="text-slate-500 col-span-full py-8 text-center bg-white rounded-lg border border-dashed border-slate-300">
                  No complaints found.
                </p>
              ) : (
                displayedComplaints.map(renderComplaintCard)
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedComplaints.length === 0 ? (
            <p className="text-slate-500 col-span-full py-8 text-center bg-white rounded-lg border border-dashed border-slate-300">
              No complaints currently in this state.
            </p>
          ) : (
            displayedComplaints.map(renderComplaintCard)
          )}
        </div>
      )}
    </div>
  );
};

export default AuthorityDashboard;
