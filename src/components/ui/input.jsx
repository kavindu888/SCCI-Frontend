import * as React from "react"

import { cn } from "@/lib/utils"
import { smartFormatCase } from "@/lib/smartCase"

const Input = React.forwardRef(({ className, type, autoCase = true, onChange, onBlur, name, id, ...props }, ref) => {
  const handleChange = (e) => {
    if (autoCase && (type === 'text' || type === 'email' || !type)) {
      const original = e.target.value;
      const fieldId = name || id || '';
      const formatted = smartFormatCase(original, fieldId, type);
      if (formatted !== original) {
        const start = e.target.selectionStart;
        const end = e.target.selectionEnd;
        e.target.value = formatted;
        if (start !== null && end !== null) {
          requestAnimationFrame(() => {
            try {
              e.target.setSelectionRange(start, end);
            } catch (_) {}
          });
        }
      }
    }
    onChange?.(e);
  };

  const handleBlur = (e) => {
    if (autoCase && (type === 'text' || type === 'email' || !type)) {
      const original = e.target.value;
      const fieldId = name || id || '';
      const formatted = smartFormatCase(original, fieldId, type);
      if (formatted !== original) {
        e.target.value = formatted;
      }
    }
    onBlur?.(e);
  };

  return (
    <input
      type={type}
      name={name}
      id={id}
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      ref={ref}
      onChange={handleChange}
      onBlur={handleBlur}
      {...props}
    />
  )
})
Input.displayName = "Input"

export { Input }
