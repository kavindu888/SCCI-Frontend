import { useState } from 'react';
import { CheckCircle2, Clock, DollarSign, FileText, Plus, Trash2, User, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useAddServiceParticipant, useRemoveServiceParticipant } from '@/hooks/useChamberServices';
import { useParticipantSearch } from '@/hooks/useParticipants';
import { formatDate } from '@/lib/formatters';

export default function ChamberServiceDetailModal({ service, onClose }) {
  const [attaching, setAttaching] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedParticipantId, setSelectedParticipantId] = useState('');
  const [attendanceStatus, setAttendanceStatus] = useState('Attended');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [remarks, setRemarks] = useState('');

  const { data: searchResultData } = useParticipantSearch(searchTerm.trim());
  const searchParticipant = Array.isArray(searchResultData) ? searchResultData[0] : searchResultData;
  const addParticipantMutation = useAddServiceParticipant(service.id, {
    onSuccess: () => {
      setAttaching(false);
      setSearchTerm('');
      setSelectedParticipantId('');
      setRemarks('');
    },
  });
  const removeParticipantMutation = useRemoveServiceParticipant(service.id);

  const participants = service.participants || [];

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!selectedParticipantId) return;
    addParticipantMutation.mutate({
      participantId: selectedParticipantId,
      attendanceStatus,
      feedbackRating: Number(feedbackRating),
      remarks,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6 text-slate-800 dark:text-slate-100">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-blue-200 dark:border-blue-900/40 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 font-mono text-xs text-blue-600 dark:text-blue-400 font-semibold">
                {service.recordingCode}
              </span>
              <span className="rounded-full border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs text-slate-700 dark:text-slate-300">
                {service.category}
              </span>
              <Badge variant={service.approvalStatus === 'Approved' ? 'success' : 'warning'}>
                {service.approvalStatus}
              </Badge>
            </div>
            <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{service.programmeName}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {formatDate(service.date)} · {service.venue || 'No venue recorded'} ({service.district} District)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Objective */}
        {service.objective && (
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white block mb-1">Objective:</span>
            {service.objective}
          </div>
        )}

        {/* Financial Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Total Income</span>
            <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
              Rs. {Number(service.totalIncome || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Total Expense</span>
            <span className="text-base font-bold text-amber-600 dark:text-amber-400">
              Rs. {Number(service.totalExpense || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Net Surplus / Deficit</span>
            <span
              className={`text-base font-bold ${
                Number(service.surplusDeficit || 0) >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              Rs. {Number(service.surplusDeficit || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Demographics & Quantifiable Outputs */}
        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-2">
            <span className="font-semibold text-blue-600 dark:text-blue-400 block uppercase tracking-wider text-[11px]">
              Demographics Summary
            </span>
            <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-300">
              <div>Total Participants: <span className="text-slate-900 dark:text-white font-medium">{service.totalParticipants}</span></div>
              <div>Youth (18-35): <span className="text-slate-900 dark:text-white font-medium">{service.youthParticipants}</span></div>
              <div>Male: <span className="text-slate-900 dark:text-white font-medium">{service.maleParticipants}</span></div>
              <div>Female: <span className="text-slate-900 dark:text-white font-medium">{service.femaleParticipants}</span></div>
              <div>Members: <span className="text-slate-900 dark:text-white font-medium">{service.memberParticipants}</span></div>
              <div>Non-Members: <span className="text-slate-900 dark:text-white font-medium">{service.nonMemberParticipants}</span></div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-2">
            <span className="font-semibold text-blue-600 dark:text-blue-400 block uppercase tracking-wider text-[11px]">
              Quantifiable Outputs
            </span>
            <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-300">
              <div>Sessions: <span className="text-slate-900 dark:text-white font-medium">{service.sessionsConducted}</span></div>
              <div>Certificates: <span className="text-slate-900 dark:text-white font-medium">{service.certificatesIssued}</span></div>
              <div>Consultations: <span className="text-slate-900 dark:text-white font-medium">{service.consultationsDone}</span></div>
              <div>B2B Meetings: <span className="text-slate-900 dark:text-white font-medium">{service.b2bMeetingsHeld}</span></div>
              <div>Business Plans: <span className="text-slate-900 dark:text-white font-medium">{service.businessPlansAssisted}</span></div>
              <div>Referrals: <span className="text-slate-900 dark:text-white font-medium">{service.referralsMade}</span></div>
            </div>
          </div>
        </div>

        {/* Attached Participants Section */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h4 className="font-semibold text-slate-900 dark:text-white text-sm">
                Attached Participants ({participants.length})
              </h4>
            </div>
            <Button
              size="sm"
              onClick={() => setAttaching(!attaching)}
              className="gap-1 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> {attaching ? 'Cancel' : 'Attach Participant'}
            </Button>
          </div>

          {/* Attach Form */}
          {attaching && (
            <form onSubmit={handleAddSubmit} className="rounded-xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-950/20 p-3.5 space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Search Participant (Exact NIC or BR No.)</label>
                <input
                  type="text"
                  placeholder="Enter exact NIC or BR registration number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {searchParticipant ? (
                <div
                  onClick={() => setSelectedParticipantId(searchParticipant.id)}
                  className={`cursor-pointer rounded-xl p-2.5 text-xs transition-colors border ${
                    selectedParticipantId === searchParticipant.id
                      ? 'border-blue-500/50 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="font-semibold text-slate-900 dark:text-white">{searchParticipant.displayName}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {searchParticipant.type} · Identifier: {searchParticipant.identifier} · {searchParticipant.isMember ? 'Chamber Member' : 'Non-Member'}
                  </div>
                </div>
              ) : searchTerm.trim().length > 2 ? (
                <p className="text-[11px] text-slate-500 italic">No participant found with exact identifier '{searchTerm}'</p>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-700 dark:text-slate-300">Attendance Status</label>
                  <select
                    value={attendanceStatus}
                    onChange={(e) => setAttendanceStatus(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value="Attended">Attended</option>
                    <option value="Registered">Registered Only</option>
                    <option value="Absent">Absent</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-700 dark:text-slate-300">Feedback Rating (1 - 5)</label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={feedbackRating}
                    onChange={(e) => setFeedbackRating(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-700 dark:text-slate-300">Remarks / Follow-up Need</label>
                <input
                  type="text"
                  placeholder="e.g. Requested loan facilitation support"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button size="sm" variant="ghost" onClick={() => setAttaching(false)}>
                  Cancel
                </Button>
                <LoadingButton size="sm" type="submit" loading={addParticipantMutation.isPending} disabled={!selectedParticipantId}>
                  Confirm Attachment
                </LoadingButton>
              </div>
            </form>
          )}

          {/* Participants Table */}
          {participants.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="pb-2 font-medium">Participant Name</th>
                    <th className="pb-2 font-medium">Type</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium">Rating</th>
                    <th className="pb-2 font-medium">Remarks</th>
                    <th className="pb-2 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {participants.map((sp) => (
                    <tr key={sp.id} className="text-slate-700 dark:text-slate-300">
                      <td className="py-2.5 font-semibold text-slate-900 dark:text-white">{sp.participant?.displayName || 'Unknown'}</td>
                      <td className="py-2.5">{sp.participant?.type}</td>
                      <td className="py-2.5">
                        <span className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                          {sp.attendanceStatus}
                        </span>
                      </td>
                      <td className="py-2.5 text-amber-500 font-bold">★ {sp.feedbackRating}/5</td>
                      <td className="py-2.5 text-slate-500 dark:text-slate-400">{sp.remarks || '-'}</td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => removeParticipantMutation.mutate(sp.participantId)}
                          disabled={removeParticipantMutation.isPending}
                          className="rounded p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">No participants attached yet.</p>
          )}
        </div>

        {/* 3-Tier Sign-off & Audit Details */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 text-xs space-y-3">
          <span className="font-semibold text-blue-600 dark:text-blue-400 block uppercase tracking-wider text-[11px]">
            Governance & Sign-off Audit Trail
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Tier 1: Prepared By</span>
              <span className="text-slate-900 dark:text-white font-medium block">{service.preparedByName || 'Pending'}</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">{formatDate(service.preparedByDate)}</span>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Tier 2: Reviewed By</span>
              <span className="text-slate-900 dark:text-white font-medium block">{service.reviewedByName || 'Pending'}</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">{formatDate(service.reviewedByDate)}</span>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Tier 3: Approved By (CEO/GM)</span>
              <span className="text-slate-900 dark:text-white font-medium block">{service.approvedByName || 'Pending'}</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">{formatDate(service.approvedByDate)}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={onClose}>
            Close Window
          </Button>
        </div>
      </div>
    </div>
  );
}
