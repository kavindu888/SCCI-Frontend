import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/common/Common';
import { Chip } from '@/components/common/Chip';
import DatePicker from '@/components/common/DatePicker';
import Pager from '@/components/common/Pager';
import { apiErrorMessage } from '@/api/client';
import { listRecipients, listServiceRecords, whoTookService } from '@/api/services.api';
import { listKeptRecords } from '@/api/stage3.api';
import { useDebounce } from '@/hooks/useDebounce';
import { usePaging } from '@/hooks/usePaging';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { PERMISSIONS } from '@/lib/permissions';
import { isoToDisplay } from '@/lib/dates';
import { SERVICE_PAGE_SIZES, lkr } from '@/lib/services';
import ReportButton from '@/reports/ReportButton';
import { serviceRecordsReport } from '@/reports/definitions/serviceRecordsReport';
import { Field, RowTools, ServiceRecordDialog, inputClass, useServiceCatalog } from '@/components/services/ServiceDialogs';

const th = 'px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500';
const td = 'px-3 py-2 align-top text-xs text-slate-700 dark:text-slate-200';
const link = 'font-semibold text-[#1B3E9C] hover:underline dark:text-sky-400';

function PersonCell({ row }) {
  const target = row.participantId ?? row.linkedParticipantId;
  return (
    <>
      {target ? <Link className={link} to={`/participants/${target}?tab=services`}>{row.person}</Link> : <span className="font-semibold">{row.person}</span>}
      {(row.number || row.nic) && <span className="block text-[11px] text-slate-500">{row.number || row.nic}</span>}
    </>
  );
}

function TypeCell({ row }) {
  if (row.accountDeleted) return <Chip tone="slate">Deleted account</Chip>;
  if (row.personType === 'Member') return <Chip tone="blue">Member</Chip>;
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Chip tone="amber">Non-member</Chip>
      {row.nowMember && <Chip tone="green">Now a member</Chip>}
    </span>
  );
}

const noFilters = { categoryId: '', serviceTypeId: '', from: '', to: '', person: '', payment: '', search: '' };

function RecordsTab({ canManage }) {
  const { data: catalog = [] } = useServiceCatalog();
  const [filters, setFilters] = useState(noFilters);
  const search = useDebounce(filters.search.trim(), 300);
  const query = { ...filters, search };
  const [total, setTotal] = useState(undefined);
  const paging = usePaging(total, SERVICE_PAGE_SIZES);
  const [dialog, setDialog] = useState(null); // { record } — record null means add

  const { data, isError, error } = useQuery({
    queryKey: ['service-records', query, paging.page, paging.pageSize],
    queryFn: () => listServiceRecords({ ...query, page: paging.page, pageSize: paging.pageSize }),
    placeholderData: keepPreviousData,
  });
  if (data && data.total !== total) setTotal(data.total);

  const set = (patch) => {
    setFilters({ ...filters, ...patch });
    paging.setPage(1);
  };
  const services = filters.categoryId
    ? catalog.find((c) => c.id === filters.categoryId)?.services ?? []
    : catalog.flatMap((c) => c.services);
  const items = data?.items ?? [];

  return (
    <div className="space-y-3">
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Search">
            <input className={inputClass} placeholder="Name, NIC or number" value={filters.search} onChange={(e) => set({ search: e.target.value })} />
          </Field>
          <Field label="Category">
            <select aria-label="Category" className={inputClass} value={filters.categoryId} onChange={(e) => set({ categoryId: e.target.value, serviceTypeId: '' })}>
              <option value="">All categories</option>
              {catalog.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Service">
            <select aria-label="Service" className={inputClass} value={filters.serviceTypeId} onChange={(e) => set({ serviceTypeId: e.target.value })}>
              <option value="">All services</option>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Member / non-member">
            <select aria-label="Member / non-member" className={inputClass} value={filters.person} onChange={(e) => set({ person: e.target.value })}>
              <option value="">Everyone</option>
              <option value="member">Members</option>
              <option value="nonmember">Non-members</option>
            </select>
          </Field>
          <Field label="Free / paid">
            <select aria-label="Free / paid" className={inputClass} value={filters.payment} onChange={(e) => set({ payment: e.target.value })}>
              <option value="">Free and paid</option>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
          </Field>
          <div className="space-y-1">
            <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">From</span>
            <DatePicker aria-label="From" value={filters.from} onChange={(e) => set({ from: e.target.value })} />
          </div>
          <div className="space-y-1">
            <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">To</span>
            <DatePicker aria-label="To" value={filters.to} onChange={(e) => set({ to: e.target.value })} />
          </div>
          <div className="flex items-end">
            <Button type="button" variant="outline" size="sm" onClick={() => set(noFilters)}>Clear filters</Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <ReportButton report={serviceRecordsReport} pageData={{ query, catalog }} label="Export Excel / PDF" disabled={!total} />
        {canManage && (
          <Button type="button" size="sm" className="gap-1.5" onClick={() => setDialog({ record: null })}>
            <Plus className="h-3.5 w-3.5" /> Add service record
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          {isError && <p role="alert" className="p-4 text-xs text-rose-600">{apiErrorMessage(error)}</p>}
          {data && !items.length && <p data-testid="services-empty" className="p-6 text-center text-xs text-slate-500">No service records match.</p>}
          {items.length > 0 && (
            <div className="overflow-x-auto">
              <table data-testid="service-records-table" className="w-full min-w-[960px]">
                <thead className="border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    {['Date', 'Person', 'Member / non-member', 'Category', 'Service', 'Free / paid', 'Amount', 'Description', ''].map((h, i) => <th key={i} className={th}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id} data-testid="service-record-row" className="border-b border-slate-100 dark:border-slate-800/70">
                      <td className={`${td} whitespace-nowrap`}>{isoToDisplay(r.dateGiven)}</td>
                      <td className={td}><PersonCell row={r} /></td>
                      <td className={td}><TypeCell row={r} /></td>
                      <td className={td}>{r.category}</td>
                      <td className={td}>{r.service}</td>
                      <td className={td}>{r.isPaid ? 'Paid' : 'Free'}</td>
                      <td className={`${td} whitespace-nowrap`}>{lkr(r.amount)}</td>
                      <td className={`${td} max-w-[16rem] break-words`}>{r.description}</td>
                      <td className={`${td} whitespace-nowrap text-right`}>
                        <RowTools base={`/service-records/${r.id}`} label={`${r.service} for ${r.person}`} canManage={canManage} onEdit={() => setDialog({ record: r })} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager className="p-3" label="Service records" total={total} page={paging.page} pageSize={paging.pageSize}
            sizes={SERVICE_PAGE_SIZES} onPageChange={paging.setPage} onPageSizeChange={paging.setPageSize} />
        </CardContent>
      </Card>

      <WhoTook catalog={catalog} />

      {dialog && <ServiceRecordDialog open onOpenChange={() => setDialog(null)} record={dialog.record} />}
    </div>
  );
}

function WhoTook({ catalog }) {
  const [categoryId, setCategoryId] = useState('');
  const [serviceTypeId, setServiceTypeId] = useState('');
  const { data, isError, error } = useQuery({
    queryKey: ['service-who-took', categoryId, serviceTypeId],
    queryFn: () => whoTookService({ categoryId, serviceTypeId }),
    enabled: Boolean(categoryId || serviceTypeId),
  });
  const services = catalog.find((c) => c.id === categoryId)?.services ?? [];
  return (
    <Card data-testid="who-took">
      <CardContent className="space-y-3 p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"><Users className="h-4 w-4" /> Who took this service</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category to look up">
            <select className={inputClass} value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setServiceTypeId(''); }}>
              <option value="">Choose a category…</option>
              {catalog.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Service to look up">
            <select className={inputClass} value={serviceTypeId} disabled={!categoryId} onChange={(e) => setServiceTypeId(e.target.value)}>
              <option value="">Every service in the category</option>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
        </div>
        {isError && <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>}
        {data && (
          <>
            <p data-testid="who-took-summary" className="text-xs text-slate-600 dark:text-slate-300">
              {data.people} {data.people === 1 ? 'person' : 'people'}, {data.records} {data.records === 1 ? 'time' : 'times'} in total.
            </p>
            {data.items.length > 0 && (
              <div className="max-h-96 overflow-auto">
                <table className="w-full min-w-[520px]">
                  <thead><tr>{['Person', 'Member / non-member', 'Times', 'Last date'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                  <tbody>
                    {data.items.map((p, i) => (
                      <tr key={p.participantId ?? p.recipientId ?? i} data-testid="who-took-row" className="border-t border-slate-100 dark:border-slate-800/70">
                        <td className={td}>
                          {p.participantId ? <Link className={link} to={`/participants/${p.participantId}?tab=services`}>{p.person}</Link> : p.person}
                        </td>
                        <td className={td}>{p.personType === 'Member' ? 'Member' : p.participantId ? 'Non-member (now a member)' : 'Non-member'}</td>
                        <td className={`${td} tabular-nums`}>{p.times}</td>
                        <td className={`${td} whitespace-nowrap`}>{isoToDisplay(p.lastDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function RecipientsTab() {
  const [text, setText] = useState('');
  const search = useDebounce(text.trim(), 300);
  const [total, setTotal] = useState(undefined);
  const paging = usePaging(total, SERVICE_PAGE_SIZES);
  const { data, isError, error } = useQuery({
    queryKey: ['service-recipients', search, paging.page, paging.pageSize],
    queryFn: () => listRecipients({ search, page: paging.page, pageSize: paging.pageSize }),
    placeholderData: keepPreviousData,
  });
  if (data && data.total !== total) setTotal(data.total);
  const items = data?.items ?? [];
  return (
    <div className="space-y-3">
      <input aria-label="Search recipients" className={`${inputClass} sm:max-w-sm`} placeholder="Name, NIC, mobile or organisation" value={text}
        onChange={(e) => { setText(e.target.value); paging.setPage(1); }} />
      <Card>
        <CardContent className="p-0">
          {isError && <p role="alert" className="p-4 text-xs text-rose-600">{apiErrorMessage(error)}</p>}
          {data && !items.length && <p className="p-6 text-center text-xs text-slate-500">No non-member recipients match.</p>}
          {items.length > 0 && (
            <div className="overflow-x-auto">
              <table data-testid="recipients-table" className="w-full min-w-[860px]">
                <thead className="border-b border-slate-200 dark:border-slate-800">
                  <tr>{['Name', 'NIC / passport', 'Contact', 'Organisation', 'Address / district', 'Services'].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id} data-testid="recipient-row" className="border-b border-slate-100 dark:border-slate-800/70">
                      <td className={td}>
                        <span className="font-semibold">{r.fullName}</span>
                        {r.nowMember && (
                          <Link className="mt-1 block w-fit" to={`/participants/${r.linkedParticipantId}?tab=services`}><Chip tone="green">Now a member</Chip></Link>
                        )}
                      </td>
                      <td className={td}>{r.nic}</td>
                      <td className={td}>{r.mobile}{r.email && <span className="block break-all text-[11px] text-slate-500">{r.email}</span>}</td>
                      <td className={td}>{r.organisation}</td>
                      <td className={td}>{[r.address, r.district].filter(Boolean).join(', ')}</td>
                      <td className={td}>
                        {r.services.map((s) => (
                          <span key={s.id} className="block">{isoToDisplay(s.dateGiven)} · {s.service}{s.isPaid ? ` · ${lkr(s.amount)}` : ' · Free'}</span>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager className="p-3" label="Recipients" total={total} page={paging.page} pageSize={paging.pageSize}
            sizes={SERVICE_PAGE_SIZES} onPageChange={paging.setPage} onPageSizeChange={paging.setPageSize} />
        </CardContent>
      </Card>
    </div>
  );
}

function KeptTab() {
  const { data, isError, error } = useQuery({ queryKey: ['kept-records'], queryFn: listKeptRecords });
  const sections = [
    ['Contributions', data?.contributions ?? [], (c) => [c.type, c.description, c.value != null ? lkr(c.value) : '']],
    ['Other income', data?.otherIncome ?? [], (e) => [e.source, e.note, e.amount != null ? lkr(e.amount) : '']],
  ];
  return (
    <div className="space-y-3" data-testid="kept-records">
      <p className="text-xs text-slate-600 dark:text-slate-300">Contributions and other income of accounts that were deleted. They are kept, with the name and number saved at the time.</p>
      {isError && <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>}
      {sections.map(([title, rows, cells]) => (
        <Card key={title}>
          <CardContent className="space-y-2 p-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
            {data && !rows.length && <p className="text-xs text-slate-500">None.</p>}
            {rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px]" data-testid={`kept-${title === 'Contributions' ? 'contributions' : 'income'}`}>
                  <thead><tr>{['Date', 'Person', 'Details', 'Description / note', 'Value'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                  <tbody>
                    {rows.map((r) => {
                      const [what, text, value] = cells(r);
                      return (
                        <tr key={r.id} data-testid="kept-row" className="border-t border-slate-100 dark:border-slate-800/70">
                          <td className={`${td} whitespace-nowrap`}>{r.date ? isoToDisplay(r.date) : 'Date not recorded'}</td>
                          <td className={td}><span className="font-semibold">{r.person}</span> <Chip tone="grey">Deleted account</Chip>{r.number && <span className="block text-[11px] text-slate-500">{r.number}</span>}</td>
                          <td className={td}>{what}</td>
                          <td className={`${td} max-w-[18rem] break-words`}>{text}</td>
                          <td className={`${td} whitespace-nowrap`}>{value}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function ServicesPage() {
  const { can } = useCurrentUser();
  const canManage = can(PERMISSIONS.Participant.Register);
  return (
    <div className="space-y-4">
      <PageHeader title="Services" description="Services the chamber gave to members and to non-members." />
      <Tabs defaultValue="records">
        <TabsList>
          <TabsTrigger value="records">Service records</TabsTrigger>
          <TabsTrigger value="recipients">Recipients (non-members)</TabsTrigger>
          <TabsTrigger value="kept">Deleted accounts</TabsTrigger>
        </TabsList>
        <TabsContent value="records"><RecordsTab canManage={canManage} /></TabsContent>
        <TabsContent value="recipients"><RecipientsTab /></TabsContent>
        <TabsContent value="kept"><KeptTab /></TabsContent>
      </Tabs>
    </div>
  );
}
