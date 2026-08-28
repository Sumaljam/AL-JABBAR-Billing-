import React from 'react';
import { ActiveTab, StoreSettings } from '../types';
import { 
  Receipt, 
  FileText, 
  Users, 
  Package, 
  BarChart3, 
  Settings, 
  Sparkles, 
  ShieldCheck,
  Plus
} from 'lucide-react';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  settings: StoreSettings;
  onNewInvoice: () => void;
  pendingInvoicesCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  settings,
  onNewInvoice,
  pendingInvoicesCount,
}) => {
  const tabs = [
    { id: 'pos' as ActiveTab, label: 'POS & Billing', icon: Receipt, badge: null },
    { id: 'invoices' as ActiveTab, label: 'Invoices', icon: FileText, badge: pendingInvoicesCount > 0 ? `${pendingInvoicesCount} pend.` : null },
    { id: 'customers' as ActiveTab, label: 'Customers', icon: Users, badge: null },
    { id: 'inventory' as ActiveTab, label: 'Inventory', icon: Package, badge: null },
    { id: 'analytics' as ActiveTab, label: 'Analytics & Reports', icon: BarChart3, badge: null },
    { id: 'settings' as ActiveTab, label: 'Settings', icon: Settings, badge: null },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#f8f7f2]/95 backdrop-blur-md border-b border-[#d1d1c4] text-[#1a1a1a]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          {/* Brand Identity */}
          <div className="flex items-center gap-3 min-w-0 cursor-pointer" onClick={() => setActiveTab('pos')}>
            <span className="bg-[#5A5A40] text-white px-2.5 py-1 rounded-lg text-sm sm:text-base font-serif font-bold tracking-tight shadow-sm flex-shrink-0">
              AJ
            </span>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-bold tracking-tight font-cinzel text-[#1a1a1a] uppercase truncate">
                  {settings.storeName || 'AL JABBAR FRAGRANCES'}
                </h1>
                <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Encrypted & Synced
                </span>
              </div>
              <p className="text-[10px] sm:text-xs uppercase tracking-widest text-[#5A5A40] font-semibold opacity-75 truncate">
                {settings.tagline || 'Internal POS & Inventory Management System'}
              </p>
            </div>
          </div>

          {/* Action Button & Quick Info */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="hidden lg:block text-right">
              <p className="text-xs font-semibold text-[#1a1a1a]">POS Terminal #01</p>
              <p className="text-[10px] text-gray-500 font-mono">18% GST Compliant</p>
            </div>
            <button
              onClick={onNewInvoice}
              className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white font-semibold text-xs sm:text-sm shadow-sm transition active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Invoice</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-2 border-t border-[#d1d1c4]/60 -mx-3 px-3 sm:mx-0 sm:px-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#5A5A40] text-white shadow-sm font-semibold'
                    : 'bg-white/80 border border-[#e5e5e5] text-stone-600 hover:text-stone-900 hover:bg-white hover:border-[#d1d1c4]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-[#5A5A40]'}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-red-50 text-red-600 border border-red-200'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
