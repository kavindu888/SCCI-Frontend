import { useState } from 'react';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  DollarSign,
  FileText,
  MapPin,
  TrendingUp,
  Users,
  X,
  Target,
  Clock,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/formatters';

export default function ProjectAndEventDetailModal({ project, onClose }) {
  const checklist = project.documentsChecklist || {};
  const activities = project.activities || [];

  const completionAvg = activities.length
    ? Math.round(activities.reduce((acc, a) => acc + Number(a.progressPercentage || 0), 0) / activities.length)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6 text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                {project.projectCode}
              </span>
              <span className="rounded-full border border-slate-300 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                {project.type}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  project.status === 'Active'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : project.status === 'Completed'
                    ? 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                }`}
              >
                {project.status}
              </span>
              <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-xs text-purple-600 dark:text-purple-400">
                {project.priority || 'Medium'} Priority
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {project.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatDate(project.startDate)} {project.endDate ? `to ${formatDate(project.endDate)}` : ''} • {project.durationMonths || 1} Months • {project.district || 'Sabaragamuwa'}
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
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Budget</span>
            <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
              Rs. {Number(project.totalProjectBudget || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Grant: Rs. {Number(project.grantValue || 0).toLocaleString()}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Actual Disbursed</span>
            <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
              Rs. {Number(project.actualExpense || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Utilized to date
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10">
            <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">Balance Available</span>
            <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-1">
              Rs. {Number(project.balanceAvailable || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-emerald-600/80 mt-0.5">
              Remaining Budget
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10">
            <span className="text-[11px] font-semibold text-cyan-800 dark:text-cyan-300 uppercase tracking-wider">Net Surplus</span>
            <div className="text-base font-bold text-cyan-700 dark:text-cyan-400 mt-1">
              Rs. {Number(project.surplusDeficit || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-cyan-600/80 mt-0.5">
              Inflows vs Outflows
            </div>
          </div>
        </div>

        {/* Project Scope & Objectives */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-2 text-xs">
          <div className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-emerald-500" /> Executive Description & Strategic Objectives
          </div>
          <p className="text-slate-700 dark:text-slate-300 font-medium">
            {project.description || 'No description provided.'}
          </p>
          {project.objective && (
            <p className="text-slate-600 dark:text-slate-400 pt-1">
              <strong className="text-slate-700 dark:text-slate-300">Objective:</strong> {project.objective}
            </p>
          )}
          {project.expectedOutcomes && (
            <p className="text-slate-600 dark:text-slate-400">
              <strong className="text-slate-700 dark:text-slate-300">Expected Outcomes:</strong> {project.expectedOutcomes}
            </p>
          )}
        </div>

        {/* Donor / Partner & Management Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-1.5 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Donor & Grant Information
            </span>
            <div className="text-slate-800 dark:text-slate-200 font-medium">{project.donorName || 'Chamber Funded'}</div>
            <div className="text-slate-500">Method: {project.fundingMethod} • Agency: {project.agencyType || 'N/A'}</div>
            {project.agreementRef && <div className="text-slate-500">Agreement Ref: {project.agreementRef}</div>}
            {project.donorContactPerson && (
              <div className="text-slate-500">
                Contact: {project.donorContactPerson} {project.donorContactPhone ? `(${project.donorContactPhone})` : ''}
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-1.5 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Execution Team & Geographic Coverage
            </span>
            <div className="text-slate-800 dark:text-slate-200 font-medium">{project.projectManagerName || 'Project Lead'}</div>
            {project.projectManagerContact && <div className="text-slate-500">Phone: {project.projectManagerContact}</div>}
            <div className="text-slate-500">DS Divisions: {project.divisionalSecretariats || 'District Wide'}</div>
            {project.eventVenue && <div className="text-slate-500">Event Venue: {project.eventVenue}</div>}
          </div>
        </div>

        {/* Milestone Workplan */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-emerald-500" />
              Workplan Milestones ({activities.length}) • Average Progress: {completionAvg}%
            </h4>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${completionAvg}%` }}
            />
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
            {activities.map((act, idx) => (
              <div key={idx} className="p-3 bg-white dark:bg-slate-900/60 flex items-center justify-between text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      {act.activityCode}
                    </span>
                    <span className="font-medium text-slate-900 dark:text-white">{act.description}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Lead: {act.responsiblePerson || 'Team'} • Planned: {act.plannedDate || 'TBD'}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold font-mono text-emerald-600 dark:text-emerald-400">
                    {act.progressPercentage || 0}%
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      act.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : act.status === 'InProgress'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {act.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Impact KPIs */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Impact Metrics & Direct Beneficiaries
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 text-center">
              <span className="text-[11px] text-slate-500">Actual Beneficiaries</span>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {project.actualBeneficiaries || 0} / {project.targetBeneficiaries || 0}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 text-center">
              <span className="text-[11px] text-slate-500">MSMEs Supported</span>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {project.businessesSupported || 0}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 text-center">
              <span className="text-[11px] text-slate-500">Jobs Created / Secured</span>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {project.jobsCreated || 0}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 text-center">
              <span className="text-[11px] text-slate-500">New Partnerships</span>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {project.newPartnershipsFormed || 0}
              </div>
            </div>
          </div>
        </div>

        {/* Documents */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Grant Agreement & Verification Documents
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            {[
              { k: 'donorAgreement', label: 'Signed Donor Agreement' },
              { k: 'projectProposal', label: 'Proposal & Concept' },
              { k: 'approvedBudget', label: 'Line-Item Budget' },
              { k: 'financialAudit', label: 'Financial Audit Report' },
              { k: 'progressReports', label: 'Progress Reports' },
              { k: 'completionReport', label: 'Final Completion Report' },
            ].map(({ k, label }) => (
              <div key={k} className="flex items-center justify-between p-1.5 rounded bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5">
                <span className="text-slate-600 dark:text-slate-400 text-[11px] truncate">{label}</span>
                <span className={checklist[k] ? 'text-emerald-600 font-semibold text-[11px]' : 'text-slate-400 text-[11px]'}>
                  {checklist[k] ? '✓ Yes' : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-white/10">
          <Button variant="outline" onClick={onClose}>
            Close View
          </Button>
        </div>
      </div>
    </div>
  );
}

