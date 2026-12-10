import { Controller } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import DatePicker from '@/components/common/DatePicker';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { humanize } from '@/lib/formatters';
import { smartFormatCase, smartSentenceCase } from '@/lib/smartCase';
import {
  restrictSriLankanNicInput,
  restrictSriLankanPhoneInput,
  isNicField,
  isPhoneField,
} from '@/lib/validation';

// Small wrappers so every form reads the same: pass the react-hook-form `form` object and a field name.

/** R1B: "n / max" under a limited text box, shown only when the text is getting long (80% of the limit or more). */
export function LengthCounter({ id, value, max }) {
  const length = [...String(value ?? '')].length; // characters, as the server counts them (Sinhala / Tamil exact)
  if (!max || length < Math.ceil(max * 0.8)) return null;
  return (
    <p
      id={id}
      data-testid={`${id}`}
      aria-live="polite"
      className={`text-[11px] text-right tabular-nums ${length >= max ? 'font-semibold text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}
    >
      {length} / {max} characters{length >= max ? ' (limit reached)' : ''}
    </p>
  );
}

export function Field({ label, name, error, required, action, children }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between">
          <Label htmlFor={name} className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-wide">
            {label}
            {required && <span className="text-cyan-400"> *</span>}
          </Label>
          {action}
        </div>
      )}
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-400 mt-1">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  form,
  name,
  label,
  required,
  type = 'text',
  action,
  min,
  max,
  maxLength,
  onKeyDown,
  onChange,
  onBlur,
  autoCase = true,
  ...props
}) {
  const isNic = isNicField(name, label);
  const isPhone = isPhoneField(name, label, type);

  const effectiveMin = type === 'number' && min === undefined ? '0' : min;

  // Determine dynamic maxLength for NIC and Phone fields
  const currentVal = form.watch ? form.watch(name) : form.getValues?.(name);
  let effectiveMaxLength = maxLength;
  if (!effectiveMaxLength) {
    if (isNic) {
      effectiveMaxLength = 12;
    } else if (isPhone) {
      if (typeof currentVal === 'string' && currentVal.startsWith('0')) {
        effectiveMaxLength = 10;
      } else {
        effectiveMaxLength = 12;
      }
    }
  }

  const registered = form.register(name, { valueAsNumber: type === 'number' });

  const handleKeyDown = (e) => {
    // 1. Prevent negative numbers or scientific notation for non-negative inputs
    if (type === 'number' && effectiveMin !== undefined && Number(effectiveMin) >= 0) {
      if (e.key === '-' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
      }
    }

    // 2. Sri Lankan Phone input key guard: strictly allow 0-9 and leading '+'
    if (isPhone && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const allowedNavigation = [
        'Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'Home', 'End', 'Enter', 'Escape'
      ];
      if (!allowedNavigation.includes(e.key)) {
        if (e.key === '+') {
          // '+' only allowed at the very start (selectionStart === 0)
          if (e.currentTarget.selectionStart !== 0 || e.currentTarget.value.includes('+')) {
            e.preventDefault();
          }
        } else if (!/^[0-9]$/.test(e.key)) {
          // Disallow any non-numeric character
          e.preventDefault();
        } else {
          // Numeric digit: check if max length is reached and nothing is selected to overwrite
          const selLen = (e.currentTarget.selectionEnd ?? 0) - (e.currentTarget.selectionStart ?? 0);
          if (selLen === 0) {
            const val = e.currentTarget.value || '';
            const maxAllowed = val.startsWith('0') ? 10 : 12;
            if (val.length >= maxAllowed) {
              e.preventDefault();
            }
          }
        }
      }
    }

    // 3. Sri Lankan NIC input key guard: strictly allow 0-9 and V/X at position 10
    if (isNic && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const allowedNavigation = [
        'Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'Home', 'End', 'Enter', 'Escape'
      ];
      if (!allowedNavigation.includes(e.key)) {
        if (/^[vVxX]$/.test(e.key)) {
          // V/X only allowed if we have exactly 9 digits and no existing letter
          const val = e.currentTarget.value || '';
          const digitsCount = val.replace(/\D/g, '').length;
          const hasLetter = /[vVxX]/.test(val);
          if (digitsCount !== 9 || hasLetter) {
            e.preventDefault();
          }
        } else if (!/^[0-9]$/.test(e.key)) {
          // Disallow letters other than V/X
          e.preventDefault();
        } else {
          // Numeric digit: check max length limits
          const selLen = (e.currentTarget.selectionEnd ?? 0) - (e.currentTarget.selectionStart ?? 0);
          if (selLen === 0) {
            const val = e.currentTarget.value || '';
            const hasLetter = /[vVxX]/.test(val);
            // Old NIC with letter is capped at 10, new numeric NIC capped at 12
            const maxAllowed = hasLetter ? 10 : 12;
            if (val.length >= maxAllowed) {
              e.preventDefault();
            }
          }
        }
      }
    }

    // Enter-to-Next-Field Navigation: smoothly moves focus to next input field on Enter
    if (e.key === 'Enter' && !e.shiftKey) {
      const formEl = e.currentTarget.form;
      if (formEl) {
        const interactive = Array.from(
          formEl.querySelectorAll(
            'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button[role="combobox"]:not([disabled]), button[type="submit"]:not([disabled])'
          )
        ).filter((el) => el.offsetParent !== null); // only visible inputs

        const currentIndex = interactive.indexOf(e.currentTarget);
        if (currentIndex > -1 && currentIndex < interactive.length - 1) {
          const nextEl = interactive[currentIndex + 1];
          if (nextEl && nextEl.type !== 'submit') {
            e.preventDefault();
            nextEl.focus();
            if (nextEl.select) nextEl.select();
            return;
          }
        }
      }
    }

    onKeyDown?.(e);
  };

  const handleChange = (e) => {
    let val = e.target.value;

    if (isNic) {
      val = restrictSriLankanNicInput(val);
      e.target.value = val;
      form.setValue(name, val, { shouldValidate: true, shouldDirty: true });
    } else if (isPhone) {
      val = restrictSriLankanPhoneInput(val);
      e.target.value = val;
      form.setValue(name, val, { shouldValidate: true, shouldDirty: true });
    } else if (autoCase && (type === 'text' || type === 'email' || !type)) {
      const formatted = smartFormatCase(val, name, type);
      if (formatted !== val) {
        const start = e.target.selectionStart;
        const end = e.target.selectionEnd;
        e.target.value = formatted;
        if (start !== null && end !== null) {
          requestAnimationFrame(() => {
            try {
              e.target.setSelectionRange(start, end);
            } catch {}
          });
        }
      }
    }
    registered.onChange(e);
    onChange?.(e);
  };

  const handleBlur = (e) => {
    let val = e.target.value;
    if (isNic) {
      val = restrictSriLankanNicInput(val);
      form.setValue(name, val, { shouldValidate: true, shouldDirty: true });
    } else if (isPhone) {
      val = restrictSriLankanPhoneInput(val);
      form.setValue(name, val, { shouldValidate: true, shouldDirty: true });
    } else if (autoCase && (type === 'text' || type === 'email' || !type)) {
      const formatted = smartFormatCase(val, name, type);
      if (formatted !== val) {
        e.target.value = formatted;
        form.setValue(name, formatted, { shouldValidate: true, shouldDirty: true });
      }
    }
    registered.onBlur(e);
    onBlur?.(e);
  };

  const Control = type === 'date' ? DatePicker : Input;

  return (
    <Field label={label} name={name} required={required} action={action} error={form.formState.errors[name]?.message}>
      <Control
        id={name}
        type={type}
        min={effectiveMin}
        max={max}
        maxLength={effectiveMaxLength}
        aria-describedby={maxLength ? `${name}-count` : undefined}
        onKeyDown={handleKeyDown}
        {...registered}
        onChange={handleChange}
        onBlur={handleBlur}
        {...props}
      />
      {maxLength ? <LengthCounter id={`${name}-count`} value={currentVal} max={maxLength} /> : null}
    </Field>
  );
}

export function TextareaField({
  form,
  name,
  label,
  required,
  action,
  onChange,
  onBlur,
  autoCase = true,
  maxLength,
  ...props
}) {
  const registered = form.register(name);
  const currentVal = form.watch ? form.watch(name) : form.getValues?.(name);

  const handleChange = (e) => {
    if (autoCase) {
      const original = e.target.value;
      const formatted = smartSentenceCase(original);
      if (formatted !== original) {
        const start = e.target.selectionStart;
        const end = e.target.selectionEnd;
        e.target.value = formatted;
        if (start !== null && end !== null) {
          requestAnimationFrame(() => {
            try {
              e.target.setSelectionRange(start, end);
            } catch {}
          });
        }
      }
    }
    registered.onChange(e);
    onChange?.(e);
  };

  const handleBlur = (e) => {
    if (autoCase) {
      const original = e.target.value;
      const formatted = smartSentenceCase(original);
      if (formatted !== original) {
        e.target.value = formatted;
        form.setValue(name, formatted, { shouldValidate: true, shouldDirty: true });
      }
    }
    registered.onBlur(e);
    onBlur?.(e);
  };

  return (
    <Field label={label} name={name} required={required} action={action} error={form.formState.errors[name]?.message}>
      <Textarea
        id={name}
        maxLength={maxLength}
        aria-describedby={maxLength ? `${name}-count` : undefined}
        {...registered}
        onChange={handleChange}
        onBlur={handleBlur}
        {...props}
      />
      {maxLength ? <LengthCounter id={`${name}-count`} value={currentVal} max={maxLength} /> : null}
    </Field>
  );
}

// options: array of enum strings (label = humanized value) or { value, label }.
export function SelectField({ form, name, label, options, required, placeholder = 'Select...', disabled, onValueChange, action }) {
  return (
    <Field label={label} name={name} required={required} action={action} error={form.formState.errors[name]?.message}>
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <Select
            value={field.value || ''}
            onValueChange={(val) => {
              field.onChange(val);
              onValueChange?.(val);
            }}
            disabled={disabled}
          >
            <SelectTrigger id={name} aria-label={label}>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => {
                const value = typeof o === 'string' ? o : o.value;
                const text = typeof o === 'string' ? humanize(o) : o.label;
                return (
                  <SelectItem key={value} value={value}>
                    {text}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        )}
      />
    </Field>
  );
}
