import { useQuery } from '@tanstack/react-query';
import { User } from 'lucide-react';
import * as participantsApi from '@/api/participants.api';
import { cn } from '@/lib/utils';

// P5-0: the one member photo, or a placeholder (person icon with the initials) when none is uploaded.

const SIZES = { sm: 'h-8 w-8 text-[10px]', md: 'h-10 w-10 text-xs', lg: 'h-16 w-16 text-base' };

export function initialsOf(name) {
  const words = String(name || '')
    .replace(/^(mr|mrs|ms|miss|dr|prof|eng|hon|rev)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean);
  return words.slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
}

/**
 * participant: needs id + displayName, and either photoUrl (detail) or hasPhoto (list rows, the photo is then fetched).
 */
export default function ParticipantAvatar({ participant, size = 'md', className, testId = 'participant-avatar' }) {
  const needsFetch = Boolean(participant?.hasPhoto && !participant?.photoUrl && participant?.id);
  const { data } = useQuery({
    queryKey: ['participant-photo', participant?.id],
    queryFn: () => participantsApi.getPhoto(participant.id),
    enabled: needsFetch,
    staleTime: 60_000,
  });
  const photo = participant?.photoUrl || (needsFetch ? data?.photoUrl : null);
  const name = participant?.displayName || '';

  if (photo) {
    return (
      <img
        src={photo}
        alt={`Photo of ${name}`}
        data-testid={testId}
        data-avatar="photo"
        className={cn('rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0', SIZES[size], className)}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={`No photo: ${name}`}
      data-testid={testId}
      data-avatar="placeholder"
      className={cn(
        'relative inline-flex items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200 font-bold shrink-0',
        SIZES[size],
        className,
      )}
    >
      <User className="absolute h-1/2 w-1/2 opacity-20" aria-hidden />
      <span className="relative">{initialsOf(name)}</span>
    </span>
  );
}
