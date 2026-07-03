/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { LayoutDashboard, Database, ShoppingCart, Bell, Settings, Info, Cpu, HardDrive, Cpu as GpuIcon, Disc, Layers, DollarSign, LogOut } from 'lucide-react';
import { InventoryItem, StockLog, Transaction, AlertSetting } from './types';
import { INITIAL_INVENTORY, INITIAL_LOGS, INITIAL_TRANSACTIONS } from './initialData';
import Dashboard from './components/Dashboard';
import InventoryManager from './components/InventoryManager';
import PosCheckout from './components/PosCheckout';
import NotificationsCenter, { ToastMessage } from './components/NotificationsCenter';

const DEFAULT_ALERT_SETTINGS: AlertSetting[] = [
  { id: 'set-1', category: 'ALL', criticalThreshold: 5, emailAlerts: true, soundAlerts: true, browserNotifications: true },
  { id: 'set-2', category: 'GPU', criticalThreshold: 4, emailAlerts: true, soundAlerts: true, browserNotifications: true },
  { id: 'set-3', category: 'RAM', criticalThreshold: 8, emailAlerts: true, soundAlerts: true, browserNotifications: true },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'INVENTORY' | 'POS'>('DASHBOARD');

  // State initialization with localStorage fallback
  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('computer_shop_inventory');
    return saved ? JSON.parse(saved) : INITIAL_INVENTORY;
  });

  const [logs, setLogs] = useState<StockLog[]>(() => {
    const saved = localStorage.getItem('computer_shop_logs');
    return saved ? JSON.parse(saved) : INITIAL_LOGS;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('computer_shop_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [alertSettings, setAlertSettings] = useState<AlertSetting[]>(() => {
    const saved = localStorage.getItem('computer_shop_alert_settings');
    return saved ? JSON.parse(saved) : DEFAULT_ALERT_SETTINGS;
  });

  // Toasts management state
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem('computer_shop_inventory', JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem('computer_shop_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('computer_shop_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('computer_shop_alert_settings', JSON.stringify(alertSettings));
  }, [alertSettings]);

  // Helper to add toast messages
  const addToast = useCallback((type: ToastMessage['type'], title: string, description: string) => {
    const newToast: ToastMessage = {
      id: `toast-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      type,
      title,
      description,
    };
    setToasts((prev) => [...prev, newToast]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Check and trigger stock alerts
  const checkStockThresholds = useCallback((itemsList: InventoryItem[]) => {
    itemsList.forEach((item) => {
      if (item.quantity === 0) {
        // Trigger Critical Alert
        const catSetting = alertSettings.find((s) => s.category === item.category) || alertSettings.find((s) => s.category === 'ALL');
        if (catSetting && catSetting.browserNotifications) {
          addToast('ALERT', 'CRITICAL: Hardware Depleted', `"${item.name}" (SKU: ${item.sku}) is completely OUT OF STOCK!`);
          if (catSetting.soundAlerts) {
            // Simulated sound trigger
            console.log(`[ALERT SOUND] Critical alert: ${item.name} is depleted.`);
          }
        }
      } else if (item.quantity <= item.lowStockThreshold) {
        // Trigger Warning Alert
        const catSetting = alertSettings.find((s) => s.category === item.category) || alertSettings.find((s) => s.category === 'ALL');
        if (catSetting && catSetting.browserNotifications) {
          addToast('WARNING', 'Low Stock Warning', `"${item.name}" has only ${item.quantity} units left. (Threshold: ${item.lowStockThreshold})`);
        }
      }
    });
  }, [alertSettings, addToast]);

  // Run initial check on load
  useEffect(() => {
    // Timeout to let DOM load without sudden toasts spam
    const timer = setTimeout(() => {
      const lowStockList = inventory.filter((i) => i.quantity <= i.lowStockThreshold);
      if (lowStockList.length > 0) {
        addToast('INFO', 'Active Alerts Sync', `Found ${lowStockList.length} items with low/depleted stock levels.`);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, []); // Run once on startup

  // Add Item handler
  const handleAddItem = (newItem: Omit<InventoryItem, 'id' | 'lastUpdated'>) => {
    const item: InventoryItem = {
      ...newItem,
      id: `inv-${Date.now()}`,
      lastUpdated: new Date().toISOString(),
    };

    setInventory((prev) => {
      const updated = [item, ...prev];
      checkStockThresholds([item]);
      return updated;
    });

    const log: StockLog = {
      id: `log-${Date.now()}`,
      itemId: item.id,
      itemName: item.name,
      sku: item.sku,
      type: 'STOCK_IN',
      quantityChange: item.quantity,
      previousQuantity: 0,
      newQuantity: item.quantity,
      timestamp: new Date().toISOString(),
      note: `Added new hardware asset to inventory. shelving location: ${item.location}.`,
      user: 'Sarah Manager',
    };

    setLogs((prev) => [log, ...prev]);
    addToast('SUCCESS', 'Hardware Asset Added', `"${item.name}" added to category ${item.category}.`);
  };

  // Update Item handler
  const handleUpdateItem = (id: string, updates: Partial<InventoryItem>) => {
    let oldQty = 0;
    let oldName = '';
    let oldSku = '';

    setInventory((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          oldQty = item.quantity;
          oldName = item.name;
          oldSku = item.sku;
          const updated = { ...item, ...updates, lastUpdated: new Date().toISOString() };
          
          // Trigger stock alerts if quantity decreased
          if (updates.quantity !== undefined && updates.quantity < item.quantity) {
            checkStockThresholds([updated]);
          }
          return updated;
        }
        return item;
      })
    );

    // Create log if quantity changed
    if (updates.quantity !== undefined && updates.quantity !== oldQty) {
      const diff = updates.quantity - oldQty;
      const log: StockLog = {
        id: `log-${Date.now()}`,
        itemId: id,
        itemName: updates.name || oldName,
        sku: updates.sku || oldSku,
        type: diff > 0 ? 'STOCK_IN' : 'ADJUSTMENT',
        quantityChange: diff,
        previousQuantity: oldQty,
        newQuantity: updates.quantity,
        timestamp: new Date().toISOString(),
        note: `Manual quantity adjustment via inventory manager panel.`,
        user: 'Sarah Manager',
      };
      setLogs((prev) => [log, ...prev]);
    }

    addToast('SUCCESS', 'Inventory Item Saved', `Saved updates for "${updates.name || oldName}".`);
  };

  // Delete Item handler
  const handleDeleteItem = (id: string) => {
    let deletedName = '';
    setInventory((prev) => {
      const item = prev.find((i) => i.id === id);
      deletedName = item ? item.name : 'Unknown Item';
      return prev.filter((i) => i.id !== id);
    });

    addToast('WARNING', 'Hardware Asset Deleted', `"${deletedName}" has been removed from the catalog database.`);
  };

  // Restock handler
  const handleRestock = (itemId: string, qty: number) => {
    let itemName = '';
    let itemSku = '';
    let oldQty = 0;

    setInventory((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          itemName = item.name;
          itemSku = item.sku;
          oldQty = item.quantity;
          return { ...item, quantity: item.quantity + qty, lastUpdated: new Date().toISOString() };
        }
        return item;
      })
    );

    const log: StockLog = {
      id: `log-${Date.now()}`,
      itemId,
      itemName,
      sku: itemSku,
      type: 'STOCK_IN',
      quantityChange: qty,
      previousQuantity: oldQty,
      newQuantity: oldQty + qty,
      timestamp: new Date().toISOString(),
      note: `Replenished stock levels by +${qty} units. Alert clears dynamically.`,
      user: 'Sarah Manager',
    };

    setLogs((prev) => [log, ...prev]);
    addToast('SUCCESS', 'Stock Replenished', `Added +${qty} units of "${itemName}". Low-stock alerts resolved.`);
  };

  // Transaction clearing handler from Secure Checkout success
  const handlePaymentSuccess = (tx: Transaction) => {
    // Append transaction
    setTransactions((prev) => [tx, ...prev]);

    // Decrement inventory quantities and create SALE logs
    setInventory((prev) => {
      const nextInventory = prev.map((item) => {
        const boughtItem = tx.items.find((b) => b.itemId === item.id);
        if (boughtItem) {
          return {
            ...item,
            quantity: Math.max(0, item.quantity - boughtItem.quantity),
            lastUpdated: new Date().toISOString(),
          };
        }
        return item;
      });

      // Scan new inventory for alerts immediately
      setTimeout(() => checkStockThresholds(nextInventory), 100);
      return nextInventory;
    });

    // Create stock movement logs
    tx.items.forEach((bought, index) => {
      const matchedInv = inventory.find((i) => i.id === bought.itemId);
      const prevQty = matchedInv ? matchedInv.quantity : bought.quantity;
      
      const log: StockLog = {
        id: `log-tx-${tx.id}-${index}-${Date.now()}`,
        itemId: bought.itemId,
        itemName: bought.name,
        sku: bought.sku,
        type: 'SALE',
        quantityChange: -bought.quantity,
        previousQuantity: prevQty,
        newQuantity: Math.max(0, prevQty - bought.quantity),
        timestamp: new Date().toISOString(),
        note: `Customer transaction checkout completed safely via secure pipeline. Order ref: ${tx.id}`,
        user: 'POS Checkout System',
      };

      setLogs((prev) => [log, ...prev]);
    });

    addToast('SUCCESS', 'Payment Process Cleared', `Order ${tx.id} cleared. Billed total: $${tx.total.toFixed(2)}.`);
  };

  return (
    <div className="bg-slate-50 min-h-screen font-sans flex flex-col justify-between text-slate-700 antialiased selection:bg-indigo-500 selection:text-white">
      
      {/* Platform Header */}
      <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-base tracking-tight text-white flex items-center gap-2">
                <span>Apex Micro-Systems</span>
                <span className="text-[10px] bg-indigo-500/25 border border-indigo-400/40 text-indigo-300 font-mono font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Live Admin Node
                </span>
              </h1>
              <p className="text-xxs text-slate-400 font-medium">Enterprise Inventory Management & Secure Billing Node</p>
            </div>
          </div>

          {/* Tab Navigation */}
          <nav className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 self-start sm:self-center">
            <button
              onClick={() => setActiveTab('DASHBOARD')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                activeTab === 'DASHBOARD'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard Hub</span>
            </button>

            <button
              onClick={() => setActiveTab('INVENTORY')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                activeTab === 'INVENTORY'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Hardware Stock</span>
            </button>

            <button
              onClick={() => setActiveTab('POS')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                activeTab === 'POS'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>POS Terminal</span>
            </button>
          </nav>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full">
        {activeTab === 'DASHBOARD' && (
          <Dashboard
            inventory={inventory}
            logs={logs}
            transactions={transactions}
            onRestock={handleRestock}
            onSetTab={setActiveTab}
          />
        )}

        {activeTab === 'INVENTORY' && (
          <InventoryManager
            inventory={inventory}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            alertSettings={alertSettings}
            onUpdateAlertSettings={setAlertSettings}
          />
        )}

        {activeTab === 'POS' && (
          <PosCheckout
            inventory={inventory}
            onPaymentSuccess={handlePaymentSuccess}
          />
        )}
      </main>

      {/* Footer Area */}
      <footer className="bg-white border-t border-slate-100 py-6 text-slate-400 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xxs font-semibold font-mono tracking-wider uppercase text-slate-400">
              SECURE CRYPTO CHANNEL • SSL SESSION ACTIVE
            </span>
          </div>
          <span className="text-xxs font-medium">
            © 2026 Apex Micro-Systems. Standard PCI-DSS Sandbox Protocol.
          </span>
        </div>
      </footer>

      {/* System Toaster Center */}
      <NotificationsCenter toasts={toasts} onDismiss={dismissToast} />

    </div>
  );
}
