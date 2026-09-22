import { useState } from 'react';
import { Link } from 'react-router-dom';

const ComplaintCard = ({ complaint, userRole, basePath = '/citizen/complaints', onAssign, onUpdateStatus }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
      {userRole === 'citizen' && (
        complaint.images && complaint.images.length > 0 ? (
          <img src={complaint.images[0]} alt={complaint.title} className="w-full h-48 object-cover" />
        ) : (
          <div className="w-full h-48 bg-slate-100 flex items-center justify-center text-slate-400">No Image</div>
        )
      )}
      <div className="p-5 flex-grow flex flex-col">
        <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-semibold px-2 py-1 bg-slate-100 text-slate-600 rounded-md">{complaint.category}</span>
            <span className={`text-xs font-bold px-2 py-1 rounded-md ${
                complaint.status === 'Resolved' ? 'bg-green-100 text-green-700' :
                complaint.status === 'In Progress' ? 'bg-amber-100 text-amber-700' :
                'bg-blue-100 text-blue-700'
            }`}>{complaint.status}</span>
        </div>
        <h3 className="font-bold text-lg mb-2 text-slate-800 line-clamp-1">{complaint.title}</h3>
        <p className="text-slate-600 mb-4 line-clamp-2 text-sm flex-grow">{complaint.description}</p>
        
        <div className="flex justify-between items-center border-t pt-3 mt-auto">
            {userRole === 'citizen' ? (
                <span className="text-xs text-slate-400">♥ {complaint.upvotes?.length || 0} upvotes</span>
            ) : (
                <span className="text-xs text-slate-500">{complaint.assignedAuthority ? 'Assigned' : 'Unassigned'}</span>
            )}
            <Link to={`${basePath}/${complaint._id}`} className="text-primary-600 text-sm font-medium hover:text-primary-700">View Details →</Link>
        </div>

        {userRole === 'authority' && onAssign && onUpdateStatus && (
          <div className="border-t pt-4 flex items-center justify-between mt-3">
            {complaint.status === 'Reported' && (
              <button 
                onClick={() => onAssign(complaint._id)}
                className="w-full bg-amber-500 text-white px-4 py-2 rounded hover:bg-amber-600 transition-colors font-medium"
              >
                Claim & Assign to Me
              </button>
            )}

            {complaint.status === 'Assigned' && complaint.assignedAuthority === user?.id && (
              <button 
                onClick={() => onUpdateStatus(complaint._id, 'In Progress', null)}
                className="w-full bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors font-medium"
              >
                Mark as In Progress
              </button>
            )}

            {complaint.status === 'In Progress' && complaint.assignedAuthority === user?.id && (
              <div className="flex flex-col gap-3 w-full">
                <input 
                  type="file" 
                  onChange={e => setSelectedFile(e.target.files[0])} 
                  className="text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 w-full"
                  accept="image/*"
                />
                <button 
                  onClick={() => {
                    if (!selectedFile) {
                      alert('Resolution image proof is required when marking as Resolved.');
                      return;
                    }
                    onUpdateStatus(complaint._id, 'Resolved', selectedFile);
                  }}
                  className="w-full bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 transition-colors font-medium"
                >
                  Upload Proof & Resolve
                </button>
              </div>
            )}
            
            {complaint.status === 'Resolved' && complaint.resolutionImage && (
              <div className="text-sm text-green-600 font-medium flex items-center justify-center w-full gap-2 py-2 bg-green-50 rounded">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                Resolved with Proof
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ComplaintCard;
