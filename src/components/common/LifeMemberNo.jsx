import { Chip } from '@/components/common/Chip';

/**
 * "Life Member No: SCCI-LM-YYYY-NNNN", with "(Member No: SCCI-M-...)" when memberNo is given. The member number never
 * changes; the Life Member number is an extra one. Renders nothing for everybody else.
 */
export default function LifeMemberNo({ number, memberNo, className }) {
  if (!number) return null;
  return (
    <span className={className} data-testid="life-member-no">
      Life Member No: <span className="font-mono font-semibold">{number}</span>
      {memberNo && (
        <> (Member No: <span className="font-mono">{memberNo}</span>)</>
      )}
    </span>
  );
}

export function LifeMemberChip({ number }) {
  if (!number) return null;
  return (
    <Chip tone="amber" icon="lifeMember">
      <LifeMemberNo number={number} />
    </Chip>
  );
}
