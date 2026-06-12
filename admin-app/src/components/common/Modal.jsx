import { useState, useEffect } from 'react';
import Button from "./Button";

export function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  if (!isOpen) return null;

  const sizes = { 
    sm: 'max-w-md', 
    md: 'max-w-lg', 
    lg: 'max-w-2xl', 
    xl: 'max-w-4xl' 
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className={`w-full ${sizes[size]} rounded-2xl bg-white p-6 shadow-2xl`}>
        {title && (
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-lg font-heading font-bold text-slate-800">{title}</h2>
            <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition">
              ✕
            </button>
          </div>
        )}
        <div className="py-2">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Delete',
  confirmClass = 'danger',
  loading,
  confirmValue = '',
  confirmPlaceholder = 'Type name here to confirm'
}) {
  if (!isOpen) return null;

  const isDanger = confirmClass.includes('danger');
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    setInputValue('');
  }, [isOpen]);

  const safeConfirmValue = confirmValue ? String(confirmValue) : '';
  const matchesConfirmValue = safeConfirmValue
    ? inputValue.trim().toLowerCase() === safeConfirmValue.trim().toLowerCase()
    : true;

  const handleConfirm = () => {
    if (matchesConfirmValue) {
      onConfirm();
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl text-center">
        <div className="py-2">
          <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
            <span className="text-2xl">⚠️</span>
          </div>
          <h2 className="text-lg font-heading font-bold text-slate-800 mb-2">{title}</h2>
          <p className="text-sm text-slate-500 mb-4">{message}</p>

          {safeConfirmValue && (
            <div className="mb-6 text-left">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Type <span className="font-bold text-slate-900 select-all">"{safeConfirmValue}"</span> to confirm:
              </label>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={confirmPlaceholder}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm ring-offset-background placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                disabled={loading}
                autoFocus
              />
            </div>
          )}

          <div className="flex gap-3 justify-center">
            <Button onClick={onClose} variant="outline" className="px-5">Cancel</Button>
            <Button
              onClick={handleConfirm}
              disabled={loading || !matchesConfirmValue}
              variant={isDanger ? 'danger' : 'primary'}
              className="px-5"
            >
              {loading ? 'Processing...' : confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

