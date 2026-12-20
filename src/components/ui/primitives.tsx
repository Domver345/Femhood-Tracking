import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils.ts';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-[#A85862] text-white hover:bg-[#914750] min-h-[42px] px-4 py-2',
        dark: 'bg-[#262321] text-[#FAF8F5] hover:bg-[#3A3532] min-h-[42px] px-4 py-2',
        secondary:
          'bg-[#F3EFEA] text-[#262321] hover:bg-[#EAE3DB] border border-[#E8E1D9] min-h-[42px] px-4 py-2',
        outline:
          'bg-white text-[#262321] hover:bg-[#FAF8F5] border border-[#E8E1D9] min-h-[42px] px-4 py-2',
        ghost: 'text-[#68625C] hover:text-[#262321] hover:bg-[#F3EFEA] min-h-[40px] px-3 py-2',
        danger: 'bg-[#B43D44] text-white hover:bg-[#983137] min-h-[42px] px-4 py-2',
        sage: 'bg-[#4E7261] text-white hover:bg-[#416051] min-h-[42px] px-4 py-2',
        lavender: 'bg-[#6D5B8A] text-white hover:bg-[#5B4B75] min-h-[42px] px-4 py-2',
      },
      size: {
        default: 'text-sm px-4 py-2 min-h-[42px]',
        sm: 'text-xs px-3 py-1.5 min-h-[36px]',
        lg: 'text-sm px-6 py-3 min-h-[48px]',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn('rounded-2xl bg-white border border-[#E8E1D9] p-5 sm:p-6', className)}
    {...props}
  />
);

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full min-h-[44px] rounded-xl border border-[#DFD7CE] bg-white px-3.5 py-2 text-sm text-[#262321] placeholder:text-[#9A9188] focus:border-[#A85862] focus:outline-none focus:ring-2 focus:ring-[#A85862]/15 transition-colors',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'w-full min-h-[44px] rounded-xl border border-[#DFD7CE] bg-white px-3.5 py-2 text-sm text-[#262321] focus:border-[#A85862] focus:outline-none focus:ring-2 focus:ring-[#A85862]/15 transition-colors',
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-xl border border-[#DFD7CE] bg-white px-3.5 py-2.5 text-sm text-[#262321] placeholder:text-[#9A9188] focus:border-[#A85862] focus:outline-none focus:ring-2 focus:ring-[#A85862]/15 transition-colors resize-y min-h-[88px]',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const FieldLabel: React.FC<{
  htmlFor?: string;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}> = ({ htmlFor, children, hint, className }) => (
  <label
    htmlFor={htmlFor}
    className={cn('block text-xs font-medium text-[#5A544E] mb-1.5', className)}
  >
    <span>{children}</span>
    {hint && <span className="ml-1.5 font-normal text-[#8C847C]">({hint})</span>}
  </label>
);

export const Dialog: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, description, children, maxWidthClass = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#262321]/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full bg-[#FAF8F5] sm:rounded-2xl rounded-t-3xl border border-[#E8E1D9] max-h-[90vh] flex flex-col overflow-hidden',
          maxWidthClass,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-[#E8E1D9] bg-white">
          <div className="min-w-0">
            <h3 id="dialog-title" className="text-xl font-medium text-[#262321] tracking-tight">
              {title}
            </h3>
            {description && <p className="mt-1 text-xs text-[#68625C]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#68625C] hover:text-[#262321] hover:bg-[#F3EFEA] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 sm:px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="rounded-2xl border border-dashed border-[#DDD5CC] bg-[#FAF8F5] px-6 py-10 text-center">
    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#F3EFEA] text-[#68625C]">
      {icon}
    </div>
    <h4 className="font-display text-lg font-medium text-[#262321]">{title}</h4>
    <p className="mx-auto mt-1.5 max-w-md text-sm text-[#68625C] leading-relaxed">{description}</p>
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

export const MedicalNote: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <p className={cn('text-xs text-[#6E6760] leading-relaxed', className)}>{children}</p>
);
