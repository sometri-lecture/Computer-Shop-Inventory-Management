/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Package, TrendingUp, AlertTriangle, DollarSign, ArrowRight, RefreshCw, Layers, Check, ShoppingBag, Send } from 'lucide-react';
import { InventoryItem, StockLog, Transaction } from '../types';
import CustomChart from './CustomChart';

interface DashboardProps {
  inventory: InventoryItem[];
  logs: StockLog[];
  transactions: Transaction[];
  onRestock: (itemId: string, qty: number) => void;
  onSetTab: (tab: 'DASHBOARD' | 'INVENTORY' | 'POS') => void;
}

export default function Dashboard({
  inventory,
  logs,
  transactions,
  onRestock,
  onSetTab,
}: DashboardProps) {
  // Compute Key Stats
  const totalProducts = inventory.length;
  const totalQuantity = inventory.reduce((acc, item) => acc + item.quantity, 0);
  const totalAssetCost = inventory.reduce((acc, item) => acc + item.cost * item.quantity, 0);
  const totalAssetRetail = inventory.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const totalRevenue = transactions.reduce((acc, tx) => acc + tx.total, 0);

  // Stock health status totals
  const outOfStockItems = inventory.filter((item) => item.quantity === 0);
  const lowStockItems = inventory.filter((item) => item.quantity > 0 && item.quantity <= item.lowStockThreshold);
  const criticalItemsCount = outOfStockItems.length + lowStockItems.length;

  // Custom supplier event list
  const simulatedEvents = [
    { supplier: 'NVIDIA Logistics', message: 'Vessel docked. Shipment of GeForce RTX GPUs cleared port customs. Estimated delivery: 24 hours.', urgency: 'INFO' },
    { supplier: 'Logitech Wholesale', message: 'Superlight Mouse out-of-stock trigger detected. Backorder #LOGI-8419 processed automatically.', urgency: 'WARNING' },
    { supplier: 'AMD Direct Distribution', message: 'Ryzen 7 inventory replenished. Shipment #AMD-1049 confirmed for Aisle A shelving.', urgency: 'SUCCESS' },
  ];

  return (
    <div className="space-y-6">
      
      {/* Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Assets card */}
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-xs flex items-center gap-4 hover:shadow-md hover:border-indigo-100 transition-all group">
          <div className="w-11 h-11 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-400 text-xxs font-extrabold uppercase tracking-widest block">Total Products</span>
            <div className="font-extrabold text-slate-800 text-xl font-mono mt-0.5">{totalProducts}</div>
            <span className="text-[10px] text-slate-400 block mt-0.5">{totalQuantity} active units in stock</span>
          </div>
        </div>

        {/* Assets Valuation Card */}
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-xs flex items-center gap-4 hover:shadow-md hover:border-indigo-100 transition-all group">
          <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-400 text-xxs font-extrabold uppercase tracking-widest block">Retail Portfolio Value</span>
            <div className="font-extrabold text-slate-800 text-xl font-mono mt-0.5">
              ${totalAssetRetail.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <span className="text-[10px] text-emerald-600 font-medium block mt-0.5">
              Cost Basis: ${totalAssetCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </div>
        </div>

        {/* Sales Revenue Card */}
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-xs flex items-center gap-4 hover:shadow-md hover:border-indigo-100 transition-all group">
          <div className="w-11 h-11 bg-cyan-50 text-cyan-600 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-400 text-xxs font-extrabold uppercase tracking-widest block">Accumulated Revenue</span>
            <div className="font-extrabold text-slate-800 text-xl font-mono mt-0.5">
              ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">{transactions.length} successful sales orders</span>
          </div>
        </div>

        {/* Low Stock alerts */}
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-xs flex items-center gap-4 hover:shadow-md hover:border-indigo-100 transition-all group">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
            criticalItemsCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-400'
          }`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-400 text-xxs font-extrabold uppercase tracking-widest block">Critical Stock Alerts</span>
            <div className={`font-extrabold text-xl font-mono mt-0.5 ${criticalItemsCount > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
              {criticalItemsCount}
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {outOfStockItems.length} out-of-stock, {lowStockItems.length} low-stock
            </span>
          </div>
        </div>

      </div>

      {/* Main Grid: Charts & Action lists */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 8 Columns: Interactive Charts Component */}
        <div className="lg:col-span-8 space-y-6">
          <CustomChart items={inventory} transactions={transactions} />

          {/* Critical Low-Stock Quick Restock Panel */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center border-b border-slate-50 pb-4 mb-4">
              <div>
                <h3 className="font-semibold text-slate-800 text-base">Critical Stock Live Response</h3>
                <p className="text-xs text-slate-400">Instantly order and replenish low stock items</p>
              </div>
              <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full">
                {criticalItemsCount} Parts Require Action
              </span>
            </div>

            {criticalItemsCount === 0 ? (
              <div className="py-6 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
                <Check className="w-5 h-5 text-emerald-500 bg-emerald-50 p-0.5 rounded-full" />
                <span>All hardware stock inventory metrics are within healthy limits!</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[220px] overflow-y-auto pr-1">
                {[...outOfStockItems, ...lowStockItems].map((item) => (
                  <div key={item.id} className="p-3 border border-slate-100 bg-slate-50/50 hover:bg-slate-50 rounded-xl transition-all flex justify-between items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-slate-800 text-xs block truncate" title={item.name}>
                        {item.name}
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] bg-rose-50 text-rose-600 font-bold px-1.5 py-0.5 rounded">
                          Qty: {item.quantity}
                        </span>
                        <span className="text-[9px] text-slate-400 font-medium">SKU: {item.sku}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => onRestock(item.id, 10)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xxs px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-xs transition-all shrink-0"
                    >
                      <RefreshCw className="w-3 h-3" /> Restock 10
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Columns: Live Activity Log & Supplier Updates */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Real-time Activity Feed */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between h-[360px]">
            <div>
              <div className="flex items-center justify-between border-b border-slate-50 pb-3 mb-4">
                <h3 className="font-semibold text-slate-800 text-sm">Hardware Activity Feed</h3>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="System Listening" />
              </div>

              <div className="space-y-4 max-h-[250px] overflow-y-auto pr-1">
                {logs.slice(0, 5).map((log) => (
                  <div key={log.id} className="flex gap-3 items-start text-xs border-l-2 border-indigo-100 pl-3.5 pb-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-700">{log.user}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                          log.type === 'SALE'
                            ? 'bg-emerald-50 text-emerald-600'
                            : log.type === 'STOCK_IN'
                            ? 'bg-indigo-50 text-indigo-600'
                            : 'bg-slate-100 text-slate-500'
                        }`}>
                          {log.type}
                        </span>
                      </div>
                      <p className="text-slate-500 text-xxs line-clamp-2 leading-snug">
                        {log.note || `Adjusted qty for ${log.itemName}.`}
                      </p>
                      <span className="text-[10px] text-slate-400 font-mono block">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
                {logs.length === 0 && (
                  <div className="py-12 text-center text-slate-300">
                    <p className="text-xs">No activity logged.</p>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => onSetTab('INVENTORY')}
              className="w-full text-center text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center justify-center gap-1 pt-3 border-t border-slate-50"
            >
              <span>View Full Inventory Ledger</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Supplier logistics notifications center */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <div>
              <h3 className="font-semibold text-slate-800 text-sm">Automated Logistics</h3>
              <p className="text-xxs text-slate-400">Continuous supplier sync coordinates</p>
            </div>

            <div className="space-y-3">
              {simulatedEvents.map((evt, idx) => (
                <div key={idx} className="p-3 bg-slate-50/50 border border-slate-100 rounded-xl space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-700 text-xxs">{evt.supplier}</span>
                    <span className={`text-[8px] font-extrabold px-1.5 py-0.2 rounded-full ${
                      evt.urgency === 'WARNING'
                        ? 'bg-amber-50 text-amber-600'
                        : evt.urgency === 'SUCCESS'
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-blue-50 text-blue-600'
                    }`}>
                      {evt.urgency}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">{evt.message}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
