import * as React from 'react';

import { cn } from '@/lib/utils/cn';

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<'textarea'>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[80px] w-full rounded-sm border border-input bg-card px-3 py-2 text-base shadow-[0_1px_1px_rgb(6_27_49/0.03)] transition-[border-color,box-shadow] duration-240 ease-stripe placeholder:text-quiet hover:border-neutral-200 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-navy-950/60 dark:hover:border-navy-600 dark:focus-visible:border-brand-300 md:text-sm',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';

export { Textarea };


