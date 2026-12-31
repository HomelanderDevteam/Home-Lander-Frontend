import { forwardRef, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface IconInputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon: LucideIcon;
  label: string;
  error?: string;
}

export const IconInput = forwardRef<HTMLInputElement, IconInputProps>(function IconInput(
  { icon: Icon, label, error, type = 'text', className = '', id, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const inputId = id ?? props.name;

  return (
    <div>
      <label className='sr-only' htmlFor={inputId}>
        {label}
      </label>
      <div className='relative'>
        <Icon
          aria-hidden
          className='pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-text-muted'
        />
        <input
          aria-invalid={Boolean(error)}
          className={`h-11 w-full rounded-xl border bg-white pl-10 text-sm text-text-primary outline-none placeholder:text-text-muted focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 ${
            isPassword ? 'pr-11' : 'pr-3'
          } ${error ? 'border-red-600' : 'border-border'} ${className}`}
          id={inputId}
          placeholder={label}
          ref={ref}
          type={isPassword && visible ? 'text' : type}
          {...props}
        />
        {isPassword ? (
          <button
            aria-label={visible ? 'Hide password' : 'Show password'}
            className='absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary'
            onClick={() => setVisible((value) => !value)}
            type='button'
          >
            {visible ? <EyeOff className='size-4' /> : <Eye className='size-4' />}
          </button>
        ) : null}
      </div>
      {error ? (
        <p className='mt-1 text-xs text-red-700' role='alert'>
          {error}
        </p>
      ) : null}
    </div>
  );
});