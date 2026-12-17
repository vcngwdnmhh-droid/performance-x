import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const base =
  'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold select-none transition duration-200 ease-out active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none min-h-12 px-5 text-[0.95rem]';

const variants: Record<Variant, string> = {
  primary:
    'relative overflow-hidden bg-accent text-accent-ink shadow-[0_10px_30px_-10px_var(--px-glow)] hover:brightness-110',
  secondary: 'bg-surface-2 text-text border border-line-strong hover:border-accent/60',
  ghost: 'text-muted hover:text-text hover:bg-surface-2/70',
  danger: 'bg-danger/15 text-danger border border-danger/40 hover:bg-danger/25',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: IconName;
  iconRight?: IconName;
  block?: boolean;
  children: ReactNode;
}

export function Button({ variant = 'primary', icon, iconRight, block, className = '', children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={`${base} ${variants[variant]} ${block ? 'w-full' : ''} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      {children}
      {iconRight && <Icon name={iconRight} size={20} />}
    </button>
  );
}

export function ButtonLink({
  to,
  variant = 'secondary',
  icon,
  iconRight,
  className = '',
  children,
  onClick,
}: {
  to: string;
  variant?: Variant;
  icon?: IconName;
  iconRight?: IconName;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link to={to} onClick={onClick} className={`${base} ${variants[variant]} ${className}`}>
      {icon && <Icon name={icon} size={20} />}
      {children}
      {iconRight && <Icon name={iconRight} size={20} />}
    </Link>
  );
}

export function IconButton({
  icon,
  label,
  className = '',
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { icon: IconName; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-11 items-center justify-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-text active:scale-95 disabled:opacity-30 disabled:pointer-events-none ${className}`}
      {...rest}
    >
      <Icon name={icon} size={20} />
    </button>
  );
}
