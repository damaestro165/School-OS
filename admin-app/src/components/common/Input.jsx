import { forwardRef, useState } from 'react';
import { Input as ShadcnInput } from '../ui/input';
import { Label } from '../ui/label';
import { Eye, EyeOff } from 'lucide-react';

const Input = forwardRef(function Input(
  { label, error, helpText, icon: Icon, type = 'text', className = '', required, ...props },
  ref
) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`mb-4 space-y-2 ${className}`}>
      {label && (
        <Label className="text-slate-700 font-medium">
          {label} {required && <span className="text-destructive">*</span>}
        </Label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10">
            <Icon size={16} />
          </div>
        )}
        <ShadcnInput
          ref={ref}
          type={inputType}
          className={`${Icon ? 'pl-10' : ''} ${isPassword ? 'pr-10' : ''} ${error ? 'border-destructive focus-visible:ring-destructive' : ''} bg-slate-50 border-input transition-colors`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-slate-700 transition-colors z-10 focus:outline-none"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-destructive font-medium">{error}</p>}
      {!error && helpText && <p className="text-xs text-muted-foreground">{helpText}</p>}
    </div>
  );
});

export function Select({ label, error, children, required, className = '', ...props }) {
  return (
    <div className={`mb-4 space-y-2 ${className}`}>
      {label && (
        <Label className="text-slate-700 font-medium">
          {label} {required && <span className="text-destructive">*</span>}
        </Label>
      )}
      <select 
        className={`flex h-10 w-full items-center justify-between rounded-md border bg-slate-50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${error ? 'border-destructive focus:ring-destructive' : 'border-input'} transition-colors`} 
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-destructive font-medium">{error}</p>}
    </div>
  );
}

export function Textarea({ label, error, required, className = '', ...props }) {
  return (
    <div className={`mb-4 space-y-2 ${className}`}>
      {label && (
        <Label className="text-slate-700 font-medium">
          {label} {required && <span className="text-destructive">*</span>}
        </Label>
      )}
      <textarea 
        className={`flex min-h-[80px] w-full rounded-md border bg-slate-50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none transition-colors ${error ? 'border-destructive focus-visible:ring-destructive' : 'border-input'}`} 
        rows={3} 
        {...props} 
      />
      {error && <p className="text-xs text-destructive font-medium">{error}</p>}
    </div>
  );
}

export default Input;
