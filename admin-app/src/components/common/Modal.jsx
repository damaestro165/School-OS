import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import Button from "./Button";

export function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  const sizes = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={sizes[size]}>
        {title && (
          <DialogHeader>
            <DialogTitle className="text-lg font-heading font-bold text-slate-800">{title}</DialogTitle>
          </DialogHeader>
        )}
        <div className="py-2">{children}</div>
      </DialogContent>
    </Dialog>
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
  const isDanger = confirmClass.includes('danger');
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setInputValue('');
    }
  }, [isOpen]);

  const matchesConfirmValue = confirmValue
    ? inputValue.trim().toLowerCase() === confirmValue.trim().toLowerCase()
    : true;

  const handleConfirm = () => {
    if (matchesConfirmValue) {
      onConfirm();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm text-center">
        <div className="py-4">
          <div className="w-12 h-12 bg-danger-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <DialogHeader>
            <DialogTitle className="text-lg font-heading font-bold text-slate-800 mb-2">{title}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500 mb-4">{message}</p>

          {confirmValue && (
            <div className="mb-6 text-left">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Type <span className="font-bold text-slate-900 select-all">"{confirmValue}"</span> to confirm:
              </label>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={confirmPlaceholder}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm ring-offset-background placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                disabled={loading}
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
      </DialogContent>
    </Dialog>
  );
}

