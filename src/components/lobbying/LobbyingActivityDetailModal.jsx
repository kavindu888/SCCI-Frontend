import { useState } from 'react';
import { CheckCircle2, Clock, DollarSign, FileText, X, Building, User, Target, CheckSquare, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useUpdateLobbyingApproval } from '@/hooks/useLobbyingActivities';
import { formatDate } from '@/lib/formatters';

export default function LobbyingActivityDetailModal({ activity, onClose }) {
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [approvalStage, setApprovalStage] = useState('ApprovedBy');
  const [approverName, setApproverName] = useState('CEO / General Manager');
  const [approvalComments, setApprovalComments] = useState('');

  const updateApprovalMutation = useUpdateLobbyingApproval(activity.id, {
    onSuccess: () => setApprovalModalOpen(false),
  });

  const checklist = activity.supportingDocuments || {};
  const assessment = activity.networkingValueAssessment || {};
  const agendaItems = activity.agendaItems || [];
  const followUpActions = activity.followUpActions || [];

  const handleApprovalSubmit = (e) => {
    e.preventDefault();
    updateApprovalMutation.mutate({
      stage: approvalStage,
      name: approverName,
      comments: approvalComments,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6 text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-xs text-amber-600 dark:text-amber-400 font-semibold">
                {activity.recordingCode}
              </span>
              <span className="rounded-full border border-slate-300 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                {activity.activityType}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  activity.approvalStatus === 'Approved'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                }`}
              >
                {activity.approvalStatus}
              </span>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-600 dark:text-sky-400">
                {activity.importanceLevel || 'Medium'} Priority
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {activity.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatDate(activity.date)} {activity.time ? `• ${activity.time}` : ''} • {activity.venuePlatform}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Counterpart Card & Fast Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <Building className="w-4 h-4" /> Stakeholder Organisation & Key Persons
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {activity.stakeholderOrgName}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium text-slate-800 dark:text-slate-200">{activity.stakeholderRepName}</span>
              {activity.stakeholderRepDesignation ? ` (${activity.stakeholderRepDesignation})` : ''}
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
              {activity.stakeholderContact && <span>📞 {activity.stakeholderContact}</span>}
              {activity.stakeholderEmail && <span>✉️ {activity.stakeholderEmail}</span>}
              {activity.district && <span>📍 {activity.district}</span>}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <DollarSign className="w-4 h-4" /> Financial & Cost
            </div>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              Rs. {Number(activity.totalCost || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 space-y-0.5">
              <div>Meeting: Rs. {Number(activity.meetingCost || 0).toLocaleString()}</div>
              <div>Travel: Rs. {Number(activity.travelCost || 0).toLocaleString()}</div>
              <div>Hospitality: Rs. {Number(activity.hospitalityCost || 0).toLocaleString()}</div>
            </div>
          </div>
        </div>

        {/* Objective & Chamber Position */}
        <div className="space-y-3">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-amber-500" /> Objective & Regulatory Context
            </div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {activity.mainObjective || 'Not specified'}
            </p>
            {activity.businessIssue && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                <strong className="text-slate-700 dark:text-slate-300">Identified Business Issue:</strong> {activity.businessIssue}
              </p>
            )}
            {activity.chamberPosition && (
              <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 p-2 rounded border border-amber-200 dark:border-amber-900/30">
                <strong>Chamber Policy Position:</strong> {activity.chamberPosition}
              </p>
            )}
            {activity.outcomesAndCommitments && (
              <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 p-2 rounded border border-emerald-200 dark:border-emerald-900/30">
                <strong>Agreed Outcomes & Commitments:</strong> {activity.outcomesAndCommitments}
              </p>
            )}
          </div>
        </div>

        {/* Agenda Items */}
        {agendaItems.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Meeting Agenda & Discussion Deliberations ({agendaItems.length})
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
              {agendaItems.map((item, idx) => (
                <div key={idx} className="p-3 bg-white dark:bg-slate-900/60 text-xs space-y-1">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    #{idx + 1}. {item.agendaItem}
                  </div>
                  {item.keyDiscussionPoints && (
                    <div className="text-slate-600 dark:text-slate-400">
                      <span className="font-medium">Chamber Arguments:</span> {item.keyDiscussionPoints}
                    </div>
                  )}
                  {item.stakeholderResponse && (
                    <div className="text-emerald-700 dark:text-emerald-400">
                      <span className="font-medium">Stakeholder Response:</span> {item.stakeholderResponse}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Follow-up Action Items */}
        {followUpActions.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Follow-Up Commitments & Action Tracker ({followUpActions.length})
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
              {followUpActions.map((action, idx) => (
                <div key={idx} className="p-3 bg-white dark:bg-slate-900/60 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{action.actionRequired}</div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                      Assigned: {action.responsiblePersonInstitution || 'Not assigned'} • Deadline: {action.deadline || 'TBD'}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      action.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : action.status === 'InProgress'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {action.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Networking Value Indicators */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Strategic Value & Influence Indicators
          </h4>
          <div className="flex flex-wrap gap-2">
            {Object.entries(assessment).map(([key, val]) => (
              <span
                key={key}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border flex items-center gap-1.5 ${
                  val
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-300 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-400 line-through'
                }`}
              >
                <CheckCircle2 className={`w-3 h-3 ${val ? 'text-emerald-500' : 'text-slate-400'}`} />
                {key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
              </span>
            ))}
          </div>
        </div>

        {/* Document Checklist & Governance */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Document & Verification Status
            </h4>
            <div className="space-y-1.5 text-xs">
              {[
                { k: 'meetingAgenda', label: 'Official Meeting Agenda' },
                { k: 'attendanceRegister', label: 'Participant Attendance Register' },
                { k: 'policyBrief', label: 'Chamber Position Paper / Brief' },
                { k: 'meetingMinutes', label: 'Detailed Meeting Minutes' },
                { k: 'photographs', label: 'Photographic Proofs' },
                { k: 'stakeholderResponseLetter', label: 'Ministry Response Letter' },
              ].map(({ k, label }) => (
                <div key={k} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400">{label}</span>
                  <span className={checklist[k] ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
                    {checklist[k] ? '✓ Archived' : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Chamber Governance Approval
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setApprovalModalOpen(true)}
                className="text-xs h-7"
              >
                <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-500" /> Sign-off
              </Button>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Prepared By:</span>
                <span className="font-medium">{activity.preparedByName || '—'} {activity.preparedByDate ? `(${activity.preparedByDate})` : ''}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Reviewed By:</span>
                <span className="font-medium">{activity.reviewedByName || '—'} {activity.reviewedByDate ? `(${activity.reviewedByDate})` : ''}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Approved By:</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {activity.approvedByName || '—'} {activity.approvedByDate ? `(${activity.approvedByDate})` : ''}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Sign-off Modal */}
        {approvalModalOpen && (
          <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-700/50 bg-amber-50/50 dark:bg-amber-950/30 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Record Tier Approval Sign-off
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
                    <option value="PreparedBy">Prepared By (Advocacy Officer)</option>
                    <option value="ReviewedBy">Reviewed By (Research Head / VP)</option>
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
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400">Recommendations / Sign-off Comments</label>
                <input
                  type="text"
                  placeholder="e.g. Approved. Escalate outcomes to the National Chamber Council."
                  value={approvalComments}
                  onChange={(e) => setApprovalComments(e.target.value)}
                  className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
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
                  Confirm Sign-off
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

