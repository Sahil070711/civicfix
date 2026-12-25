import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import io from 'socket.io-client';
import { LocateFixed, Maximize2, MapPinPlus, RefreshCw, X } from 'lucide-react';
import api from '../api/axios';

const DEFAULT_CENTER = [28.6139, 77.209]; // New Delhi fallback
const DEFAULT_ZOOM = 11;

const STATUS_META = {
  Reported: { color: '#dc2626', badgeBg: '#fee2e2', badgeText: '#991b1b' },
  Assigned: { color: '#2563eb', badgeBg: '#dbeafe', badgeText: '#1e40af' },
  'In Progress': { color: '#d97706', badgeBg: '#fef3c7', badgeText: '#92400e' },
  Resolved: { color: '#16a34a', badgeBg: '#dcfce7', badgeText: '#166534' },
};

const createStatusIcon = (status) => {
  const color = STATUS_META[status]?.color || '#0d9488';
  return L.divIcon({
    className: 'civicfix-map-pin',
    html: `<svg width="30" height="38" viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 3px rgba(0,0,0,0.35));">
      <path d="M12 1C5.925 1 1 5.925 1 12c0 7.75 10.1 16.55 10.53 16.92a.72.72 0 0 0 .94 0C12.9 28.55 23 19.75 23 12 23 5.925 18.075 1 12 1z" fill="${color}" stroke="white" stroke-width="1.6"/>
      <circle cx="12" cy="11.5" r="4" fill="white"/>
    </svg>`,
    iconSize: [30, 38],
    iconAnchor: [15, 37],
    popupAnchor: [0, -34],
  });
};

const createUserLocationIcon = () =>
  L.divIcon({
    className: 'civicfix-user-pin',
    html: `<div style="width:16px;height:16px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,0.28);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

const createDraftPinIcon = () =>
  L.divIcon({
    className: 'civicfix-draft-pin',
    html: `<svg width="32" height="40" viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));">
      <path d="M12 1C5.925 1 1 5.925 1 12c0 7.75 10.1 16.55 10.53 16.92a.72.72 0 0 0 .94 0C12.9 28.55 23 19.75 23 12 23 5.925 18.075 1 12 1z" fill="#0f766e" stroke="white" stroke-width="1.8"/>
      <circle cx="12" cy="11.5" r="4" fill="white"/>
    </svg>`,
    iconSize: [32, 40],
    iconAnchor: [16, 39],
    popupAnchor: [0, -36],
  });

// Build popup with safe DOM APIs (prevents XSS from untrusted complaint fields)
const buildComplaintPopup = (complaint, detailPath, onNavigate) => {
  const container = document.createElement('div');
  container.style.minWidth = '210px';
  container.style.maxWidth = '240px';
  container.style.fontFamily = 'inherit';

  if (complaint.images?.length > 0 && /^https?:\/\//i.test(complaint.images[0])) {
    const img = document.createElement('img');
    img.src = complaint.images[0];
    img.alt = complaint.title || 'Complaint photo';
    img.loading = 'lazy';
    img.style.width = '100%';
    img.style.height = '100px';
    img.style.objectFit = 'cover';
    img.style.borderRadius = '6px';
    img.style.marginBottom = '8px';
    container.appendChild(img);
  }

  const badges = document.createElement('div');
  badges.style.display = 'flex';
  badges.style.gap = '6px';
  badges.style.flexWrap = 'wrap';
  badges.style.marginBottom = '6px';

  const cat = document.createElement('span');
  cat.textContent = complaint.category || 'General';
  cat.style.fontSize = '10px';
  cat.style.fontWeight = '600';
  cat.style.padding = '2px 6px';
  cat.style.borderRadius = '4px';
  cat.style.background = '#f1f5f9';
  cat.style.color = '#334155';
  badges.appendChild(cat);

  const meta = STATUS_META[complaint.status] || { badgeBg: '#e2e8f0', badgeText: '#334155' };
  const statusEl = document.createElement('span');
  statusEl.textContent = complaint.status || 'Reported';
  statusEl.style.fontSize = '10px';
  statusEl.style.fontWeight = '700';
  statusEl.style.padding = '2px 6px';
  statusEl.style.borderRadius = '4px';
  statusEl.style.background = meta.badgeBg;
  statusEl.style.color = meta.badgeText;
  badges.appendChild(statusEl);
  container.appendChild(badges);

  const title = document.createElement('h3');
  title.textContent = complaint.title || 'Untitled Issue';
  title.style.fontSize = '14px';
  title.style.fontWeight = '700';
  title.style.color = '#0f172a';
  title.style.margin = '0 0 4px 0';
  title.style.lineHeight = '1.3';
  container.appendChild(title);

  if (complaint.address) {
    const addr = document.createElement('p');
    addr.textContent = complaint.address;
    addr.style.fontSize = '11px';
    addr.style.color = '#64748b';
    addr.style.margin = '0 0 6px 0';
    container.appendChild(addr);
  }

  const footer = document.createElement('div');
  footer.style.display = 'flex';
  footer.style.justifyContent = 'space-between';
  footer.style.alignItems = 'center';
  footer.style.paddingTop = '6px';
  footer.style.borderTop = '1px solid #e2e8f0';
  footer.style.marginTop = '6px';

  const info = document.createElement('span');
  info.textContent = `▲ ${complaint.upvotes?.length || 0} · ${new Date(complaint.createdAt).toLocaleDateString()}`;
  info.style.fontSize = '11px';
  info.style.color = '#64748b';
  footer.appendChild(info);

  const link = document.createElement('a');
  link.href = detailPath;
  link.textContent = 'View Details →';
  link.style.fontSize = '12px';
  link.style.fontWeight = '600';
  link.style.color = '#0f766e';
  link.style.textDecoration = 'none';
  link.addEventListener('click', (e) => {
    e.preventDefault();
    onNavigate(detailPath);
  });
  footer.appendChild(link);
  container.appendChild(footer);

  return container;
};

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const MapView = () => {
  const navigate = useNavigate();
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const userMarkerRef = useRef(null);
  const draftMarkerRef = useRef(null);
  const pickModeRef = useRef(false);

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState(null);
  const [pickMode, setPickMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState(null);

  const user = getStoredUser();
  const detailBasePath = user?.role === 'admin'
    ? '/admin/complaints'
    : user?.role === 'authority'
      ? '/authority/complaints'
      : '/citizen/complaints';

  useEffect(() => {
    pickModeRef.current = pickMode;
  }, [pickMode]);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/complaints?limit=100');
      const valid = (res.data.data || []).filter((c) => {
        const coords = c.location?.coordinates;
        return (
          Array.isArray(coords) &&
          coords.length === 2 &&
          Number.isFinite(Number(coords[0])) &&
          Number.isFinite(Number(coords[1]))
        );
      });
      setComplaints(valid);
    } catch (err) {
      setError(err.userMessage || 'Failed to load complaints for the map.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();

    const token = localStorage.getItem('token');
    if (!token) return;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl, { auth: { token } });

    socket.on('complaintCreated', fetchComplaints);
    socket.on('complaintAssigned', fetchComplaints);
    socket.on('complaintStatusUpdated', fetchComplaints);

    return () => socket.disconnect();
  }, [fetchComplaints]);

  const categories = useMemo(() => {
    const set = new Set(complaints.map((c) => c.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      const statusOk = statusFilter === 'All' || c.status === statusFilter;
      const catOk = categoryFilter === 'All' || c.category === categoryFilter;
      return statusOk && catOk;
    });
  }, [complaints, statusFilter, categoryFilter]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);

    // Click map to drop a pin when in "Report on Map" mode
    map.on('click', (e) => {
      if (!pickModeRef.current) return;
      const { lat, lng } = e.latlng;
      setPickedCoords({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });

      if (draftMarkerRef.current) {
        draftMarkerRef.current.setLatLng([lat, lng]);
      } else {
        draftMarkerRef.current = L.marker([lat, lng], { icon: createDraftPinIcon() }).addTo(map);
      }
    });

    mapRef.current = map;
    // Ensure tiles size correctly after Suspense/layout transitions
    const resizeTimer = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      userMarkerRef.current = null;
      draftMarkerRef.current = null;
    };
  }, []);

  // Update cursor style when toggling pick mode
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;
    container.style.cursor = pickMode ? 'crosshair' : '';
    if (!pickMode && draftMarkerRef.current && mapRef.current) {
      mapRef.current.removeLayer(draftMarkerRef.current);
      draftMarkerRef.current = null;
      setPickedCoords(null);
    }
  }, [pickMode]);

  const fitToComplaints = useCallback((list) => {
    const map = mapRef.current;
    if (!map || list.length === 0) return;
    const latLngs = list.map((c) => [c.location.coordinates[1], c.location.coordinates[0]]);
    if (latLngs.length === 1) {
      map.setView(latLngs[0], 15, { animate: true });
    } else {
      map.fitBounds(L.latLngBounds(latLngs), { padding: [48, 48], maxZoom: 15, animate: true });
    }
  }, []);

  // Plot complaint markers whenever filtered list updates
  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    filteredComplaints.forEach((complaint) => {
      const [lng, lat] = complaint.location.coordinates;
      const marker = L.marker([lat, lng], {
        icon: createStatusIcon(complaint.status),
        title: complaint.title,
      });
      const detailPath = `${detailBasePath}/${complaint._id}`;
      marker.bindPopup(buildComplaintPopup(complaint, detailPath, navigate), { maxWidth: 260 });
      marker.addTo(layer);
    });

    if (filteredComplaints.length > 0) {
      fitToComplaints(filteredComplaints);
    }
  }, [filteredComplaints, detailBasePath, navigate, fitToComplaints]);

  const handleLocateMe = () => {
    setLocationNotice(null);
    if (!navigator.geolocation) {
      setLocationNotice('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latLng = [pos.coords.latitude, pos.coords.longitude];
        const map = mapRef.current;
        if (map) {
          map.setView(latLng, 15, { animate: true });
          if (userMarkerRef.current) {
            userMarkerRef.current.setLatLng(latLng);
          } else {
            userMarkerRef.current = L.marker(latLng, { icon: createUserLocationIcon(), zIndexOffset: 1000 })
              .bindPopup('You are here')
              .addTo(map);
          }
        }
        setLocating(false);
      },
      () => {
        setLocationNotice('Unable to get your location. Please allow location permission and try again.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="max-w-7xl mx-auto mt-2 sm:mt-4 space-y-4">
      {/* Header & actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Civic Issues Map</h1>
          <p className="text-sm text-slate-500">
            Interactive map of reported issues ({filteredComplaints.length} shown). Click any pin for details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            <LocateFixed size={16} aria-hidden="true" />
            {locating ? 'Locating...' : 'My Location'}
          </button>

          <button
            type="button"
            onClick={() => fitToComplaints(filteredComplaints)}
            disabled={filteredComplaints.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            <Maximize2 size={16} aria-hidden="true" />
            Fit All
          </button>

          <button
            type="button"
            onClick={fetchComplaints}
            disabled={loading}
            aria-label="Refresh map complaints"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>

          {(!user || user.role === 'citizen') && (
            <button
              type="button"
              onClick={() => setPickMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                pickMode
                  ? 'bg-slate-800 text-white hover:bg-slate-900'
                  : 'bg-teal-700 text-white hover:bg-teal-800'
              }`}
            >
              {pickMode ? <X size={16} aria-hidden="true" /> : <MapPinPlus size={16} aria-hidden="true" />}
              {pickMode ? 'Cancel Pick' : 'Report on Map'}
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div role="tablist" aria-label="Filter map pins by status" className="flex flex-wrap gap-1.5">
          {['All', 'Reported', 'Assigned', 'In Progress', 'Resolved'].map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="map-category-filter" className="text-xs font-medium text-slate-600 shrink-0">
            Category:
          </label>
          <select
            id="map-category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Notices */}
      {pickMode && (
        <div role="status" className="p-3 rounded-lg bg-teal-50 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-teal-900">
            {pickedCoords
              ? `Selected location: ${pickedCoords.lat}, ${pickedCoords.lng}`
              : 'Click anywhere on the map to pin the exact location of the civic issue.'}
          </p>
          {pickedCoords && (
            <button
              type="button"
              onClick={() => navigate(`/citizen/report?lat=${pickedCoords.lat}&lng=${pickedCoords.lng}`)}
              className="bg-teal-700 text-white text-sm font-semibold px-4 py-1.5 rounded-lg hover:bg-teal-800 self-start sm:self-auto"
            >
              Report Issue Here →
            </button>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center justify-between gap-3">
          <p className="text-sm text-red-700">{error}</p>
          <button type="button" onClick={fetchComplaints} className="text-xs font-semibold text-red-700 underline">
            Retry
          </button>
        </div>
      )}

      {locationNotice && (
        <div role="alert" className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800 flex items-center justify-between">
          <span>{locationNotice}</span>
          <button type="button" onClick={() => setLocationNotice(null)} aria-label="Dismiss notice" className="text-amber-700 font-bold px-2">×</button>
        </div>
      )}

      {/* Interactive Map Container */}
      <div className="relative h-[68vh] min-h-[420px] w-full rounded-xl overflow-hidden shadow-md border border-slate-200 bg-slate-100">
        <div ref={mapContainerRef} className="h-full w-full z-0" aria-label="Interactive OpenStreetMap of civic issues" />

        {loading && (
          <div role="status" aria-live="polite" className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] bg-white/95 backdrop-blur px-4 py-2 rounded-full shadow border border-slate-200 flex items-center gap-2 text-xs font-medium text-slate-700">
            <span className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-teal-700" aria-hidden="true"></span>
            Loading issues...
          </div>
        )}

        {!loading && !error && filteredComplaints.length === 0 && !pickMode && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] bg-white/95 backdrop-blur px-4 py-2 rounded-full shadow border border-slate-200 text-xs font-medium text-slate-700 whitespace-nowrap">
            No geotagged issues yet — click &ldquo;Report on Map&rdquo; to pin the first one.
          </div>
        )}

        {/* Status Legend */}
        <div className="absolute bottom-4 left-3 z-[500] bg-white/95 backdrop-blur rounded-lg shadow border border-slate-200 p-2.5 text-xs">
          <p className="font-bold text-slate-700 mb-1.5">Legend</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {Object.entries(STATUS_META).map(([status, meta]) => (
              <div key={status} className="flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ backgroundColor: meta.color }} aria-hidden="true"></span>
                <span>{status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapView;
