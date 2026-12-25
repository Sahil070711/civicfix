import { useState } from 'react';
import { Link } from 'react-router-dom';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const ComplaintCard = ({ complaint, userRole, basePath = '/citizen/complaints', onAssign, onUpdateStatus, isBusy = false }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const user = getStoredUser();

  const handleFileSelect = (e) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFileError('Only JPEG, PNG, or WebP images are allowed.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError('File size must be 5 MB or less.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }
    setSelectedFile(file);
  };

  return (
    <article className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
      {userRole === 'citizen' && (
        complaint.images && complaint.images.length > 0 ? (
          <img
            src={complaint.images[0]}
            alt={complaint.title}
            loading="lazy"
            className="w-full h-48 object-cover"
          />
        ) : (
          <div className="w-full h-48 bg-slate-100 flex items-center justify-center text-slate-400 text-sm">
            No Image
          </div>
        )
      )}
      <div className="p-5 flex-grow flex flex-col">
        <div className="flex justify-between items-start gap-2 mb-2">
          <span className="text-xs font-semibold px-2 py-1 bg-slate-100 text-slate-700 rounded-md">{complaint.category}</span>
          <span className={`text-xs font-bold px-2 py-1 rounded-md shrink-0 ${
            complaint.status === 'Resolved' ? 'bg-green-100 text-green-800' :
            complaint.status === 'In Progress' ? 'bg-amber-100 text-amber-800' :
            'bg-blue-100 text-blue-800'
          }`}>{complaint.status}</span>
        </div>
        <h3 className="font-bold text-lg mb-2 text-slate-800 line-clamp-1">{complaint.title}</h3>
        <p className="text-slate-600 mb-4 line-clamp-2 text-sm flex-grow">{complaint.description}</p>

        <div className="flex justify-between items-center border-t pt-3 mt-auto">
          {userRole === 'citizen' ? (
            <span className="text-xs text-slate-500">
              <span aria-hidden="true">▲ </span>
              {complaint.upvotes?.length || 0} upvotes
            </span>
          ) : (
            <span className="text-xs text-slate-500">{complaint.assignedAuthority ? 'Assigned' : 'Unassigned'}</span>
          )}
          <Link to={`${basePath}/${complaint._id}`} className="text-primary-700 text-sm font-medium hover:text-primary-800 hover:underline">
            View Details →
          </Link>
        </div>

        {userRole === 'authority' && onAssign && onUpdateStatus && (
          <div className="border-t pt-4 flex items-center justify-between mt-3">
            {complaint.status === 'Reported' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onAssign(complaint._id)}
                className="w-full bg-amber-600 text-white px-4 py-2 rounded hover:bg-amber-700 disabled:opacity-50 transition-colors font-medium text-sm"
              >
                {isBusy ? 'Assigning...' : 'Claim & Assign to Me'}
              </button>
            )}

            {complaint.status === 'Assigned' && complaint.assignedAuthority === user?.id && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onUpdateStatus(complaint._id, 'In Progress', null)}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 transition-colors font-medium text-sm"
              >
                {isBusy ? 'Updating...' : 'Mark as In Progress'}
              </button>
            )}

            {complaint.status === 'In Progress' && complaint.assignedAuthority === user?.id && (
              <div className="flex flex-col gap-2 w-full">
                <label htmlFor={`proof-${complaint._id}`} className="text-xs font-medium text-slate-700">
                  Resolution Proof (JPEG, PNG, WebP — max 5 MB)
                </label>
                <input
                  id={`proof-${complaint._id}`}
                  type="file"
                  onChange={handleFileSelect}
                  className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 w-full"
                  accept="image/jpeg,image/png,image/webp"
                />
                {fileError && (
                  <p role="alert" className="text-xs text-red-600">{fileError}</p>
                )}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    if (!selectedFile) {
                      setFileError('Resolution image proof is required to mark as Resolved.');
                      return;
                    }
                    onUpdateStatus(complaint._id, 'Resolved', selectedFile);
                  }}
                  className="w-full bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50 transition-colors font-medium text-sm"
                >
                  {isBusy ? 'Uploading...' : 'Upload Proof & Resolve'}
                </button>
              </div>
            )}

            {complaint.status === 'Resolved' && complaint.resolutionImage && (
              <div className="text-sm text-green-700 font-medium flex items-center justify-center w-full gap-2 py-2 bg-green-50 rounded">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
                Resolved with Proof
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

export default ComplaintCard;
