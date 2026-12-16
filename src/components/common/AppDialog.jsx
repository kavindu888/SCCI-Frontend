import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

// P8-0d: ONE dialog that replaces window.confirm / prompt / alert.
//   askDialog({ title, message, reason: 'required' | 'optional', reasonLabel, quickReasons, destructive, confirmLabel, notice })
//     -> Promise<{ reason } | null>   (null = cancelled)
// Mount <AppDialogHost /> once (App.jsx). `notice: true` shows one OK button (replaces alert).
let opener = null;

export function askDialog(options) {
  if (!opener) return Promise.resolve(null);
  return new Promise((resolve) => opener({ options, resolve }));
}

export function AppDialogHost() {
  const [state, setState] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    opener = (s) => {
      setReason('');
      setError('');
      setState(s);
    };
    return () => {
      opener = null;
    };
  }, []);

  if (!state) return null;
  const o = state.options;
  const finish = (result) => {
    state.resolve(result);
    setState(null);
  };
  const confirm = () => {
    const text = reason.trim();
    if (o.reason === 'required' && !text) {
      setError(o.reasonError || 'A reason is required.');
      return;
    }
    finish({ reason: text || undefined });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && finish(null)}>
      <DialogContent className="max-w-md" data-testid="app-dialog">
        <DialogHeader>
          <DialogTitle>{o.title || 'Please confirm'}</DialogTitle>
          <DialogDescription>{o.message || ''}</DialogDescription>
        </DialogHeader>
        {o.reason && (
          <div className="space-y-2">
            <label htmlFor="app-dialog-reason" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {o.reasonLabel || 'Reason'}{o.reason === 'required' ? ' *' : ' (optional)'}
            </label>
            <Textarea
              id="app-dialog-reason"
              data-testid="app-dialog-reason"
              value={reason}
              rows={3}
              autoFocus
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
              placeholder={o.reasonPlaceholder || ''}
            />
            {o.quickReasons?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {o.quickReasons.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="rounded-full border border-slate-300 px-2.5 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                    onClick={() => {
                      setReason(q);
                      setError('');
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            {error && (
              <p role="alert" data-testid="app-dialog-error" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
          </div>
        )}
        <DialogFooter className="gap-2 sm:gap-2">
          {!o.notice && (
            <Button type="button" variant="outline" data-testid="app-dialog-cancel" onClick={() => finish(null)}>
              {o.cancelLabel || 'Cancel'}
            </Button>
          )}
          <Button
            type="button"
            data-testid="app-dialog-confirm"
            className={o.destructive ? 'bg-rose-600 text-white hover:bg-rose-700' : undefined}
            onClick={o.notice ? () => finish({}) : confirm}
          >
            {o.notice ? 'OK' : o.confirmLabel || 'Confirm'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Convenience wrappers: replace window.confirm(msg) with `await askConfirm(msg)`, alert(msg) with `notify(msg)`.
export async function askConfirm(message, { title = 'Please confirm', confirmLabel = 'Confirm', destructive = true } = {}) {
  return !!(await askDialog({ title, message, confirmLabel, destructive }));
}

export function notify(message, title = 'Notice') {
  return askDialog({ title, message, notice: true });
}
