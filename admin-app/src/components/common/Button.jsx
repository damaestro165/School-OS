import { Loader2 } from 'lucide-react';
import { Button as ShadcnButton } from '../ui/button';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  isLoading = false,
  disabled = false,
  icon: Icon,
  iconPosition = 'left',
  fullWidth = false,
  onClick,
  type = 'button',
  className = '',
  ...props
}) {
  const variantMap = {
    primary: 'default',
    secondary: 'secondary',
    outline: 'outline',
    danger: 'destructive',
    success: 'default',
    ghost: 'ghost',
  };

  const sizeMap = {
    sm: 'sm',
    md: 'default',
    lg: 'lg',
  };

  const customClasses = [];
  if (variant === 'success') customClasses.push('bg-success-500 text-white hover:bg-success-600');
  if (fullWidth) customClasses.push('w-full');
  const resolvedLoading = loading || isLoading;

  return (
    <ShadcnButton
      type={type}
      onClick={onClick}
      disabled={disabled || resolvedLoading}
      variant={variantMap[variant] || 'default'}
      size={sizeMap[size] || 'default'}
      className={`${customClasses.join(' ')} ${className}`}
      {...props}
    >
      {resolvedLoading && <Loader2 className="animate-spin h-4 w-4 mr-2" />}
      {Icon && iconPosition === 'left' && !resolvedLoading && <Icon size={16} className={children ? 'mr-2' : ''} />}
      {children}
      {Icon && iconPosition === 'right' && !resolvedLoading && <Icon size={16} className={children ? 'ml-2' : ''} />}
    </ShadcnButton>
  );
}
