import React, { useState } from 'react';
import { ComboOffer, Fragrance, OrderItem } from '../types';
import { COMBO_OFFERS } from '../data/catalog';
import { calculateItemTax, formatCurrency } from '../utils/taxCalculator';
import { X, Gift, Check, Sparkles, Truck, Search } from 'lucide-react';

interface ComboSelectorModalProps {
  fragrances: Fragrance[];
  onClose: () => void;
  onAddCombo: (item: OrderItem) => void;
}

export const ComboSelectorModal: React.FC<ComboSelectorModalProps> = ({
  fragrances,
  onClose,
  onAddCombo,
}) => {
  const [selectedCombo, setSelectedCombo] = useState<ComboOffer>(COMBO_OFFERS[1]); // Default 30ml + 30ml
  // Slot selection map: slotIndex -> fragranceName
  const [selectedSlotFragrances, setSelectedSlotFragrances] = useState<Record<number, string>>({
    0: fragrances[11]?.name || 'Aventus Creed',
    1: fragrances[39]?.name || 'Dior Sauvage',
  });
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  // Handle choosing a different combo
  const handleSelectComboOffer = (combo: ComboOffer) => {
    setSelectedCombo(combo);
    setActiveSlotIndex(0);
    // Preset default fragrances for the slots
    const defaults: Record<number, string> = {};
    combo.slots.forEach((_, idx) => {
      defaults[idx] = fragrances[idx % fragrances.length]?.name || 'Aventus Creed';
    });
    setSelectedSlotFragrances(defaults);
  };

  const handleSelectFragranceForSlot = (fragName: string) => {
    setSelectedSlotFragrances(prev => ({
      ...prev,
      [activeSlotIndex]: fragName,
    }));
    // Auto advance to next slot if available
    if (activeSlotIndex < selectedCombo.slots.length - 1) {
      setActiveSlotIndex(activeSlotIndex + 1);
    }
  };

  const filteredFragrances = fragrances.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (f.originalBrand && f.originalBrand.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCat = categoryFilter === 'All' || f.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const handleConfirmAdd = () => {
    const bottles = selectedCombo.slots.map((slot, index) => ({
      slotLabel: slot.label,
      size: slot.size,
      fragranceName: selectedSlotFragrances[index] || fragrances[0].name,
    }));

    const tax = calculateItemTax(selectedCombo.price, 1);

    const orderItem: OrderItem = {
      id: 'item-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      fragranceId: 'combo-' + selectedCombo.id,
      fragranceName: selectedCombo.title,
      size: 'combo',
      unitPrice: selectedCombo.price,
      quantity: 1,
      taxableAmount: tax.taxableAmount,
      cgstAmount: tax.cgstAmount,
      sgstAmount: tax.sgstAmount,
      totalAmount: selectedCombo.price,
      comboDetails: {
        comboId: selectedCombo.id,
        comboTitle: selectedCombo.title,
        bottles,
      },
    };

    onAddCombo(orderItem);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white border border-[#e5e5e5] rounded-3xl shadow-2xl overflow-hidden text-[#1a1a1a] my-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 bg-[#f8f7f2] border-b border-[#d1d1c4]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#5A5A40] text-white">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold font-cinzel text-[#1a1a1a]">
                Special Combo Offers & Sets
              </h2>
              <p className="text-xs text-gray-500">
                Pick an offer and customize the fragrance for each bottle slot
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white border border-[#d1d1c4] text-gray-500 hover:text-black hover:bg-stone-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-0 divide-y md:divide-y-0 md:divide-x divide-[#e5e5e5] max-h-[75vh] overflow-y-auto">
          {/* Left Column: Combo List */}
          <div className="md:col-span-5 p-4 space-y-2.5 bg-[#f8f7f2]/50 overflow-y-auto max-h-[75vh]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-1 block">
              Select Combo Deal
            </span>
            {COMBO_OFFERS.map((combo) => {
              const isSelected = selectedCombo.id === combo.id;
              return (
                <div
                  key={combo.id}
                  onClick={() => handleSelectComboOffer(combo)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#5A5A40] border-[#5A5A40] text-white shadow-md'
                      : 'bg-white border-[#e5e5e5] hover:border-[#5A5A40]/40 text-[#1a1a1a] hover:bg-stone-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className={`font-bold text-sm ${isSelected ? 'text-white' : 'text-[#1a1a1a]'}`}>{combo.title}</h4>
                        {combo.isTopRecommended && (
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5 ${
                            isSelected ? 'bg-white text-[#5A5A40]' : 'bg-[#5A5A40] text-white'
                          }`}>
                            <Sparkles className="w-2.5 h-2.5" /> TOP PICK
                          </span>
                        )}
                      </div>
                      <p className={`text-xs mt-0.5 ${isSelected ? 'text-white/80' : 'text-gray-500'}`}>{combo.summary}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`font-bold text-base font-cinzel ${isSelected ? 'text-white' : 'text-[#5A5A40]'}`}>
                        {formatCurrency(combo.price)}
                      </span>
                    </div>
                  </div>

                  <div className={`mt-2 pt-2 border-t flex items-center justify-between text-[11px] ${
                    isSelected ? 'border-white/20 text-white/80' : 'border-gray-100 text-gray-500'
                  }`}>
                    <span>
                      {combo.slots.length} Bottles in set
                    </span>
                    {combo.freeDelivery ? (
                      <span className={`font-medium flex items-center gap-1 ${isSelected ? 'text-emerald-200' : 'text-emerald-600'}`}>
                        <Truck className="w-3 h-3" /> Free Delivery
                      </span>
                    ) : (
                      <span>
                        +₹150 standard delivery
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Slot Selection & Fragrance Picker */}
          <div className="md:col-span-7 p-4 sm:p-5 flex flex-col justify-between overflow-y-auto max-h-[75vh] bg-white">
            <div className="space-y-4">
              {/* Selected Combo Header Banner */}
              <div className="p-3.5 rounded-2xl bg-[#f8f7f2] border border-[#d1d1c4] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[#5A5A40] font-cinzel text-base">
                    {selectedCombo.title}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Total: {formatCurrency(selectedCombo.price)} (Incl. 18% GST) {selectedCombo.freeDelivery ? '• Free Delivery' : ''}
                  </p>
                </div>
                <div className="px-3 py-1 rounded-xl bg-[#5A5A40] text-white font-bold text-xs">
                  {selectedCombo.slots.length} Slots
                </div>
              </div>

              {/* Slot Tabs */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block mb-2">
                  Configure Bottles for this Combo:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {selectedCombo.slots.map((slot, idx) => {
                    const isSlotActive = activeSlotIndex === idx;
                    const assignedName = selectedSlotFragrances[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSlotIndex(idx)}
                        className={`p-2.5 rounded-2xl text-left border transition-all cursor-pointer ${
                          isSlotActive
                            ? 'bg-[#5A5A40] text-white border-[#5A5A40] shadow-sm'
                            : 'bg-[#f8f7f2] border-[#e5e5e5] hover:border-[#5A5A40]/40 text-[#1a1a1a]'
                        }`}
                      >
                        <div className={`flex items-center justify-between text-[11px] font-bold mb-1 ${
                          isSlotActive ? 'text-white' : 'text-[#5A5A40]'
                        }`}>
                          <span>Bottle #{idx + 1} ({slot.size.toUpperCase()})</span>
                          {assignedName && <Check className={`w-3 h-3 ${isSlotActive ? 'text-white' : 'text-emerald-600'}`} />}
                        </div>
                        <p className={`text-xs font-semibold truncate ${isSlotActive ? 'text-white' : 'text-[#1a1a1a]'}`}>
                          {assignedName || 'Select Fragrance'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fragrance Search & Filter */}
              <div className="space-y-2 pt-2 border-t border-[#e5e5e5]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#5A5A40]">
                    Pick perfume for <span className="underline">Bottle #{activeSlotIndex + 1}</span>:
                  </span>
                  <div className="relative w-44">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search perfume..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-full pl-8 pr-2 py-1 text-xs bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                    />
                  </div>
                </div>

                {/* Fragrance Quick Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1 bg-[#f8f7f2] rounded-2xl border border-[#e5e5e5]">
                  {filteredFragrances.map(f => {
                    const isSelectedInActiveSlot = selectedSlotFragrances[activeSlotIndex] === f.name;
                    return (
                      <div
                        key={f.id}
                        onClick={() => handleSelectFragranceForSlot(f.name)}
                        className={`p-2 rounded-xl cursor-pointer text-left text-xs border transition ${
                          isSelectedInActiveSlot
                            ? 'bg-[#5A5A40] border-[#5A5A40] text-white font-semibold'
                            : 'bg-white border-[#e5e5e5] hover:bg-stone-50 text-[#1a1a1a]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="truncate">{f.number}. {f.name}</span>
                          {isSelectedInActiveSlot && <Check className="w-3 h-3 text-white flex-shrink-0" />}
                        </div>
                        {f.originalBrand && (
                          <span className={`text-[10px] block truncate ${isSelectedInActiveSlot ? 'text-white/80' : 'text-gray-400'}`}>
                            Insp. {f.originalBrand}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Add Button */}
            <div className="pt-4 mt-4 border-t border-[#e5e5e5] flex items-center justify-between gap-3">
              <div className="text-xs text-gray-500">
                <span>Selected: </span>
                <strong className="text-[#5A5A40]">{selectedCombo.title}</strong> ({formatCurrency(selectedCombo.price)})
              </div>
              <button
                type="button"
                onClick={handleConfirmAdd}
                className="px-5 py-2.5 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white font-bold text-sm shadow-sm transition active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <Gift className="w-4 h-4" />
                Add Combo to Invoice
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
