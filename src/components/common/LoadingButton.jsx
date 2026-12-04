import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Disabled + spinner while `loading`, so a form can never be double-submitted.
export function LoadingButton({ loading, disabled, children, ...props }) {
  return (
    <Button disabled={loading || disabled} {...props}>
      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {children}
    </Button>
  );
}
