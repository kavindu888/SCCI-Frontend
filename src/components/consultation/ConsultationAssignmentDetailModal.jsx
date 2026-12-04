import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  DollarSign,
  FileText,
  MapPin,
  Stethoscope,
  Target,
  Users,
  X,
  ShieldCheck,
  Star,
  Activity,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useUpdateConsultationApproval } from '@/hooks/useConsultationAssignments';
import { formatDate } from '@/lib/formatters';

const DIAGNOSTIC_AREAS = [
  { key: 'businessModel', label: 'Business Model' },
  { key: 'strategicPlanning', label: 'Strategic Planning' },
  { key: 'financialManagement', label: 'Financial Management' },
  { key: 'costingAndPricing', label: 'Costing & Pricing' },
  { key: 'productionAndOperations', label: 'Operations & Lean' },
  { key: 'qualityManagement', label: 'Quality & Standards' },
  { key: 'supplyChainAndProcurement', label: 'Supply Chain' },
  { key: 'marketingAndSales', label: 'Marketing & Sales' },
  { key: 'brandingAndDigitalPresence', label: 'Branding & E-Commerce' },
  { key: 'exportReadiness', label: 'Export Readiness' },
  { key: 'humanResources', label: 'Human Resources' },
  { key: 'legalAndRegulatoryCompliance', label: 'Legal & Statutory' },
  { key: 'informationTechnology', label: 'Information Tech' },
  { key: 'environmentalAndGreenPractices', label: 'Green Practices' },
  { key: 'riskManagement', label: 'Risk & Continuity' },
  { key: 'growthOpportunities', label: 'Scaling Opportunities' },
];

export default function ConsultationAssignmentDetailModal({ assignment, onClose }) {
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [approvalStage, setApprovalStage] = useState('ApprovedBy');
  const [approverName, setApproverName] = useState('CEO / General Manager SCCI');

  const updateApprovalMutation = useUpdateConsultationApproval(assignment.id, {
    onSuccess: () => setApprovalModalOpen(false),
  });

  const checklist = assignment.documentChecklist || {};
  const matrix = assignment.diagnosticMatrix || {};
  const activities = assignment.activities || [];
  const followUps = assignment.followUps || [];

  const handleApprovalSubmit = (e) => {
    e.preventDefault();
    updateApprovalMutation.mutate({
      stage: approvalStage,
      name: approverName,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6 text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                {assignment.recordingCode}
              </span>
              <span className="rounded-full border border-slate-300 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                {assignment.assignmentType}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  assignment.status === 'Completed'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                }`}
              >
                {assignment.status}
              </span>
              <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-xs text-purple-600 dark:text-purple-400">
                {assignment.clientType}
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {assignment.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {assignment.clientBusinessName} • {assignment.district || 'Ratnapura'} ({assignment.divisionalSecretariat}) • {assignment.sector}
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
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Invoiced Revenue</span>
            <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
              Rs. {Number(assignment.totalIncome || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Total Client Fee</div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Consultant Fee</span>
            <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
              Rs. {Number(assignment.totalProfessionalFee || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Direct Professional Cost</div>
          </div>

          <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10">
            <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">Chamber Margin</span>
            <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-1">
              Rs. {Number(assignment.chamberServiceChargeMargin || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] text-emerald-600/80 mt-0.5">Retained Contribution</div>
          </div>

          <div className="p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10">
            <span className="text-[11px] font-semibold text-cyan-800 dark:text-cyan-300 uppercase tracking-wider">Net Margin %</span>
            <div className="text-base font-bold text-cyan-700 dark:text-cyan-400 mt-1">
              {Number(assignment.profitMarginPercent || 0).toFixed(1)}%
            </div>
            <div className="text-[10px] text-cyan-600/80 mt-0.5">Operational Efficiency</div>
          </div>
        </div>

        {/* 16-Area Diagnostic Assessment Grid */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-500" />
            16-Area Functional Health Matrix
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {DIAGNOSTIC_AREAS.map(({ key, label }) => {
              const item = matrix[key] || { score: 3, observations: '' };
              const score = item.score || 3;
              return (
                <div
                  key={key}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 text-[11px] truncate">{label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        score >= 4
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : score === 3
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                      }`}
                    >
                      {score}/5
                    </span>
                  </div>
                  {item.observations && (
                    <p className="text-[10px] text-slate-500 line-clamp-2">{item.observations}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Client Brief & Recommendations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-1.5 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Initial Diagnostic Brief
            </span>
            <p className="text-slate-600 dark:text-slate-300">{assignment.clientBrief || 'No brief provided.'}</p>
            {assignment.clientContactPerson && (
              <div className="text-[11px] text-slate-500 pt-1">
                Contact: {assignment.clientContactPerson} ({assignment.clientDesignation}) • Phone: {assignment.clientPhone}
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 space-y-1.5 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Lead Consultant & Terms
            </span>
            <div className="font-medium text-slate-800 dark:text-slate-200">{assignment.leadConsultantName || 'SCCI Panel Consultant'}</div>
            <div className="text-slate-500">{assignment.consultantDesignation} • {assignment.consultantAffiliation}</div>
            <div className="text-[11px] text-slate-500 pt-1">
              Rate: Rs. {Number(assignment.consultantRate || 0).toLocaleString()} / {assignment.billingType || 'Day'} ({assignment.totalHoursDays} Days)
            </div>
          </div>
        </div>

        {/* Action Plan & Corrective Roadmap */}
        {assignment.actionPlanRecommendations && (
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs space-y-1">
            <h4 className="font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider text-[11px]">
              Agreed Corrective Action Roadmap
            </h4>
            <p className="text-slate-700 dark:text-slate-200 whitespace-pre-line">
              {assignment.actionPlanRecommendations}
            </p>
          </div>
        )}

        {/* Diagnostic Activity Log */}
        {activities.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              On-Site Diagnostic Sessions & Field Logs ({activities.length})
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
              {activities.map((a, idx) => (
                <div key={idx} className="p-3 bg-white dark:bg-slate-900/60 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{a.activityDescription}</div>
                    <div className="text-[11px] text-slate-500">
                      {formatDate(a.activityDate)} • Lead: {a.consultantName || 'Consultant'} • {a.hoursSpent} Hours
                    </div>
                    {a.findings && <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{a.findings}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Follow-up Matrix */}
        {followUps.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Quarterly Corrective Follow-Up Actions ({followUps.length})
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
              {followUps.map((f, idx) => (
                <div key={idx} className="p-3 bg-white dark:bg-slate-900/60 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{f.recommendation}</div>
                    <div className="text-[11px] text-slate-500">
                      Assigned: {f.responsiblePerson || 'Enterprise Team'} • Target: {f.targetDate || 'TBD'}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      f.implementationStatus === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {f.implementationStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Client Testimonial & Signoff */}
        {assignment.clientTestimonial && (
          <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 text-xs space-y-1">
            <span className="font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Client Impact Statement ({assignment.clientSatisfactionRating || 5} Stars)
            </span>
            <p className="text-slate-600 dark:text-slate-300 italic">"{assignment.clientTestimonial}"</p>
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

