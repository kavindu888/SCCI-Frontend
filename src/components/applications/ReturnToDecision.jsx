// Shown on the participant page after "fix this" was clicked at a decision: what is still missing, and the way back.
// As soon as it is filled in, the user is taken back to the decision.
import { useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useMissingDetails } from './MissingDetails';
import { DOCUMENT_KEYS, checklistFixTarget, safeReturn } from '@/lib/checklist';

export default function ReturnToDecision({ participantId }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const back = safeReturn(params.get('return'));
  const fix = params.get('fix');
  const { data, isFetching } = useMissingDetails(participantId);
  const wanted = DOCUMENT_KEYS.includes(fix) ? DOCUMENT_KEYS : [fix];
  const left = (data?.items ?? []).filter((i) => !i.ok && wanted.includes(i.key));
  const sawMissing = useRef(false);

  useEffect(() => {
    if (!back || !data || isFetching) return;
    if (left.length) sawMissing.current = true;
    else if (sawMissing.current) {
      sawMissing.current = false;
      toast.success('Details completed. Back to the decision.');
      navigate(back);
    }
  }, [back, data, isFetching, left.length, navigate]);

  if (!back) return null;
  return (
    <div data-testid="return-to-decision" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-300 bg-blue-50 p-4 text-sm text-blue-950 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-100">
      <div>
        <p className="font-semibold">Complete the details, then you return to the decision automatically.</p>
        {left.length > 0 && (
          <p className="mt-1">
            Still missing:{' '}
            {left.map((i, n) => (
              <span key={`${i.key}-${i.label}`}>
                {n > 0 && ', '}
                <Link className="font-semibold underline" to={checklistFixTarget(i.key, participantId, null, back)}>{i.label}</Link>
              </span>
            ))}
          </p>
        )}
      </div>
      <Link to={back} className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold dark:border-blue-500/40 dark:bg-slate-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to the decision
      </Link>
    </div>
  );
}
