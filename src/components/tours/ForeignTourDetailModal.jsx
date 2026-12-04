import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  DollarSign,
  FileText,
  Globe,
  MapPin,
  TrendingUp,
  Users,
  X,
  Target,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useUpdateTourApproval } from '@/hooks/useForeignTours';
import { formatDate } from '@/lib/formatters';

export default function ForeignTourDetailModal({ tour, onClose }) {
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [approvalStage, setApprovalStage] = useState('ApprovedBy');
  const [approverName, setApproverName] = useState('CEO / General Manager SCCI');
  const [approvalComments, setApprovalComments] = useState('');

  const updateApprovalMutation = useUpdateTourApproval(tour.id, {
    onSuccess: () => setApprovalModalOpen(false),
  });

  const checklist = tour.documentChecklist || {};
  const participants = tour.participants || [];
  const followUpActions = tour.followUpActions || [];

  const handleApprovalSubmit = (e) => {
    e.preventDefault();
    updateApprovalMutation.mutate({
      stage: approvalStage,
      name: approverName,
      comments: approvalComments,
    });
  };

  const isLeisure = tour.tourType === 'LeisureTour';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6 text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                {tour.tourCode}
              </span>
              <span className="rounded-full border border-slate-300 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                {tour.tourType}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  tour.approvalStatus === 'Approved'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                }`}
              >
                {tour.approvalStatus}
              </span>
              <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs text-blue-600 dark:text-blue-400">
                {tour.countryVisited}
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {tour.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatDate(tour.departureDate)} to {formatDate(tour.returnDate)} ({tour.totalDurationDays || 1} Days) • {tour.cityRegion || tour.countryVisited}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Financial Board */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Revenue</span>
            <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
              Rs. {Number(tour.totalIncome || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Delegate fees & sponsor receipts</div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Disbursed</span>
            <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
              Rs. {Number(tour.totalExpense || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">11 expense categories</div>
          </div>

          <div className="p-3.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10">
            <span className="text-[11px] font-semibold text-indigo-800 dark:text-indigo-300 uppercase tracking-wider">Net Surplus</span>
            <div className="text-base font-bold text-indigo-700 dark:text-indigo-400 mt-1">
              Rs. {Number(tour.surplusDeficit || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-indigo-600/80 mt-0.5">Net chamber return</div>
          </div>

          <div className="p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10">
            <span className="text-[11px] font-semibold text-cyan-800 dark:text-cyan-300 uppercase tracking-wider">Cost / Delegate</span>
            <div className="text-base font-bold text-cyan-700 dark:text-cyan-400 mt-1">
              Rs. {Number(tour.costPerParticipant || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-cyan-600/80 mt-0.5">Per-capita mission expense</div>
          </div>
        </div>

        {/* Mission Objectives & B2B / Leisure Results */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-2 text-xs">
          <div className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-indigo-500" /> Strategic Mission Objective & Outcomes
          </div>
          <p className="text-slate-700 dark:text-slate-300 font-medium">
            {tour.objective || 'Not specified'}
          </p>

          {!isLeisure ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-white/5">
              <div>
                <span className="text-slate-500 text-[10px]">Sector:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200">{tour.tradeSector || 'All Sectors'}</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">B2B Meets:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200">{tour.completedB2BMeetings} / {tour.plannedB2BMeetings}</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">MoUs Signed:</span>
                <div className="font-semibold text-emerald-600">{tour.mousSigned || 0} Agreements</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Deal Value:</span>
                <div className="font-semibold text-indigo-600 dark:text-indigo-400">
                  Rs. {Number(tour.estimatedBusinessValue || 0).toLocaleString()}
                </div>
              </div>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-200 dark:border-white/5">
              <span className="text-slate-500 text-[10px]">Excursion Highlights:</span>
              <div className="text-slate-700 dark:text-slate-300">{tour.leisureHighlights}</div>
            </div>
          )}

          {tour.businessOutcomes && (
            <div className="p-2 rounded bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/30 text-indigo-900 dark:text-indigo-200 mt-2">
              <strong>Confirmed Deals / Outcomes:</strong> {tour.businessOutcomes}
            </div>
          )}
        </div>

        {/* Delegate Manifest Table */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Registered Traveling Delegates ({participants.length})
          </h4>
          <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
            {participants.map((p, idx) => (
              <div key={idx} className="p-3 bg-white dark:bg-slate-900/60 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{p.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {p.businessName} • {p.designation || 'Delegate'} • {p.mobile || 'No contact'}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/5">
                    Passport: {p.passportNo || 'On file'}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {p.paymentStatus || 'Paid'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Follow-up Deals */}
        {followUpActions.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Post-Tour Follow-up Action Items ({followUpActions.length})
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
              {followUpActions.map((f, idx) => (
                <div key={idx} className="p-3 bg-white dark:bg-slate-900/60 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{f.actionItem}</div>
                    <div className="text-[11px] text-slate-500">
                      Lead: {f.leadCompanyOrPerson || 'Chamber'} • Counterpart: {f.foreignCounterpart || 'Overseas Partner'} • Deadline: {f.targetDate || 'TBD'}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      f.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {f.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Document Checklist & Governance */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-2 text-xs">
            <h4 className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Archival Verification Check
            </h4>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { k: 'cabinetMinistryApproval', label: 'Ministry Clearance' },
                { k: 'passportCopies', label: 'Passport Copies' },
                { k: 'visaConfirmations', label: 'Visa Approvals' },
                { k: 'flightTickets', label: 'Flight Tickets' },
                { k: 'hotelVouchers', label: 'Hotel Vouchers' },
                { k: 'postTourEvaluation', label: 'Evaluation Forms' },
              ].map(({ k, label }) => (
                <div key={k} className="flex items-center justify-between p-1 bg-white dark:bg-slate-800/40 rounded border border-slate-200 dark:border-white/5">
                  <span className="text-[11px] text-slate-500">{label}</span>
                  <span className={checklist[k] ? 'text-emerald-600 font-semibold text-[11px]' : 'text-slate-400 text-[11px]'}>
                    {checklist[k] ? '✓ Yes' : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
                Chamber Sign-Off
              </h4>
              <Button variant="outline" size="sm" onClick={() => setApprovalModalOpen(true)} className="text-xs h-7">
                <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-500" /> Sign-off
              </Button>
            </div>
            <div className="space-y-1">
              <div><span className="text-slate-500">Prepared:</span> {tour.preparedByName || '—'}</div>
              <div><span className="text-slate-500">Reviewed:</span> {tour.reviewedByName || '—'}</div>
              <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="text-slate-500 font-normal">Approved:</span> {tour.approvedByName || '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Sign-off Modal */}
        {approvalModalOpen && (
          <div className="p-4 rounded-xl border border-indigo-300 dark:border-indigo-700/50 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              Record Tour Approval Sign-Off
            </h4>
            <form onSubmit={handleApprovalSubmit} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 dark:text-slate-400">Approval Tier</label>
                  <select
                    value={approvalStage}
                    onChange={(e) => setApprovalStage(e.target.value)}
                    className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="PreparedBy">Prepared By (Trade Mission Officer)</option>
                    <option value="ReviewedBy">Reviewed By (VP International Affairs)</option>
                    <option value="ApprovedBy">Approved By (CEO / General Manager)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-600 dark:text-slate-400">Signatory Full Name</label>
                  <input
                    type="text"
                    required
                    value={approverName}
                    onChange={(e) => setApproverName(e.target.value)}
                    className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setApprovalModalOpen(false)}>
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  size="sm"
                  isLoading={updateApprovalMutation.isPending}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Confirm Sign-Off
                </LoadingButton>
              </div>
            </form>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-white/10">
          <Button variant="outline" onClick={onClose}>
            Close View
          </Button>
        </div>
      </div>
    </div>
  );
}

