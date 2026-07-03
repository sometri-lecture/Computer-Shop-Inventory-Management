/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Category =
  | 'CPU'
  | 'GPU'
  | 'RAM'
  | 'Motherboard'
  | 'Storage'
  | 'Power Supply'
  | 'Case'
  | 'Cooling'
  | 'Peripherals'
  | 'Pre-built PC';

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: Category;
  brand: string;
  price: number;
  cost: number;
  quantity: number;
  lowStockThreshold: number;
  specs: { [key: string]: string };
  location: string; // e.g. Shelf A1, Cabinet B
  supplier: string;
  lastUpdated: string;
}

export interface StockLog {
  id: string;
  itemId: string;
  itemName: string;
  sku: string;
  type: 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT' | 'SALE';
  quantityChange: number;
  previousQuantity: number;
  newQuantity: number;
  timestamp: string;
  note: string;
  user: string;
}

export interface PaymentMethod {
  type: 'CREDIT_CARD' | 'DIGITAL_WALLET' | 'BANK_TRANSFER';
  cardHolder?: string;
  cardNumber?: string;
  expiryDate?: string;
  cvv?: string;
  walletType?: 'GOOGLE_PAY' | 'APPLE_PAY';
  bankAccount?: string;
}

export interface Transaction {
  id: string;
  timestamp: string;
  items: {
    itemId: string;
    name: string;
    sku: string;
    quantity: number;
    price: number;
  }[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  customerName: string;
  customerEmail: string;
  paymentMethod: 'CREDIT_CARD' | 'DIGITAL_WALLET' | 'BANK_TRANSFER';
  paymentDetails: {
    last4?: string;
    cardType?: string;
    transactionRef: string;
  };
  status: 'PAID' | 'PENDING' | 'FAILED';
}

export interface AlertSetting {
  id: string;
  category: Category | 'ALL';
  criticalThreshold: number;
  emailAlerts: boolean;
  soundAlerts: boolean;
  browserNotifications: boolean;
}
