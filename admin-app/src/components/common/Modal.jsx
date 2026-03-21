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

export function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmLabel = 'Delete', confirmClass = 'danger', loading }) {
  const isDanger = confirmClass.includes('danger');
  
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
          <p className="text-sm text-slate-500 mb-6">{message}</p>
          <div className="flex gap-3 justify-center">
            <Button onClick={onClose} variant="outline" className="px-5">Cancel</Button>
            <Button onClick={onConfirm} disabled={loading} variant={isDanger ? 'danger' : 'primary'} className="px-5">
              {loading ? 'Processing...' : confirmLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
