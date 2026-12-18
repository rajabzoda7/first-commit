import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Box, Trash2, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { SafeImage } from '../../components/SafeImage';
import type { Car, Category } from '../../types';

export function AdminCarFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(2026);
  const [pricePerDay, setPricePerDay] = useState(1100);
  const [categoryId, setCategoryId] = useState('');
  const [transmission, setTransmission] = useState('Automatic');
  const [fuelType, setFuelType] = useState('Petrol');
  const [engine, setEngine] = useState('');
  const [horsepower, setHorsepower] = useState(600);
  const [topSpeedKmh, setTopSpeedKmh] = useState(310);
  const [acceleration0to100, setAcceleration0to100] = useState('3.4 s');
  const [seats, setSeats] = useState(2);
  const [color, setColor] = useState('Obsidian Black');
  const [description, setDescription] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [mainImageUrl, setMainImageUrl] = useState('/src/assets/images/car_silver_coupe_1797527623265.jpg');
  const [exteriorImages, setExteriorImages] = useState<string[]>([]);
  const [interiorImages, setInteriorImages] = useState<string[]>([]);
  const [exteriorModelUrl, setExteriorModelUrl] = useState<string>('');
  const [interiorModelUrl, setInteriorModelUrl] = useState<string>('');
  const [modelFileSizeBytes, setModelFileSizeBytes] = useState(0);
  const [uploadingLabel, setUploadingLabel] = useState('');

  useEffect(() => {
    const reqs: Promise<unknown>[] = [api.get<Category[]>('/categories')];
    if (isEdit && id) {
      reqs.push(api.get<Car>(`/cars/${id}`).catch(() => api.get<Car[]>('/admin/cars').then((r) => ({ data: r.data.find((c) => c.id === id) }))));
    }

    Promise.all(reqs)
      .then(([catRes, carRes]) => {
        const cats = (catRes as { data: Category[] }).data;
        setCategories(cats);
        if (!isEdit && cats[0]) setCategoryId(cats[0].id);

        if (isEdit && carRes) {
          const c = (carRes as { data: Car }).data;
          if (c) {
            setName(c.name);
            setBrand(c.brand);
            setModel(c.model);
            setYear(c.year);
            setPricePerDay(c.pricePerDay);
            setCategoryId(c.categoryId);
            setTransmission(c.transmission);
            setFuelType(c.fuelType);
            setEngine(c.engine);
            setHorsepower(c.horsepower);
            setTopSpeedKmh(c.topSpeedKmh);
            setAcceleration0to100(c.acceleration0to100);
            setSeats(c.seats);
            setColor(c.color);
            setDescription(c.description);
            setIsAvailable(c.isAvailable);
            setIsActive(c.isActive);
            setIsFeatured(c.isFeatured);
            setMainImageUrl(c.mainImageUrl);
            setExteriorImages(c.exteriorImages.map((i) => i.url));
            setInteriorImages(c.interiorImages.map((i) => i.url));
            setExteriorModelUrl(c.model3d?.exteriorModelUrl || '');
            setInteriorModelUrl(c.model3d?.interiorModelUrl || '');
            setModelFileSizeBytes(c.model3d?.fileSizeBytes || 0);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const uploadImageFile = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await api.post<{ url: string }>('/uploads/image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.url;
  };

  const uploadModelFile = async (file: File): Promise<{ url: string; size: number }> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await api.post<{ url: string; size: number }>('/uploads/model3d', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  };

  const handleMainImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingLabel('Uploading main image...');
    try {
      const url = await uploadImageFile(file);
      setMainImageUrl(url);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Image upload failed.');
    } finally {
      setUploadingLabel('');
    }
  };

  const handleMultiImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'exterior' | 'interior') => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    setUploadingLabel(`Uploading ${files.length} ${target} photo(s)...`);
    try {
      const urls = await Promise.all(files.map(uploadImageFile));
      if (target === 'exterior') setExteriorImages((prev) => [...prev, ...urls]);
      else setInteriorImages((prev) => [...prev, ...urls]);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Gallery upload failed.');
    } finally {
      setUploadingLabel('');
    }
  };

  const handle3DUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'exterior' | 'interior') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingLabel(`Uploading ${target} 3D model (.glb/.gltf)...`);
    try {
      const data = await uploadModelFile(file);
      if (target === 'exterior') setExteriorModelUrl(data.url);
      else setInteriorModelUrl(data.url);
      setModelFileSizeBytes((prev) => prev + data.size);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || '3D model upload failed.');
    } finally {
      setUploadingLabel('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    const payload = {
      name,
      brand,
      model,
      year: Number(year),
      pricePerDay: Number(pricePerDay),
      categoryId,
      transmission,
      fuelType,
      engine,
      horsepower: Number(horsepower),
      topSpeedKmh: Number(topSpeedKmh),
      acceleration0to100,
      seats: Number(seats),
      color,
      description,
      isAvailable,
      isActive,
      isFeatured,
      mainImageUrl,
      exteriorImages,
      interiorImages,
      exteriorModelUrl: exteriorModelUrl || null,
      interiorModelUrl: interiorModelUrl || null,
      modelFileSizeBytes,
    };

    try {
      if (isEdit && id) {
        await api.patch(`/admin/cars/${id}`, payload);
      } else {
        await api.post('/admin/cars', payload);
      }
      navigate('/admin/cars');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-96 bg-[#111114] rounded-xl animate-pulse" />;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Link to="/admin/cars" className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white mb-2">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Manage Cars
        </Link>
        <h1 className="font-display text-2xl font-bold text-white">
          {isEdit ? 'Edit Vehicle Specifications & Media' : 'Add New Fleet Vehicle'}
        </h1>
      </div>

      {error && (
        <div className="p-3 bg-red-950/60 border border-red-800 rounded-md text-xs text-red-200">
          {error}
        </div>
      )}

      {uploadingLabel && (
        <div className="p-3 bg-zinc-900 border border-zinc-700 rounded-md text-xs text-zinc-200">
          {uploadingLabel}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core Information */}
        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Core Identity &amp; Pricing</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1.5">Display Name</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Porsche 911 GT3 RS" className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Brand</label>
              <input type="text" required value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Porsche" className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Model</label>
              <input type="text" required value={model} onChange={(e) => setModel(e.target.value)} placeholder="911 GT3 RS" className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Category</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white">
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Year</label>
                <input type="number" required value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Price / Day ($)</label>
                <input type="number" required min={50} value={pricePerDay} onChange={(e) => setPricePerDay(Number(e.target.value))} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Description</label>
            <textarea rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white" />
          </div>
        </div>

        {/* Technical Specifications */}
        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Technical Specifications</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Transmission</label>
              <select value={transmission} onChange={(e) => setTransmission(e.target.value)} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white">
                <option value="Automatic">Automatic</option>
                <option value="Dual-Clutch">Dual-Clutch</option>
                <option value="Single-Speed EV">Single-Speed EV</option>
                <option value="Manual">Manual</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Fuel Type</label>
              <select value={fuelType} onChange={(e) => setFuelType(e.target.value)} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white">
                <option value="Petrol">Petrol</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Electric">Electric</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Engine</label>
              <input type="text" value={engine} onChange={(e) => setEngine(e.target.value)} placeholder="4.0L Flat-6" className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Horsepower</label>
              <input type="number" value={horsepower} onChange={(e) => setHorsepower(Number(e.target.value))} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Top Speed (km/h)</label>
              <input type="number" value={topSpeedKmh} onChange={(e) => setTopSpeedKmh(Number(e.target.value))} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">0–100 km/h</label>
              <input type="text" value={acceleration0to100} onChange={(e) => setAcceleration0to100(e.target.value)} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Seats</label>
              <input type="number" value={seats} onChange={(e) => setSeats(Number(e.target.value))} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1.5">Exterior Color</label>
              <input type="text" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white" />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
              <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} className="accent-red-600" />
              Available for Reservation
            </label>
            <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-red-600" />
              Visible in Public Catalog
            </label>
            <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="accent-red-600" />
              Featured on Homepage
            </label>
          </div>
        </div>

        {/* Images & Galleries */}
        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-6">
          <h2 className="font-display text-base font-semibold text-white">Photography &amp; Galleries</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Main Image URL or Upload</label>
              <input
                type="text"
                value={mainImageUrl}
                onChange={(e) => setMainImageUrl(e.target.value)}
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-xs text-white mb-2"
              />
              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-md cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Main Image
                <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleMainImageUpload} className="hidden" />
              </label>
            </div>
            <SafeImage src={mainImageUrl} alt="Main Preview" className="w-full aspect-[4/3] object-cover rounded-lg border border-zinc-800" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-zinc-800">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">Exterior Photos ({exteriorImages.length})</span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-zinc-900 border border-zinc-700 rounded cursor-pointer">
                  <Upload className="w-3 h-3" />
                  Add Exterior
                  <input type="file" multiple accept=".jpg,.jpeg,.png,.webp" onChange={(e) => handleMultiImageUpload(e, 'exterior')} className="hidden" />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {exteriorImages.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative group">
                    <SafeImage src={url} alt={`Exterior ${idx + 1}`} className="w-full aspect-[4/3] object-cover rounded border border-zinc-800" />
                    <button
                      type="button"
                      onClick={() => setExteriorImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 p-1 bg-black/80 rounded text-red-400 opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">Interior Photos ({interiorImages.length})</span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-zinc-900 border border-zinc-700 rounded cursor-pointer">
                  <Upload className="w-3 h-3" />
                  Add Interior
                  <input type="file" multiple accept=".jpg,.jpeg,.png,.webp" onChange={(e) => handleMultiImageUpload(e, 'interior')} className="hidden" />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {interiorImages.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative group">
                    <SafeImage src={url} alt={`Interior ${idx + 1}`} className="w-full aspect-[4/3] object-cover rounded border border-zinc-800" />
                    <button
                      type="button"
                      onClick={() => setInteriorImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 p-1 bg-black/80 rounded text-red-400 opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3D Model Uploads */}
        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Box className="w-4 h-4 text-red-500" />
            <h2 className="font-display text-base font-semibold text-white">Interactive 3D Models (Optional .GLB / .GLTF)</h2>
          </div>
          <p className="text-xs text-zinc-400">
            Interactive 3D mode is activated on the vehicle page only when a valid GLB or GLTF file is attached. Leaving these blank keeps the vehicle in Photo Gallery mode.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-lg space-y-2">
              <p className="text-xs font-medium text-white">Exterior 3D Model (.glb / .gltf)</p>
              <input
                type="text"
                value={exteriorModelUrl}
                onChange={(e) => setExteriorModelUrl(e.target.value)}
                placeholder="No exterior 3D model uploaded"
                className="w-full h-9 px-2.5 bg-zinc-900 border border-zinc-800 rounded text-xs text-zinc-300 font-mono"
              />
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-zinc-900 border border-zinc-700 rounded cursor-pointer">
                  <Upload className="w-3 h-3" />
                  Upload GLB/GLTF
                  <input type="file" accept=".glb,.gltf" onChange={(e) => handle3DUpload(e, 'exterior')} className="hidden" />
                </label>
                {exteriorModelUrl && (
                  <button type="button" onClick={() => setExteriorModelUrl('')} className="text-xs text-red-400">
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-lg space-y-2">
              <p className="text-xs font-medium text-white">Interior Cabin 3D Model (.glb / .gltf)</p>
              <input
                type="text"
                value={interiorModelUrl}
                onChange={(e) => setInteriorModelUrl(e.target.value)}
                placeholder="No interior 3D model uploaded"
                className="w-full h-9 px-2.5 bg-zinc-900 border border-zinc-800 rounded text-xs text-zinc-300 font-mono"
              />
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-zinc-900 border border-zinc-700 rounded cursor-pointer">
                  <Upload className="w-3 h-3" />
                  Upload GLB/GLTF
                  <input type="file" accept=".glb,.gltf" onChange={(e) => handle3DUpload(e, 'interior')} className="hidden" />
                </label>
                {interiorModelUrl && (
                  <button type="button" onClick={() => setInteriorModelUrl('')} className="text-xs text-red-400">
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link to="/admin/cars" className="px-5 py-2.5 text-sm font-medium bg-zinc-900 border border-zinc-700 text-zinc-300 rounded-md">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md"
          >
            {saving ? 'Saving Vehicle...' : isEdit ? 'Save Vehicle Changes' : 'Publish Vehicle to Catalog'}
          </button>
        </div>
      </form>
    </div>
  );
}
