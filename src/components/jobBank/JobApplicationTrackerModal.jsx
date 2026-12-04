import { useState, useEffect } from 'react';
import { X, UserCheck, Briefcase, CheckCircle2, MessageSquare, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCreateJobApplication, useUpdateJobApplication, useJobPostings, useJobSeekers } from '@/hooks/useJobBank';

const STATUS_OPTIONS = ['Submitted', 'Shortlisted', 'Interviewed', 'Placed', 'Rejected'];

export default function JobApplicationTrackerModal({ application, initialJobId, initialSeekerId, onClose }) {
  const isEditing = Boolean(application?.id);

  const { data: jobPostings = [] } = useJobPostings({ status: 'Active' });
  const { data: jobSeekers = [] } = useJobSeekers();

  const [formData, setFormData] = useState({
    jobPostingId: initialJobId || '',
    jobSeekerId: initialSeekerId || '',
    applicationDate: new Date().toISOString().split('T')[0],
    status: 'Submitted',
    employerFeedback: '',
  });

  useEffect(() => {
    if (application) {
      setFormData({
        jobPostingId: application.jobPostingId || '',
        jobSeekerId: application.jobSeekerId || '',
        applicationDate: application.applicationDate || new Date().toISOString().split('T')[0],
        status: application.status || 'Submitted',
        employerFeedback: application.employerFeedback || '',
      });
    } else {
      if (initialJobId) setFormData((prev) => ({ ...prev, jobPostingId: initialJobId }));
      if (initialSeekerId) setFormData((prev) => ({ ...prev, jobSeekerId: initialSeekerId }));
    }
  }, [application, initialJobId, initialSeekerId]);

  const createMutation = useCreateJobApplication({
    onSuccess: () => onClose(),
  });

  const updateMutation = useUpdateJobApplication(application?.id, {
    onSuccess: () => onClose(),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isEditing) {
      updateMutation.mutate({
        status: formData.status,
        employerFeedback: formData.employerFeedback,
      });
    } else {
      createMutation.mutate(formData);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-6 shadow-2xl space-y-6 text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {isEditing ? 'Update Placement Status' : 'Match & Place Candidate'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                SCCI Job Bank Application & Placement Pipeline
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Read-only / Selection of Job and Seeker */}
          {isEditing ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Target Vacancy</span>
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  {application.jobPosting?.jobCode} - {application.jobPosting?.jobTitle}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Employer</span>
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  {application.jobPosting?.employerName} ({application.jobPosting?.location})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Candidate</span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {application.jobSeeker?.fullName} ({application.jobSeeker?.nic})
                </span>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Select Open Vacancy <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.jobPostingId}
                  onChange={(e) => setFormData({ ...formData, jobPostingId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">-- Choose Vacancy --</option>
                  {jobPostings.map((j) => (
                    <option key={j.id} value={j.id}>
                      [{j.jobCode}] {j.jobTitle} - {j.employerName} ({j.location})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Select Registered Job Seeker <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.jobSeekerId}
                  onChange={(e) => setFormData({ ...formData, jobSeekerId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">-- Choose Candidate --</option>
                  {jobSeekers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.nic}) - {s.preferredSector} [{s.district}]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Application Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.applicationDate}
                  onChange={(e) => setFormData({ ...formData, applicationDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Application & Placement Status <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Employer Feedback / Interview Remarks
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Candidate invited for technical interview; demonstrated excellent gem faceting accuracy..."
              value={formData.employerFeedback}
              onChange={(e) => setFormData({ ...formData, employerFeedback: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <LoadingButton type="submit" loading={isPending} className="bg-blue-600 hover:bg-blue-700 text-white shadow-xs">
              {isEditing ? 'Update Placement' : 'Submit Application'}
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}

