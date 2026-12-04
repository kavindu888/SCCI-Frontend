import { Award, BookOpen, Calendar, CheckCircle2, DollarSign, GraduationCap, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/formatters';

export default function TrainingProgrammeDetailModal({ programme, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-blue-400/30 bg-blue-500/10 px-2 py-0.5 font-mono text-xs text-blue-600 dark:text-blue-400 font-semibold">
                {programme.programmeCode}
              </span>
              <span className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs text-slate-700 dark:text-slate-300">
                {programme.category}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  programme.status === 'Completed'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                }`}
              >
                {programme.status}
              </span>
            </div>
            <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{programme.name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {formatDate(programme.startDate)} {programme.completionDate ? `to ${formatDate(programme.completionDate)}` : ''} · {programme.duration}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* High Level KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">Registered Trainees</span>
            <span className="text-lg font-bold text-slate-900 dark:text-white">{programme.registeredParticipants}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Min Quota: {programme.minParticipantsRequired}</span>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">Graduation / Pass Rate</span>
            <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{programme.completionRate}%</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{programme.completedParticipants} certified</span>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">Net Academy Surplus</span>
            <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
              Rs. {Number(programme.surplusDeficit || 0).toLocaleString('en-LK')}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">After faculty & costs</span>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">Surplus / Trainee</span>
            <span className="text-lg font-bold text-purple-600 dark:text-purple-400">
              Rs. {Number(programme.surplusPerParticipant || 0).toLocaleString('en-LK')}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Per enrolled seat</span>
          </div>
        </div>

        {/* Course Details & Hours */}
        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-2">
            <span className="font-semibold text-blue-600 dark:text-blue-400 block uppercase tracking-wider text-[10px]">
              Training Hours Architecture
            </span>
            <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Total Accredited Hours:</span>
                <span className="font-bold text-slate-900 dark:text-white">{programme.totalTrainingHours} Hrs</span>
              </div>
              <div className="flex justify-between">
                <span>Lecture & Theory:</span>
                <span className="text-slate-800 dark:text-slate-200">{programme.lectureHours} Hrs</span>
              </div>
              <div className="flex justify-between">
                <span>Practical & Hands-on:</span>
                <span className="text-slate-800 dark:text-slate-200">{programme.practicalHours} Hrs</span>
              </div>
              <div className="flex justify-between">
                <span>Online & LMS Self-Study:</span>
                <span className="text-slate-800 dark:text-slate-200">{programme.onlineHours} Hrs</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800">
                <span>Venue:</span>
                <span className="text-slate-900 dark:text-white font-medium">{programme.venue || 'SCCI Training Complex'}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-2">
            <span className="font-semibold text-blue-600 dark:text-blue-400 block uppercase tracking-wider text-[10px]">
              Faculty & Honorarium Calculation
            </span>
            <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Lead Resource Person:</span>
                <span className="font-bold text-slate-900 dark:text-white">{programme.resourcePersonName || 'Not recorded'}</span>
              </div>
              <div className="flex justify-between">
                <span>Designation:</span>
                <span className="text-slate-800 dark:text-slate-200">{programme.resourcePersonDesignation || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>Agreed Rate / Hour:</span>
                <span className="font-mono text-slate-900 dark:text-white">Rs. {Number(programme.ratePerHour || 0).toLocaleString('en-LK')}</span>
              </div>
              <div className="flex justify-between">
                <span>Teaching Hours Delivered:</span>
                <span className="font-mono text-slate-900 dark:text-white">{programme.totalTeachingHours} Hrs</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800 font-bold text-blue-600 dark:text-blue-300">
                <span>Total Resource Fee:</span>
                <span className="font-mono">Rs. {Number(programme.totalResourceFee || 0).toLocaleString('en-LK')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Financial Accounts Breakdown */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 text-xs space-y-3">
          <span className="font-semibold text-blue-600 dark:text-blue-400 block uppercase tracking-wider text-[10px]">
            Financial Statement & P&L Analysis
          </span>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 block">Revenue Sources</span>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Course Tuition Fees:</span>
                <span className="font-medium text-slate-900 dark:text-white">Rs. {Number(programme.totalCourseFeeIncome || 0).toLocaleString('en-LK')}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Registration / Application:</span>
                <span className="font-medium text-slate-900 dark:text-white">Rs. {Number(programme.registrationFeeIncome || 0).toLocaleString('en-LK')}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Sponsorship / Grants:</span>
                <span className="font-medium text-slate-900 dark:text-white">Rs. {Number(programme.sponsorshipIncome || 0).toLocaleString('en-LK')}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800 font-bold text-emerald-600 dark:text-emerald-400">
                <span>Gross Revenue:</span>
                <span>Rs. {Number(programme.totalIncome || 0).toLocaleString('en-LK')}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="font-semibold text-amber-600 dark:text-amber-400 block">Direct Expenses</span>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Faculty Honorarium:</span>
                <span className="font-medium text-slate-900 dark:text-white">Rs. {Number(programme.totalResourceFee || 0).toLocaleString('en-LK')}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Venue Hire & Lab Utilities:</span>
                <span className="font-medium text-slate-900 dark:text-white">Rs. {Number(programme.expenseVenueHire || 0).toLocaleString('en-LK')}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Materials, Refreshments & Admin:</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  Rs.{' '}
                  {(
                    Number(programme.expenseMaterials || 0) +
                    Number(programme.expenseRefreshments || 0) +
                    Number(programme.expenseCertificates || 0) +
                    Number(programme.expenseAdminCost || 0)
                  ).toLocaleString('en-LK')}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800 font-bold text-amber-600 dark:text-amber-400">
                <span>Total Course Costs:</span>
                <span>Rs. {Number(programme.totalExpense || 0).toLocaleString('en-LK')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Outline & Evaluation */}
        {(programme.outline || programme.evaluationSummary) && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 text-xs space-y-3">
            {programme.outline && (
              <div>
                <span className="font-semibold text-slate-900 dark:text-white block mb-1">Curriculum Outline:</span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{programme.outline}</p>
              </div>
            )}
            {programme.evaluationSummary && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 block mb-1">
                  Evaluation & Participant Feedback Summary:
                </span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{programme.evaluationSummary}</p>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={onClose} className="border-slate-200 dark:border-slate-800">
            Close Window
          </Button>
        </div>
      </div>
    </div>
  );
}

