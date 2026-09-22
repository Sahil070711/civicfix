import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const ComplaintDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [isUpvoting, setIsUpvoting] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  useEffect(() => {
    const fetchComplaint = async () => {
      try {
        const res = await api.get(`/complaints/${id}`);
        setComplaint(res.data.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchComplaint();
  }, [id]);

  const handleUpvote = async () => {
    if (!user) {
        alert("Please login to upvote");
        navigate('/login/citizen');
        return;
    }
    
    setIsUpvoting(true);
    try {
        const res = await api.post(`/complaints/${id}/upvote`);
        // The API returns new upvoteCount. We can optimistically update the local state.
        setComplaint(prev => ({
            ...prev,
            upvotes: new Array(res.data.upvoteCount).fill('placeholder') // we just need the length
        }));
    } catch (err) {
        alert(err.response?.data?.message || 'Failed to upvote');
    }
    setIsUpvoting(false);
  };

  if (!complaint) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="max-w-4xl mx-auto mt-6">
      <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-start mb-6">
              <div>
                  <div className="flex items-center space-x-3 mb-3">
                      <span className="text-xs font-semibold px-3 py-1 bg-slate-100 text-slate-700 rounded-full">{complaint.category}</span>
                      <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                          complaint.status === 'Resolved' ? 'bg-green-100 text-green-700' :
                          complaint.status === 'In Progress' ? 'bg-amber-100 text-amber-700' :
                          'bg-blue-100 text-blue-700'
                      }`}>{complaint.status}</span>
                  </div>
                  <h2 className="text-3xl font-bold text-slate-900">{complaint.title}</h2>
              </div>
              {(!user || user.role === 'citizen') && (
                  <button 
                      onClick={handleUpvote} 
                      disabled={isUpvoting}
                      className="flex flex-col items-center justify-center p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors min-w-[80px]"
                  >
                      <span className="text-xl text-primary-600 mb-1">▲</span>
                      <span className="font-bold text-slate-700">{complaint.upvotes?.length || 0}</span>
                  </button>
              )}
          </div>

          <div className="flex gap-6 text-sm text-slate-500 mb-8 border-b pb-6">
            <span><strong className="text-slate-700">Reported By:</strong> {complaint.createdBy?.name || 'Anonymous'}</span>
            <span><strong className="text-slate-700">Date:</strong> {new Date(complaint.createdAt).toLocaleDateString()}</span>
            <span><strong className="text-slate-700">Location:</strong> {complaint.address || 'Coordinates provided'}</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                  <h3 className="text-lg font-semibold mb-3 text-slate-800">Issue Photo</h3>
                  {complaint.images && complaint.images.length > 0 ? (
                    <img src={complaint.images[0]} alt="Complaint" className="w-full h-64 object-cover rounded-lg border border-slate-200" />
                  ) : (
                    <div className="w-full h-64 bg-slate-50 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-400">No Image Provided</div>
                  )}
              </div>
              
              <div>
                  <h3 className="text-lg font-semibold mb-3 text-slate-800">Resolution Proof</h3>
                  {complaint.status === 'Resolved' && complaint.resolutionImage ? (
                    <img src={complaint.resolutionImage} alt="Resolution" className="w-full h-64 object-cover rounded-lg border border-green-200 ring-2 ring-green-50" />
                  ) : complaint.status === 'Resolved' ? (
                    <div className="w-full h-64 bg-green-50 rounded-lg border border-dashed border-green-300 flex items-center justify-center text-green-600 text-center px-4">Resolved<br/>No proof uploaded</div>
                  ) : (
                    <div className="w-full h-64 bg-slate-50 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-center px-4">Awaiting Resolution<br/>Current Status: {complaint.status}</div>
                  )}
              </div>
          </div>
          
          <div className="prose max-w-none bg-slate-50 p-6 rounded-lg border border-slate-100">
            <h3 className="text-xl font-semibold mb-2">Description</h3>
            <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{complaint.description}</p>
          </div>
      </div>
    </div>
  );
};

export default ComplaintDetails;
