import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { listParticipants } from '@/api/participants.api';
import { Chip } from '@/components/common/Chip';
import { Input } from '@/components/ui/input';

// P8-3 / P8-4: pick another participant by name, NIC or number. `excludeId` hides the current participant.
export default function ParticipantPicker({ value, onChange, excludeId, label = 'Other participant', testId = 'participant-picker' }) {
  const [text, setText] = useState('');
  const term = text.trim();
  const { data } = useQuery({
    queryKey: ['participants', 'picker', term],
    queryFn: () => listParticipants({ page: 1, pageSize: 6, search: term, status: 'All' }),
    enabled: term.length >= 2,
  });
  const results = (data?.items ?? []).filter((p) => p.id !== excludeId);

  if (value) {
    return (
      <div className="space-y-1" data-testid={testId}>
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>
        <div>
          <Chip tone="blue" size="md" data-testid={`${testId}-selected`}>
            {value.displayName}
            <button type="button" aria-label="Clear selected participant" onClick={() => onChange(null)} className="cursor-pointer">
              <X className="h-3 w-3" />
            </button>
          </Chip>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-1" data-testid={testId}>
      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
        <Input className="mt-1" placeholder="Search by name, NIC or number" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {term.length >= 2 && (
        <ul className="max-h-40 overflow-y-auto rounded-xl border border-[color:var(--glass-border)] divide-y divide-[color:var(--glass-border)]">
          {results.length === 0 && <li className="px-3 py-2 text-xs text-slate-500">No participants found.</li>}
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                data-testid="picker-result"
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-[#2563EB]/[0.06] cursor-pointer"
                onClick={() => {
                  onChange({ id: p.id, displayName: p.displayName });
                  setText('');
                }}
              >
                <span className="font-semibold">{p.displayName}</span>
                <span className="text-slate-500">{p.member?.membershipNo || p.scciCode || p.identifier}{p.member?.lifeMemberNo ? ` • ${p.member.lifeMemberNo}` : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
