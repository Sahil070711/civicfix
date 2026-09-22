import { useState, useEffect } from 'react';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import api from '../api/axios';
import { Link } from 'react-router-dom';

const MapView = () => {
  const [complaints, setComplaints] = useState([]);
  const [popupInfo, setPopupInfo] = useState(null);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const res = await api.get('/complaints');
        setComplaints(res.data.data.filter(c => c.location && c.location.coordinates));
      } catch (err) {
        console.error(err);
      }
    };
    fetchComplaints();
  }, []);

  return (
    <div className="mt-6 h-[80vh] w-full rounded-lg overflow-hidden shadow-md border border-slate-200 relative">
      {!import.meta.env.VITE_MAPBOX_TOKEN && (
        <div className="absolute inset-0 bg-slate-100 flex items-center justify-center z-10">
          <div className="bg-white p-6 rounded shadow max-w-md text-center border-l-4 border-amber-500">
            <h3 className="font-bold text-lg mb-2">Mapbox Token Required</h3>
            <p className="text-slate-600 text-sm">Please add <code className="bg-slate-100 px-1 rounded">VITE_MAPBOX_TOKEN</code> to your client/.env file to render the map.</p>
          </div>
        </div>
      )}
      
      {import.meta.env.VITE_MAPBOX_TOKEN && (
        <Map
          initialViewState={{
            longitude: 77.2090, 
            latitude: 28.6139,
            zoom: 10
          }}
          mapStyle="mapbox://styles/mapbox/streets-v12"
          mapboxAccessToken={import.meta.env.VITE_MAPBOX_TOKEN}
        >
          {complaints.map(complaint => (
            <Marker
              key={complaint._id}
              longitude={complaint.location.coordinates[0]}
              latitude={complaint.location.coordinates[1]}
              anchor="bottom"
              onClick={e => {
                e.originalEvent.stopPropagation();
                setPopupInfo(complaint);
              }}
            >
              <div className="cursor-pointer text-primary-600 hover:text-primary-800 transition-colors">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
              </div>
            </Marker>
          ))}

          {popupInfo && (
            <Popup
              anchor="top"
              longitude={popupInfo.location.coordinates[0]}
              latitude={popupInfo.location.coordinates[1]}
              onClose={() => setPopupInfo(null)}
            >
              <div className="p-2 w-48">
                <h3 className="font-bold text-sm mb-1 text-slate-800">{popupInfo.title}</h3>
                <p className="text-xs text-slate-500 mb-2">{popupInfo.category} • {popupInfo.status}</p>
                <Link to={`/complaints/${popupInfo._id}`} className="text-xs text-primary-600 hover:underline">View Details</Link>
              </div>
            </Popup>
          )}
        </Map>
      )}
    </div>
  );
};

export default MapView;
