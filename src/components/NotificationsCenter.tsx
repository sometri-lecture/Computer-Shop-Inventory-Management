/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, BellRing, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ALERT';
  title: string;
  description: string;
}

interface NotificationsCenterProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export default function NotificationsCenter({ toasts, onDismiss }: NotificationsCenterProps) {
  
  // Auto dismiss toasts after 6 seconds
  useEffect(() => {
    if (toasts.length > 0) {
      const timer = setTimeout(() => {
        onDismiss(toasts[0].id);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [toasts, onDismiss]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 space-y-3.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const bgType =
          toast.type === 'SUCCESS'
            ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
            : toast.type === 'WARNING'
            ? 'bg-amber-50 border-amber-100 text-amber-800'
            : toast.type === 'ALERT'
            ? 'bg-rose-50 border-rose-100 text-rose-800'
            : 'bg-indigo-50 border-indigo-100 text-indigo-800';

        const icon =
          toast.type === 'SUCCESS' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          ) : toast.type === 'WARNING' ? (
            <AlertCircle className="w-5 h-5 text-amber-500" />
          ) : toast.type === 'ALERT' ? (
            <BellRing className="w-5 h-5 text-rose-500 animate-bounce" />
          ) : (
            <Info className="w-5 h-5 text-indigo-500" />
          );

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-2xl border shadow-xl flex items-start gap-3.5 animate-slide-in ${bgType}`}
          >
            <div className="shrink-0 mt-0.5">{icon}</div>
            <div className="flex-1 space-y-0.5">
              <span className="font-bold text-xs block leading-tight">{toast.title}</span>
              <p className="text-xxs leading-snug text-slate-500 font-medium">
                {toast.description}
              </p>
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-slate-600 rounded-lg p-0.5 transition-colors self-start"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
