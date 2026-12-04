import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { InfoItem, StatusBadge } from '@/components/common/Common';
import { formatCurrency, formatDate, humanize } from '@/lib/formatters';

export default function MemberProfileCard({ member }) {
  const isExpired = member.validUntil && new Date(member.validUntil) < new Date();

  return (
    <Card>
      <CardContent className="pt-6">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <InfoItem label="Membership no.">
            <span className="text-base font-semibold">{member.membershipNo}</span>
          </InfoItem>
          <InfoItem label="Status">
            <div className="flex items-center gap-1.5 flex-wrap">
              <StatusBadge status={member.status} />
              {isExpired && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                  Expired Subscription
                </span>
              )}
            </div>
          </InfoItem>
          <InfoItem label="Category">{humanize(member.category)}</InfoItem>
          <InfoItem label="Role">{humanize(member.role)}</InfoItem>

          <InfoItem label="Valid Until">
            <div className="flex items-center gap-1.5">
              <span className={isExpired ? 'text-base font-bold text-rose-600 dark:text-rose-400' : 'text-base font-semibold text-slate-900 dark:text-white'}>
                {member.validUntil ? formatDate(member.validUntil) : 'Continuous / Not Set'}
              </span>
            </div>
          </InfoItem>

          <InfoItem label="Validity Tenure">
            <span className="text-base font-semibold text-slate-900 dark:text-white">
              {member.validityPeriodYears ? `${member.validityPeriodYears} Year(s)` : '1 Year'}
            </span>
          </InfoItem>

          {member.lastRenewedDate && (
            <InfoItem label="Last Renewed">
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatDate(member.lastRenewedDate)}
              </span>
            </InfoItem>
          )}

          <InfoItem label="Arrears balance">
            <span
              data-testid="arrears-balance"
              className={member.arrearsBalance > 0 ? 'text-base font-semibold text-amber-700' : 'text-base font-semibold'}
            >
              {formatCurrency(member.arrearsBalance)}
            </span>
          </InfoItem>
          <InfoItem label="Joined">{formatDate(member.joinDate)}</InfoItem>
          {member.closedDate && <InfoItem label="Closed">{formatDate(member.closedDate)}</InfoItem>}
          <InfoItem label="Participant">
            <Link className="text-blue-700 underline" to={`/participants/${member.participantId}`}>
              {member.participant?.displayName ?? 'View participant'}
            </Link>
          </InfoItem>
        </dl>
      </CardContent>
    </Card>
  );
}
