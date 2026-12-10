import { POWERED_BY } from '@/config/branding';

export default function PoweredBy({ className = '' }) {
  return (
    <div data-testid="powered-by" className={`text-[11px] font-normal opacity-70 ${className}`}>
      {POWERED_BY.url ? <a href={POWERED_BY.url} target="_blank" rel="noreferrer">{POWERED_BY.text}</a> : POWERED_BY.text}
    </div>
  );
}
