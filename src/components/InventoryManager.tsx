import React, { useState } from 'react';
import { Fragrance } from '../types';
import { db } from '../utils/cryptoStorage';
import { exportInventoryToExcel } from '../utils/excelExporter';
import {
  Package,
  Search,
  Plus,
  Minus,
  AlertTriangle,
  Download,
  PlusCircle,
  Sparkles,
  Check,
  X,
  Edit2,
  Trash2,
  Tag,
  Flame,
  CheckCircle2,
  FolderPlus
} from 'lucide-react';

interface InventoryManagerProps {
  fragrances: Fragrance[];
  onRefreshFragrances: () => void;
}

export const InventoryManager: React.FC<InventoryManagerProps> = ({
  fragrances,
  onRefreshFragrances,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Add Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newNumber, setNewNumber] = useState<number>(fragrances.length + 1);
  const [newFragName, setNewFragName] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newCategory, setNewCategory] = useState<string>('Fresh');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [isCustomCategoryMode, setIsCustomCategoryMode] = useState(false);
  const [newGender, setNewGender] = useState<Fragrance['gender']>('Unisex');
  const [newDescription, setNewDescription] = useState('');
  const [newIsPopular, setNewIsPopular] = useState(false);
  const [initialStock20, setInitialStock20] = useState(25);
  const [initialStock30, setInitialStock30] = useState(20);
  const [initialStock50, setInitialStock50] = useState(15);
  const [initialStock100, setInitialStock100] = useState(10);

  // Edit Modal State
  const [editingFragrance, setEditingFragrance] = useState<Fragrance | null>(null);
  const [editNumber, setEditNumber] = useState<number>(1);
  const [editFragName, setEditFragName] = useState('');
  const [editBrand, setEditBrand] = useState('');
  const [editCategory, setEditCategory] = useState<string>('Fresh');
  const [editCustomCategoryMode, setEditCustomCategoryMode] = useState(false);
  const [editCustomCategoryInput, setEditCustomCategoryInput] = useState('');
  const [editGender, setEditGender] = useState<Fragrance['gender']>('Unisex');
  const [editDescription, setEditDescription] = useState('');
  const [editIsPopular, setEditIsPopular] = useState(false);
  const [editStock20, setEditStock20] = useState(0);
  const [editStock30, setEditStock30] = useState(0);
  const [editStock50, setEditStock50] = useState(0);
  const [editStock100, setEditStock100] = useState(0);

  // Delete Confirmation State
  const [deletingFragrance, setDeletingFragrance] = useState<Fragrance | null>(null);

  // Category Management Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [brandNewCategoryName, setBrandNewCategoryName] = useState('');

  // Extract all dynamic categories
  const defaultCategories = ['Fresh', 'Oud', 'Gourmand', 'Floral', 'Woody', 'Oriental', 'Citrus', 'Aromatic'];
  const dynamicCategories = Array.from(
    new Set([...defaultCategories, ...fragrances.map(f => f.category).filter(Boolean)])
  );
  const filterCategories = ['All', 'Popular', ...dynamicCategories];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const filteredFragrances = fragrances.filter(f => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      f.name.toLowerCase().includes(q) ||
      f.number.toString().includes(q) ||
      (f.originalBrand && f.originalBrand.toLowerCase().includes(q)) ||
      (f.description && f.description.toLowerCase().includes(q));

    let matchesCategory = true;
    if (selectedCategory === 'Popular') {
      matchesCategory = !!f.isPopular;
    } else if (selectedCategory !== 'All') {
      matchesCategory = f.category === selectedCategory;
    }

    const totalStock = f.stock['20ml'] + f.stock['30ml'] + f.stock['50ml'] + f.stock['100ml'];
    const isLow = showLowStockOnly ? (totalStock < 25 || f.stock['20ml'] < 5 || f.stock['30ml'] < 5) : true;

    return matchesSearch && matchesCategory && isLow;
  });

  const handleStockChange = (
    fragranceId: string,
    size: '20ml' | '30ml' | '50ml' | '100ml',
    delta: number
  ) => {
    const frag = fragrances.find(f => f.id === fragranceId);
    if (!frag) return;
    const current = frag.stock[size] || 0;
    const newQty = Math.max(0, current + delta);
    db.updateFragranceStock(fragranceId, size, newQty);
    onRefreshFragrances();
  };

  const handleDirectStockChange = (
    fragranceId: string,
    size: '20ml' | '30ml' | '50ml' | '100ml',
    val: string
  ) => {
    const newQty = Math.max(0, parseInt(val) || 0);
    db.updateFragranceStock(fragranceId, size, newQty);
    onRefreshFragrances();
  };

  const openAddModal = () => {
    const maxNum = fragrances.reduce((max, f) => Math.max(max, f.number || 0), 0);
    setNewNumber(maxNum + 1);
    setNewFragName('');
    setNewBrand('');
    setNewCategory('Fresh');
    setCustomCategoryInput('');
    setIsCustomCategoryMode(false);
    setNewGender('Unisex');
    setNewDescription('');
    setNewIsPopular(false);
    setInitialStock20(25);
    setInitialStock30(20);
    setInitialStock50(15);
    setInitialStock100(10);
    setIsAddModalOpen(true);
  };

  const handleAddNewFragrance = () => {
    if (!newFragName.trim()) {
      alert('Please enter a fragrance name');
      return;
    }

    const finalCategory = isCustomCategoryMode && customCategoryInput.trim()
      ? customCategoryInput.trim()
      : newCategory;

    const newFrag: Fragrance = {
      id: 'f-custom-' + Date.now(),
      number: Number(newNumber) || fragrances.length + 1,
      name: newFragName.trim(),
      originalBrand: newBrand.trim() || undefined,
      category: finalCategory,
      gender: newGender,
      description: newDescription.trim() || undefined,
      isPopular: newIsPopular,
      stock: {
        '20ml': Math.max(0, Number(initialStock20) || 0),
        '30ml': Math.max(0, Number(initialStock30) || 0),
        '50ml': Math.max(0, Number(initialStock50) || 0),
        '100ml': Math.max(0, Number(initialStock100) || 0),
      },
    };

    db.addFragrance(newFrag);
    setIsAddModalOpen(false);
    onRefreshFragrances();
    showToast(`Added "${newFrag.name}" to catalog!`);
  };

  const openEditModal = (frag: Fragrance) => {
    setEditingFragrance(frag);
    setEditNumber(frag.number);
    setEditFragName(frag.name);
    setEditBrand(frag.originalBrand || '');
    setEditCategory(frag.category);
    setEditCustomCategoryMode(false);
    setEditCustomCategoryInput('');
    setEditGender(frag.gender);
    setEditDescription(frag.description || '');
    setEditIsPopular(!!frag.isPopular);
    setEditStock20(frag.stock['20ml'] || 0);
    setEditStock30(frag.stock['30ml'] || 0);
    setEditStock50(frag.stock['50ml'] || 0);
    setEditStock100(frag.stock['100ml'] || 0);
  };

  const handleSaveEditFragrance = () => {
    if (!editingFragrance || !editFragName.trim()) return;

    const finalCategory = editCustomCategoryMode && editCustomCategoryInput.trim()
      ? editCustomCategoryInput.trim()
      : editCategory;

    const updatedFrag: Fragrance = {
      ...editingFragrance,
      number: Number(editNumber) || editingFragrance.number,
      name: editFragName.trim(),
      originalBrand: editBrand.trim() || undefined,
      category: finalCategory,
      gender: editGender,
      description: editDescription.trim() || undefined,
      isPopular: editIsPopular,
      stock: {
        '20ml': Math.max(0, Number(editStock20) || 0),
        '30ml': Math.max(0, Number(editStock30) || 0),
        '50ml': Math.max(0, Number(editStock50) || 0),
        '100ml': Math.max(0, Number(editStock100) || 0),
      },
    };

    db.updateFragrance(updatedFrag);
    setEditingFragrance(null);
    onRefreshFragrances();
    showToast(`Updated "${updatedFrag.name}" in catalog!`);
  };

  const handleDeleteConfirm = () => {
    if (!deletingFragrance) return;
    db.deleteFragrance(deletingFragrance.id);
    const deletedName = deletingFragrance.name;
    setDeletingFragrance(null);
    onRefreshFragrances();
    showToast(`Removed "${deletedName}" from catalog.`);
  };

  const handleAddCategoryQuick = () => {
    if (!brandNewCategoryName.trim()) return;
    const cat = brandNewCategoryName.trim();
    setIsCategoryModalOpen(false);
    setBrandNewCategoryName('');
    setSelectedCategory(cat);
    showToast(`Created category "${cat}". You can now assign fragrances to it.`);
  };

  // Inventory Totals
  const totalBottles = fragrances.reduce((sum, f) => {
    return sum + f.stock['20ml'] + f.stock['30ml'] + f.stock['50ml'] + f.stock['100ml'];
  }, 0);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#5A5A40] text-white font-bold text-xs shadow-2xl animate-bounce">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Catalogue Items</p>
            <p className="text-2xl font-bold font-cinzel text-[#1a1a1a] mt-0.5">{fragrances.length}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#5A5A40] text-white">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Total Stock</p>
            <p className="text-2xl font-bold font-cinzel text-[#5A5A40] mt-0.5">{totalBottles}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#f8f7f2] border border-[#d1d1c4] text-[#5A5A40]">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Categories</p>
            <p className="text-2xl font-bold font-cinzel text-[#1a1a1a] mt-0.5">{dynamicCategories.length}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#f8f7f2] border border-[#d1d1c4] text-[#5A5A40]">
            <Tag className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Low Stock Alerts</p>
            <p className="text-2xl font-bold font-cinzel text-rose-600 mt-0.5">
              {fragrances.filter(f => f.stock['20ml'] < 5 || f.stock['30ml'] < 5 || f.stock['50ml'] < 5 || f.stock['100ml'] < 5).length}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Action and Filter Controls */}
      <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Search fragrance, brand, notes or #..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#f8f7f2] border border-[#d1d1c4] rounded-2xl text-[#1a1a1a] placeholder-gray-400 focus:outline-none focus:border-[#5A5A40] focus:bg-white transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={() => setShowLowStockOnly(!showLowStockOnly)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                showLowStockOnly
                  ? 'bg-rose-50 text-rose-700 border-rose-200 shadow-sm'
                  : 'bg-[#f8f7f2] text-gray-600 border-[#d1d1c4] hover:bg-stone-200'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
              Low Stock Only
            </button>

            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#f8f7f2] hover:bg-stone-200 text-stone-700 border border-[#d1d1c4] text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5 text-[#5A5A40]" />
              New Category
            </button>

            <button
              onClick={() => exportInventoryToExcel(fragrances)}
              className="px-3.5 py-2 rounded-xl bg-[#f8f7f2] hover:bg-stone-200 text-stone-700 border border-[#d1d1c4] text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#5A5A40]" />
              Export Excel
            </button>

            <button
              onClick={openAddModal}
              className="px-4 py-2 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white font-bold text-xs flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Add to Catalogue
            </button>
          </div>
        </div>

        {/* Dynamic Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
          {filterCategories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#5A5A40] text-white shadow-sm'
                  : 'bg-[#f8f7f2] text-gray-600 border border-[#e5e5e5] hover:bg-stone-200'
              }`}
            >
              {cat === 'Popular' && <Flame className="w-3 h-3 inline mr-1 text-amber-500" />}
              {cat}
            </button>
          ))}
        </div>

        {/* Inventory / Catalogue List Table */}
        <div className="overflow-x-auto rounded-2xl border border-[#e5e5e5]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#f8f7f2] text-[#1a1a1a] border-b border-[#e5e5e5] font-cinzel">
                <th className="p-3.5 w-10 text-center font-bold">#</th>
                <th className="p-3.5 font-bold">Fragrance Profile & Brand</th>
                <th className="p-3.5 font-bold">Category & Gender</th>
                <th className="p-3.5 text-center font-bold">20 ML (₹249)</th>
                <th className="p-3.5 text-center font-bold">30 ML (₹399)</th>
                <th className="p-3.5 text-center font-bold">50 ML (₹599)</th>
                <th className="p-3.5 text-center font-bold">100 ML (₹999)</th>
                <th className="p-3.5 text-center font-bold">Total Stock</th>
                <th className="p-3.5 text-center font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e5e5] text-gray-700">
              {filteredFragrances.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-gray-400">
                    No fragrances found matching your search. Click "Add to Catalogue" to register a new scent.
                  </td>
                </tr>
              ) : (
                filteredFragrances.map(f => {
                  const totalUnits = f.stock['20ml'] + f.stock['30ml'] + f.stock['50ml'] + f.stock['100ml'];
                  return (
                    <tr key={f.id} className="hover:bg-stone-50 transition">
                      <td className="p-3.5 text-center font-mono text-gray-400 font-bold">{f.number}</td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-[#1a1a1a] text-sm">{f.name}</p>
                          {f.isPopular && (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-0.5">
                              <Flame className="w-2.5 h-2.5 text-amber-600" /> Best Seller
                            </span>
                          )}
                        </div>
                        {f.originalBrand && (
                          <p className="text-[11px] text-gray-500">Insp: <span className="font-medium text-gray-700">{f.originalBrand}</span></p>
                        )}
                        {f.description && (
                          <p className="text-[10px] text-gray-400 italic truncate max-w-xs">{f.description}</p>
                        )}
                      </td>
                      <td className="p-3.5 space-y-1">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#f8f7f2] text-[#5A5A40] border border-[#d1d1c4]">
                          {f.category}
                        </span>
                        <span className="inline-block ml-1 px-2 py-0.5 rounded-full text-[10px] text-gray-500 bg-gray-50 border border-gray-200">
                          {f.gender}
                        </span>
                      </td>

                      {/* Stock controls per size */}
                      {(['20ml', '30ml', '50ml', '100ml'] as const).map(size => {
                        const stockVal = f.stock[size];
                        const isLow = stockVal < 5;
                        return (
                          <td key={size} className="p-2 text-center">
                            <div className="inline-flex items-center gap-1 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl p-1">
                              <button
                                onClick={() => handleStockChange(f.id, size, -1)}
                                className="p-1 hover:bg-stone-200 text-gray-600 hover:text-black rounded-lg cursor-pointer transition"
                                title="Decrease stock"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <input
                                type="number"
                                value={stockVal}
                                onChange={e => handleDirectStockChange(f.id, size, e.target.value)}
                                className={`w-10 text-center text-xs font-mono font-bold bg-transparent focus:outline-none ${
                                  isLow ? 'text-rose-600 font-extrabold' : 'text-[#1a1a1a]'
                                }`}
                              />
                              <button
                                onClick={() => handleStockChange(f.id, size, 1)}
                                className="p-1 hover:bg-stone-200 text-gray-600 hover:text-black rounded-lg cursor-pointer transition"
                                title="Increase stock"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </td>
                        );
                      })}

                      <td className="p-3.5 text-center font-mono font-bold text-[#5A5A40] text-sm">
                        {totalUnits}
                      </td>

                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openEditModal(f)}
                            className="p-1.5 rounded-xl bg-[#f8f7f2] hover:bg-stone-200 border border-[#d1d1c4] text-[#5A5A40] transition cursor-pointer"
                            title="Edit Catalogue Details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingFragrance(f)}
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 transition cursor-pointer"
                            title="Delete Fragrance"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Custom Fragrance Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg bg-white border border-[#e5e5e5] rounded-3xl p-5 sm:p-6 text-[#1a1a1a] space-y-4 shadow-2xl my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#e5e5e5]">
              <div>
                <h3 className="font-bold text-base font-cinzel text-[#1a1a1a]">
                  Add New Catalogue Item
                </h3>
                <p className="text-xs text-gray-500">Register a new inspired fragrance profile</p>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-black cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-4 gap-2">
                <div className="col-span-1">
                  <label className="block text-gray-500 font-medium mb-1">Number (#)</label>
                  <input
                    type="number"
                    value={newNumber}
                    onChange={e => setNewNumber(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono font-bold text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-gray-500 font-medium mb-1">Fragrance Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Royal Amber Velvet"
                    value={newFragName}
                    onChange={e => setNewFragName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] font-semibold focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-500 font-medium mb-1">Inspiration / Original Brand (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Maison Francis Kurkdjian Baccarat Rouge 540"
                  value={newBrand}
                  onChange={e => setNewBrand(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-gray-500 font-medium">Category</label>
                    <button
                      type="button"
                      onClick={() => setIsCustomCategoryMode(!isCustomCategoryMode)}
                      className="text-[10px] text-[#5A5A40] font-bold underline cursor-pointer"
                    >
                      {isCustomCategoryMode ? 'Choose Existing' : '+ Custom Category'}
                    </button>
                  </div>
                  {isCustomCategoryMode ? (
                    <input
                      type="text"
                      placeholder="Type category..."
                      value={customCategoryInput}
                      onChange={e => setCustomCategoryInput(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#5A5A40] rounded-xl text-[#1a1a1a] focus:outline-none"
                    />
                  ) : (
                    <select
                      value={newCategory}
                      onChange={e => setNewCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    >
                      {dynamicCategories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-gray-500 font-medium mb-1">Gender Classification</label>
                  <select
                    value={newGender}
                    onChange={e => setNewGender(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                  >
                    <option value="Unisex">Unisex</option>
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-500 font-medium mb-1">Scent Notes / Olfactory Description (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Top: Bergamot, Pink Pepper; Heart: Damask Rose; Base: Amber, Cedarwood"
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="newIsPopular"
                  checked={newIsPopular}
                  onChange={e => setNewIsPopular(e.target.checked)}
                  className="w-4 h-4 rounded text-[#5A5A40] focus:ring-[#5A5A40] cursor-pointer"
                />
                <label htmlFor="newIsPopular" className="text-gray-700 font-bold flex items-center gap-1 cursor-pointer">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  Feature as Best Seller / Highlighted Fragrance
                </label>
              </div>

              {/* Initial Stock Breakdown */}
              <div className="space-y-1.5 pt-2 border-t border-[#e5e5e5]">
                <label className="block text-gray-500 font-bold">Initial Inventory Stock by Size</label>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <span className="block text-[10px] text-gray-500 font-semibold mb-1 text-center">20 ML</span>
                    <input
                      type="number"
                      value={initialStock20}
                      onChange={e => setInitialStock20(Number(e.target.value))}
                      className="w-full p-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] text-gray-500 font-semibold mb-1 text-center">30 ML</span>
                    <input
                      type="number"
                      value={initialStock30}
                      onChange={e => setInitialStock30(Number(e.target.value))}
                      className="w-full p-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] text-gray-500 font-semibold mb-1 text-center">50 ML</span>
                    <input
                      type="number"
                      value={initialStock50}
                      onChange={e => setInitialStock50(Number(e.target.value))}
                      className="w-full p-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] text-gray-500 font-semibold mb-1 text-center">100 ML</span>
                    <input
                      type="number"
                      value={initialStock100}
                      onChange={e => setInitialStock100(Number(e.target.value))}
                      className="w-full p-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e5e5e5]">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#f8f7f2] border border-[#d1d1c4] text-stone-700 text-xs font-bold cursor-pointer hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                onClick={handleAddNewFragrance}
                className="px-5 py-2 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Check className="w-4 h-4" />
                Save to Catalogue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Fragrance Modal */}
      {editingFragrance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg bg-white border border-[#e5e5e5] rounded-3xl p-5 sm:p-6 text-[#1a1a1a] space-y-4 shadow-2xl my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#e5e5e5]">
              <div>
                <h3 className="font-bold text-base font-cinzel text-[#1a1a1a]">
                  Edit Catalogue Item
                </h3>
                <p className="text-xs text-gray-500">Update fragrance details, brand inspiration & stock</p>
              </div>
              <button onClick={() => setEditingFragrance(null)} className="text-gray-400 hover:text-black cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-4 gap-2">
                <div className="col-span-1">
                  <label className="block text-gray-500 font-medium mb-1">Number (#)</label>
                  <input
                    type="number"
                    value={editNumber}
                    onChange={e => setEditNumber(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono font-bold text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-gray-500 font-medium mb-1">Fragrance Name *</label>
                  <input
                    type="text"
                    value={editFragName}
                    onChange={e => setEditFragName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] font-semibold focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-500 font-medium mb-1">Inspiration / Original Brand</label>
                <input
                  type="text"
                  placeholder="e.g. Dior Sauvage"
                  value={editBrand}
                  onChange={e => setEditBrand(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-gray-500 font-medium">Category</label>
                    <button
                      type="button"
                      onClick={() => setEditCustomCategoryMode(!editCustomCategoryMode)}
                      className="text-[10px] text-[#5A5A40] font-bold underline cursor-pointer"
                    >
                      {editCustomCategoryMode ? 'Choose Existing' : '+ Custom Category'}
                    </button>
                  </div>
                  {editCustomCategoryMode ? (
                    <input
                      type="text"
                      placeholder="Type category..."
                      value={editCustomCategoryInput}
                      onChange={e => setEditCustomCategoryInput(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#5A5A40] rounded-xl text-[#1a1a1a] focus:outline-none"
                    />
                  ) : (
                    <select
                      value={editCategory}
                      onChange={e => setEditCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    >
                      {dynamicCategories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-gray-500 font-medium mb-1">Gender Classification</label>
                  <select
                    value={editGender}
                    onChange={e => setEditGender(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                  >
                    <option value="Unisex">Unisex</option>
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-500 font-medium mb-1">Scent Notes / Olfactory Description</label>
                <textarea
                  rows={2}
                  placeholder="Notes description..."
                  value={editDescription}
                  onChange={e => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="editIsPopular"
                  checked={editIsPopular}
                  onChange={e => setEditIsPopular(e.target.checked)}
                  className="w-4 h-4 rounded text-[#5A5A40] focus:ring-[#5A5A40] cursor-pointer"
                />
                <label htmlFor="editIsPopular" className="text-gray-700 font-bold flex items-center gap-1 cursor-pointer">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  Feature as Best Seller / Highlighted Fragrance
                </label>
              </div>

              {/* Stock Breakdown */}
              <div className="space-y-1.5 pt-2 border-t border-[#e5e5e5]">
                <label className="block text-gray-500 font-bold">Stock Quantities</label>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <span className="block text-[10px] text-gray-500 font-semibold mb-1 text-center">20 ML</span>
                    <input
                      type="number"
                      value={editStock20}
                      onChange={e => setEditStock20(Number(e.target.value))}
                      className="w-full p-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] text-gray-500 font-semibold mb-1 text-center">30 ML</span>
                    <input
                      type="number"
                      value={editStock30}
                      onChange={e => setEditStock30(Number(e.target.value))}
                      className="w-full p-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] text-gray-500 font-semibold mb-1 text-center">50 ML</span>
                    <input
                      type="number"
                      value={editStock50}
                      onChange={e => setEditStock50(Number(e.target.value))}
                      className="w-full p-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] text-gray-500 font-semibold mb-1 text-center">100 ML</span>
                    <input
                      type="number"
                      value={editStock100}
                      onChange={e => setEditStock100(Number(e.target.value))}
                      className="w-full p-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-center font-mono text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e5e5e5]">
              <button
                onClick={() => setEditingFragrance(null)}
                className="px-4 py-2 rounded-xl bg-[#f8f7f2] border border-[#d1d1c4] text-stone-700 text-xs font-bold cursor-pointer hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEditFragrance}
                className="px-5 py-2 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Check className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingFragrance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white border border-[#e5e5e5] rounded-3xl p-6 text-[#1a1a1a] space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#1a1a1a] font-cinzel">Delete Fragrance</h4>
                <p className="text-xs text-gray-500">Remove from active catalogue</p>
              </div>
            </div>
            <p className="text-xs text-gray-700">
              Are you sure you want to delete <strong className="text-[#1a1a1a] font-semibold">"{deletingFragrance.name}"</strong> (#{deletingFragrance.number})? This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e5e5e5]">
              <button
                onClick={() => setDeletingFragrance(null)}
                className="px-4 py-2 rounded-xl bg-[#f8f7f2] border border-[#d1d1c4] text-stone-700 text-xs font-bold cursor-pointer hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Category Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white border border-[#e5e5e5] rounded-3xl p-6 text-[#1a1a1a] space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-[#e5e5e5]">
              <div className="flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-[#5A5A40]" />
                <h4 className="font-bold text-sm text-[#1a1a1a] font-cinzel">New Catalog Category</h4>
              </div>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-gray-400 hover:text-black cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <label className="block text-gray-500 font-medium">Category Name</label>
              <input
                type="text"
                placeholder="e.g. Attar / Pure Concentrates, Leather, Musk"
                value={brandNewCategoryName}
                onChange={e => setBrandNewCategoryName(e.target.value)}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e5e5e5]">
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#f8f7f2] border border-[#d1d1c4] text-stone-700 text-xs font-bold cursor-pointer hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                onClick={handleAddCategoryQuick}
                className="px-4 py-2 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                Add Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
