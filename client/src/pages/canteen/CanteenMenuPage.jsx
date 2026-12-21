import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import HoldToDeleteButton from '../../components/HoldToDeleteButton';
import {
  UtensilsCrossed,
  Plus,
  Search,
  Edit,
  Trash2,
  CheckCircle2,
  Flame,
  Check,
  X
} from 'lucide-react';

const CanteenMenuPage = () => {
  const { user } = useAuth();
  const canteenId = user?.canteenId;

  const [menuItems, setMenuItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: 90,
    category: 'Snacks',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400',
    preparationTime: '8-10 mins',
    isAvailable: true,
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchMenu = async () => {
    try {
      const res = await api.get(`/canteen/menu?canteenId=${canteenId || ''}`);
      if (res.data.success) {
        setMenuItems(res.data.menu || []);
      }
    } catch (err) {
      console.warn('Menu load notice:', err.message);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, [canteenId]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      name: '',
      description: '',
      price: 90,
      category: 'Snacks',
      isVeg: true,
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400',
      preparationTime: '8-10 mins',
      isAvailable: true,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category,
      isVeg: item.isVeg,
      image: item.image,
      preparationTime: item.preparationTime || '8-10 mins',
      isAvailable: item.isAvailable,
    });
    setModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await api.put(`/canteen/menu/${editingItem._id}`, form);
        showToast('Menu item updated!');
      } else {
        await api.post('/canteen/menu', { ...form, canteen: canteenId });
        showToast('New dish added to canteen menu!');
      }
      setModalOpen(false);
      fetchMenu();
    } catch (err) {
      showToast('Error saving menu item');
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await api.delete(`/canteen/menu/${id}`);
      showToast('Menu item deleted');
      fetchMenu();
    } catch (err) {
      showToast('Failed to delete item');
    }
  };

  const filtered = menuItems.filter((i) => {
    return (
      !searchTerm ||
      i.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.category?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Menu Catalog Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Add new kitchen offerings, set pricing, food categories, and meal descriptions.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="bg-orange-500 hover:bg-orange-400 text-slate-950 font-black px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-orange-950/30 flex items-center gap-2 text-xs sm:text-sm cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Food Item
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search dish name, category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
          />
        </div>
      </div>

      {/* Menu Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((item) => (
          <div key={item._id} className="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 flex flex-col justify-between shadow-xl">
            <div>
              <div className="relative h-40 rounded-2xl overflow-hidden mb-3 bg-slate-950">
                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${item.isVeg ? 'bg-emerald-500 text-slate-950' : 'bg-red-500 text-white'}`}>
                    {item.isVeg ? 'VEG' : 'NON-VEG'}
                  </span>
                  {item.isSpecial && (
                    <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black flex items-center gap-1">
                      <Flame className="w-3 h-3 fill-slate-950" />
                      SPECIAL
                    </span>
                  )}
                </div>
                <div className="absolute bottom-2.5 right-2.5 bg-slate-950/90 px-3 py-1 rounded-xl text-emerald-400 font-black text-sm border border-slate-700">
                  ₹{item.price}
                </div>
              </div>

              <h4 className="font-bold text-white text-base">{item.name}</h4>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
              <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
                <span>Category: <strong className="text-slate-300">{item.category}</strong></span>
                <span>Prep: <strong className="text-slate-300">{item.preparationTime || '8m'}</strong></span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
              <span className={`text-xs font-bold ${item.isAvailable ? 'text-emerald-400' : 'text-rose-400'}`}>
                {item.isAvailable ? '• In Stock' : '• Sold Out'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenEdit(item)}
                  className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <HoldToDeleteButton
                  compact
                  itemTitle={item.name}
                  onConfirmDelete={() => handleDeleteItem(item._id)}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <UtensilsCrossed className="w-5 h-5 text-orange-400" />
              {editingItem ? 'Edit Food Dish' : 'Add New Food Item'}
            </h3>

            <form onSubmit={handleSaveItem} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Description</label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-orange-500"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Fast Food">Fast Food</option>
                    <option value="Meals">Meals</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Desserts">Desserts</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Diet Type</label>
                  <select
                    value={form.isVeg ? 'true' : 'false'}
                    onChange={(e) => setForm({ ...form, isVeg: e.target.value === 'true' })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-orange-500"
                  >
                    <option value="true">Veg (Vegetarian)</option>
                    <option value="false">Non-Veg</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Prep Duration</label>
                  <input
                    type="text"
                    value={form.preparationTime}
                    onChange={(e) => setForm({ ...form, preparationTime: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Image URL</label>
                <input
                  type="url"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-orange-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-400 text-slate-950 font-black text-xs rounded-xl cursor-pointer"
                >
                  Save Food Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CanteenMenuPage;
