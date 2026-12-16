// The one date field of the app. Shows and accepts DD/MM/YYYY; gives the form "YYYY-MM-DD".
// It works like an <input>: controlled (value + onChange(e) with e.target.value) or with react-hook-form's register().
import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { addDays, addMonths, daysInMonth, isoToDisplay, parseIso, textToIso, autoSlash, toIso, todayIso, weekday } from '@/lib/dates';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const BASE =
  'flex h-9 w-full rounded-xl border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';
// Layout classes belong to the wrapper, not to the text box inside it.
const LAYOUT = /^(w-|max-w-|min-w-|flex-1$|flex-none$|grow|shrink|m[trblxy]?-|col-span-|self-)/;

const rangeError = (iso, min, max) => {
  if (min && iso < min) return `Date must be on or after ${isoToDisplay(min)}.`;
  if (max && iso > max) return `Date must be on or before ${isoToDisplay(max)}.`;
  return '';
};
const textError = (text, min, max) => {
  if (!text) return '';
  const iso = textToIso(text);
  return iso ? rangeError(iso, min, max) : 'Enter a date as DD/MM/YYYY.';
};

const DatePicker = forwardRef(function DatePicker(
  {
    value, defaultValue, onChange, onBlur, onFocus, onKeyDown, name, id, min, max, disabled, required, readOnly,
    clearable = true, placeholder = 'DD/MM/YYYY', error, label, className, type: _type, autoCase: _autoCase,
    'data-testid': testId, ...rest
  },
  ref,
) {
  const autoId = useId();
  const inputId = id || autoId;
  const controlled = value !== undefined;
  const [own, setOwn] = useState(() => defaultValue ?? '');
  const iso = controlled ? String(value ?? '').slice(0, 10) : own;
  const [text, setText] = useState(() => isoToDisplay(iso));
  const [problem, setProblem] = useState('');
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => (parseIso(iso) ? iso : todayIso()));
  const [position, setPosition] = useState(null);

  const inputRef = useRef(null);
  const holderRef = useRef(null);
  const popupRef = useRef(null);
  const emitted = useRef(iso);
  const quiet = useRef(false); // true while focus is handed back to the box, so the calendar stays closed

  // Show a value that came from outside (form reset, another field), without disturbing what is being typed.
  useEffect(() => {
    if (iso === emitted.current) return;
    emitted.current = iso;
    setText(isoToDisplay(iso));
    setProblem('');
  }, [iso]);

  // react-hook-form holds this hidden node: it writes ".value" on reset and calls ".focus()" on an invalid field.
  useLayoutEffect(() => {
    const node = holderRef.current;
    if (!node) return;
    const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    Object.defineProperty(node, 'value', {
      configurable: true,
      get: () => native.get.call(node),
      set: (v) => {
        native.set.call(node, v ?? '');
        const next = String(v ?? '').slice(0, 10);
        if (next === emitted.current) return;
        emitted.current = next;
        setOwn(next);
        setText(isoToDisplay(next));
        setProblem('');
      },
    });
    node.focus = () => inputRef.current?.focus();
  }, []);
  useImperativeHandle(ref, () => holderRef.current, []);

  const emit = useCallback((next) => {
    if (next === emitted.current) return;
    emitted.current = next;
    if (!controlled) setOwn(next);
    const node = holderRef.current;
    node.value = next;
    onChange?.({ target: node, currentTarget: node, type: 'change', preventDefault() {}, stopPropagation() {} });
  }, [controlled, onChange]);

  const shownProblem = error || problem;
  useEffect(() => {
    inputRef.current?.setCustomValidity(textError(text, min, max));
  }, [text, min, max]);

  const openCalendar = () => {
    if (disabled || readOnly) return;
    if (!open) setView(parseIso(iso) ? iso : clamp(todayIso()));
    setOpen(true);
  };
  const clamp = (d) => (min && d < min ? min : max && d > max ? max : d);
  const focusInput = () => {
    quiet.current = true;
    inputRef.current?.focus();
    quiet.current = false;
  };
  const close = (returnFocus) => {
    setOpen(false);
    if (returnFocus) focusInput();
  };

  const type = (raw) => {
    const next = autoSlash(raw, text);
    setText(next);
    const parsed = next.length === 10 ? textToIso(next) : null;
    setProblem(next.length >= 10 ? textError(next, min, max) : '');
    if (parsed) setView(parsed);
    // Like a native date input, a real date outside min/max is still passed on, so the form's own rule can explain it.
    emit(parsed ?? '');
  };

  const pick = (next) => {
    setText(isoToDisplay(next));
    setProblem('');
    emit(next);
    close(true);
  };

  const leaving = (e) => {
    const to = e.relatedTarget;
    if (to && (popupRef.current?.contains(to) || e.currentTarget.contains(to))) return;
    setOpen(false);
    const iso10 = textToIso(text);
    if (iso10 && !rangeError(iso10, min, max)) setText(isoToDisplay(iso10));
    setProblem(textError(text, min, max));
    onBlur?.({ target: holderRef.current, currentTarget: holderRef.current, type: 'blur' });
  };

  // Place the calendar under the box, or above it when there is no room.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const box = inputRef.current?.getBoundingClientRect();
      const popup = popupRef.current;
      if (!box || !popup) return;
      const w = popup.offsetWidth;
      const h = popup.offsetHeight;
      const below = box.bottom + 4 + h <= window.innerHeight || box.top < h + 4;
      setPosition({
        top: below ? Math.min(box.bottom + 4, Math.max(4, window.innerHeight - h - 4)) : box.top - h - 4,
        left: Math.max(4, Math.min(box.left, window.innerWidth - w - 4)),
        up: !below,
      });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      setPosition(null);
    };
  }, [open, view]);

  useEffect(() => {
    if (!open) return undefined;
    // Escape closes the calendar only, not the dialog behind it.
    const escape = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      close(true);
    };
    const outside = (e) => {
      if (!popupRef.current?.contains(e.target) && !holderRef.current?.parentElement.contains(e.target)) setOpen(false);
    };
    // A modal dialog keeps focus inside itself; the calendar is in a portal, so its focus events stop here.
    const popup = popupRef.current;
    const keep = (e) => e.stopPropagation();
    const keepOut = (e) => popup?.contains(e.relatedTarget) && e.stopPropagation();
    const box = holderRef.current?.parentElement;
    window.addEventListener('keydown', escape, true);
    document.addEventListener('pointerdown', outside, true);
    popup?.addEventListener('focusin', keep);
    popup?.addEventListener('focusout', keep);
    box?.addEventListener('focusout', keepOut);
    return () => {
      window.removeEventListener('keydown', escape, true);
      document.removeEventListener('pointerdown', outside, true);
      popup?.removeEventListener('focusin', keep);
      popup?.removeEventListener('focusout', keep);
      box?.removeEventListener('focusout', keepOut);
    };
  });

  const focusDay = (day) => setTimeout(() => popupRef.current?.querySelector(`[data-day="${day}"]`)?.focus(), 30);

  const gridKey = (e) => {
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday(view), End: 6 - weekday(view) };
    let next = null;
    if (e.key in steps) next = addDays(view, steps[e.key]);
    else if (e.key === 'PageUp') next = addMonths(view, e.shiftKey ? -12 : -1);
    else if (e.key === 'PageDown') next = addMonths(view, e.shiftKey ? 12 : 1);
    if (!next) return;
    e.preventDefault();
    const target = clamp(next);
    setView(target);
    focusDay(target);
  };

  const shown = parseIso(view) ?? parseIso(todayIso());
  const today = todayIso();
  const first = toIso(shown.y, shown.m, 1);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i - weekday(first)));
  const fromYear = Math.min(parseIso(min)?.y ?? 1900, shown.y);
  const toYear = Math.max(parseIso(max)?.y ?? 2100, shown.y);
  const monthDisabled = (y, m) => (min && toIso(y, m, daysInMonth(y, m)) < min) || (max && toIso(y, m, 1) > max);

  const wrapper = [];
  const box = [];
  String(className ?? '').split(/\s+/).filter(Boolean).forEach((c) => (LAYOUT.test(c) ? wrapper : box).push(c));

  const navButton = 'rounded-md p-1.5 text-slate-500 hover:bg-blue-100 dark:text-slate-300 dark:hover:bg-blue-500/20 disabled:opacity-30';
  const select = 'gap-1 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

  const field = (
    <span className={cn('relative block w-full', ...wrapper)} onBlur={leaving}>
      <input
        {...rest}
        ref={inputRef}
        id={inputId}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        data-testid={testId}
        data-datepicker=""
        aria-haspopup="grid"
        aria-expanded={open}
        aria-invalid={shownProblem ? true : rest['aria-invalid']}
        aria-describedby={shownProblem ? `${inputId}-date-error` : rest['aria-describedby']}
        className={cn(BASE, ...box, 'pr-9', shownProblem && 'border-rose-500')}
        onChange={(e) => type(e.target.value)}
        onPaste={(e) => {
          const pasted = textToIso(e.clipboardData.getData('text'));
          if (!pasted) return;
          e.preventDefault();
          type(isoToDisplay(pasted));
        }}
        onFocus={(e) => {
          if (!quiet.current) openCalendar();
          onFocus?.(e);
        }}
        onClick={openCalendar}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            openCalendar();
            focusDay(parseIso(iso) ? iso : clamp(today));
            return;
          }
          if (e.key === 'Enter' && open) setOpen(false);
          onKeyDown?.(e);
        }}
      />
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled || readOnly}
        aria-label="Open calendar"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.preventDefault();
          if (open) setOpen(false);
          else {
            focusInput();
            openCalendar();
          }
        }}
        className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 hover:text-primary disabled:opacity-40"
      >
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
      </button>
      <input ref={holderRef} type="hidden" name={name} defaultValue={iso} />
    </span>
  );

  const calendar = open && createPortal(
    <div
      ref={popupRef}
      role="group"
      aria-label="Choose date"
      data-testid="date-popup"
      data-placement={position?.up ? 'up' : 'down'}
      style={{ position: 'fixed', top: position?.top ?? 0, left: position?.left ?? 0, opacity: position ? 1 : 0, pointerEvents: 'auto', zIndex: 1000 }}
      className="w-[17.5rem] max-w-[calc(100vw-8px)] select-none rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-2xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => {
        e.stopPropagation();
        if (!e.target.closest('select')) e.preventDefault(); // keep focus in the box
      }}
      onBlur={(e) => {
        e.stopPropagation();
        const to = e.relatedTarget;
        if (to && !popupRef.current.contains(to) && to !== inputRef.current) setOpen(false);
      }}
    >
      <div className="mb-2 flex items-center justify-between gap-1">
        <button type="button" aria-label="Previous month" className={navButton} onClick={() => setView(addMonths(view, -1))} disabled={Boolean(min) && addDays(first, -1) < min}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <select aria-label="Month" className={select} value={shown.m} onChange={(e) => setView(clamp(addMonths(view, Number(e.target.value) - shown.m)))}>
          {MONTHS.map((m, i) => <option key={m} value={i + 1} disabled={monthDisabled(shown.y, i + 1)}>{m}</option>)}
        </select>
        <select aria-label="Year" className={select} value={shown.y} onChange={(e) => setView(clamp(addMonths(view, (Number(e.target.value) - shown.y) * 12)))}>
          {Array.from({ length: toYear - fromYear + 1 }, (_, i) => fromYear + i).map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <button type="button" aria-label="Next month" className={navButton} onClick={() => setView(addMonths(view, 1))} disabled={Boolean(max) && addMonths(first, 1) > max}>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div role="grid" aria-label={`${MONTHS[shown.m - 1]} ${shown.y}`} onKeyDown={gridKey}>
        <div role="row" className="grid grid-cols-7 text-center text-[10px] font-semibold uppercase text-slate-400">
          {WEEKDAYS.map((d) => <span key={d} role="columnheader" aria-label={d} className="py-1">{d.slice(0, 2)}</span>)}
        </div>
        {Array.from({ length: 6 }, (_, w) => (
          <div key={w} role="row" className="grid grid-cols-7">
            {cells.slice(w * 7, w * 7 + 7).map((day) => {
              const p = parseIso(day);
              const off = Boolean(rangeError(day, min, max));
              const selected = day === iso;
              return (
                <button
                  key={day}
                  type="button"
                  role="gridcell"
                  data-day={day}
                  tabIndex={day === view ? 0 : -1}
                  disabled={off}
                  aria-selected={selected}
                  aria-current={day === today ? 'date' : undefined}
                  aria-label={`${WEEKDAYS[weekday(day)]} ${p.d} ${MONTHS[p.m - 1]} ${p.y}`}
                  onClick={() => pick(day)}
                  className={cn(
                    'm-0.5 h-8 rounded-lg text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    p.m !== shown.m && 'text-slate-400 dark:text-slate-600',
                    !selected && !off && 'hover:bg-blue-100 dark:hover:bg-blue-500/20',
                    day === today && 'ring-1 ring-primary',
                    selected && 'bg-primary font-semibold text-primary-foreground',
                    off && 'cursor-not-allowed line-through opacity-30',
                  )}
                >
                  {p.d}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
        <button type="button" className="rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-blue-100 disabled:opacity-30 dark:hover:bg-blue-500/20" disabled={Boolean(rangeError(today, min, max))} onClick={() => pick(today)}>
          Today
        </button>
        {clearable && !required && (
          <button type="button" className="rounded-md px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-blue-100 dark:hover:bg-blue-500/20" onClick={() => pick('')}>
            Clear
          </button>
        )}
      </div>
    </div>,
    document.body,
  );

  const content = (
    <>
      {field}
      {calendar}
      {shownProblem && <span id={`${inputId}-date-error`} role="alert" className="mt-1 block text-[11px] font-medium text-rose-600 dark:text-rose-400">{shownProblem}</span>}
    </>
  );

  if (!label) return content;
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-xs font-semibold">{label}</label>
      {content}
    </div>
  );
});

export default DatePicker;
