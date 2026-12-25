import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const ComplaintDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [isUpvoting, setIsUpvoting] = useState(false);
  const user = getStoredUser();

  const fetchComplaint = useCallback(async () => {
    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      setError('Invalid complaint link. Please select a complaint from your dashboard.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/complaints/${id}`);
      setComplaint(res.data.data);
    } catch (err) {
      setError(err.userMessage || 'Unable to load complaint details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchComplaint();
  }, [fetchComplaint]);

  const handleUpvote = async () => {
    if (!user) {
      navigate('/login/citizen');
      return;
    }

    setActionError(null);
    setIsUpvoting(true);
    try {
      const res = await api.post(`/complaints/${id}/upvote`);
      setComplaint((prev) => ({
        ...prev,
        upvotes: new Array(res.data.upvoteCount).fill('upvote'),
      }));
    } catch (err) {
      setActionError(err.userMessage || 'Failed to update upvote.');
    } finally {
      setIsUpvoting(false);
    }
  };

  if (loading) {
    return (
      <div role="status" aria-live="polite" className="flex flex-col items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mb-2"></div>
        <span className="text-sm text-slate-500">Loading complaint details...</span>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div role="alert" className="max-w-lg mx-auto mt-12 p-8 bg-white rounded-xl border border-red-200 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 mb-2">Could not load complaint</h1>
        <p className="text-sm text-slate-600 mb-6">{error || 'Complaint not found.'}</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Go Back
          </button>
          <button
            type="button"
            onClick={fetchComplaint}
            className="px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto mt-4 sm:mt-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-4 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        ← Back
      </button>

      <div className="bg-white p-5 sm:p-8 rounded-xl shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-xs font-semibold px-3 py-1 bg-slate-100 text-slate-700 rounded-full">{complaint.category}</span>
              <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                complaint.status === 'Resolved' ? 'bg-green-100 text-green-800' :
                complaint.status === 'In Progress' ? 'bg-amber-100 text-amber-800' :
                'bg-blue-100 text-blue-800'
              }`}>{complaint.status}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{complaint.title}</h1>
          </div>
          {(!user || user.role === 'citizen') && (
            <button
              type="button"
              onClick={handleUpvote}
              disabled={isUpvoting}
              aria-label={`Upvote complaint. Current upvotes: ${complaint.upvotes?.length || 0}`}
              className="flex flex-col items-center justify-center p-3 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors min-w-[80px] self-start"
            >
              <span aria-hidden="true" className="text-xl text-primary-600 mb-1">▲</span>
              <span className="font-bold text-slate-700">{complaint.upvotes?.length || 0}</span>
            </button>
          )}
        </div>

        {actionError && (
          <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {actionError}
          </div>
        )}

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600 mb-8 border-b pb-6">
          <span><strong className="text-slate-800">Reported By:</strong> {complaint.createdBy?.name || 'Anonymous'}</span>
          <span><strong className="text-slate-800">Date:</strong> {new Date(complaint.createdAt).toLocaleDateString()}</span>
          <span><strong className="text-slate-800">Location:</strong> {complaint.address || 'Coordinates provided'}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-8">
          <div>
            <h2 className="text-lg font-semibold mb-3 text-slate-800">Issue Photo</h2>
            {complaint.images && complaint.images.length > 0 ? (
              <img
                src={complaint.images[0]}
                alt={`Issue photo for ${complaint.title}`}
                loading="lazy"
                className="w-full h-64 object-cover rounded-lg border border-slate-200"
              />
            ) : (
              <div className="w-full h-64 bg-slate-50 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-500 text-sm">
                No Image Provided
              </div>
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold mb-3 text-slate-800">Resolution Proof</h2>
            {complaint.status === 'Resolved' && complaint.resolutionImage ? (
              <img
                src={complaint.resolutionImage}
                alt={`Resolution proof for ${complaint.title}`}
                loading="lazy"
                className="w-full h-64 object-cover rounded-lg border border-green-200 ring-2 ring-green-50"
              />
            ) : complaint.status === 'Resolved' ? (
              <div className="w-full h-64 bg-green-50 rounded-lg border border-dashed border-green-300 flex items-center justify-center text-green-700 text-center px-4 text-sm">
                Resolved<br />No proof uploaded
              </div>
            ) : (
              <div className="w-full h-64 bg-slate-50 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-500 text-center px-4 text-sm">
                Awaiting Resolution<br />Current Status: {complaint.status}
              </div>
            )}
          </div>
        </div>

        <div className="bg-slate-50 p-5 sm:p-6 rounded-lg border border-slate-100">
          <h2 className="text-xl font-semibold mb-2 text-slate-900">Description</h2>
          <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{complaint.description}</p>
        </div>
      </div>
    </div>
  );
};

export default ComplaintDetails;
