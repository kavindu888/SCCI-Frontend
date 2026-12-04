import { useState } from 'react';
// Sections shared by the application page (ApplicationWizard) and the intake wizard: card wrapper and proposer.
// The review and approval workflow lives in ApplicationWorkflow.jsx.
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useParticipant, useParticipantList } from '@/hooks/useParticipants';
import { useNominateProposer } from '@/hooks/useMembershipApplications';
import { cn } from '@/lib/utils';
import { smartFormatCase, smartSentenceCase } from '@/lib/smartCase';


export function Section({ title, description, children, className }) {
  return (
    <Card className={cn('border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden', className)}>
      <CardHeader className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <CardTitle className="text-lg font-bold text-slate-900 dark:text-white tracking-wide">{title}</CardTitle>
        {description && <CardDescription className="text-slate-600 dark:text-slate-400 text-xs mt-1">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="pt-6">{children}</CardContent>
    </Card>
  );
}

export function ProposerPicker({ application, editable }) {
  const { data: participant } = useParticipant(application.participantId);
  const { data: participantsData } = useParticipantList({ page: 1, pageSize: 100 }, { enabled: Boolean(editable) });
  const mutation = useNominateProposer(application.id);
  const [mode, setMode] = useState('search'); // 'search' | 'manual' | 'nonMember'
  const [searchTerm, setSearchTerm] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualMemNo, setManualMemNo] = useState('');
  const [isChanging, setIsChanging] = useState(false);

  // Non-member proposer state
  const [nonMemberName, setNonMemberName] = useState('');
  const [nonMemberNic, setNonMemberNic] = useState('');
  const [nonMemberPhone, setNonMemberPhone] = useState('');
  const [nonMemberDesignation, setNonMemberDesignation] = useState('');
  const [nonMemberEmail, setNonMemberEmail] = useState('');
  const [nonMemberJustification, setNonMemberJustification] = useState('');

  const proposers = (participant?.representatives ?? []).filter((r) => r.role === 'Proposer');
  const allParticipants = participantsData?.items ?? (Array.isArray(participantsData) ? participantsData : []);
  const currentProposerName = application.proposer?.name || application.proposerMembershipNo || (application.proposerRepresentativeId ? 'Nominated Representative' : null);

  const filteredMembers = searchTerm.trim()
    ? allParticipants.filter((p) => {
        const text = `${p.displayName || ''} ${p.identifier || ''} ${p.member?.membershipNo || ''}`.toLowerCase();
        return text.includes(searchTerm.toLowerCase());
      })
    : allParticipants.slice(0, 8);

  const handleSelectMember = (p) => {
    mutation.mutate({
      representativeId: null,
      proposerMembershipNo: p.member?.membershipNo || p.identifier,
      proposerName: `${p.displayName} (${p.member?.membershipNo || p.identifier})`,
      isNonMemberProposer: false,
    }, {
      onSuccess: () => {
        setIsChanging(false);
        setSearchTerm('');
      }
    });
  };

  const handleSaveManual = (e) => {
    e?.preventDefault();
    if (!manualName.trim()) return;
    mutation.mutate({
      representativeId: null,
      proposerMembershipNo: manualMemNo.trim(),
      proposerName: manualName.trim() + (manualMemNo.trim() ? ` (${manualMemNo.trim()})` : ''),
      isNonMemberProposer: false,
    }, {
      onSuccess: () => {
        setIsChanging(false);
        setManualName('');
        setManualMemNo('');
      }
    });
  };

  const handleSaveNonMember = (e) => {
    e?.preventDefault();
    if (!nonMemberName.trim() || !nonMemberNic.trim() || !nonMemberPhone.trim() || !nonMemberDesignation.trim()) {
      toast.error('Please complete all required fields for the Non-Member Proposer.');
      return;
    }
    if (!nonMemberJustification.trim()) {
      toast.error('Special Reason / Justification is mandatory for Non-Member Proposers.');
      return;
    }

    const detailsJson = JSON.stringify({
      fullName: nonMemberName.trim(),
      nicPassport: nonMemberNic.trim(),
      contactNumber: nonMemberPhone.trim(),
      designation: nonMemberDesignation.trim(),
      email: nonMemberEmail.trim(),
    });

    mutation.mutate({
      representativeId: null,
      proposerMembershipNo: nonMemberNic.trim(),
      proposerName: `${nonMemberName.trim()} (${nonMemberDesignation.trim()})`,
      isNonMemberProposer: true,
      nonMemberProposerDetails: detailsJson,
      nonMemberJustification: nonMemberJustification.trim(),
    }, {
      onSuccess: () => {
        setIsChanging(false);
        setNonMemberName('');
        setNonMemberNic('');
        setNonMemberPhone('');
        setNonMemberDesignation('');
        setNonMemberEmail('');
        setNonMemberJustification('');
      }
    });
  };

  let nonMemberObj = null;
  if (application.isNonMemberProposer && application.nonMemberProposerDetails) {
    try {
      nonMemberObj = JSON.parse(application.nonMemberProposerDetails);
    } catch {
      nonMemberObj = null;
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Chamber Proposer / Sponsor Nomination
        </p>
        {editable && currentProposerName && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsChanging(!isChanging)}
            className="text-xs h-7 text-blue-600 dark:text-sky-400 cursor-pointer"
          >
            {isChanging ? 'Keep Current' : 'Change Proposer'}
          </Button>
        )}
      </div>

      {currentProposerName && !isChanging ? (
        <div className={cn(
          'p-3.5 rounded-xl border space-y-2',
          application.isNonMemberProposer
            ? 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
            : 'border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/40'
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className={cn(
                'h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 shadow-xs',
                application.isNonMemberProposer
                  ? 'bg-amber-500 text-white'
                  : 'bg-blue-600 text-white'
              )}>
                ✓
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {currentProposerName}
                </p>
                <p className={cn(
                  'text-[10px] font-medium',
                  application.isNonMemberProposer ? 'text-amber-700 dark:text-amber-300' : 'text-blue-700 dark:text-blue-300'
                )}>
                  {application.isNonMemberProposer ? 'Non-Member Proposer (Special Case)' : 'Official Chamber Proposer recorded'}
                </p>
              </div>
            </div>
            {application.isNonMemberProposer && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                Special Exemption
              </span>
            )}
          </div>

          {application.isNonMemberProposer && (
            <div className="mt-2 pt-2 border-t border-amber-200/60 dark:border-amber-800/60 text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
              {nonMemberObj && (
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">NIC / Passport: </span>
                    <span className="font-mono">{nonMemberObj.nicPassport || '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Contact: </span>
                    <span>{nonMemberObj.contactNumber || '-'}</span>
                  </div>
                </div>
              )}
              {application.nonMemberJustification && (
                <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/70 border border-amber-300/40 dark:border-amber-700/40 text-[11px] mt-1">
                  <span className="font-semibold text-amber-800 dark:text-amber-300">Justification: </span>
                  <span className="text-slate-800 dark:text-slate-200">{application.nonMemberJustification}</span>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        (!currentProposerName || isChanging) && editable && (
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-3">
            {/* Mode selection tabs: Search members vs Non-member special case */}
            <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setMode('search')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  mode === 'search'
                    ? 'bg-blue-600 text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                Search Active Members
              </button>
              <button
                type="button"
                onClick={() => setMode('nonMember')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  mode === 'nonMember'
                    ? 'bg-amber-600 text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                Non-Member Special Case
              </button>
            </div>

            {mode === 'search' && (
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Search active chamber member by Name, NIC, or Reg No..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />

                <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                  {filteredMembers.length > 0 ? (
                    filteredMembers.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => handleSelectMember(m)}
                        className="flex items-center justify-between p-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800 hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 cursor-pointer transition-all"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {m.displayName}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {m.type} • {m.identifier} {m.member?.membershipNo ? `• ${m.member.membershipNo}` : ''}
                          </p>
                        </div>
                        <Button size="sm" variant="outline" className="text-xs h-7 ml-2">
                          Select
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-2">
                      No active members match "{searchTerm}". Switch to Non-Member Special Case if applicable.
                    </p>
                  )}
                </div>
              </div>
            )}

            {mode === 'nonMember' && (
              <form onSubmit={handleSaveNonMember} className="space-y-2.5">
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300">
                  <strong>Non-Member Proposer Path:</strong> For invited inventors, state dignitaries, diplomatic sponsors, or special chamber invitees. Mandatory justification is audited.
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. H.M. Senanayake"
                      value={nonMemberName}
                      onChange={(e) => setNonMemberName(smartFormatCase(e.target.value, 'name'))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      NIC / Passport Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 197412345678"
                      value={nonMemberNic}
                      onChange={(e) => setNonMemberNic(smartFormatCase(e.target.value, 'nic'))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Designation / Organization <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Director, Export Development Board"
                      value={nonMemberDesignation}
                      onChange={(e) => setNonMemberDesignation(smartFormatCase(e.target.value, 'designation'))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Contact Mobile / Phone <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. +94 77 123 4567"
                      value={nonMemberPhone}
                      onChange={(e) => setNonMemberPhone(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. dignitary@gov.lk"
                    value={nonMemberEmail}
                    onChange={(e) => setNonMemberEmail(smartFormatCase(e.target.value, 'email'))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Special Reason / Justification <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Enter formal justification explaining why a non-member proposer is nominated for this application..."
                    value={nonMemberJustification}
                    onChange={(e) => setNonMemberJustification(smartSentenceCase(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div className="flex justify-end pt-1">
                  <LoadingButton
                    type="submit"
                    size="sm"
                    loading={mutation.isPending}
                    className="text-xs h-7 bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    Nominate Non-Member Proposer
                  </LoadingButton>
                </div>
              </form>
            )}

            {/* If applicant already has representatives with role Proposer */}
            {proposers.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500 mb-1">Or choose an authorized representative:</p>
                <div className="flex flex-wrap gap-1.5">
                  {proposers.map((r) => (
                    <Button
                      key={r.id}
                      size="sm"
                      variant="outline"
                      className="text-xs h-7"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate({ representativeId: r.id, proposerName: r.name, isNonMemberProposer: false })}
                    >
                      Nominate {r.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
