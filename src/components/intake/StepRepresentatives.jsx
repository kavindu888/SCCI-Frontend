import { useState } from 'react';
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Pencil, Plus, Trash2, UserCheck, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { EmptyState } from '@/components/common/Common';
import { Section } from '@/components/applications/DecisionSections';
import RepresentativeForm from '@/components/participants/RepresentativeForm';
import SpecialWingsManager from '@/components/participants/SpecialWingsManager';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useAddRepresentative, useDeleteRepresentative } from '@/hooks/useParticipants';
import { humanize } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { askConfirm } from '@/components/common/AppDialog';

// Step 3 (skippable): representatives and wing enrolments, as many as needed, all inline. Each form remounts after a
// save so "Add another representative" is just filling the (now blank) form again, with no navigation or reload.
// Representatives can be edited or deleted anytime directly from their card.
export default function StepRepresentatives({ participant, onNext, onBack }) {
  const { can } = useCurrentUser();
  const [repKey, setRepKey] = useState(0);
  const [, setWingKey] = useState(0);
  const [editingRepId, setEditingRepId] = useState(null);
  const [prefilledRepData, setPrefilledRepData] = useState(null);

  const addRepMutation = useAddRepresentative(participant.id, {
    onSuccess: () => {
      toast.success('Representative added successfully!');
      setPrefilledRepData(null);
      setRepKey((k) => k + 1);
    },
  });
  const deleteRepMutation = useDeleteRepresentative(participant.id);

  const reps = participant?.representatives ?? [];
  const wings = participant?.wingEnrollments ?? [];
  const anything = reps.length + wings.length > 0;

  const parent = participant?.parentParticipant;
  const parentRole = parent?.parentRole || 'Father';
  const parentRep = parent?.primaryRepresentative || parent?.representatives?.[0];
  const is2ndGen = Boolean(participant?.parentParticipantId && parentRep);

  return (
    <Section
      title="Step 3: Representatives & Wings"
      description="Optional. Add anyone who represents the applicant, and enrol in specialized chamber wings."
    >
      <div className="space-y-8">
        {/* Section: Representatives */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
            <Users className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Representatives</h3>
          </div>

          {/* ──────────────────────────────────────────────────────────────────────── */}
          {/* 2nd-Gen Family Enterprise Representative Linkage Banner                  */}
          {/* ──────────────────────────────────────────────────────────────────────── */}
          {is2ndGen && (
            <div className="rounded-xl border border-cyan-500/40 bg-gradient-to-r from-cyan-500/10 via-blue-500/5 to-transparent dark:from-cyan-950/20 dark:via-blue-950/10 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-cyan-600/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold text-xs">
                    1st Gen
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      {parentRole}'s Enterprise Representative: <span className="text-cyan-600 dark:text-cyan-400">{parentRep.name}</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      If continuing {parentRole}'s business, you can keep the same representative or customize / edit their details anytime.
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
                  Family Linkage
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{parentRep.name}</span>
                    <span className="text-slate-500 text-[11px]">({parentRep.designation || 'Representative'})</span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-sky-300">
                      {humanize(parentRep.role || 'Director')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    {parentRep.nic && <span>NIC: <span className="font-mono text-slate-700 dark:text-slate-300">{parentRep.nic}</span></span>}
                    {parentRep.contactNo && <span>Tel: {parentRep.contactNo}</span>}
                    {parentRep.email && <span>Email: {parentRep.email}</span>}
                    {parentRep.ownershipPercentage != null && <span>Ownership: {parentRep.ownershipPercentage}%</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <LoadingButton
                    type="button"
                    size="sm"
                    loading={addRepMutation.isPending}
                    onClick={() => {
                      addRepMutation.mutate({
                        name: parentRep.name,
                        designation: parentRep.designation || 'Representative',
                        role: parentRep.role || 'Director',
                        contactNo: parentRep.contactNo || '',
                        nic: parentRep.nic || '',
                        email: parentRep.email || '',
                        address: parentRep.address || '',
                        ownershipPercentage: parentRep.ownershipPercentage || null,
                      });
                    }}
                    className="gap-1.5 text-xs bg-cyan-600 hover:bg-cyan-700 text-white font-semibold h-8 shadow-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Keep Same Representative ({parentRep.name})
                  </LoadingButton>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPrefilledRepData({
                        name: parentRep.name,
                        designation: parentRep.designation || '',
                        role: parentRep.role || 'Director',
                        contactNo: parentRep.contactNo || '',
                        nic: parentRep.nic || '',
                        email: parentRep.email || '',
                        address: parentRep.address || '',
                        ownershipPercentage: parentRep.ownershipPercentage || '',
                      });
                      setRepKey((k) => k + 1);
                    }}
                    className="gap-1.5 text-xs h-8 border-slate-300 dark:border-slate-700 hover:border-cyan-500"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Details Before Adding
                  </Button>
                </div>
              </div>
            </div>
          )}

          {reps.length > 0 ? (
            <ul className="space-y-2 text-sm" data-testid="intake-representatives">
              {reps.map((r) => (
                <li
                  key={r.id}
                  className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 overflow-hidden transition-all"
                >
                  {editingRepId === r.id ? (
                    <div className="p-4 bg-white dark:bg-[#101422] border-2 border-blue-500/40 dark:border-sky-500/40 rounded-xl space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                        <div className="flex items-center gap-2">
                          <Pencil className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            Edit Representative: <span className="text-blue-600 dark:text-sky-400">{r.name}</span>
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingRepId(null)}
                          className="h-7 px-2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <RepresentativeForm
                        participant={participant}
                        representative={r}
                        onSuccess={() => setEditingRepId(null)}
                        onCancel={() => setEditingRepId(null)}
                      />
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 rounded-lg bg-blue-500/10 dark:bg-cyan-400/10 border border-blue-500/20 dark:border-cyan-400/25 flex items-center justify-center text-blue-600 dark:text-cyan-400 shrink-0">
                          <UserCheck className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white truncate">{r.name}</span>
                            {r.isParticipant && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                <UserCheck className="h-3 w-3" />
                                Participant (Self)
                              </span>
                            )}
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-sky-300 border border-blue-200/60 dark:border-blue-900/40">
                              {humanize(r.role)}
                            </span>
                            {r.designation && (
                              <span className="text-xs text-slate-500 dark:text-slate-400">({r.designation})</span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {r.nic && (
                              <span>NIC: <span className="text-slate-900 dark:text-slate-200 font-mono">{r.nic}</span></span>
                            )}
                            {r.contactNo && (
                              <span>Tel: <span className="text-slate-900 dark:text-slate-200">{r.contactNo}</span></span>
                            )}
                            {r.ownershipPercentage != null && (
                              <span className="rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-1.5 py-0.2 font-medium">
                                {r.ownershipPercentage}% Ownership
                              </span>
                            )}
                            {r.membershipNo && (
                              <span className="text-blue-600 dark:text-cyan-400 font-mono">Proposer: {r.membershipNo}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingRepId(r.id)}
                          className="h-8 px-2.5 text-xs text-blue-600 dark:text-sky-400 border-blue-200 dark:border-blue-900/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 gap-1.5"
                          title="Edit this representative anytime"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={deleteRepMutation.isPending}
                          onClick={async () => {
                            if (await askConfirm(`Are you sure you want to remove representative "${r.name}"?`)) {
                              deleteRepMutation.mutate(r.id);
                            }
                          }}
                          className="h-8 w-8 p-0 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                          title="Remove representative"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Users}
              title="No Representatives Added"
              description="Add authorized representatives who can represent the applicant in chamber meetings."
            />
          )}

          {can(PERMISSIONS.Representative.Add) && !editingRepId ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Plus className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                  <h4 className="font-medium text-slate-900 dark:text-white text-sm">
                    {reps.length > 0 ? 'Add another representative' : 'Add a representative'}
                  </h4>
                  {prefilledRepData && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
                      Pre-filled from {parentRole}'s Representative
                    </span>
                  )}
                </div>
                {prefilledRepData && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPrefilledRepData(null);
                      setRepKey((k) => k + 1);
                    }}
                    className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 h-7"
                  >
                    Clear Pre-fill
                  </Button>
                )}
              </div>
              <RepresentativeForm
                key={repKey}
                participant={participant}
                initialValues={prefilledRepData}
                onSuccess={() => {
                  setPrefilledRepData(null);
                  setRepKey((k) => k + 1);
                }}
                onCancel={() => setPrefilledRepData(null)}
              />
            </div>
          ) : null}
        </div>

        {/* Section: Wings */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
            <Award className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Special Wings</h3>
          </div>
          <SpecialWingsManager participant={participant} onEnrolled={() => setWingKey((k) => k + 1)} />
        </div>

        {/* Wizard Step Progression Navigation */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60">
          {onBack ? (
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="gap-2 text-slate-700 dark:text-slate-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          ) : <div />}
          <Button
            variant={anything ? 'default' : 'outline'}
            onClick={onNext}
            className="gap-2"
          >
            {anything ? 'Continue' : 'Skip this step'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Section>
  );
}
