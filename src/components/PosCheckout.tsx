/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShoppingCart, Search, Plus, Minus, Trash2, User, Mail, Receipt, Ticket, Sparkles, Printer, Check, ArrowLeft, AlertCircle } from 'lucide-react';
import { InventoryItem, Transaction } from '../types';
import SecurePaymentGateway from './SecurePaymentGateway';

interface PosCheckoutProps {
  inventory: InventoryItem[];
  onPaymentSuccess: (transaction: Transaction) => void;
}

export default function PosCheckout({ inventory, onPaymentSuccess }: PosCheckoutProps) {
  const [cart, setCart] = useState<{ item: InventoryItem; quantity: number }[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  
  // Checkout Info
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [activeDiscount, setActiveDiscount] = useState<{ code: string; percent: number; value: number }>({ code: '', percent: 0, value: 0 });
  const [promoError, setPromoError] = useState('');
  
  // Wizard state
  const [step, setStep] = useState<'BASKET' | 'GATEWAY' | 'RECEIPT'>('BASKET');
  const [latestTransaction, setLatestTransaction] = useState<Transaction | null>(null);

  // Categories list
  const categories = ['ALL', 'CPU', 'GPU', 'RAM', 'Motherboard', 'Storage', 'Power Supply', 'Case', 'Cooling', 'Peripherals', 'Pre-built PC'];

  // Add item to cart safely
  const addToCart = (product: InventoryItem) => {
    if (product.quantity <= 0) return;
    
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          // Cannot exceed available stock
          return prev;
        }
        return prev.map((c) => (c.item.id === product.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { item: product, quantity: 1 }];
    });
  };

  // Decrement item quantity safely
  const removeFromCart = (productId: string) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === productId);
      if (existing) {
        if (existing.quantity <= 1) {
          return prev.filter((c) => c.item.id !== productId);
        }
        return prev.map((c) => (c.item.id === productId ? { ...c, quantity: c.quantity - 1 } : c));
      }
      return prev;
    });
  };

  // Completely delete item from cart
  const deleteFromCart = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.item.id !== productId));
  };

  // Apply promo codes
  const applyPromo = () => {
    setPromoError('');
    const code = promoCode.trim().toUpperCase();
    if (code === 'TECH5') {
      setActiveDiscount({ code: 'TECH5', percent: 5, value: 0 });
    } else if (code === 'BUILDER10') {
      setActiveDiscount({ code: 'BUILDER10', percent: 0, value: 10.00 });
    } else if (code === 'VIP15') {
      setActiveDiscount({ code: 'VIP15', percent: 15, value: 0 });
    } else {
      setPromoError('Invalid coupon. Try TECH5, BUILDER10, or VIP15.');
    }
  };

  // Calculations
  const subtotal = cart.reduce((acc, c) => acc + c.item.price * c.quantity, 0);
  const discountAmount = activeDiscount.percent > 0 
    ? (subtotal * activeDiscount.percent) / 100 
    : Math.min(activeDiscount.value, subtotal);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const tax = taxableAmount * 0.08; // 8% sales tax
  const total = taxableAmount + tax;

  // Filter products
  const filteredProducts = inventory.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = categoryFilter === 'ALL' || item.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const handleGatewaySuccess = (tx: Transaction) => {
    setLatestTransaction(tx);
    onPaymentSuccess(tx);
    setStep('RECEIPT');
  };

  const resetSale = () => {
    setCart([]);
    setCustomerName('');
    setCustomerEmail('');
    setPromoCode('');
    setActiveDiscount({ code: '', percent: 0, value: 0 });
    setLatestTransaction(null);
    setStep('BASKET');
  };

  return (
    <div className="space-y-6">
      
      {/* Step Header Indicator */}
      <div className="flex items-center justify-between bg-white border border-slate-100 p-4 rounded-xl shadow-xs">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-indigo-600" />
          <h2 className="font-bold text-slate-800 text-base">POS Billing Terminal</h2>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xxs ${step === 'BASKET' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>1</span>
            <span className={step === 'BASKET' ? 'text-indigo-600' : 'text-slate-500'}>Build Basket</span>
          </div>
          <div className="w-6 h-px bg-slate-200" />
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xxs ${step === 'GATEWAY' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>2</span>
            <span className={step === 'GATEWAY' ? 'text-indigo-600' : 'text-slate-500'}>Secure Clearing</span>
          </div>
          <div className="w-6 h-px bg-slate-200" />
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xxs ${step === 'RECEIPT' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>3</span>
            <span className={step === 'RECEIPT' ? 'text-emerald-600' : 'text-slate-500'}>Receipt Invoice</span>
          </div>
        </div>
      </div>

      {step === 'BASKET' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Panel: Catalog Selection */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* Filters bar */}
            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search catalog by model, brand, or SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-sm"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              </div>

              {/* Category badges */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Catalog Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[580px] overflow-y-auto pr-1">
              {filteredProducts.map((product) => {
                const inCart = cart.find((c) => c.item.id === product.id)?.quantity || 0;
                const remainingStock = product.quantity - inCart;
                const isOutOfStock = product.quantity === 0;
                const isLowStock = product.quantity > 0 && product.quantity <= product.lowStockThreshold;

                return (
                  <div
                    key={product.id}
                    onClick={() => { if (remainingStock > 0) addToCart(product); }}
                    className={`bg-white border border-slate-100 rounded-2xl p-4 shadow-xs hover:border-indigo-200 cursor-pointer transition-all flex flex-col justify-between ${
                      isOutOfStock ? 'opacity-65 grayscale hover:border-slate-200' : ''
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-2 py-0.5 rounded">
                          {product.category}
                        </span>
                        
                        {/* Stock Badges */}
                        {isOutOfStock ? (
                          <span className="text-[10px] font-bold bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                            Out of Stock
                          </span>
                        ) : isLowStock ? (
                          <span className="text-[10px] font-bold bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Low Stock ({remainingStock} left)
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium bg-slate-50 text-slate-500 px-2 py-0.5 rounded-full">
                            In Stock ({remainingStock})
                          </span>
                        )}
                      </div>

                      <h4 className="font-semibold text-slate-800 text-sm line-clamp-2 leading-tight min-h-[36px]">
                        {product.name}
                      </h4>
                      <p className="text-xxs font-mono text-slate-400 mt-1">SKU: {product.sku}</p>
                    </div>

                    <div className="flex justify-between items-end mt-4">
                      <div>
                        <span className="text-xxs text-slate-400">Retail Price</span>
                        <div className="font-bold font-mono text-slate-800 text-base">
                          ${product.price.toFixed(2)}
                        </div>
                      </div>
                      <button
                        disabled={remainingStock <= 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(product);
                        }}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                          remainingStock <= 0
                            ? 'bg-slate-50 text-slate-300 cursor-not-allowed'
                            : 'bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white shadow-xs'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {filteredProducts.length === 0 && (
                <div className="col-span-2 py-12 text-center text-slate-400 bg-white border border-dashed border-slate-200 rounded-2xl">
                  <AlertCircle className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm">No hardware matched your criteria.</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Active Basket & Checkout Metadata */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-4 flex flex-col justify-between min-h-[500px]">
              
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                    <span>Active Basket</span>
                    <span className="bg-indigo-50 text-indigo-600 text-xxs px-2 py-0.5 rounded-full font-bold">
                      {cart.reduce((acc, c) => acc + c.quantity, 0)} items
                    </span>
                  </h3>
                  {cart.length > 0 && (
                    <button
                      onClick={() => setCart([])}
                      className="text-slate-400 hover:text-slate-600 text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear All
                    </button>
                  )}
                </div>

                {/* Cart Items list */}
                {cart.length === 0 ? (
                  <div className="py-16 text-center text-slate-300 flex flex-col items-center justify-center">
                    <ShoppingCart className="w-12 h-12 stroke-1 text-slate-200 mb-3" />
                    <p className="text-sm font-medium">Basket is empty.</p>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-[200px]">
                      Click products in the catalog on the left to add items.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                    {cart.map((c) => (
                      <div key={c.item.id} className="flex justify-between items-center p-2 border border-slate-50 rounded-xl bg-slate-50/50">
                        <div className="min-w-0 flex-1 pr-3">
                          <span className="text-xs font-semibold text-slate-800 block truncate">
                            {c.item.name}
                          </span>
                          <span className="text-xxs font-mono text-slate-400">
                            ${c.item.price.toFixed(2)} each • Qty: {c.quantity}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => removeFromCart(c.item.id)}
                            className="w-6 h-6 rounded bg-white hover:bg-slate-100 border border-slate-100 flex items-center justify-center text-slate-600 transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold font-mono w-4 text-center">{c.quantity}</span>
                          <button
                            onClick={() => addToCart(c.item)}
                            disabled={c.quantity >= c.item.quantity}
                            className="w-6 h-6 rounded bg-white hover:bg-slate-100 border border-slate-100 flex items-center justify-center text-slate-600 disabled:opacity-50 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => deleteFromCart(c.item.id)}
                            className="w-6 h-6 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded flex items-center justify-center transition-colors ml-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Coupons / Promo */}
                {cart.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          placeholder="Promo code (e.g. TECH5)"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 border border-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-xs font-mono"
                        />
                        <Ticket className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      </div>
                      <button
                        onClick={applyPromo}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                    {promoError && <p className="text-[10px] text-rose-600 font-medium">{promoError}</p>}
                    {activeDiscount.code && (
                      <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                        <Check className="w-3 h-3" /> Code <strong>{activeDiscount.code}</strong> applied ({activeDiscount.percent > 0 ? `${activeDiscount.percent}%` : `$${activeDiscount.value}`} off).
                      </p>
                    )}
                  </div>
                )}

                {/* Customer Details info */}
                {cart.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Customer Information</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Customer Name"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 border border-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-xs"
                        />
                        <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      </div>
                      <div className="relative">
                        <input
                          type="email"
                          placeholder="Customer Email"
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 border border-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-xs"
                        />
                        <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Subtotal, tax, and action trigger */}
              {cart.length > 0 && (
                <div className="space-y-3 border-t border-slate-100 pt-4 mt-4">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-500">
                      <span>Subtotal</span>
                      <span className="font-mono font-medium">${subtotal.toFixed(2)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-rose-500 font-medium">
                        <span>Discount</span>
                        <span className="font-mono">- ${discountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-500">
                      <span>Standard Sales Tax (8%)</span>
                      <span className="font-mono font-medium">${tax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-800 font-bold text-sm pt-1.5 border-t border-slate-50">
                      <span>Total Amount</span>
                      <span className="font-mono text-indigo-600">${total.toFixed(2)}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setStep('GATEWAY')}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2.5 rounded-xl shadow-md shadow-indigo-100 flex items-center justify-center gap-1.5 transition-all mt-1"
                  >
                    <span>Proceed to Secure Gateway</span>
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>
      )}

      {step === 'GATEWAY' && (
        <div className="space-y-4">
          <button
            onClick={() => setStep('BASKET')}
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 transition-colors font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Basket Edition
          </button>
          
          <SecurePaymentGateway
            cart={cart}
            total={total}
            subtotal={subtotal}
            tax={tax}
            discount={discountAmount}
            customerName={customerName}
            customerEmail={customerEmail}
            onPaymentSuccess={handleGatewaySuccess}
            onCancel={() => setStep('BASKET')}
          />
        </div>
      )}

      {step === 'RECEIPT' && latestTransaction && (
        <div className="max-w-xl mx-auto space-y-6">
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-4 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>
                <strong>Success!</strong> Inventory deducted and receipt recorded as <strong>{latestTransaction.id}</strong>.
              </span>
            </div>
            <button
              onClick={() => {
                const doc = window.open('', '_blank');
                if (doc) {
                  doc.document.write(`
                    <html>
                      <head>
                        <title>Invoice - ${latestTransaction.id}</title>
                        <style>
                          body { font-family: 'Courier New', Courier, monospace; padding: 20px; max-width: 500px; margin: auto; }
                          h2 { text-align: center; margin-bottom: 5px; }
                          p { margin: 3px 0; font-size: 13px; }
                          table { width: 100%; border-collapse: collapse; margin: 15px 0; }
                          th, td { text-align: left; padding: 5px 0; font-size: 13px; }
                          .totals { text-align: right; }
                          .center { text-align: center; }
                          .border { border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 10px 0; margin: 10px 0; }
                        </style>
                      </head>
                      <body onload="window.print()">
                        <h2>APEX COMPUTER SHOP</h2>
                        <p class="center">Silicon Valley HQ, Block C</p>
                        <p class="center">Tel: (555) 019-9921</p>
                        <div class="border">
                          <p><strong>INVOICE:</strong> ${latestTransaction.id}</p>
                          <p><strong>DATE:</strong> ${new Date(latestTransaction.timestamp).toLocaleString()}</p>
                          <p><strong>CUSTOMER:</strong> ${latestTransaction.customerName}</p>
                          <p><strong>EMAIL:</strong> ${latestTransaction.customerEmail}</p>
                        </div>
                        <table>
                          <thead>
                            <tr>
                              <th>Item</th>
                              <th>Qty</th>
                              <th>Price</th>
                              <th class="totals">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${latestTransaction.items.map(item => `
                              <tr>
                                <td>${item.name.substring(0, 20)}...</td>
                                <td>${item.quantity}</td>
                                <td>$${item.price.toFixed(2)}</td>
                                <td class="totals">$${(item.price * item.quantity).toFixed(2)}</td>
                              </tr>
                            `).join('')}
                          </tbody>
                        </table>
                        <div class="border totals">
                          <p>SUBTOTAL: $${latestTransaction.subtotal.toFixed(2)}</p>
                          ${latestTransaction.discount > 0 ? `<p>DISCOUNT: -$${latestTransaction.discount.toFixed(2)}</p>` : ''}
                          <p>TAX (8%): $${latestTransaction.tax.toFixed(2)}</p>
                          <p><strong>GRAND TOTAL: $${latestTransaction.total.toFixed(2)}</strong></p>
                        </div>
                        <p class="center">Payment Method: ${latestTransaction.paymentMethod}</p>
                        <p class="center">Ref: ${latestTransaction.paymentDetails.transactionRef}</p>
                        <p class="center" style="margin-top: 20px;">*** THANK YOU FOR YOUR VISIT ***</p>
                      </body>
                    </html>
                  `);
                  doc.document.close();
                }
              }}
              className="text-emerald-700 bg-emerald-100 hover:bg-emerald-200 text-xxs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all"
            >
              <Printer className="w-3 h-3" /> Print Invoice
            </button>
          </div>

          {/* Paper-styled Receipt */}
          <div className="bg-white border border-slate-200 shadow-xl rounded-3xl p-6 md:p-8 text-slate-800 space-y-6 relative overflow-hidden">
            {/* Hanging paper top teeth effect */}
            <div className="absolute top-0 inset-x-0 h-1.5 bg-indigo-600" />

            <div className="text-center space-y-1">
              <span className="text-xs uppercase font-extrabold tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                APEX COMPUTER SHOP
              </span>
              <h3 className="font-extrabold text-xl text-slate-800 mt-2">Sale Invoice Summary</h3>
              <p className="text-xs text-slate-400">101 Silicon Valley Parkway, Suite B</p>
            </div>

            {/* Meta logs */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div>
                <span className="text-slate-400 block">Invoice Number</span>
                <span className="font-bold text-slate-700 font-mono">{latestTransaction.id}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Date / Stamp</span>
                <span className="font-medium text-slate-700">
                  {new Date(latestTransaction.timestamp).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Customer</span>
                <span className="font-bold text-slate-700">{latestTransaction.customerName}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Payment Method</span>
                <span className="font-medium text-slate-700 font-mono">
                  {latestTransaction.paymentMethod} {latestTransaction.paymentDetails.last4 ? `(*${latestTransaction.paymentDetails.last4})` : ''}
                </span>
              </div>
            </div>

            {/* List items */}
            <div className="space-y-3.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block pb-1 border-b border-slate-100">Ordered Hardware</span>
              {latestTransaction.items.map((it, idx) => (
                <div key={idx} className="flex justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-700 block max-w-sm truncate">{it.name}</span>
                    <span className="text-slate-400 font-mono text-[10px]">{it.sku}</span>
                  </div>
                  <div className="text-right whitespace-nowrap ml-4">
                    <span className="text-slate-500 font-mono">{it.quantity} x ${it.price.toFixed(2)}</span>
                    <span className="font-bold text-slate-800 font-mono block">${(it.price * it.quantity).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Calculation details */}
            <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span className="font-mono font-medium">${latestTransaction.subtotal.toFixed(2)}</span>
              </div>
              {latestTransaction.discount > 0 && (
                <div className="flex justify-between text-rose-500 font-medium">
                  <span>Promo Discount Applied</span>
                  <span className="font-mono">- ${latestTransaction.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500">
                <span>Sales Tax (8.00%)</span>
                <span className="font-mono font-medium">${latestTransaction.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-800 font-black text-sm pt-2.5 border-t border-dashed border-slate-200">
                <span>GRAND TOTAL PAID</span>
                <span className="font-mono text-indigo-600">${latestTransaction.total.toFixed(2)}</span>
              </div>
            </div>

            {/* QR/Barcode Styling */}
            <div className="flex flex-col items-center pt-4 border-t border-slate-100 gap-2">
              {/* Barcode line mock */}
              <div className="h-10 w-44 flex gap-[1px] items-stretch select-none">
                {Array.from({ length: 32 }).map((_, idx) => {
                  const widths = [1, 2, 3, 4];
                  const width = widths[(idx * 7 + 13) % widths.length];
                  const isGap = (idx * 3 + 1) % 4 === 0;
                  return (
                    <div
                      key={idx}
                      className={`h-full ${isGap ? 'bg-transparent' : 'bg-slate-800'}`}
                      style={{ flexGrow: width }}
                    />
                  );
                })}
              </div>
              <span className="font-mono text-[9px] text-slate-400 tracking-widest">{latestTransaction.paymentDetails.transactionRef}</span>
            </div>

            {/* New checkout button */}
            <div className="pt-2">
              <button
                onClick={resetSale}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2.5 rounded-xl transition-all"
              >
                Launch New Billing Order
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
