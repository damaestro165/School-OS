import { Badge as ShadcnBadge } from '../ui/badge';

export function Badge({ children, variant = 'gray', className = '' }) {
  const variantMap = {
    success: 'bg-success-100 text-success-700 hover:bg-success-200 border-success-200',
    warning: 'bg-warning-100 text-warning-700 hover:bg-warning-200 border-warning-200',
    danger: 'bg-danger-100 text-danger-700 hover:bg-danger-200 border-danger-200',
    primary: 'bg-primary-100 text-primary-700 hover:bg-primary-200 border-primary-200',
    secondary: 'bg-secondary-100 text-secondary-700 hover:bg-secondary-200 border-secondary-200',
    gray: 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200',
    info: 'bg-info-100 text-info-700 hover:bg-info-200 border-info-200',
  };

  return (
    <ShadcnBadge variant="outline" className={`${variantMap[variant] || variantMap.gray} ${className}`}>
      {children}
    </ShadcnBadge>
  );
}

export function GradeBadge({ grade }) {
  const map = { A: 'success', B: 'secondary', C: 'warning', D: 'primary', F: 'danger' };
  return <Badge variant={map[grade] || 'gray'}>{grade}</Badge>;
}

export function StatusBadge({ status }) {
  const map = {
    active: 'success', graduated: 'secondary', withdrawn: 'danger',
    present: 'success', absent: 'danger',
    approved: 'success', pending: 'warning',
  };
  return <Badge variant={map[status] || 'gray'}>{status}</Badge>;
}
