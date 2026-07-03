/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { InventoryItem, Category } from '../types';

interface ChartDataPoint {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
}

interface CustomChartProps {
  items: InventoryItem[];
  transactions: any[];
}

export default function CustomChart({ items, transactions }: CustomChartProps) {
  const [activeTab, setActiveTab] = useState<'category' | 'stock' | 'sales'>('category');

  // Calculate inventory distribution by Category
  const categories: Category[] = [
    'CPU',
    'GPU',
    'RAM',
    'Motherboard',
    'Storage',
    'Power Supply',
    'Case',
    'Cooling',
    'Peripherals',
    'Pre-built PC',
  ];

  const categoryData: ChartDataPoint[] = categories.map((cat, idx) => {
    const catItems = items.filter((item) => item.category === cat);
    const totalQty = catItems.reduce((acc, item) => acc + item.quantity, 0);
    const totalValue = catItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

    // Dynamic color matching
    const colors = [
      'bg-indigo-500',
      'bg-cyan-500',
      'bg-emerald-500',
      'bg-amber-500',
      'bg-rose-500',
      'bg-fuchsia-500',
      'bg-sky-500',
      'bg-violet-500',
      'bg-teal-500',
      'bg-orange-500',
    ];

    return {
      label: cat,
      value: totalQty,
      secondaryValue: totalValue,
      color: colors[idx % colors.length],
    };
  }).filter((d) => d.value > 0 || (d.secondaryValue && d.secondaryValue > 0));

  // Calculate stock levels - safe, warning, critical
  const outOfStockCount = items.filter((item) => item.quantity === 0).length;
  const lowStockCount = items.filter((item) => item.quantity > 0 && item.quantity <= item.lowStockThreshold).length;
  const healthyStockCount = items.filter((item) => item.quantity > item.lowStockThreshold).length;

  const stockStatusData: ChartDataPoint[] = [
    { label: 'Healthy Stock', value: healthyStockCount, color: 'bg-emerald-500 text-emerald-500' },
    { label: 'Low Stock Alerts', value: lowStockCount, color: 'bg-amber-500 text-amber-500' },
    { label: 'Out of Stock', value: outOfStockCount, color: 'bg-rose-500 text-rose-500' },
  ];

  // Last 5 transaction logs for visual timeline
  const recentSalesPoints = [...transactions]
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    .slice(-6);

  const maxVal = Math.max(...categoryData.map((d) => d.secondaryValue || 0), 100);

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-50 pb-4 mb-6 gap-3">
        <div>
          <h3 className="font-semibold text-slate-800 text-lg">Inventory Analytics</h3>
          <p className="text-xs text-slate-400">Interactive charts and metrics of store stock</p>
        </div>
        <div className="flex bg-slate-50 p-1 rounded-xl self-start sm:self-center border border-slate-100">
          <button
            onClick={() => setActiveTab('category')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              activeTab === 'category'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Category Distribution
          </button>
          <button
            onClick={() => setActiveTab('stock')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              activeTab === 'stock'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Stock Health
          </button>
          <button
            onClick={() => setActiveTab('sales')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              activeTab === 'sales'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Recent Cashflow
          </button>
        </div>
      </div>

      {activeTab === 'category' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium px-1">
            <span>Category</span>
            <span>Est. Stock Value ($) & Qty</span>
          </div>
          <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
            {categoryData.map((data, idx) => {
              const pct = ((data.secondaryValue || 0) / maxVal) * 100;
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-slate-700 flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${data.color}`} />
                      {data.label}
                    </span>
                    <span className="font-mono font-medium text-slate-900">
                      ${(data.secondaryValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      <span className="text-xs text-slate-400 font-normal ml-2">({data.value} units)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${data.color} rounded-full transition-all duration-500`}
                      style={{ width: `${Math.max(pct, 2)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'stock' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* Custom SVG Donut Chart */}
          <div className="flex justify-center relative py-4">
            <svg className="w-48 h-48 transform -rotate-90">
              {/* Circular track */}
              <circle
                cx="96"
                cy="96"
                r="70"
                className="stroke-slate-50 fill-none"
                strokeWidth="16"
              />
              {/* Healthy items segment */}
              {(() => {
                const total = items.length || 1;
                const r = 70;
                const c = 2 * Math.PI * r;

                const healthyPct = healthyStockCount / total;
                const lowPct = lowStockCount / total;
                const outPct = outOfStockCount / total;

                const healthyDash = healthyPct * c;
                const lowDash = lowPct * c;
                const outDash = outPct * c;

                return (
                  <>
                    <circle
                      cx="96"
                      cy="96"
                      r="70"
                      className="stroke-emerald-500 fill-none"
                      strokeWidth="16"
                      strokeDasharray={`${healthyDash} ${c}`}
                      strokeDashoffset={0}
                    />
                    <circle
                      cx="96"
                      cy="96"
                      r="70"
                      className="stroke-amber-400 fill-none"
                      strokeWidth="16"
                      strokeDasharray={`${lowDash} ${c}`}
                      strokeDashoffset={-healthyDash}
                    />
                    <circle
                      cx="96"
                      cy="96"
                      r="70"
                      className="stroke-rose-500 fill-none"
                      strokeWidth="16"
                      strokeDasharray={`${outDash} ${c}`}
                      strokeDashoffset={-(healthyDash + lowDash)}
                    />
                  </>
                );
              })()}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-bold font-mono text-slate-800">{items.length}</span>
              <span className="text-xxs tracking-wider uppercase font-medium text-slate-400">Total Items</span>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-medium text-slate-600">Stock Status Summary</h4>
            <div className="space-y-3">
              {stockStatusData.map((data, index) => {
                const total = items.length || 1;
                const pct = Math.round((data.value / total) * 100);
                return (
                  <div key={index} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-50 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className={`w-3.5 h-3.5 rounded-md flex items-center justify-center bg-current ${data.color.split(' ')[0]}`} />
                      <span className="text-sm font-medium text-slate-700">{data.label}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-semibold font-mono text-slate-800">{data.value}</span>
                      <span className="text-xs text-slate-400 ml-1.5 font-mono">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'sales' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <h4 className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Historical Trend (Latest Orders)</h4>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">Secure Payments Real-Time Feed</span>
          </div>

          {recentSalesPoints.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-slate-300">
              <p className="text-sm">No sales processed yet.</p>
              <p className="text-xs">Complete a checkout in the POS tab.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Custom micro graph timeline */}
              <div className="h-28 w-full bg-slate-50/50 border border-slate-100 rounded-xl flex items-end justify-between p-4 relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-px bg-slate-200/40 border-dashed" />
                <div className="absolute inset-y-0 left-12 w-px bg-slate-200/40 border-dashed" />
                
                {/* Horizontal scale lines */}
                <div className="absolute left-2 top-2 text-[10px] font-mono text-slate-400">HIGH</div>
                <div className="absolute left-2 bottom-2 text-[10px] font-mono text-slate-400">LOW</div>

                {recentSalesPoints.map((tx, idx) => {
                  const maxSale = Math.max(...recentSalesPoints.map((t) => t.total), 10);
                  const heightPct = (tx.total / maxSale) * 75; // Cap at 75% for aesthetic balance
                  return (
                    <div key={tx.id} className="group relative flex flex-col items-center flex-1 max-w-[80px]">
                      {/* Tooltip on hover */}
                      <div className="opacity-0 group-hover:opacity-100 absolute bottom-full mb-2 bg-slate-800 text-white text-[10px] font-mono py-1 px-2 rounded shadow-lg pointer-events-none transition-opacity duration-200 z-10 whitespace-nowrap">
                        {tx.customerName.split(' ')[0]}: ${tx.total.toFixed(2)}
                      </div>
                      
                      {/* Interactive bar */}
                      <div
                        className="w-8 bg-gradient-to-t from-indigo-500 to-indigo-400 hover:from-cyan-500 hover:to-cyan-400 rounded-md transition-all duration-300 cursor-pointer shadow-sm shadow-indigo-100 hover:shadow-cyan-100"
                        style={{ height: `${Math.max(heightPct, 15)}px` }}
                      />
                      <span className="text-[10px] font-mono font-medium text-slate-500 mt-2 truncate max-w-full">
                        {tx.id}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Transactions micro list */}
              <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                {[...transactions].reverse().slice(0, 3).map((tx) => (
                  <div key={tx.id} className="flex justify-between items-center text-xs p-2 rounded-lg border border-slate-50 bg-white">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${tx.status === 'PAID' ? 'bg-emerald-500' : tx.status === 'PENDING' ? 'bg-amber-400' : 'bg-rose-500'}`} />
                      <span className="font-semibold text-slate-700">{tx.id}</span>
                      <span className="text-slate-400">• {tx.customerName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-400 font-mono text-[10px]">
                        {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="font-bold font-mono text-slate-800">${tx.total.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
