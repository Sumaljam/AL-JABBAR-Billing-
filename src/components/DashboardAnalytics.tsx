import React, { useState } from 'react';
import { Customer, Fragrance, Invoice, StoreSettings } from '../types';
import { formatCurrency } from '../utils/taxCalculator';
import { generateMonthlyReportPDF } from '../utils/pdfGenerator';
import { exportMonthlyReportToExcel } from '../utils/excelExporter';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  BarChart3,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  DollarSign,
  TrendingUp,
  Package,
  Users,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

interface DashboardAnalyticsProps {
  invoices: Invoice[];
  customers: Customer[];
  fragrances: Fragrance[];
  settings: StoreSettings;
}

export const DashboardAnalytics: React.FC<DashboardAnalyticsProps> = ({
  invoices,
  customers,
  fragrances,
  settings,
}) => {
  // Available Months list based on invoices or current year
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);

  // Filter invoices for selected month
  const monthInvoices = invoices.filter(inv => inv.date.startsWith(selectedMonth));

  // Compute Metrics for the selected month
  const grossRevenue = monthInvoices.reduce((s, i) => s + i.grandTotal, 0);
  const taxableRevenue = monthInvoices.reduce((s, i) => s + i.subtotalTaxable, 0);
  const totalGst = monthInvoices.reduce((s, i) => s + i.gstTotal, 0);
  const cgst = monthInvoices.reduce((s, i) => s + i.cgstTotal, 0);
  const sgst = monthInvoices.reduce((s, i) => s + i.sgstTotal, 0);
  const totalOrders = monthInvoices.length;
  const avgOrderValue = totalOrders > 0 ? grossRevenue / totalOrders : 0;
  const uniqueCustomersServed = new Set(monthInvoices.map(i => i.customerPhone)).size;

  // Day-by-day revenue aggregation
  const dailyMap: Record<string, { date: string; revenue: number; orders: number }> = {};
  for (const inv of monthInvoices) {
    const day = inv.date.slice(8); // '01', '02', etc.
    if (!dailyMap[day]) {
      dailyMap[day] = { date: `Day ${parseInt(day)}`, revenue: 0, orders: 0 };
    }
    dailyMap[day].revenue += inv.grandTotal;
    dailyMap[day].orders += 1;
  }
  const dailyChartData = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

  // Size distribution aggregation
  const sizeMap: Record<string, number> = {
    '20ml': 0,
    '30ml': 0,
    '50ml': 0,
    '100ml': 0,
    'combo': 0,
  };

  const fragranceSalesMap: Record<string, { name: string; units: number; revenue: number }> = {};

  for (const inv of monthInvoices) {
    for (const item of inv.items) {
      if (item.comboDetails) {
        sizeMap['combo'] += item.quantity;
        for (const b of item.comboDetails.bottles) {
          if (!fragranceSalesMap[b.fragranceName]) {
            fragranceSalesMap[b.fragranceName] = { name: b.fragranceName, units: 0, revenue: 0 };
          }
          fragranceSalesMap[b.fragranceName].units += item.quantity;
          fragranceSalesMap[b.fragranceName].revenue += item.totalAmount / item.comboDetails.bottles.length;
        }
      } else {
        if (sizeMap[item.size] !== undefined) {
          sizeMap[item.size] += item.quantity;
        }
        if (!fragranceSalesMap[item.fragranceName]) {
          fragranceSalesMap[item.fragranceName] = { name: item.fragranceName, units: 0, revenue: 0 };
        }
        fragranceSalesMap[item.fragranceName].units += item.quantity;
        fragranceSalesMap[item.fragranceName].revenue += item.totalAmount;
      }
    }
  }

  const sizeChartData = [
    { name: '20 ML', value: sizeMap['20ml'], color: '#5A5A40' },
    { name: '30 ML', value: sizeMap['30ml'], color: '#7a7a58' },
    { name: '50 ML', value: sizeMap['50ml'], color: '#9e9e7c' },
    { name: '100 ML', value: sizeMap['100ml'], color: '#3f3f2d' },
    { name: 'Combos & Sets', value: sizeMap['combo'], color: '#059669' },
  ].filter(d => d.value > 0);

  const topFragrances = Object.values(fragranceSalesMap)
    .sort((a, b) => b.units - a.units)
    .slice(0, 8);

  const monthName = new Date(selectedMonth + '-01').toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-4">
      {/* Month Selector & Export Bar */}
      <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex flex-col md:flex-row items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-[#5A5A40] text-white">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold font-cinzel text-[#1a1a1a]">
              Business Performance & KPI Dashboard
            </h2>
            <p className="text-xs text-gray-500">
              Tracking sales, 18% GST liability, top fragrances, and monthly reports
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <div className="flex items-center gap-1.5 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl px-3 py-2">
            <Calendar className="w-3.5 h-3.5 text-[#5A5A40]" />
            <input
              type="month"
              value={selectedMonth}
              onChange={e => setSelectedMonth(e.target.value)}
              className="bg-transparent text-xs text-[#1a1a1a] font-bold focus:outline-none cursor-pointer"
            />
          </div>

          <button
            onClick={() => generateMonthlyReportPDF(monthName, monthInvoices, settings)}
            className="px-4 py-2 rounded-xl bg-[#f8f7f2] hover:bg-stone-200 text-stone-700 border border-[#d1d1c4] font-bold text-xs flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#5A5A40]" />
            Export Monthly PDF
          </button>

          <button
            onClick={() => exportMonthlyReportToExcel(monthName, monthInvoices, customers, fragrances)}
            className="px-4 py-2 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white font-bold text-xs flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Gross Revenue */}
        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
            Gross Revenue (Incl. GST)
          </span>
          <p className="text-xl sm:text-2xl font-bold font-cinzel text-[#5A5A40]">
            {formatCurrency(grossRevenue)}
          </p>
          <p className="text-[10px] text-gray-500">
            Taxable: {formatCurrency(taxableRevenue)}
          </p>
        </div>

        {/* GST Liability */}
        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
            Total 18% GST Collected
          </span>
          <p className="text-xl sm:text-2xl font-bold font-cinzel text-[#1a1a1a]">
            {formatCurrency(totalGst)}
          </p>
          <p className="text-[10px] text-gray-500">
            CGST: {formatCurrency(cgst)} | SGST: {formatCurrency(sgst)}
          </p>
        </div>

        {/* Total Invoices */}
        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
            Invoices Processed
          </span>
          <p className="text-xl sm:text-2xl font-bold font-cinzel text-[#1a1a1a]">
            {totalOrders}
          </p>
          <p className="text-[10px] text-emerald-600 font-bold">
            Avg Ticket: {formatCurrency(avgOrderValue)}
          </p>
        </div>

        {/* Clients Served */}
        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
            Clients Served
          </span>
          <p className="text-xl sm:text-2xl font-bold font-cinzel text-[#1a1a1a]">
            {uniqueCustomersServed}
          </p>
          <p className="text-[10px] text-gray-500">
            Across {customers.length} total registered
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Daily Revenue Trend (7 Cols) */}
        <div className="lg:col-span-7 p-5 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs sm:text-sm font-cinzel text-[#1a1a1a]">
              Daily Revenue Trend ({monthName})
            </h3>
            <span className="text-[11px] font-bold text-gray-500">INR (₹)</span>
          </div>

          <div className="h-64 w-full">
            {dailyChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 text-xs">
                No orders recorded for this month yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyChartData}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#5A5A40" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#5A5A40" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} />
                  <YAxis stroke="#9ca3af" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e5e5e5', borderRadius: '16px', color: '#1a1a1a', fontSize: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: any) => [`₹${value}`, 'Revenue']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#5A5A40" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Bottle Sizes Distribution (5 Cols) */}
        <div className="lg:col-span-5 p-5 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs sm:text-sm font-cinzel text-[#1a1a1a]">
              Volume by Bottle Size & Combos
            </h3>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {sizeChartData.length === 0 ? (
              <div className="text-gray-400 text-xs">No volume data available.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sizeChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    labelLine={false}
                  >
                    {sizeChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e5e5e5', borderRadius: '16px', color: '#1a1a1a', fontSize: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Top 8 Selling Fragrances Leaderboard */}
      <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
        <h3 className="font-bold text-sm font-cinzel text-[#1a1a1a] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#5A5A40]" />
          Top Selling Fragrances This Month
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {topFragrances.length === 0 ? (
            <p className="col-span-4 text-center py-6 text-xs text-gray-400">
              No sales logged yet for {monthName}.
            </p>
          ) : (
            topFragrances.map((frag, idx) => (
              <div
                key={frag.name}
                className="p-3.5 rounded-2xl bg-[#f8f7f2] border border-[#e5e5e5] flex items-center justify-between"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-[#5A5A40]">#{idx + 1} Best Seller</span>
                  <p className="font-bold text-xs text-[#1a1a1a] truncate">{frag.name}</p>
                  <p className="text-[10px] text-gray-500">{frag.units} bottles sold</p>
                </div>
                <span className="font-bold text-xs font-cinzel text-[#5A5A40] font-mono">
                  {formatCurrency(frag.revenue)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
