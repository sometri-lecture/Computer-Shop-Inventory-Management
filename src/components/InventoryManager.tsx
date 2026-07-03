/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, Search, Edit2, Trash2, SlidersHorizontal, Download, Upload, Eye, X, Check, AlertTriangle, Settings, Bell, RefreshCw, Layers } from 'lucide-react';
import { InventoryItem, Category, AlertSetting } from '../types';

interface InventoryManagerProps {
  inventory: InventoryItem[];
  onAddItem: (item: Omit<InventoryItem, 'id' | 'lastUpdated'>) => void;
  onUpdateItem: (id: string, updates: Partial<InventoryItem>) => void;
  onDeleteItem: (id: string) => void;
  alertSettings: AlertSetting[];
  onUpdateAlertSettings: (updates: AlertSetting[]) => void;
}

export default function InventoryManager({
  inventory,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  alertSettings,
  onUpdateAlertSettings,
}: InventoryManagerProps) {
  const [activeSubTab, setActiveSubTab] = useState<'LIST' | 'ALERTS_CONFIG'>('LIST');

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState<string>('ALL'); // ALL, LOW, OUT, HEALTHY
  const [sortBy, setSortBy] = useState<keyof InventoryItem>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Drawer / Modal states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);

  // Form states for creating/editing
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formCategory, setFormCategory] = useState<Category>('CPU');
  const [formBrand, setFormBrand] = useState('');
  const [formPrice, setFormPrice] = useState(0);
  const [formCost, setFormCost] = useState(0);
  const [formQuantity, setFormQuantity] = useState(0);
  const [formThreshold, setFormThreshold] = useState(5);
  const [formLocation, setFormLocation] = useState('');
  const [formSupplier, setFormSupplier] = useState('');
  
  // Custom specs inputs (up to 4 dynamic properties)
  const [specKey1, setSpecKey1] = useState('Core Speed');
  const [specVal1, setSpecVal1] = useState('');
  const [specKey2, setSpecKey2] = useState('Capacity');
  const [specVal2, setSpecVal2] = useState('');
  const [specKey3, setSpecKey3] = useState('Socket');
  const [specVal3, setSpecVal3] = useState('');

  // Editing mode indicator
  const [editingId, setEditingId] = useState<string | null>(null);

  // Bulk actions simulator states
  const [csvStatus, setCsvStatus] = useState<'IDLE' | 'IMPORTING' | 'EXPORTING' | 'SUCCESS'>('IDLE');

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

  // Open modal in edit mode
  const startEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setFormName(item.name);
    setFormSku(item.sku);
    setFormCategory(item.category);
    setFormBrand(item.brand);
    setFormPrice(item.price);
    setFormCost(item.cost);
    setFormQuantity(item.quantity);
    setFormThreshold(item.lowStockThreshold);
    setFormLocation(item.location);
    setFormSupplier(item.supplier);

    const keys = Object.keys(item.specs);
    setSpecKey1(keys[0] || 'Core Speed');
    setSpecVal1(item.specs[keys[0]] || '');
    setSpecKey2(keys[1] || 'Capacity');
    setSpecVal2(item.specs[keys[1]] || '');
    setSpecKey3(keys[2] || 'Socket');
    setSpecVal3(item.specs[keys[2]] || '');

    setIsAddOpen(true);
  };

  const openCreate = () => {
    setEditingId(null);
    setFormName('');
    setFormSku('');
    setFormCategory('CPU');
    setFormBrand('');
    setFormPrice(0);
    setFormCost(0);
    setFormQuantity(0);
    setFormThreshold(5);
    setFormLocation('');
    setFormSupplier('');
    setSpecKey1('Core Speed');
    setSpecVal1('');
    setSpecKey2('Capacity');
    setSpecVal2('');
    setSpecKey3('Socket');
    setSpecVal3('');
    setIsAddOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const specs: { [key: string]: string } = {};
    if (specKey1 && specVal1) specs[specKey1] = specVal1;
    if (specKey2 && specVal2) specs[specKey2] = specVal2;
    if (specKey3 && specVal3) specs[specKey3] = specVal3;

    const payload = {
      name: formName,
      sku: formSku || `SKU-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      category: formCategory,
      brand: formBrand || 'Generic',
      price: Number(formPrice),
      cost: Number(formCost),
      quantity: Number(formQuantity),
      lowStockThreshold: Number(formThreshold),
      specs,
      location: formLocation || 'Warehouse Aisle X',
      supplier: formSupplier || 'Direct Factory Supply',
    };

    if (editingId) {
      onUpdateItem(editingId, payload);
    } else {
      onAddItem(payload);
    }

    setIsAddOpen(false);
  };

  // Sort & Filter functions
  const handleSort = (field: keyof InventoryItem) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const filteredAndSortedItems = inventory
    .filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.location.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCat = categoryFilter === 'ALL' || item.category === categoryFilter;

      let matchesStock = true;
      if (stockStatusFilter === 'OUT') {
        matchesStock = item.quantity === 0;
      } else if (stockStatusFilter === 'LOW') {
        matchesStock = item.quantity > 0 && item.quantity <= item.lowStockThreshold;
      } else if (stockStatusFilter === 'HEALTHY') {
        matchesStock = item.quantity > item.lowStockThreshold;
      }

      return matchesSearch && matchesCat && matchesStock;
    })
    .sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];

      if (typeof aVal === 'string') {
        aVal = (aVal as string).toLowerCase();
        bVal = (bVal as string).toLowerCase();
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  // Simulated CSV Operations
  const simulateExport = () => {
    setCsvStatus('EXPORTING');
    setTimeout(() => {
      const csvHeader = 'Name,SKU,Category,Brand,Price,Cost,Quantity,LowThreshold,Location,Supplier\n';
      const csvRows = inventory
        .map(
          (i) =>
            `"${i.name}","${i.sku}","${i.category}","${i.brand}",${i.price},${i.cost},${i.quantity},${i.lowStockThreshold},"${i.location}","${i.supplier}"`
        )
        .join('\n');
      const blob = new Blob([csvHeader + csvRows], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.setAttribute('href', url);
      a.setAttribute('download', `computer_shop_inventory_${new Date().toISOString().slice(0, 10)}.csv`);
      a.click();
      setCsvStatus('SUCCESS');
      setTimeout(() => setCsvStatus('IDLE'), 2000);
    }, 1200);
  };

  const simulateImport = () => {
    setCsvStatus('IMPORTING');
    setTimeout(() => {
      // Seed a few dummy items
      const imported: Omit<InventoryItem, 'id' | 'lastUpdated'>[] = [
        {
          name: 'Intel Core i5-14600K 14-Core CPU',
          sku: 'INT-I5-14600K',
          category: 'CPU',
          brand: 'Intel',
          price: 299.99,
          cost: 230.00,
          quantity: 12,
          lowStockThreshold: 4,
          specs: { Cores: '14', Threads: '20', Socket: 'LGA1700' },
          location: 'Aisle A, Shelf 3',
          supplier: 'Intel Wholesale Ltd',
        },
        {
          name: 'G.Skill Trident Z5 Neo RGB 64GB DDR5 6000MHz CL30',
          sku: 'GSK-TZ5N-64G',
          category: 'RAM',
          brand: 'G.Skill',
          price: 219.99,
          cost: 170.00,
          quantity: 9,
          lowStockThreshold: 3,
          specs: { Capacity: '64GB (2x32GB)', Speed: '6000 MHz' },
          location: 'Aisle D, Shelf 2',
          supplier: 'G.Skill Global Sales',
        },
      ];

      imported.forEach((item) => onAddItem(item));
      setCsvStatus('SUCCESS');
      setTimeout(() => setCsvStatus('IDLE'), 2000);
    }, 1500);
  };

  const toggleAlertConfigValue = (index: number, key: keyof AlertSetting) => {
    const updated = alertSettings.map((set, idx) => {
      if (idx === index) {
        return { ...set, [key]: !set[key] };
      }
      return set;
    });
    onUpdateAlertSettings(updated);
  };

  return (
    <div className="space-y-6">
      
      {/* Tab Control */}
      <div className="flex justify-between items-center bg-white border border-slate-100 p-4 rounded-xl shadow-xs">
        <div className="flex items-center gap-1.5">
          <Layers className="w-5 h-5 text-indigo-600" />
          <h2 className="font-bold text-slate-800 text-base">Store Inventory Hub</h2>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveSubTab('LIST')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              activeSubTab === 'LIST'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Hardware Stock
          </button>
          <button
            onClick={() => setActiveSubTab('ALERTS_CONFIG')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1 ${
              activeSubTab === 'ALERTS_CONFIG'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Bell className="w-3.5 h-3.5" /> Thresholds Settings
          </button>
        </div>
      </div>

      {activeSubTab === 'LIST' && (
        <div className="space-y-4">
          
          {/* Controls Bar */}
          <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-sm">
                <input
                  type="text"
                  placeholder="Search parts table..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-sm"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>

              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 focus:outline-none focus:border-indigo-500 rounded-xl text-xs font-medium text-slate-600"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              {/* Stock status filter */}
              <select
                value={stockStatusFilter}
                onChange={(e) => setStockStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 focus:outline-none focus:border-indigo-500 rounded-xl text-xs font-medium text-slate-600"
              >
                <option value="ALL">All Stock Health</option>
                <option value="HEALTHY">Healthy Stock</option>
                <option value="LOW">Low Stock Alerts</option>
                <option value="OUT">Out of Stock</option>
              </select>
            </div>

            {/* Bulk actions and adding items */}
            <div className="flex gap-2.5 w-full md:w-auto self-start md:self-center">
              <button
                onClick={simulateExport}
                disabled={csvStatus !== 'IDLE'}
                className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                {csvStatus === 'EXPORTING' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>{csvStatus === 'EXPORTING' ? 'Exporting...' : 'Export CSV'}</span>
              </button>

              <button
                onClick={simulateImport}
                disabled={csvStatus !== 'IDLE'}
                className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                {csvStatus === 'IMPORTING' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{csvStatus === 'IMPORTING' ? 'Importing...' : 'Simulate Import'}</span>
              </button>

              <button
                onClick={openCreate}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-md shadow-indigo-100 flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Hardware</span>
              </button>
            </div>
          </div>

          {/* Table Spreadsheet layout */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-500 font-bold text-xxs tracking-wider uppercase select-none">
                    <th onClick={() => handleSort('name')} className="p-4 cursor-pointer hover:bg-slate-100 hover:text-slate-700 transition-colors">Model Description</th>
                    <th onClick={() => handleSort('sku')} className="p-4 cursor-pointer hover:bg-slate-100 hover:text-slate-700 transition-colors">SKU / Code</th>
                    <th onClick={() => handleSort('category')} className="p-4 cursor-pointer hover:bg-slate-100 hover:text-slate-700 transition-colors">Category</th>
                    <th onClick={() => handleSort('price')} className="p-4 cursor-pointer hover:bg-slate-100 hover:text-slate-700 transition-colors text-right">Price (USD)</th>
                    <th onClick={() => handleSort('quantity')} className="p-4 cursor-pointer hover:bg-slate-100 hover:text-slate-700 transition-colors text-center">In Stock</th>
                    <th onClick={() => handleSort('location')} className="p-4 cursor-pointer hover:bg-slate-100 hover:text-slate-700 transition-colors">Shelving</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredAndSortedItems.map((item) => {
                    const isOutOfStock = item.quantity === 0;
                    const isLowStock = item.quantity > 0 && item.quantity <= item.lowStockThreshold;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/40 transition-colors group">
                        <td className="p-4">
                          <div>
                            <span className="font-bold text-slate-800 block line-clamp-1 group-hover:text-indigo-600 transition-colors">
                              {item.name}
                            </span>
                            <span className="text-slate-400 text-xxs font-medium">{item.brand} • Supplier: {item.supplier}</span>
                          </div>
                        </td>
                        <td className="p-4 font-mono text-xs font-semibold text-slate-600">{item.sku}</td>
                        <td className="p-4">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                            {item.category}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold text-slate-800 text-right">
                          ${item.price.toFixed(2)}
                          <span className="text-slate-400 font-normal text-xxs block">Cost: ${item.cost.toFixed(2)}</span>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex flex-col items-center">
                            <span className={`font-mono font-bold px-2 py-0.5 rounded text-xs ${
                              isOutOfStock
                                ? 'bg-rose-50 text-rose-600 font-extrabold'
                                : isLowStock
                                ? 'bg-amber-50 text-amber-600 font-bold'
                                : 'bg-slate-50 text-slate-700'
                            }`}>
                              {item.quantity}
                            </span>
                            {isOutOfStock ? (
                              <span className="text-[9px] font-medium text-rose-500 mt-1">REORDER</span>
                            ) : isLowStock ? (
                              <span className="text-[9px] font-medium text-amber-500 mt-1">LOW (Threshold: {item.lowStockThreshold})</span>
                            ) : null}
                          </div>
                        </td>
                        <td className="p-4 text-slate-500 font-medium text-xs">{item.location}</td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => { setSelectedItem(item); setIsDetailOpen(true); }}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-lg transition-all"
                              title="Specs details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => startEdit(item)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-lg transition-all"
                              title="Edit product"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => { if (confirm(`Delete ${item.name}?`)) onDeleteItem(item.id); }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                              title="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredAndSortedItems.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400 font-medium">
                        No hardware found matching search or filter selections.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Threshold Alerts Settings Sub-Tab */}
      {activeSubTab === 'ALERTS_CONFIG' && (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-6 space-y-6">
          <div>
            <h3 className="font-bold text-slate-800 text-base">In-App Stock Trigger Settings</h3>
            <p className="text-xs text-slate-400">Configure alert thresholds and output notifications center protocols.</p>
          </div>

          <div className="space-y-4">
            {alertSettings.map((set, index) => (
              <div key={set.id} className="p-4 border border-slate-100 rounded-2xl hover:border-indigo-100 transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Settings className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="font-bold text-slate-800 text-sm">
                      {set.category === 'ALL' ? 'Global Default Settings' : `${set.category} Category`}
                    </span>
                    <span className="text-slate-400 text-xxs block mt-0.5">
                      Alert trigger when stock level falls to or below threshold level.
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
                  {/* Threshold setting input */}
                  <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                    <span className="text-xxs uppercase font-semibold text-slate-400">Threshold:</span>
                    <input
                      type="number"
                      value={set.criticalThreshold}
                      onChange={(e) => {
                        const updated = alertSettings.map((item, idx) =>
                          idx === index ? { ...item, criticalThreshold: Number(e.target.value) } : item
                        );
                        onUpdateAlertSettings(updated);
                      }}
                      className="w-12 text-xs font-mono font-bold bg-transparent text-slate-800 focus:outline-none text-center"
                    />
                  </div>

                  {/* Toggle controls */}
                  <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={set.soundAlerts}
                        onChange={() => toggleAlertConfigValue(index, 'soundAlerts')}
                        className="rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                      />
                      <span>Sound Audio</span>
                    </label>

                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={set.emailAlerts}
                        onChange={() => toggleAlertConfigValue(index, 'emailAlerts')}
                        className="rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                      />
                      <span>Supplier Email</span>
                    </label>

                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={set.browserNotifications}
                        onChange={() => toggleAlertConfigValue(index, 'browserNotifications')}
                        className="rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                      />
                      <span>Toast Panel</span>
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add / Edit Hardware Drawer Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex justify-end z-50 animate-fade-in">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 md:p-8 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-lg">
                  {editingId ? 'Edit Product Hardware' : 'Add New Hardware Asset'}
                </h3>
                <button
                  onClick={() => setIsAddOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4 pt-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Product Description / Model Name</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                    placeholder="e.g. Intel Core i9-14900K Processor"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Brand / Manufacturer</label>
                    <input
                      type="text"
                      required
                      value={formBrand}
                      onChange={(e) => setFormBrand(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      placeholder="e.g. Intel"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Category Group</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as Category)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 text-xs"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">SKU identifier</label>
                    <input
                      type="text"
                      value={formSku}
                      onChange={(e) => setFormSku(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono"
                      placeholder="e.g. INT-I9-14900K"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">In-Stock Quantity</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={formQuantity}
                      onChange={(e) => setFormQuantity(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Retail Price ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      min={0}
                      value={formPrice}
                      onChange={(e) => setFormPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Dealer Cost ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      min={0}
                      value={formCost}
                      onChange={(e) => setFormCost(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Low-Stock Trigger</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={formThreshold}
                      onChange={(e) => setFormThreshold(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Shelving Warehouse Location</label>
                    <input
                      type="text"
                      value={formLocation}
                      onChange={(e) => setFormLocation(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      placeholder="e.g. Cabinet C, Shelf 2"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Supplier Distributor</label>
                    <input
                      type="text"
                      value={formSupplier}
                      onChange={(e) => setFormSupplier(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                      placeholder="e.g. Intel Direct distribution"
                    />
                  </div>
                </div>

                {/* Specs Specifications Fields */}
                <div className="border-t border-slate-100 pt-3.5 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Product Specifications</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={specKey1}
                      onChange={(e) => setSpecKey1(e.target.value)}
                      placeholder="Spec Label 1"
                      className="px-2.5 py-1.5 border border-slate-200 rounded focus:outline-none text-xs bg-slate-50 font-medium"
                    />
                    <input
                      type="text"
                      value={specVal1}
                      onChange={(e) => setSpecVal1(e.target.value)}
                      placeholder="Spec Value 1"
                      className="px-2.5 py-1.5 border border-slate-200 rounded focus:outline-none text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={specKey2}
                      onChange={(e) => setSpecKey2(e.target.value)}
                      placeholder="Spec Label 2"
                      className="px-2.5 py-1.5 border border-slate-200 rounded focus:outline-none text-xs bg-slate-50 font-medium"
                    />
                    <input
                      type="text"
                      value={specVal2}
                      onChange={(e) => setSpecVal2(e.target.value)}
                      placeholder="Spec Value 2"
                      className="px-2.5 py-1.5 border border-slate-200 rounded focus:outline-none text-xs"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-all font-semibold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md font-semibold text-xs transition-all"
                  >
                    Save Hardware
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Product Detail Specifications Drawer Modal */}
      {isDetailOpen && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex justify-center items-center z-50 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl relative space-y-4 text-sm border border-slate-100">
            <button
              onClick={() => setIsDetailOpen(false)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                {selectedItem.category}
              </span>
              <h3 className="font-extrabold text-slate-800 text-lg mt-2 leading-tight">
                {selectedItem.name}
              </h3>
              <p className="text-xxs text-slate-400 font-mono mt-0.5">SKU: {selectedItem.sku}</p>
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Technical Specifications</span>
              <div className="space-y-1.5">
                {Object.keys(selectedItem.specs).length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No custom technical specs provided.</p>
                ) : (
                  Object.entries(selectedItem.specs).map(([key, val]) => (
                    <div key={key} className="flex justify-between border-b border-slate-50 pb-1.5 text-xs">
                      <span className="text-slate-500 font-medium">{key}</span>
                      <span className="font-semibold text-slate-800 text-right">{val}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block">Warehouse Storage</span>
                <span className="font-bold text-slate-700">{selectedItem.location}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Supplier Distributor</span>
                <span className="font-bold text-slate-700">{selectedItem.supplier}</span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
