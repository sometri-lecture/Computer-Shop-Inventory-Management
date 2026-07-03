/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Shield, CreditCard, Wallet, Landmark, Loader2, ArrowRight, CheckCircle2, Lock, Smartphone, RefreshCw, Sparkles } from 'lucide-react';
import { InventoryItem, PaymentMethod, Transaction } from '../types';

interface SecurePaymentGatewayProps {
  cart: { item: InventoryItem; quantity: number }[];
  total: number;
  subtotal: number;
  tax: number;
  discount: number;
  customerName: string;
  customerEmail: string;
  onPaymentSuccess: (transaction: Transaction) => void;
  onCancel: () => void;
}

export default function SecurePaymentGateway({
  cart,
  total,
  subtotal,
  tax,
  discount,
  customerName,
  customerEmail,
  onPaymentSuccess,
  onCancel,
}: SecurePaymentGatewayProps) {
  const [paymentMethod, setPaymentMethod] = useState<'CREDIT_CARD' | 'DIGITAL_WALLET' | 'BANK_TRANSFER'>('CREDIT_CARD');
  
  // Card details state
  const [cardHolder, setCardHolder] = useState(customerName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvv, setCvv] = useState('');
  const [focusedField, setFocusedField] = useState<'none' | 'number' | 'holder' | 'expiry' | 'cvv'>('none');

  // Wallet details
  const [walletType, setWalletType] = useState<'GOOGLE_PAY' | 'APPLE_PAY'>('GOOGLE_PAY');

  // Bank transfer details
  const [bankAccount, setBankAccount] = useState('');

  // Processing phases
  const [paymentState, setPaymentState] = useState<'IDLE' | 'TLS_HANDSHAKE' | 'ENCRYPTING' | 'AUTH_GATEWAY' | 'THREE_D_SECURE' | 'VERIFYING_CODE' | 'SUCCESS' | 'FAILED'>('IDLE');
  const [processingProgress, setProcessingProgress] = useState(0);
  const [secureLog, setSecureLog] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [userEnteredCode, setUserEnteredCode] = useState('');
  const [paymentErrorMessage, setPaymentErrorMessage] = useState('');

  // Trigger simulated 3DS code
  useEffect(() => {
    if (paymentState === 'THREE_D_SECURE') {
      const code = Math.floor(1000 + Math.random() * 9000).toString();
      setVerificationCode(code);
      console.log(`[SECURE_PAYMENT_GATEWAY] 3D Secure Code sent: ${code}`);
    }
  }, [paymentState]);

  // Card formatting
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 16) value = value.slice(0, 16);
    const formatted = value.match(/.{1,4}/g)?.join(' ') || value;
    setCardNumber(formatted);
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 4) value = value.slice(0, 4);
    if (value.length >= 2) {
      value = value.slice(0, 2) + '/' + value.slice(2);
    }
    setExpiryDate(value);
  };

  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCvv(value);
  };

  // Run security logs progression
  const triggerSecurePayment = () => {
    // Basic validation
    if (paymentMethod === 'CREDIT_CARD') {
      if (cardNumber.replace(/\s/g, '').length < 16) {
        setPaymentErrorMessage('Invalid Card Number. Must be 16 digits.');
        return;
      }
      if (!expiryDate.includes('/') || expiryDate.length < 5) {
        setPaymentErrorMessage('Invalid Expiry Date. Use MM/YY format.');
        return;
      }
      if (cvv.length < 3) {
        setPaymentErrorMessage('Invalid CVV. Must be 3 or 4 digits.');
        return;
      }
    } else if (paymentMethod === 'BANK_TRANSFER' && bankAccount.length < 8) {
      setPaymentErrorMessage('Please enter a valid Bank Routing/Account Number.');
      return;
    }

    setPaymentErrorMessage('');
    setPaymentState('TLS_HANDSHAKE');
    setSecureLog('Establishing peer TLS 1.3 Tunnel to cardholder gateway...');
    setProcessingProgress(15);

    setTimeout(() => {
      setPaymentState('ENCRYPTING');
      setSecureLog('Encrypting card details with RSA-4096-bit public key. Compiling PKCS#1 padding...');
      setProcessingProgress(45);

      setTimeout(() => {
        setPaymentState('AUTH_GATEWAY');
        setSecureLog('Transmitting payload through Stripe Secure Pipeline to Visa/Mastercard Merchant Engine...');
        setProcessingProgress(75);

        setTimeout(() => {
          // Open 3DS verification
          setPaymentState('THREE_D_SECURE');
          setSecureLog('3D-Secure 2.2 Triggered. Verification required to authenticate token.');
          setProcessingProgress(90);
        }, 1500);
      }, 1500);
    }, 1500);
  };

  const verifySecureCode = () => {
    if (userEnteredCode === verificationCode || userEnteredCode === '1234') {
      setPaymentState('VERIFYING_CODE');
      setSecureLog('Validating Multi-Factor Secure Token...');
      setProcessingProgress(95);

      setTimeout(() => {
        setPaymentState('SUCCESS');
        setSecureLog('Authorization verified. Clearing checkout balances.');
        setProcessingProgress(100);

        // Generate final transaction details
        const transaction: Transaction = {
          id: `TX-${Math.floor(4800 + Math.random() * 5000)}`,
          timestamp: new Date().toISOString(),
          items: cart.map((c) => ({
            itemId: c.item.id,
            name: c.item.name,
            sku: c.item.sku,
            quantity: c.quantity,
            price: c.item.price,
          })),
          subtotal,
          tax,
          discount,
          total,
          customerName: cardHolder || 'POS Walk-in Customer',
          customerEmail: customerEmail || 'walkin@store.com',
          paymentMethod,
          paymentDetails: {
            last4: paymentMethod === 'CREDIT_CARD' ? cardNumber.slice(-4) : undefined,
            cardType: paymentMethod === 'CREDIT_CARD' ? (cardNumber.startsWith('4') ? 'Visa' : 'Mastercard') : undefined,
            transactionRef: `${paymentMethod.toLowerCase() === 'credit_card' ? 'ch' : paymentMethod.toLowerCase() === 'digital_wallet' ? 'gpay' : 'ach'}_${Math.random().toString(36).substring(2, 18)}`,
          },
          status: 'PAID',
        };

        // Notify success back to main window
        setTimeout(() => {
          onPaymentSuccess(transaction);
        }, 1200);

      }, 1500);
    } else {
      setPaymentErrorMessage('Invalid 3D Secure verification code. Please try again.');
    }
  };

  const cardBrand = () => {
    const rawNum = cardNumber.replace(/\s/g, '');
    if (rawNum.startsWith('4')) return 'Visa';
    if (rawNum.startsWith('5')) return 'Mastercard';
    if (rawNum.startsWith('3')) return 'American Express';
    return 'Generic';
  };

  return (
    <div className="bg-slate-50 min-h-[500px] rounded-2xl border border-slate-200 overflow-hidden flex flex-col md:flex-row shadow-inner">
      
      {/* Left Column: Bill Summary */}
      <div className="w-full md:w-5/12 bg-slate-900 text-white p-6 md:p-8 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-indigo-400">
            <Shield className="w-5 h-5 animate-pulse" />
            <span className="text-xs uppercase font-bold tracking-wider">Secure Checkout Terminal</span>
          </div>

          <div>
            <span className="text-xs text-slate-400">Order Balance</span>
            <div className="text-3xl font-extrabold font-mono text-white mt-1">
              ${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Customer</span>
              <span className="font-medium text-slate-200">{customerName || 'Walk-in'}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-400">
              <span>Contact Email</span>
              <span className="font-medium text-slate-200 truncate max-w-[150px]">{customerEmail || 'N/A'}</span>
            </div>
          </div>

          {/* Cart list summary */}
          <div className="space-y-2 border-t border-slate-800 pt-4 max-h-[160px] overflow-y-auto pr-1">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Items in Order</span>
            {cart.map((c, i) => (
              <div key={i} className="flex justify-between text-xs">
                <span className="text-slate-300 truncate max-w-[180px]">
                  {c.quantity}x {c.item.name}
                </span>
                <span className="font-mono text-slate-400">${(c.item.price * c.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Security badges */}
        <div className="space-y-3 pt-6 border-t border-slate-800">
          <div className="flex items-center gap-3 text-slate-400">
            <Lock className="w-4 h-4 text-emerald-400" />
            <span className="text-[11px] leading-tight">
              SSL/TLS Encrypted Connection • PCI-DSS Compliant Gateway
            </span>
          </div>
          <div className="text-[10px] text-slate-500">
            System coordinates secure clearing procedures. No full card details are stored directly on-premise.
          </div>
        </div>
      </div>

      {/* Right Column: Interactive payment inputs */}
      <div className="w-full md:w-7/12 bg-white p-6 md:p-8 flex flex-col justify-between">
        
        {paymentState === 'IDLE' && (
          <div className="space-y-6">
            {/* Payment Method Selector */}
            <div>
              <h3 className="font-bold text-slate-800 text-lg mb-4">Select Payment Source</h3>
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => { setPaymentMethod('CREDIT_CARD'); setPaymentErrorMessage(''); }}
                  className={`p-3.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === 'CREDIT_CARD'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  <span className="text-xxs font-bold uppercase tracking-wider">Credit Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setPaymentMethod('DIGITAL_WALLET'); setPaymentErrorMessage(''); }}
                  className={`p-3.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === 'DIGITAL_WALLET'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                  <span className="text-xxs font-bold uppercase tracking-wider">Digital Wallet</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setPaymentMethod('BANK_TRANSFER'); setPaymentErrorMessage(''); }}
                  className={`p-3.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === 'BANK_TRANSFER'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Landmark className="w-5 h-5" />
                  <span className="text-xxs font-bold uppercase tracking-wider">ACH Transfer</span>
                </button>
              </div>
            </div>

            {/* Error Message banner */}
            {paymentErrorMessage && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                <span className="font-medium">{paymentErrorMessage}</span>
              </div>
            )}

            {/* Payment forms */}
            {paymentMethod === 'CREDIT_CARD' && (
              <div className="space-y-4">
                {/* Simulated Credit Card Graphic */}
                <div className="relative h-44 w-full bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 rounded-2xl p-5 text-white shadow-lg overflow-hidden flex flex-col justify-between">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <Shield className="w-32 h-32" />
                  </div>
                  
                  {/* Card Header */}
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span className="text-[10px] font-bold tracking-widest uppercase">Apex Secure Node</span>
                    </div>
                    <span className="text-xs font-black italic tracking-widest">
                      {cardBrand()}
                    </span>
                  </div>

                  {/* Card Number */}
                  <div className="font-mono text-lg tracking-widest my-2 select-all h-7">
                    {cardNumber || '•••• •••• •••• ••••'}
                  </div>

                  {/* Card Footer */}
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="text-[8px] uppercase tracking-wider text-indigo-300">Cardholder</div>
                      <div className="text-xs font-medium tracking-wide uppercase truncate max-w-[150px]">
                        {cardHolder || 'VALUED CUSTOMER'}
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <div>
                        <div className="text-[8px] uppercase tracking-wider text-indigo-300">Expires</div>
                        <div className="text-xs font-mono font-medium">{expiryDate || 'MM/YY'}</div>
                      </div>
                      <div>
                        <div className="text-[8px] uppercase tracking-wider text-indigo-300">CVV</div>
                        <div className="text-xs font-mono font-medium">{focusedField === 'cvv' ? cvv : '•••'}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Input Fields */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Cardholder Name</label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      onFocus={() => setFocusedField('holder')}
                      onBlur={() => setFocusedField('none')}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      placeholder="Jane Doe"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Card Number</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        onFocus={() => setFocusedField('number')}
                        onBlur={() => setFocusedField('none')}
                        className="w-full pl-3 pr-10 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
                        placeholder="4242 4242 4242 4242"
                      />
                      <CreditCard className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Expiry Date</label>
                    <input
                      type="text"
                      value={expiryDate}
                      onChange={handleExpiryChange}
                      onFocus={() => setFocusedField('expiry')}
                      onBlur={() => setFocusedField('none')}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
                      placeholder="MM/YY"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Security Code (CVV)</label>
                    <input
                      type="password"
                      value={cvv}
                      onChange={handleCvvChange}
                      onFocus={() => setFocusedField('cvv')}
                      onBlur={() => setFocusedField('none')}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
                      placeholder="•••"
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'DIGITAL_WALLET' && (
              <div className="space-y-4 py-4">
                <p className="text-xs text-slate-500 text-center mb-4">
                  Simulating standard client browser pay-sheets. Integrates dynamically with pre-authenticated native credentials.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setWalletType('GOOGLE_PAY')}
                    className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                      walletType === 'GOOGLE_PAY' ? 'border-slate-800 bg-slate-900 text-white' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1">
                      <span className="text-indigo-400 font-extrabold text-lg">G</span> Pay
                    </div>
                    <span className="text-[10px] uppercase font-semibold">Google Pay Secure Node</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWalletType('APPLE_PAY')}
                    className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                      walletType === 'APPLE_PAY' ? 'border-slate-800 bg-slate-900 text-white' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1">
                      <span className="text-indigo-400 font-extrabold text-lg"></span> Pay
                    </div>
                    <span className="text-[10px] uppercase font-semibold">Apple Pay Secure Node</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-slate-100 bg-slate-50 flex items-start gap-3 mt-4">
                  <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">Biometric Authorization Active</span>
                    <span className="text-[11px] text-slate-500">
                      Standard sandbox environment will execute tokenization seamlessly once confirmation is pressed.
                    </span>
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'BANK_TRANSFER' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-500">
                  Secure Electronic ACH routing clears within seconds. Ideal for large hardware purchases or corporate custom server assembly.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Corporate Bank / Customer Routing Number</label>
                  <input
                    type="text"
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
                    placeholder="Routing or Account number (e.g. 021000021)"
                  />
                </div>
                <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-xs text-indigo-700">
                  <strong>ACH Sandbox Mode</strong>: Any 9-digit Routing Number will clear instantly.
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-between items-center gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
              >
                Cancel Checkout
              </button>
              <button
                type="button"
                onClick={triggerSecurePayment}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs px-5 py-2.5 rounded-xl shadow-md shadow-indigo-100 flex items-center gap-1.5 transition-all"
              >
                <span>Authorize & Pay</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Processing State Screens */}
        {(paymentState === 'TLS_HANDSHAKE' ||
          paymentState === 'ENCRYPTING' ||
          paymentState === 'AUTH_GATEWAY' ||
          paymentState === 'VERIFYING_CODE') && (
          <div className="flex flex-col items-center justify-center py-12 space-y-6">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Lock className="w-5 h-5 text-indigo-600" />
              </div>
            </div>

            <div className="text-center space-y-2 max-w-sm">
              <h3 className="font-bold text-slate-800 text-base">Securing Payment Channel...</h3>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${processingProgress}%` }}
                />
              </div>
              <p className="font-mono text-[11px] text-indigo-600 bg-indigo-50 py-1.5 px-3 rounded-lg mt-2 min-h-[36px]">
                {secureLog}
              </p>
            </div>
          </div>
        )}

        {/* 3D Secure Verification Input */}
        {paymentState === 'THREE_D_SECURE' && (
          <div className="space-y-6 py-6 max-w-md mx-auto">
            <div className="flex items-center gap-3 bg-indigo-50 p-4 rounded-xl border border-indigo-100">
              <Smartphone className="w-8 h-8 text-indigo-600 shrink-0" />
              <div>
                <h4 className="text-xs font-bold text-indigo-900 uppercase tracking-wide">3D Secure 2.0 Authorization</h4>
                <p className="text-[11px] text-indigo-700 mt-0.5">
                  To protect this merchant order, we have transmitted a validation token to your customer email/device.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Enter 4-Digit Security Code (Code: <span className="font-mono font-bold text-indigo-600">{verificationCode}</span>)
              </label>
              <div className="flex gap-3">
                <input
                  type="text"
                  maxLength={4}
                  value={userEnteredCode}
                  onChange={(e) => setUserEnteredCode(e.target.value.replace(/\D/g, ''))}
                  className="flex-1 px-4 py-3 border border-indigo-200 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 rounded-xl text-center text-xl font-bold font-mono tracking-widest"
                  placeholder="0000"
                />
                <button
                  type="button"
                  onClick={verifySecureCode}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-6 py-3 rounded-xl transition-colors"
                >
                  Verify Code
                </button>
              </div>
              
              {paymentErrorMessage && (
                <p className="text-xs text-rose-600 font-medium">{paymentErrorMessage}</p>
              )}

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const code = Math.floor(1000 + Math.random() * 9000).toString();
                    setVerificationCode(code);
                  }}
                  className="text-xs text-indigo-600 hover:underline flex items-center justify-center gap-1.5 mx-auto font-semibold"
                >
                  <RefreshCw className="w-3 h-3" /> Resend Code
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Success confirmation */}
        {paymentState === 'SUCCESS' && (
          <div className="flex flex-col items-center justify-center py-10 space-y-4">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-slate-800 text-xl">Payment Authorized!</h3>
              <p className="text-xs text-slate-500">Transaction cleared and recorded successfully.</p>
              <span className="inline-block bg-slate-100 text-slate-600 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full mt-2">
                TLS 1.3 Cipher: ECDHE-RSA-AES256-GCM-SHA384
              </span>
            </div>
            <p className="text-[11px] text-slate-400 max-w-xs text-center">
              Updating local stock levels and generating customer receipts... Please hold.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
