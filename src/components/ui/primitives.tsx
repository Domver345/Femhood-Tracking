import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils.ts';
import { EmptyStateSpot, type EmptySpotKind } from '../visuals/EmptyStateSpots.tsx';
import { WellnessImage } from '../visuals/WellnessImage.tsx';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-2xl text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer active:scale-[0.99]',
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-r from-[#D94B70] to-[#B83257] text-white hover:from-[#C93E63] hover:to-[#A4294B] shadow-rose-cta min-h-[44px] px-5 py-2.5',
        dark: 'bg-[#35252B] text-[#FFF9F6] hover:bg-[#49343C] shadow-sm min-h-[44px] px-5 py-2.5',
        secondary:
          'bg-[#FFF1F4] text-[#B83257] hover:bg-[#FCE4EB] border border-[#F3CBD7] min-h-[44px] px-4 py-2',
        outline:
          'bg-white text-[#35252B] hover:bg-[#FFF1F4] hover:border-[#EABBC9] border border-[#EFDDE3] min-h-[44px] px-4 py-2',
        ghost:
          'text-[#88747D] hover:text-[#35252B] hover:bg-[#FFF1F4] min-h-[40px] px-3 py-2',
        danger:
          'bg-[#B83257] text-white hover:bg-[#992445] shadow-sm min-h-[44px] px-4 py-2',
        sage:
          'bg-gradient-to-r from-[#4E7A58] to-[#3B6244] text-white hover:from-[#42694B] hover:to-[#2F5037] shadow-sm min-h-[44px] px-5 py-2.5',
        lavender:
          'bg-gradient-to-r from-[#7A5FA6] to-[#5E4686] text-white hover:from-[#6C5296] hover:to-[#4F3973] shadow-sm min-h-[44px] px-5 py-2.5',
      },
      size: {
        default: 'text-sm px-5 py-2.5 min-h-[44px]',
        sm: 'text-xs px-3.5 py-2 min-h-[38px] rounded-xl',
        lg: 'text-sm px-7 py-3.5 min-h-[50px]',
        icon: 'h-10 w-10 p-0 rounded-xl',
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

export const Card: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }
> = ({ className, interactive = false, ...props }) => (
  <div
    className={cn(
      'rounded-3xl bg-white border border-[#F2DFE6] p-5 sm:p-6 shadow-wellness',
      interactive && 'shadow-wellness-hover',
      className,
    )}
    {...props}
  />
);

export const TintedIconBox: React.FC<{
  tone?: 'rose' | 'lavender' | 'sage' | 'cream';
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'rose', children, className }) => {
  const styles = {
    rose: 'bg-[#FCE4EB] text-[#B83257]',
    lavender: 'bg-[#EAE3F8] text-[#5E4686]',
    sage: 'bg-[#DDEBDD] text-[#396142]',
    cream: 'bg-[#FFF1F4] text-[#D94B70]',
  };
  return (
    <div
      className={cn(
        'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
        styles[tone],
        className,
      )}
    >
      {children}
    </div>
  );
};

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full min-h-[46px] rounded-2xl border border-[#EEDAE1] bg-[#FFFDFC] px-4 py-2.5 text-sm text-[#35252B] placeholder:text-[#B19FA7] focus:border-[#D94B70] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#FCE4EB] transition-all',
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
      'w-full min-h-[46px] rounded-2xl border border-[#EEDAE1] bg-[#FFFDFC] px-4 py-2.5 text-sm text-[#35252B] focus:border-[#D94B70] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#FCE4EB] transition-all',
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
      'w-full rounded-2xl border border-[#EEDAE1] bg-[#FFFDFC] px-4 py-3 text-sm text-[#35252B] placeholder:text-[#B19FA7] focus:border-[#D94B70] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#FCE4EB] transition-all resize-y min-h-[96px]',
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
    className={cn('block text-xs font-semibold text-[#5E4952] mb-1.5', className)}
  >
    <span>{children}</span>
    {hint && <span className="ml-1.5 font-normal text-[#88747D]">({hint})</span>}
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#35252B]/45 backdrop-blur-[3px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full bg-[#FFF9F6] sm:rounded-3xl rounded-t-3xl border border-[#F2DFE6] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden',
          maxWidthClass,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#F2DFE6] bg-gradient-to-r from-[#FFF1F4] via-[#FFF9F6] to-white">
          <div className="min-w-0">
            <h3 id="dialog-title" className="text-xl font-medium text-[#35252B] tracking-tight">
              {title}
            </h3>
            {description && <p className="mt-1 text-xs text-[#88747D]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#88747D] hover:text-[#B83257] hover:bg-[#FCE4EB] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  illustrationSrc?: string;
  illustrationAlt?: string;
  spotKind?: EmptySpotKind;
}> = ({ icon, title, description, action, illustrationSrc, illustrationAlt = '', spotKind }) => (
  <div className="rounded-3xl border border-[#F2DFE6] bg-gradient-to-br from-white via-[#FFF9F6] to-[#FFF1F4] px-6 py-8 text-center">
    {illustrationSrc ? (
      <div className="mx-auto mb-4 w-44 max-w-full aspect-[4/3] overflow-hidden rounded-2xl border border-[#F2DFE6] bg-white shadow-sm">
        <WellnessImage
          src={illustrationSrc}
          alt={illustrationAlt}
          fallbackTone="rose"
        />
      </div>
    ) : spotKind ? (
      <div className="mx-auto mb-3 flex justify-center">
        <EmptyStateSpot kind={spotKind} />
      </div>
    ) : (
      icon && (
        <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE4EB] text-[#D94B70]">
          {icon}
        </div>
      )
    )}
    <h4 className="font-display text-xl font-medium text-[#35252B]">{title}</h4>
    <p className="mx-auto mt-1.5 max-w-md text-sm text-[#88747D] leading-relaxed">{description}</p>
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

export const MedicalNote: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <div
    className={cn(
      'rounded-2xl bg-[#FFF1F4]/70 border border-[#F3DCE4] px-4 py-3 text-xs text-[#7D646E] leading-relaxed',
      className,
    )}
  >
    {children}
  </div>
);
