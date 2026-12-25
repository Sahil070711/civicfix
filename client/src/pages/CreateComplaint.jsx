import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';

const ISSUE_TEMPLATES = [
  {
    id: 'streetlight',
    icon: '⚡',
    label: 'Broken Street Light',
    category: 'Electricity',
    deptName: 'Electricity Department',
    title: 'Broken Street Light',
    description: 'The street light is completely dark and flickering at night, making the road unsafe for pedestrians and motorists. Please arrange for replacement or wiring inspection.'
  },
  {
    id: 'pothole',
    icon: '🛣️',
    label: 'Road Pothole',
    category: 'Roads & Potholes',
    deptName: 'Road Department',
    title: 'Pothole on Road',
    description: 'Severe pothole crater has developed on the main carriage way. Vehicles are swerving abruptly and it poses serious danger to two-wheelers. Requires urgent patching.'
  },
  {
    id: 'water_leak',
    icon: '🚰',
    label: 'Water Pipe Leakage',
    category: 'Water Supply',
    deptName: 'Water Department',
    title: 'Water Pipeline Leakage',
    description: 'Main clean drinking water distribution line has ruptured, gushing water onto the street and flooding the vicinity. Needs immediate shut-off and pipe repair.'
  },
  {
    id: 'garbage',
    icon: '🗑️',
    label: 'Garbage Dump Overflow',
    category: 'Sanitation & Waste',
    deptName: 'Sanitation Department',
    title: 'Garbage Heap Overflow',
    description: 'Public waste containers are overflowing with heaps of municipal waste spilled onto the footpath. Stray animals are rummaging and foul odor is spreading.'
  },
  {
    id: 'traffic_signal',
    icon: '🚦',
    label: 'Faulty Traffic Signal',
    category: 'Traffic & Transport',
    deptName: 'Traffic & Transport Department',
    title: 'Malfunctioning Traffic Signal',
    description: 'Intersection traffic light is stuck on red / completely dead during peak hours, causing chaotic gridlock and high risk of collisions.'
  },
  {
    id: 'drainage',
    icon: '🌿',
    label: 'Clogged Drain & Sewage',
    category: 'Public Health & Drainage',
    deptName: 'Public Health & Drainage Department',
    title: 'Clogged Drain & Sewage Overflow',
    description: 'Storm drain is blocked with silt and solid trash. Stagnant foul water is overflowing onto the sidewalk, creating severe mosquito breeding hazards.'
  }
];

const DEFAULT_CATEGORY_OPTIONS = [
  {
    name: 'Electricity Department',
    shortLabel: 'Electricity',
    icon: '⚡',
    desc: 'Streetlights, power wires, electric poles, transformers',
    keywords: ['electricity', 'electric', 'streetlight', 'street light', 'light', 'lamp', 'power', 'wire', 'wiring', 'pole', 'transformer', 'dark', 'blackout', 'spark']
  },
  {
    name: 'Road Department',
    shortLabel: 'Roads & Potholes',
    icon: '🛣️',
    desc: 'Potholes, broken asphalt, sidewalks, paving, speed breakers',
    keywords: ['road', 'roads', 'pothole', 'potholes', 'asphalt', 'tar', 'footpath', 'sidewalk', 'curb', 'crater', 'divider', 'pavement']
  },
  {
    name: 'Water Department',
    shortLabel: 'Water Supply',
    icon: '🚰',
    desc: 'Pipe leakages, drinking water supply, contamination',
    keywords: ['water', 'leak', 'leakage', 'pipe', 'pipeline', 'tap', 'drinking water', 'supply', 'tank', 'burst']
  },
  {
    name: 'Sanitation Department',
    shortLabel: 'Sanitation & Waste',
    icon: '🗑️',
    desc: 'Garbage overflow, uncollected bins, waste dumping',
    keywords: ['garbage', 'trash', 'waste', 'dump', 'dustbin', 'litter', 'rubbish', 'filth', 'debris', 'cleaning', 'sweep']
  },
  {
    name: 'Traffic & Transport Department',
    shortLabel: 'Traffic & Transport',
    icon: '🚦',
    desc: 'Traffic lights, road signs, lane markings, zebra crossings',
    keywords: ['traffic', 'signal', 'light', 'sign', 'signage', 'zebra', 'crossing', 'transport', 'jam', 'congestion']
  },
  {
    name: 'Public Health & Drainage Department',
    shortLabel: 'Public Health & Drainage',
    icon: '🌿',
    desc: 'Open sewers, clogged drains, pest control, hygiene',
    keywords: ['drain', 'drainage', 'sewer', 'sewage', 'gutter', 'mosquito', 'smell', 'odor', 'hygiene', 'health', 'stagnant']
  }
];

const CreateComplaint = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawLat = searchParams.get('lat');
  const rawLng = searchParams.get('lng');
  const validLat = rawLat !== null && Number.isFinite(Number(rawLat)) && Number(rawLat) >= -90 && Number(rawLat) <= 90 ? String(Number(rawLat).toFixed(6)) : '';
  const validLng = rawLng !== null && Number.isFinite(Number(rawLng)) && Number(rawLng) >= -180 && Number(rawLng) <= 180 ? String(Number(rawLng).toFixed(6)) : '';
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    latitude: validLat,
    longitude: validLng,
    address: ''
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationSuccess, setLocationSuccess] = useState(Boolean(validLat && validLng));
  const [departments, setDepartments] = useState([]);
  const [activeTemplate, setActiveTemplate] = useState(null);

  // Fetch departments on mount
  useEffect(() => {
    const fetchDepts = async () => {
      try {
        const res = await api.get('/auth/departments');
        if (res.data?.data?.length > 0) {
          setDepartments(res.data.data);
        }
      } catch (err) {
        console.warn('Using fallback departments list', err);
      }
    };
    fetchDepts();
  }, []);

  // Compute live category recommendation based on title and description
  const recommendedCategory = useMemo(() => {
    const text = `${formData.title} ${formData.description}`.toLowerCase();
    if (!text.trim() || text.trim().length < 4) return null;

    for (const cat of DEFAULT_CATEGORY_OPTIONS) {
      for (const kw of cat.keywords) {
        if (text.includes(kw)) {
          return cat;
        }
      }
    }
    return null;
  }, [formData.title, formData.description]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    } else {
      setImage(null);
      setImagePreview(null);
    }
  };

  const removeImage = () => {
    setImage(null);
    setImagePreview(null);
  };

  const handleSelectTemplate = (tpl) => {
    setActiveTemplate(tpl.id);
    setFormData((prev) => ({
      ...prev,
      title: tpl.title,
      category: tpl.deptName, // Matches department directly for instant assignment
      description: tpl.description
    }));
  };

  const handleSelectCategory = (deptName) => {
    setFormData((prev) => ({ ...prev, category: deptName }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.category) {
      alert('Please select or specify a category for proper department assignment.');
      return;
    }

    setLoading(true);
    const data = new FormData();
    Object.keys(formData).forEach((key) => data.append(key, formData[key]));
    if (image) data.append('image', image);

    try {
      await api.post('/complaints', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      navigate('/citizen/dashboard');
    } catch (err) {
      if (err.response?.status === 409) {
        if (window.confirm('A similar complaint was reported nearby recently. Do you still want to force submit your complaint?')) {
          data.append('force', 'true');
          try {
            await api.post('/complaints', data, {
              headers: { 'Content-Type': 'multipart/form-data' }
            });
            navigate('/citizen/dashboard');
          } catch (retryErr) {
            alert(retryErr.response?.data?.message || 'Submission failed');
          }
        }
      } else {
        alert(err.response?.data?.message || 'Submission failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const getLocation = () => {
    if (navigator.geolocation) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData((prev) => ({
            ...prev,
            latitude: position.coords.latitude.toFixed(6),
            longitude: position.coords.longitude.toFixed(6)
          }));
          setLocating(false);
          setLocationSuccess(true);
        },
        (error) => {
          setLocating(false);
          alert('Error getting location: ' + error.message);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-6 mb-12">
      {/* Header card */}
      <div className="bg-gradient-to-r from-teal-700 via-teal-600 to-cyan-700 rounded-t-xl p-6 text-white shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight">Report a Civic Issue</h2>
            <p className="text-teal-100 text-sm mt-1">
              Your report will be automatically routed to the responsible municipal department authority.
            </p>
          </div>
          <div className="hidden sm:flex items-center bg-teal-800/50 backdrop-blur px-3 py-1.5 rounded-full border border-teal-400/30 text-xs font-medium text-teal-100">
            <span>🛡️ Official Redressal Portal</span>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-b-xl shadow-sm border-x border-b border-slate-200">
        {/* Quick Suggestions / Recommendations Carousel */}
        <div className="mb-7 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <span>💡</span> Recommended Quick Templates
            </span>
            <span className="text-[11px] text-slate-400 font-medium">Click to pre-fill</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ISSUE_TEMPLATES.map((tpl) => {
              const isSelected = activeTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`text-left p-2.5 rounded-lg border text-xs font-semibold transition-all flex items-center gap-2 ${
                    isSelected
                      ? 'bg-teal-50 border-teal-500 text-teal-800 ring-2 ring-teal-200'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-lg">{tpl.icon}</span>
                  <span className="truncate">{tpl.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title input */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-slate-800 font-bold text-sm">
                Issue Title <span className="text-red-500">*</span>
              </label>
              <span className="text-xs text-slate-400">Clear & specific</span>
            </div>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => {
                setActiveTemplate(null);
                setFormData({ ...formData, title: e.target.value });
              }}
              className="w-full p-3 border rounded-lg outline-primary-500 bg-slate-50 text-slate-900 font-medium focus:bg-white transition-colors"
              required
              placeholder="E.g. Broken street light outside community center"
            />
          </div>

          {/* Real-time Category Recommendation Banner */}
          {recommendedCategory && formData.category !== recommendedCategory.name && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 flex items-center justify-between text-xs text-amber-900 transition-all animate-fade-in">
              <div className="flex items-center gap-2">
                <span className="text-base">{recommendedCategory.icon}</span>
                <span>
                  Suggested department for this issue: <strong>{recommendedCategory.name}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSelectCategory(recommendedCategory.name)}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1 rounded transition-colors"
              >
                Apply Recommendation
              </button>
            </div>
          )}

          {/* Category Recommendation Chips */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-slate-800 font-bold text-sm">
                Department & Category <span className="text-red-500">*</span>
              </label>
              <span className="text-xs text-slate-500 font-medium">Routes to assigned officer</span>
            </div>

            <p className="text-xs text-slate-500 mb-3">
              Choose the corresponding municipal department option for your complaint:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 mb-3">
              {DEFAULT_CATEGORY_OPTIONS.map((cat) => {
                // Match either exact name or shortLabel
                const isSelected =
                  formData.category.toLowerCase() === cat.name.toLowerCase() ||
                  formData.category.toLowerCase() === cat.shortLabel.toLowerCase();

                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => handleSelectCategory(cat.name)}
                    className={`p-3 rounded-xl border text-left transition-all relative ${
                      isSelected
                        ? 'bg-teal-50/90 border-teal-600 shadow-sm ring-2 ring-teal-200'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xl">{cat.icon}</span>
                      <span className={`text-xs font-bold ${isSelected ? 'text-teal-900' : 'text-slate-800'}`}>
                        {cat.shortLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">{cat.desc}</p>
                    {isSelected && (
                      <span className="absolute top-2 right-2 text-teal-600 font-black text-xs">✓</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Custom or refined category input */}
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                list="department-datalist"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full p-2.5 text-xs border rounded-lg outline-primary-500 bg-slate-50 font-medium text-slate-800"
                required
                placeholder="Selected department or custom category (e.g. Electricity Department)"
              />
              <datalist id="department-datalist">
                {DEFAULT_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat.name} value={cat.name} />
                ))}
                {departments.map((dept) => (
                  <option key={dept._id} value={dept.name} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-slate-800 font-bold text-sm">
                Detailed Description <span className="text-red-500">*</span>
              </label>
              <span className="text-xs text-slate-400">Describe condition, danger, landmarks</span>
            </div>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-3 border rounded-lg outline-primary-500 bg-slate-50 text-slate-900 font-normal focus:bg-white transition-colors"
              rows="4"
              required
              placeholder="Provide specific details about the issue (exact spot, landmarks, duration, potential safety hazards)..."
            />
          </div>

          {/* Location details */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <label className="block text-slate-800 font-bold text-sm">
                  Location Coordinates <span className="text-red-500">*</span>
                </label>
                <p className="text-xs text-slate-500">Coordinates are needed to map and dispatch local inspectors.</p>
              </div>
              <button
                type="button"
                onClick={getLocation}
                disabled={locating}
                className={`text-xs px-3 py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm ${
                  locationSuccess
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-primary-600 text-white hover:bg-primary-700'
                }`}
              >
                <span>{locating ? '⏳' : locationSuccess ? '✅' : '📍'}</span>
                <span>{locating ? 'Detecting Location...' : locationSuccess ? 'GPS Coordinates Acquired' : 'Autofill GPS Location'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-slate-600 font-semibold text-xs mb-1">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  className="w-full p-2.5 text-xs border rounded-lg outline-primary-500 bg-white font-mono"
                  required
                  placeholder="e.g. 28.6139"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold text-xs mb-1">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  className="w-full p-2.5 text-xs border rounded-lg outline-primary-500 bg-white font-mono"
                  required
                  placeholder="e.g. 77.2090"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-600 font-semibold text-xs mb-1">Street Address or Landmark</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full p-2.5 text-xs border rounded-lg outline-primary-500 bg-white"
                placeholder="e.g. Sector 14, Near Metro Pillar #42, Main Ring Road"
              />
            </div>
          </div>

          {/* Image upload with preview */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-slate-800 font-bold text-sm">Proof Image (Optional)</label>
              <span className="text-xs text-slate-400">JPG, PNG, WebP up to 5MB</span>
            </div>

            {!imagePreview ? (
              <input
                type="file"
                onChange={handleImageChange}
                className="w-full p-2.5 border rounded-lg bg-slate-50 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 cursor-pointer"
                accept="image/*"
              />
            ) : (
              <div className="relative inline-block border rounded-xl overflow-hidden shadow-sm mt-1">
                <img src={imagePreview} alt="Complaint preview" className="h-40 w-auto object-cover rounded-lg" />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 shadow hover:bg-red-700 transition-colors text-xs w-6 h-6 flex items-center justify-center font-bold"
                  title="Remove image"
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {/* Helpful Tips Box */}
          <div className="p-4 bg-teal-50/60 border border-teal-100 rounded-xl flex items-start gap-3">
            <span className="text-xl">ℹ️</span>
            <div className="text-xs text-teal-900 leading-relaxed">
              <strong>Quick Resolution Tips:</strong> Clear photos and accurate category selection direct your complaint immediately to the dedicated department authority without requiring manual re-routing, speeding up resolution time by up to 50%.
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-600 hover:bg-primary-700 text-white p-3.5 rounded-xl font-bold transition-all shadow-sm hover:shadow flex items-center justify-center gap-2 text-base disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                <span>Submitting Complaint...</span>
              </>
            ) : (
              <>
                <span>🚀</span>
                <span>Submit Complaint</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateComplaint;
