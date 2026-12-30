import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Chip } from '@/components/common/Chip';
import { apiErrorMessage } from '@/api/client';
import { listContributions, listOtherIncome, listServiceRecords } from '@/api/services.api';
import { isoToDisplay } from '@/lib/dates';
import { lkr } from '@/lib/services';
import { ContributionDialog, IncomeDialog, RowTools, ServiceRecordDialog } from './ServiceDialogs';

const th = 'px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500';
const td = 'px-3 py-2 align-top text-xs text-slate-700 dark:text-slate-200';

function Panel({ title, note, addLabel, onAdd, error, loaded, empty, head, children, testId }) {
  return (
    <Card data-testid={testId}>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
            {note && <p className="text-[11px] text-slate-500">{note}</p>}
          </div>
          {onAdd && (
            <Button type="button" size="sm" className="gap-1.5" onClick={onAdd}>
              <Plus className="h-3.5 w-3.5" /> {addLabel}
            </Button>
          )}
        </div>
        {error && <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>}
        {loaded && empty && <p className="py-4 text-center text-xs text-slate-500">Nothing recorded yet.</p>}
        {loaded && !empty && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="border-b border-slate-200 dark:border-slate-800">
                <tr>{head.map((h, i) => <th key={i} className={th}>{h}</th>)}</tr>
              </thead>
              <tbody>{children}</tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const row = 'border-b border-slate-100 dark:border-slate-800/70';

export function MemberServicesTab({ participant, canManage }) {
  const [dialog, setDialog] = useState(null);
  const { data, error } = useQuery({
    queryKey: ['service-records', 'participant', participant.id],
    queryFn: () => listServiceRecords({ participantId: participant.id, pageSize: 500 }),
  });
  const items = data?.items ?? [];
  return (
    <>
      <Panel testId="member-services" title="Services" note="Services this person was given, including any recorded with the same NIC before they registered."
        addLabel="Add service record" onAdd={canManage ? () => setDialog({ record: null }) : null}
        error={error} loaded={Boolean(data)} empty={!items.length}
        head={['Date', 'Category', 'Service', 'Free / paid', 'Amount', 'Description', '']}>
        {items.map((r) => (
          <tr key={r.id} data-testid="member-service-row" className={row}>
            <td className={`${td} whitespace-nowrap`}>{isoToDisplay(r.dateGiven)}</td>
            <td className={td}>{r.category}</td>
            <td className={td}>
              {r.service}
              {r.personType === 'NonMember' && <span className="ml-1.5"><Chip tone="amber">As a non-member</Chip></span>}
            </td>
            <td className={td}>{r.isPaid ? 'Paid' : 'Free'}</td>
            <td className={`${td} whitespace-nowrap`}>{lkr(r.amount)}</td>
            <td className={`${td} max-w-[16rem] break-words`}>{r.description}</td>
            <td className={`${td} whitespace-nowrap text-right`}>
              <RowTools base={`/service-records/${r.id}`} label={r.service} canManage={canManage} onEdit={() => setDialog({ record: r })} />
            </td>
          </tr>
        ))}
      </Panel>
      {dialog && (
        <ServiceRecordDialog open onOpenChange={() => setDialog(null)} record={dialog.record}
          account={{ id: participant.id, name: participant.displayName }} />
      )}
    </>
  );
}

export function MemberContributionsTab({ participant, canManage }) {
  const [dialog, setDialog] = useState(null);
  const { data, error } = useQuery({ queryKey: ['contributions', participant.id], queryFn: () => listContributions(participant.id) });
  const items = data?.items ?? [];
  return (
    <>
      <Panel testId="member-contributions" title="Contributions" note="What this member did for the chamber."
        addLabel="Add contribution" onAdd={canManage ? () => setDialog({ entry: null }) : null}
        error={error} loaded={Boolean(data)} empty={!items.length}
        head={['Date', 'Type', 'Description', 'Value', '']}>
        {items.map((c) => (
          <tr key={c.id} data-testid="contribution-row" className={row}>
            <td className={`${td} whitespace-nowrap`}>{c.date ? isoToDisplay(c.date) : 'Date not recorded'}</td>
            <td className={td}>{c.type}{c.incomplete && <span className="ml-1.5"><Chip tone="grey">Incomplete</Chip></span>}</td>
            <td className={`${td} max-w-[20rem] break-words`}>{c.description}</td>
            <td className={`${td} whitespace-nowrap`}>{lkr(c.value)}</td>
            <td className={`${td} whitespace-nowrap text-right`}>
              <RowTools base={`/participants/${participant.id}/contributions/${c.id}`} label={`${c.type || 'Contribution'} ${c.date ? isoToDisplay(c.date) : ''}`.trim()} canManage={canManage} onEdit={() => setDialog({ entry: c })} />
            </td>
          </tr>
        ))}
      </Panel>
      {dialog && <ContributionDialog open onOpenChange={() => setDialog(null)} participantId={participant.id} entry={dialog.entry} />}
    </>
  );
}

export function MemberOtherIncomeTab({ participant, canManage }) {
  const [dialog, setDialog] = useState(null);
  const { data, error } = useQuery({ queryKey: ['other-income', participant.id], queryFn: () => listOtherIncome(participant.id) });
  const items = data?.items ?? [];
  return (
    <>
      <Panel testId="member-other-income" title="Other income" note="Money received outside the main fees. Recorded only: it does not change the Billing & Ledger, Outstanding, renewals or the member's status."
        addLabel="Add income" onAdd={canManage ? () => setDialog({ entry: null }) : null}
        error={error} loaded={Boolean(data)} empty={!items.length}
        head={['Date', 'Source', 'Amount', 'Method', 'Receipt no.', 'Note', '']}>
        {items.map((e) => (
          <tr key={e.id} data-testid="other-income-row" className={row}>
            <td className={`${td} whitespace-nowrap`}>{e.date ? isoToDisplay(e.date) : 'Date not recorded'}</td>
            <td className={td}>{e.source}{e.incomplete && <span className="ml-1.5"><Chip tone="grey">Incomplete</Chip></span>}</td>
            <td className={`${td} whitespace-nowrap`}>{lkr(e.amount)}</td>
            <td className={td}>{e.method}</td>
            <td className={td}>{e.receiptNo}</td>
            <td className={`${td} max-w-[16rem] break-words`}>{e.note}</td>
            <td className={`${td} whitespace-nowrap text-right`}>
              {e.serviceRecordId
                ? <Chip tone="blue">From a service</Chip>
                : <RowTools base={`/participants/${participant.id}/other-income/${e.id}`} label={`${e.source || 'Income'} ${e.date ? isoToDisplay(e.date) : ''}`.trim()} canManage={canManage} onEdit={() => setDialog({ entry: e })} />}
            </td>
          </tr>
        ))}
      </Panel>
      {data && (
        <p data-testid="other-income-total" className="text-right text-xs font-bold text-slate-900 dark:text-white">
          Total other income: {lkr(data.total)}
        </p>
      )}
      {dialog && <IncomeDialog open onOpenChange={() => setDialog(null)} participantId={participant.id} entry={dialog.entry} />}
    </>
  );
}
