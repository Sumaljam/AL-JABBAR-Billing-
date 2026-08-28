import React, { useState } from 'react';
import { Customer, Invoice } from '../types';
import { formatCurrency } from '../utils/taxCalculator';
import { exportCustomersToExcel } from '../utils/excelExporter';
import { db } from '../utils/cryptoStorage';
import {
  Users,
  Search,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  Download,
  Share2,
  Receipt,
  Edit2,
  Trash2,
  Plus,
  Eye,
  Check,
  X,
  Sparkles
} from 'lucide-react';

interface CustomerDirectoryProps {
  customers: Customer[];
  invoices: Invoice[];
  onSelectCustomerForPOS: (customer: Customer) => void;
  onRefreshCustomers: () => void;
}

export const CustomerDirectory: React.FC<CustomerDirectoryProps> = ({
  customers,
  invoices,
  onSelectCustomerForPOS,
  onRefreshCustomers,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Customer>>({});

  // Filter customers
  const filteredCustomers = customers.filter(c => {
    const q = searchTerm.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.city && c.city.toLowerCase().includes(q))
    );
  });

  // Analytics metrics
  const totalCustomers = customers.length;
  const totalRevenue = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
  const avgSpend = totalCustomers > 0 ? totalRevenue / totalCustomers : 0;

  const handleEditClick = (customer: Customer) => {
    setSelectedCustomer(customer);
    setEditForm({ ...customer });
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (!selectedCustomer || !editForm.phone) return;
    const updated: Customer = {
      ...selectedCustomer,
      name: editForm.name || selectedCustomer.name,
      phone: editForm.phone || selectedCustomer.phone,
      address: editForm.address,
      city: editForm.city,
      pincode: editForm.pincode,
      notes: editForm.notes,
    };
    db.updateCustomer(updated);
    setIsEditing(false);
    setSelectedCustomer(updated);
    onRefreshCustomers();
  };

  const handleDeleteCustomer = (id: string) => {
    if (confirm('Are you sure you want to delete this customer record?')) {
      db.deleteCustomer(id);
      setSelectedCustomer(null);
      onRefreshCustomers();
    }
  };

  // Get past invoices for the selected customer
  const customerInvoices = selectedCustomer 
    ? invoices.filter(inv => inv.customerPhone.replace(/\D/g, '') === selectedCustomer.phone.replace(/\D/g, ''))
    : [];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-4">
      {/* Header & Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center gap-3.5 shadow-sm">
          <div className="p-3 rounded-2xl bg-[#5A5A40] text-white">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Total Saved Clients</p>
            <p className="text-2xl font-bold font-cinzel text-[#1a1a1a] mt-0.5">{totalCustomers}</p>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center gap-3.5 shadow-sm">
          <div className="p-3 rounded-2xl bg-[#f8f7f2] border border-[#d1d1c4] text-[#5A5A40]">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Lifetime Client Spend</p>
            <p className="text-2xl font-bold font-cinzel text-[#5A5A40] mt-0.5">{formatCurrency(totalRevenue)}</p>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center gap-3.5 shadow-sm">
          <div className="p-3 rounded-2xl bg-[#f8f7f2] border border-[#d1d1c4] text-[#5A5A40]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Avg. Value / Customer</p>
            <p className="text-2xl font-bold font-cinzel text-[#1a1a1a] mt-0.5">{formatCurrency(avgSpend)}</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Directory & Customer Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Customer List (7 Cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search customer by name, phone, city..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#f8f7f2] border border-[#d1d1c4] rounded-2xl text-[#1a1a1a] placeholder-gray-400 focus:outline-none focus:border-[#5A5A40] focus:bg-white transition"
                />
              </div>

              <button
                type="button"
                onClick={() => exportCustomersToExcel(customers)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#f8f7f2] hover:bg-stone-200 text-stone-700 border border-[#d1d1c4] text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#5A5A40]" />
                Export Excel (.xlsx)
              </button>
            </div>

            {/* List */}
            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {filteredCustomers.length === 0 ? (
                <div className="py-12 text-center text-gray-400">
                  <Users className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                  <p className="text-sm font-medium">No customers found</p>
                  <p className="text-xs text-gray-400 mt-1">Customer details are automatically saved when generating any invoice</p>
                </div>
              ) : (
                filteredCustomers.map(customer => {
                  const isSelected = selectedCustomer?.id === customer.id;
                  return (
                    <div
                      key={customer.id}
                      onClick={() => setSelectedCustomer(customer)}
                      className={`p-3.5 rounded-2xl border transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#5A5A40] text-white border-[#5A5A40] shadow-md'
                          : 'bg-[#f8f7f2] border-[#e5e5e5] hover:bg-stone-100 hover:border-[#5A5A40]/30 text-[#1a1a1a]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className={`font-bold text-sm flex items-center gap-2 ${isSelected ? 'text-white' : 'text-[#1a1a1a]'}`}>
                            {customer.name}
                            {customer.totalOrders > 1 && (
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                isSelected ? 'bg-white/20 text-white' : 'bg-[#5A5A40]/10 text-[#5A5A40]'
                              }`}>
                                {customer.totalOrders} Orders
                              </span>
                            )}
                          </h4>
                          <div className={`flex items-center gap-3 text-xs mt-1 ${isSelected ? 'text-white/80' : 'text-gray-500'}`}>
                            <span className="flex items-center gap-1 font-mono">
                              <Phone className={`w-3 h-3 ${isSelected ? 'text-white' : 'text-[#5A5A40]'}`} /> {customer.phone}
                            </span>
                            {customer.city && (
                              <span className="flex items-center gap-1">
                                <MapPin className={`w-3 h-3 ${isSelected ? 'text-white/60' : 'text-gray-400'}`} /> {customer.city}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <span className={`font-bold text-sm font-cinzel block ${isSelected ? 'text-white' : 'text-[#5A5A40]'}`}>
                            {formatCurrency(customer.totalSpent)}
                          </span>
                          <span className={`text-[10px] ${isSelected ? 'text-white/70' : 'text-gray-400'}`}>
                            Last: {customer.lastOrderDate}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Selected Customer Details & History (5 Cols) */}
        <div className="lg:col-span-5">
          {selectedCustomer ? (
            <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
              <div className="flex items-center justify-between pb-3 border-b border-[#e5e5e5]">
                <h3 className="font-bold text-sm font-cinzel text-[#1a1a1a] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#5A5A40]" />
                  Client Profile
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleEditClick(selectedCustomer)}
                    className="p-2 rounded-xl bg-[#f8f7f2] text-gray-600 hover:text-black border border-[#d1d1c4] transition cursor-pointer"
                    title="Edit Customer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteCustomer(selectedCustomer.id)}
                    className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
                    title="Delete Customer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Profile Details */}
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#f8f7f2] border border-[#e5e5e5] space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Full Name:</span>
                    <strong className="text-[#1a1a1a]">{selectedCustomer.name}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Phone (WhatsApp):</span>
                    <strong className="text-[#5A5A40] font-mono">{selectedCustomer.phone}</strong>
                  </div>
                  {selectedCustomer.address && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Address:</span>
                      <span className="text-[#1a1a1a] text-right max-w-[200px]">{selectedCustomer.address}</span>
                    </div>
                  )}
                  {selectedCustomer.city && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">City / State:</span>
                      <span className="text-[#1a1a1a]">{selectedCustomer.city}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-[#e5e5e5]">
                    <span className="text-gray-500">Lifetime Revenue:</span>
                    <span className="text-[#5A5A40] font-bold font-cinzel text-sm">{formatCurrency(selectedCustomer.totalSpent)}</span>
                  </div>
                </div>

                {/* Direct Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => onSelectCustomerForPOS(selectedCustomer)}
                    className="py-2.5 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95 cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    New Invoice
                  </button>
                  <a
                    href={`https://wa.me/${selectedCustomer.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95 text-center cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    WhatsApp Chat
                  </a>
                </div>
              </div>

              {/* Order History */}
              <div className="space-y-2 pt-2 border-t border-[#e5e5e5]">
                <span className="text-xs font-bold text-[#1a1a1a] uppercase tracking-wider block">
                  Past Invoices ({customerInvoices.length})
                </span>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {customerInvoices.map(inv => (
                    <div
                      key={inv.id}
                      className="p-2.5 rounded-xl bg-[#f8f7f2] border border-[#e5e5e5] flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#5A5A40]">#{inv.invoiceNumber}</span>
                        <span className="text-gray-400 text-[10px] ml-2">{inv.date}</span>
                      </div>
                      <span className="font-bold text-[#1a1a1a] font-cinzel">
                        {formatCurrency(inv.grandTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-3xl bg-white border border-[#e5e5e5] text-center text-gray-400 space-y-2 shadow-sm">
              <Users className="w-8 h-8 mx-auto text-gray-300" />
              <p className="text-xs font-medium">Select a customer from the left to view profile and invoice history</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Customer Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white border border-[#e5e5e5] rounded-3xl p-6 text-[#1a1a1a] space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base font-cinzel text-[#1a1a1a]">Edit Customer Information</h3>
              <button onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-black cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-500 font-medium mb-1">Customer Name</label>
                <input
                  type="text"
                  value={editForm.name || ''}
                  onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-gray-500 font-medium mb-1">Contact Phone</label>
                <input
                  type="tel"
                  value={editForm.phone || ''}
                  onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] font-mono focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-gray-500 font-medium mb-1">Address</label>
                <input
                  type="text"
                  value={editForm.address || ''}
                  onChange={e => setEditForm({ ...editForm, address: e.target.value })}
                  className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-gray-500 font-medium mb-1">City</label>
                <input
                  type="text"
                  value={editForm.city || ''}
                  onChange={e => setEditForm({ ...editForm, city: e.target.value })}
                  className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e5e5e5]">
              <button
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-xl bg-[#f8f7f2] border border-[#d1d1c4] text-stone-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-2 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white text-xs font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
