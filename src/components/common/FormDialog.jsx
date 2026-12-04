import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

// Dialog that hands `close` to its content, so a form can dismiss it on success.
//   Uncontrolled: <FormDialog title="..." trigger={<Button/>}>{(close) => <SomeForm onSuccess={close} />}</FormDialog>
//   Controlled (opened from elsewhere, e.g. a row menu): pass `open` + `onOpenChange` and omit `trigger`.
export function FormDialog({ title, description, trigger, children, wide, open: controlledOpen, onOpenChange }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const controlled = controlledOpen !== undefined;
  const open = controlled ? controlledOpen : internalOpen;
  const setOpen = controlled ? onOpenChange : setInternalOpen;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className={wide ? 'max-h-[90vh] max-w-3xl overflow-y-auto' : 'max-h-[90vh] overflow-y-auto'}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description ?? ''}</DialogDescription>
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}
