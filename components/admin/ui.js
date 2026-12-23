import { Button } from '@/components/ui';

const VARIANT = { solid: 'solid', primary: 'solid', secondary: 'ghost', ghost: 'ghost' };

export function AdminButton({ variant = 'primary', size, className = '', ...props }) {
  return <Button variant={VARIANT[variant]} size={size === 'lg' ? undefined : 'sm'} className={`mx-1.5 ${className}`} {...props} />;
}
