import type { BaseValidation } from 'valibot';

import { Input as BaseInput } from '@base-ui/react';
import { useStore } from '@tanstack/react-form';
import { cn } from '#lib/cn';

import { useFieldContext } from './FormContext';

export const Input = ({
  className,
  ...props
}: React.ComponentProps<'input'>) => {
  return (
    <BaseInput
      className={cn(
        'border border-border px-2 py-1 outline-none focus-within:border-primary',
        className,
      )}
      {...props}
    />
  );
};

export const Textarea = ({
  className,
  ...props
}: React.ComponentProps<'textarea'>) => {
  return (
    <textarea
      className={cn(
        'border border-border px-2 py-1 outline-none focus-within:border-primary',
        className,
      )}
      {...props}
    />
  );
};

export default function TextField({ placeholder }: { placeholder: string }) {
  const field = useFieldContext<string>();

  const errors = useStore(field.store, state => state.meta.errors);

  const getErrorType = (error: BaseValidation<any, any, any>): string => {
    if (error.type === 'min_length') return 'Too short';
    return 'Invalid value';
  };

  return (
    <div className="flex flex-col gap-1">
      <Input
        placeholder={placeholder}
        value={field.state.value}
        onChange={e => field.handleChange(e.target.value)}
        onBlur={field.handleBlur}
      />
      {errors.map(error => (
        <div key={error} className="text-sm text-destructive">
          {getErrorType(error)}
        </div>
      ))}
    </div>
  );
}
