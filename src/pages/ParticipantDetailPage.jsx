import LifeMemberNo from '@/components/common/LifeMemberNo';
import { wingSpelling } from '@/lib/fees';
import { Fragment, useState } from 'react';
import { CORPORATE_FORMS, ENTREPRENEUR_CATEGORIES, ORGANISATION_TYPES } from '@/lib/clientForm';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApplicationStatusBadge, DetailSkeleton, EmptyState, ErrorState, InfoItem, PageHeader } from '@/components/common/Common';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { FormDialog } from '@/components/common/FormDialog';
import { RowActions } from '@/components/common/RowActions';
import QuickApprovalDialog from '@/components/applications/QuickApprovalDialog';
import { AuditLogGroups } from '@/components/applications/ApplicationWorkflow';
import BusinessProfileForm from '@/components/participants/BusinessProfileForm';
import FamilySuccessionCard from '@/components/participants/FamilySuccessionCard';
import BusinessProfileList from '@/components/participants/BusinessProfileList';
import RepresentativeForm from '@/components/participants/RepresentativeForm';
import SpecialWingsManager from '@/components/participants/SpecialWingsManager';
import EditParticipantDialog from '@/components/participants/EditParticipantDialog';
import { RecordDetailsCard } from '@/components/participants/NomineeFields';
import { MissingDetailsCard, isImportant, useMissingDetails } from '@/components/applications/MissingDetails';
import ReturnToDecision from '@/components/applications/ReturnToDecision';
import ParticipantAvatar from '@/components/participants/ParticipantAvatar';
import MemberStatusTimeline from '@/components/members/MemberStatusTimeline';
import { TransferButton, TransferHistory, TransferTags } from '@/components/participants/MembershipTransfer';
import { useSettings } from '@/hooks/useSettings';
import { activationRequest } from '@/lib/lifecycle';
import { askDialog } from '@/components/common/AppDialog';
import ReportButton from '@/reports/ReportButton';
import { dossierReport } from '@/reports/definitions/dossierReport';
import BulkImportModal from '@/components/participants/BulkImportModal';
import AffiliatedRosterTab from '@/components/participants/AffiliatedRosterTab';
import ParticipantDocumentsTab, { documentSummaryOf } from '@/components/participants/ParticipantDocumentsTab';
import LifeMembershipCard from '@/components/fees/LifeMembershipCard';
import ParticipantBillingLedgerTab from '@/components/participants/ParticipantBillingLedgerTab';
import RatingTab from '@/components/ratings/RatingTab';
import { RatingBanner } from '@/components/ratings/RatingParts';
import { BlacklistBanner } from '@/components/ratings/Blacklist';
import ChamberRolesTab from '@/components/roles/ChamberRolesTab';
import { getRating } from '@/api/stage3.api';
import { MemberContributionsTab, MemberOtherIncomeTab, MemberServicesTab } from '@/components/services/MemberServiceTabs';
import UpgradeAffiliateModal from '@/components/participants/UpgradeAffiliateModal';
import { AccountStateBadge, resolveAccountState, resolveMembershipStanding } from '@/components/participants/MembershipStandingBadge';

import * as participantsApi from '@/api/participants.api';
import {
  CreditCard,
  Trash2,
  Power,
  Pencil,
  ExternalLink,
  Link2,
  Users,
  CheckCircle2,
  Circle,
  Clock,
  ShieldAlert,
  XCircle,
  FilePlus2,
  Award,
  ChevronDown,
  ChevronUp,
  History,
  FileText,
  ShieldCheck,
  Upload,
  UserCheck,
  AlertTriangle,
  AlertCircle,
  X,
  Sparkles,
} from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useParticipant, useToggleParticipantStatus, useDeleteRepresentative } from '@/hooks/useParticipants';
import { ChangeHistory, ExistingMemberDetails, HistoricalEntryChip, categoryLabel, isHistoricalEntry } from '@/components/participants/ExistingMemberPanel';
import { useDeleteDraftApplication } from '@/hooks/useMembershipApplications';
import { formatDate, formatDateTime, humanize } from '@/lib/formatters';
import ApplicationNumberBadge from '@/components/applications/ApplicationNumberBadge';
import { cn } from '@/lib/utils';
import { PERMISSIONS } from '@/lib/permissions';
import { useQuery } from '@tanstack/react-query';
import { isApprovalActionable } from '@/lib/quickActions';
import { normalizeStatus } from '@/lib/applicationStatus';
import { STAGES, askedByLabel, askedByStage, stageState, stageStep } from '@/lib/approvalStages';
import { registrationLabel, registrationValue } from '@/lib/codes';
import { Chip } from '@/components/common/Chip';
import { askConfirm, notify } from '@/components/common/AppDialog';
import { isPastIso } from '@/lib/dates';


/** P4c-3: label of a stored option value. */
const labelOf = (options) => (value) => options.find((o) => o.value === value)?.label ?? value;

// Completed and current stages of an application, as on the application page.
function StageTicks({ application }) {
  if (normalizeStatus(application.status) === 'Draft') return null;
  return (
    <ul data-testid="stage-ticks" aria-label="Approval stages" className="space-y-0.5 text-[11px]">
      {STAGES.map((stage) => {
        const state = stageState(application, stage);
        const step = stageStep(application, stage);
        const asked = askedByStage(application) === stage;
        const skip = state === 'skipped' ? stageStep(application, stage, 'Skipped') : null;
        const text = {
          approved: step ? `approved ${formatDate(step.meetingDate ?? step.createdAt)}` : 'approved',
          skipped: skip ? `skipped ${formatDate(skip.meetingDate ?? skip.createdAt)}${skip.recordedBy ? ` by ${skip.recordedBy}` : ''}. Reason: ${skip.comments ?? ''}` : 'skipped',
          current: asked ? 'pending further information' : 'current stage',
          refused: 'not approved',
          upcoming: 'not yet',
        }[state];
        return (
          <li
            key={stage}
            data-state={state}
            className={cn(
              'flex items-center gap-1',
              state === 'approved' && 'text-emerald-700 dark:text-emerald-300',
              state === 'current' && 'font-semibold text-slate-900 dark:text-white',
              state === 'upcoming' && 'text-slate-400 dark:text-slate-500',
              state === 'refused' && 'text-rose-700 dark:text-rose-300',
              state === 'skipped' && 'text-amber-700 dark:text-amber-300',
            )}
          >
            {state === 'approved' ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
            {stage}: {text}
          </li>
        );
      })}
    </ul>
  );
}

function EligibilityBadge({ status, notes }) {
  const norm = (status || 'Pending').toLowerCase().replace(/\s+/g, '');
  let tone = 'amber';
  let label = 'Pending Screening';
  let Icon = Clock;

  if (norm === 'eligible') {
    tone = 'green';
    label = 'Eligible';
    Icon = CheckCircle2;
  } else if (norm === 'needsmoreinformation') {
    tone = 'cyan';
    label = 'Needs More Info';
    Icon = ShieldAlert;
  } else if (norm === 'override') {
    tone = 'amber';
    label = 'Admin override';
    Icon = ShieldAlert;
  } else if (norm === 'noteligible' || norm === 'ineligible' || norm === 'rejected') {
    tone = 'red';
    label = 'Not Eligible';
    Icon = XCircle;
  }

  return (
    <div className="space-y-1">
      <Chip tone={tone} size="md">
        <Icon className="h-3 w-3 shrink-0" strokeWidth={2} />
        <span>{label}</span>
      </Chip>
      {notes && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 italic line-clamp-2 max-w-xs" title={notes}>
          "{notes}"
        </p>
      )}
    </div>
  );
}

function ProfileTab({ participant: p }) {
  const ind = p.individualProfile;
  const org = p.organisationProfile;
  const details = p.profileDetails ?? {};
  // Compile list of available isolated documents
  const primaryBusiness = p.businessProfiles?.find((b) => b.isPrimary) || p.businessProfiles?.[0];

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6">
          {/* P5-0: the photo and all documents live in the Documents tab. */}
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoItem label="Type">{humanize(p.type)}</InfoItem>
            <InfoItem label="SCCI Code">{p.scciCode || '—'}</InfoItem>
            <InfoItem label={registrationLabel(p.type)}>{registrationValue(p.identifier)}</InfoItem>
            <InfoItem label="Membership">
              {p.member ? (
                <Link className="text-blue-700 underline font-semibold" to={`/members/${p.member.id}`}>
                  {p.member.membershipNo}
                </Link>
              ) : (
                'Not a member'
              )}
            </InfoItem>
            <InfoItem label="Mobile">{p.mobile}</InfoItem>
            <InfoItem label="WhatsApp / Viber">{p.whatsappOrViber}</InfoItem>
            <InfoItem label="Email">{p.email || 'Not provided'}</InfoItem>
            <InfoItem label="District">{p.district || primaryBusiness?.district || 'Ratnapura'}</InfoItem>
            <InfoItem label="DS Division">{p.dsDivision || primaryBusiness?.dsDivision || '—'}</InfoItem>
            <InfoItem label="GN Division (Grama Niladhari Vasama)">{p.gnDivision || primaryBusiness?.gnDivision || '—'}</InfoItem>
            <InfoItem label="Address">{p.address}</InfoItem>
            {/* P4c-3 */}
            {p.telephone && <InfoItem label="Telephone">{p.telephone}</InfoItem>}
            {p.website && <InfoItem label="Website">{p.website}</InfoItem>}
            {p.socialMedia && <InfoItem label="Social media">{p.socialMedia}</InfoItem>}
            {details.entrepreneurCategories?.length > 0 && (
              <InfoItem label="Entrepreneur categories">{details.entrepreneurCategories.map(labelOf(ENTREPRENEUR_CATEGORIES)).join(', ')}</InfoItem>
            )}
            {details.businessChallenges?.length > 0 && <InfoItem label="Business challenges">{details.businessChallenges.join(', ')}</InfoItem>}
            {details.servicesRequired?.length > 0 && <InfoItem label="Services required">{details.servicesRequired.join(', ')}</InfoItem>}
            {details.committeeInterests?.length > 0 && <InfoItem label="Committee interests">{wingSpelling(details.committeeInterests.join(', '))}</InfoItem>}
            {details.communicationLanguage && <InfoItem label="Communication language">{details.communicationLanguage}</InfoItem>}
            {details.communicationMethod && <InfoItem label="Communication method">{details.communicationMethod}</InfoItem>}
            {details.majorMarkets?.length > 0 && <InfoItem label="Major markets">{details.majorMarkets.join(', ')}</InfoItem>}
            {details.exportCountries && <InfoItem label="Export countries">{details.exportCountries}</InfoItem>}
            {details.expectedBenefits && <InfoItem label="Expected benefits">{details.expectedBenefits}</InfoItem>}
            {ind && (
              <>
                <InfoItem label="Title">{ind.title}</InfoItem>
                {ind.nameWithInitials && <InfoItem label="Name with initials">{ind.nameWithInitials}</InfoItem>}
                <InfoItem label="Gender">{ind.gender}</InfoItem>
                <InfoItem label="Marital status">{ind.maritalStatus}</InfoItem>
                {ind.spouseName && <InfoItem label="Spouse Name">{ind.spouseName}</InfoItem>}
                {ind.spouseContact && <InfoItem label="Spouse Contact">{ind.spouseContact}</InfoItem>}
                <InfoItem label="Date of birth">{formatDate(ind.dateOfBirth)}</InfoItem>
              </>
            )}
            {org && (
              <>
                <InfoItem label="Registered name">{org.registeredName}</InfoItem>
                <InfoItem label="Trading name">{org.tradingName}</InfoItem>
                <InfoItem label="Legal status">{humanize(org.legalStatus)}</InfoItem>
                {org.organisationType && <InfoItem label="Organisation type">{labelOf(ORGANISATION_TYPES)(org.organisationType)}</InfoItem>}
                {org.corporateForm && <InfoItem label="Corporate form">{labelOf(CORPORATE_FORMS)(org.corporateForm)}</InfoItem>}
                {org.tradeClassification && (
                  <InfoItem label="Trade classification">{org.tradeClassification}</InfoItem>
                )}
                {org.branchDetails && (
                  <InfoItem label="Branch Network">{org.branchDetails}</InfoItem>
                )}
                {org.executiveRepresentatives && (
                  <InfoItem label="Executive Representatives">{org.executiveRepresentatives}</InfoItem>
                )}
                <InfoItem label="Association type">{org.associationType}</InfoItem>
                <InfoItem label="Incorporated">{formatDate(org.incorporationDate)}</InfoItem>
              </>
            )}
          </dl>
        </CardContent>
      </Card>

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 1st-Gen Parent Sponsor Card (Shown on Next-Gen / Child Profile)         */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {p.parentParticipant && (
        <Card className="border-cyan-500/40 bg-gradient-to-r from-cyan-500/10 via-blue-500/5 to-transparent shadow-sm">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                  <Link2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                      Linked Parent Member / {p.parentParticipant.parentRole || 'Sponsor'} (1st Generation Sponsor)
                    </h4>
                    <Chip tone="amber">
                      1st Gen
                    </Chip>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Registered Chamber Member sponsoring this Next-Gen Youth Club profile
                  </p>
                </div>
              </div>
              <Button size="sm" variant="outline" asChild className="text-xs h-7 gap-1 font-semibold text-cyan-700 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/50">
                <Link to={`/participants/${p.parentParticipant.id}`}>
                  View {p.parentParticipant.parentRole || 'Parent'}'s Profile (1st Gen) <ExternalLink className="h-3 w-3" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-4 bg-white dark:bg-slate-900/60 p-3.5 rounded-lg border border-slate-200/60 dark:border-white/10 text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">{p.parentParticipant.parentRole || 'Parent'} Member Name:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{p.parentParticipant.displayName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Membership No:</span>
                <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                  {p.parentParticipant.membershipNo ? `Member #${p.parentParticipant.membershipNo}` : 'Active Member'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Generation &amp; Reciprocal Role:</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Chip tone="amber">
                    1st Gen
                  </Chip>
                  <span className="font-semibold text-blue-600 dark:text-sky-300">
                    {p.parentParticipant.parentRole ? `${p.parentParticipant.parentRole} (1st Gen)` : (p.parentParticipant.relationship || '1st Gen Sponsor')}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Business / Enterprise:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {p.parentParticipant.businessName || 'Family Enterprise'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* Second-Generation Affiliates Card (Shown on Parent's Profile)           */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {p.secondGenAffiliates?.length > 0 && (
        <Card className="border-blue-500/40 bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent shadow-sm">
          <CardContent className="pt-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="h-8 w-8 rounded-lg bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                    Second-Generation Affiliates / Youth Wing ({p.secondGenAffiliates.length})
                  </h4>
                  <Chip tone="blue">
                    2nd Gen
                  </Chip>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Next-generation family members registered in the Youth Business Club
                </p>
              </div>
            </div>
            <div className="space-y-2">
              {p.secondGenAffiliates.map((child) => (
                <div
                  key={child.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900/60 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">{child.displayName}</span>
                      <Chip tone="amber">
                        2nd Gen
                      </Chip>
                      <Chip tone="blue">
                        {child.relationship || `${child.childRole || 'Affiliate'} (2nd Gen)`}
                      </Chip>
                      <Chip tone="blue" icon="youth">
                        Youth Business Club
                      </Chip>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                      {child.businessName && <span>Enterprise: {child.businessName}</span>}
                      {child.businessSector && <span>Sector: {child.businessSector}</span>}
                      {child.mobile && <span>Contact: {child.mobile}</span>}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" asChild className="text-xs h-7 gap-1 font-semibold text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50">
                    <Link to={`/participants/${child.id}`}>
                      View {child.childRole || 'Affiliate'}'s Profile (2nd Gen) <ExternalLink className="h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function TabHeader({ title, action }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-medium">{title}</h2>
      {action}
    </div>
  );
}

function MembershipTab({ member, participant, onOpenUpgrade }) {
  if (!member) {
    const standing = resolveMembershipStanding(participant);
    return (
      <div className="space-y-4">
        <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <CardContent className="pt-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-sky-400 border border-blue-200 dark:border-blue-800">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      Standing: {standing.label}
                    </h3>
                    <AccountStateBadge participant={participant} testId="membership-state" />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {standing.subText} &bull; SCCI code {participant.scciCode || '—'}
                  </p>
                </div>
              </div>
              {standing.key === 'club_affiliate' && onOpenUpgrade && (
                <Button
                  type="button"
                  size="sm"
                  onClick={onOpenUpgrade}
                  className="gap-1.5 text-xs font-bold bg-gradient-to-r from-[#2563EB] to-[#1B3E9C] hover:brightness-110 text-white cursor-pointer shadow-xs rounded-xl"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Apply for Chamber Membership</span>
                </Button>
              )}
            </div>

            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <InfoItem label="SCCI Code">{participant.scciCode || '—'}</InfoItem>
              <InfoItem label={registrationLabel(participant.type)}>{registrationValue(participant.identifier)}</InfoItem>
              <InfoItem label="Standing Classification">{standing.label}</InfoItem>
              <InfoItem label="Record Type">{humanize(participant.type)}</InfoItem>
              <InfoItem label="Account Status">{resolveAccountState(participant).text}</InfoItem>
              <InfoItem label="Enrolled Wings / Forums">
                {participant.wingEnrollments?.length > 0
                  ? participant.wingEnrollments.map((w) => humanize(w.wingType)).join(', ')
                  : 'General Register'}
              </InfoItem>
              <InfoItem label="Registered Date">{formatDate(participant.createdAt)}</InfoItem>
              <InfoItem label="Applications Count">{participant.membershipApplications?.length ?? 0}</InfoItem>
              <InfoItem label="Registered Businesses">{participant.businessProfiles?.length ?? 0}</InfoItem>
            </dl>
            <ChangeHistory participantId={participant.id} />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <CardContent className="pt-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Membership #{member.membershipNo}
                  </h3>
                  <AccountStateBadge participant={participant} testId="membership-state" />
                </div>
                {member.lifeMemberNo && (
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                    <LifeMemberNo number={member.lifeMemberNo} memberNo={member.membershipNo} />
                  </p>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Official SCCI Membership Record
                </p>
              </div>
            </div>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InfoItem label="Membership No.">{member.membershipNo}</InfoItem>
            <InfoItem label="Category">{categoryLabel(member.category)}</InfoItem>
            <InfoItem label="Role">{member.role || 'Member'}</InfoItem>
            <InfoItem label="Member since">{formatDate(member.joinDate)}</InfoItem>
            <InfoItem label="Status">{resolveAccountState(participant).text}</InfoItem>
            <InfoItem label="Valid Until">
              <span className={cn('font-semibold', member.validUntil && isPastIso(member.validUntil) ? 'text-rose-600 font-bold' : 'text-slate-900 dark:text-white')}>
                {member.validUntil ? formatDate(member.validUntil) : member.status === 'ToVerify' ? 'Unknown' : 'Continuous / Not Set'}
              </span>
            </InfoItem>
            <InfoItem label="Validity Tenure">
              <span className="font-semibold text-slate-900 dark:text-white">
                {member.validityPeriodYears ? `${member.validityPeriodYears} Year(s)` : '1 Year'}
              </span>
            </InfoItem>
            {member.lastRenewedDate && (
              <InfoItem label="Last Renewed">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatDate(member.lastRenewedDate)}
                </span>
              </InfoItem>
            )}
            <InfoItem label="Arrears Balance">
              <span className={cn('font-semibold', (member.arrearsBalance ?? 0) > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                LKR {Number(member.arrearsBalance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </InfoItem>
          </dl>

          {member.status === 'ToVerify' && (
            <p data-testid="to-verify-hint" role="note" className="rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
              Unknown / To verify: the old paper file does not show a valid-until date, so the standing is not known. Check the file and enter the date under Existing member details; the status is then set from it.
            </p>
          )}

          {isHistoricalEntry(participant) && <ExistingMemberDetails key={member.updatedAt} participant={participant} member={member} />}

          <MemberStatusTimeline history={participant.statusHistory ?? []} />
          <ChangeHistory participantId={participant.id} />
        </CardContent>
      </Card>
    </div>
  );
}

/** Red count on the Documents tab: important items still missing. */
function DocumentsAlert({ participantId }) {
  const count = (useMissingDetails(participantId).data?.items ?? []).filter((i) => !i.ok && isImportant(i)).length;
  if (!count) return null;
  return (
    <span data-testid="documents-tab-alert" title={`${count} important item(s) missing`} className="inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white">
      <AlertTriangle className="h-3 w-3" aria-hidden /> {count}
    </span>
  );
}

export default function ParticipantDetailPage() {
  const { id } = useParams();
  // P6-10: ?tab=billing opens a tab directly (Dashboard "Renew dues").
  const [tabParams] = useSearchParams();
  const requestedTab = tabParams.get('tab');
  const { data: participant, isLoading, isError, refetch } = useParticipant(id);
  const { can } = useCurrentUser();
  const canRate = can(PERMISSIONS.Rating.Manage);
  const { data: rating } = useQuery({ queryKey: ['rating', id], queryFn: () => getRating(id), enabled: canRate });
  const [approvalTarget, setApprovalTarget] = useState(null); // application whose quick approval dialog is open
  const [expandedAppId, setExpandedAppId] = useState(null);
  const [isAssociationBulkImportOpen, setIsAssociationBulkImportOpen] = useState(false);
  const [isExportingRoster, setIsExportingRoster] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  const navigate = useNavigate();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteParticipant = async (e) => {
    e.preventDefault();
    if (!deleteReason.trim()) {
      toast.error('Please provide a reason for deleting this participant.');
      return;
    }
    setIsDeleting(true);
    try {
      await participantsApi.purgeParticipant(participant.id, deleteReason.trim());
      toast.success(`Participant "${participant.displayName}" was permanently purged. Audit record logged to Dashboard.`);
      setDeleteModalOpen(false);
      navigate('/participants');
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to delete participant');
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleStatusMutation = useToggleParticipantStatus(id, {
    onSuccess: () => {
      refetch();
    },
  });
  const deleteRepMutation = useDeleteRepresentative(id);
  const { value: lifecycle } = useSettings('Lifecycle');
  const deleteDraftAppMutation = useDeleteDraftApplication(undefined, {
    onSuccess: () => refetch(),
  });

  const handleDeleteDraftApp = async (appId) => {
    if (await askConfirm('Are you sure you want to permanently delete this draft application?')) {
      deleteDraftAppMutation.mutate(appId);
    }
  };

  const handleExportRoster = async () => {
    try {
      setIsExportingRoster(true);
      const blob = await participantsApi.exportRoster(participant.id);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      const cleanName = (participant.displayName || 'Entity').replace(/[^a-zA-Z0-9]/g, '_');
      link.setAttribute('download', `${cleanName}_Member_Roster.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      notify('Failed to export roster: ' + (err.message || 'Server error'));
    } finally {
      setIsExportingRoster(false);
    }
  };

  if (isLoading) return <DetailSkeleton />;
  if (isError || !participant) return <ErrorState message="Participant not found or could not be loaded." onRetry={() => refetch()} />;

  const standing = resolveMembershipStanding(participant);
  const isClubAffiliate = standing.key === 'club_affiliate';
  // Account actions (edit, activate/deactivate, upgrade, uploads, delete): Admin and Membership Officer only.
  const canManage = can(PERMISSIONS.Participant.Register);
  // P5-3: with allowDeleteOnlyWhenDeactivated an account is deleted only from Deactivated Accounts.
  const deleteBlocked = lifecycle?.allowDeleteOnlyWhenDeactivated !== false && participant.isActive !== false;

  return (
    <div>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <ParticipantAvatar participant={participant} size="lg" testId="header-avatar" />
            <span>{participant.displayName}</span>
            <HistoricalEntryChip participant={participant} />
          </span>
        }
        description={
          <span className="flex flex-wrap items-center gap-2">
            {/* P7b-2: request number (SCCI-A) until Board approval, member number (SCCI-M) after; old paper number if any */}
            {participant.member?.membershipNo ? (
              <Chip tone="green" icon="member" size="md" className="h-auto max-w-full !shrink !whitespace-normal py-1 !leading-snug" data-testid="header-number">
                {participant.member.lifeMemberNo
                  ? <LifeMemberNo number={participant.member.lifeMemberNo} memberNo={participant.member.membershipNo} />
                  : <>Member No. <span className="font-mono font-bold">{participant.member.membershipNo}</span></>}
              </Chip>
            ) : (
              <Chip tone="cyan" size="md" data-testid="header-number">
                Request No. <span className="font-mono font-bold">{participant.scciCode || '—'}</span>
              </Chip>
            )}
            {participant.member?.oldMembershipNo && (
              <Chip tone="grey" size="md" data-testid="header-old-number">
                Old number <span className="font-mono">{participant.member.oldMembershipNo}</span>
              </Chip>
            )}
            <span>
              {`${participant.type} · ${participant.scciCode || 'No SCCI code'} · ${registrationLabel(participant.type)}: ${registrationValue(participant.identifier)}`}
            </span>
          </span>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {/* Club Affiliate Direct Upgrade Button (ONLY shown for club affiliates) */}
            {isClubAffiliate && canManage && (
              <Button
                type="button"
                size="sm"
                onClick={() => setIsUpgradeModalOpen(true)}
                className="h-8 text-xs font-bold gap-1.5 bg-gradient-to-r from-[#2563EB] to-[#1B3E9C] hover:brightness-110 text-white shadow-xs rounded-xl cursor-pointer"
                title="Start a Chamber membership application for this club affiliate"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Apply for Chamber Membership</span>
              </Button>
            )}

            {/* R1-B: membership dossier. Our report dialog with a live preview (PDF), never the browser screen print. */}
            <ReportButton report={dossierReport} pageData={participant} label="Dossier (Print / Export)" testId="dossier-report-button" className="h-8 text-xs font-semibold" />

            {/* Corporate & Association ONLY: Company Staff / Member Excel Upload */}
            {canManage && (participant.type === 'Association' || participant.type === 'Organisation') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAssociationBulkImportOpen(true)}
                className="h-8 text-xs gap-1.5 font-semibold border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer shadow-xs"
                title={participant.type === 'Association' ? 'Upload association member roster via Excel' : 'Upload company employee & staff details via Excel spreadsheet'}
              >
                <Upload className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{participant.type === 'Association' ? 'Upload Member Roster (Excel)' : 'Upload Staff Details (Excel)'}</span>
              </Button>
            )}

            {/* One state for the account and its membership (P4c-6): Deactivated, Active member, Active member · renewal overdue, ... */}
            <AccountStateBadge participant={participant} size="lg" />
            <TransferTags participantId={participant.id} />
            <TransferButton participant={participant} />

            {canManage && (<>
            {/* Toggle Status Button */}
            <Button
              variant="outline"
              size="sm"
              className={cn("h-8 text-xs gap-1.5", participant.isActive !== false ? "text-amber-600 hover:text-amber-700 hover:bg-amber-50" : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50")}
              onClick={async () => {
                const targetStatus = participant.isActive === false;
                const request = targetStatus
                  ? await activationRequest(participant)
                  : (await askDialog({ title: 'Deactivate account', message: `Are you sure you want to deactivate participant "${participant.displayName}"?`, confirmLabel: 'Deactivate', destructive: true })) && { isActive: false };
                if (request) toggleStatusMutation.mutate(request);
              }}
              disabled={toggleStatusMutation.isPending}
            >
              <Power className="h-3.5 w-3.5" />
              {participant.isActive !== false ? 'Deactivate' : 'Activate'}
            </Button>

            {/* Edit Participant Dialog */}
            <EditParticipantDialog participant={participant} />

            {/* Permanent Delete Participant Button */}
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 font-semibold cursor-pointer"
              disabled={deleteBlocked}
              onClick={() => {
                setDeleteReason('');
                setDeleteModalOpen(true);
              }}
              title={deleteBlocked ? 'Only a deactivated account can be deleted. Deactivate it first.' : 'Permanently purge participant from the database'}
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
              <span>Delete</span>
            </Button>
            </>)}
          </div>
        }
      />

      {/* Affiliate Member Intake Banner */}
      {isClubAffiliate && (
        <div className="glass mb-6 p-4 rounded-2xl shadow-[inset_4px_0_0_#2563EB] flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1B3E9C] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Enrolled as Specialized Club Affiliate ({participant.wingEnrollments?.[0]?.wingType ? humanize(participant.wingEnrollments[0].wingType) : 'Affiliate'})</span>
                <Chip tone="blue" icon="affiliate">
                  Affiliate Standing
                </Chip>
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                This participant is registered via a specialized club forum. An operator can start a Chamber membership application from the club record. The member number is generated only at Board approval.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setIsUpgradeModalOpen(true)}
            className="h-8 text-xs font-bold gap-1.5 bg-gradient-to-r from-[#2563EB] to-[#1B3E9C] hover:brightness-110 text-white shadow-xs rounded-xl cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Apply for Chamber Membership</span>
          </Button>
        </div>
      )}

      <TransferHistory participantId={participant.id} />

      {/* Renewal Overdue Alert Banner */}
      {standing.key === 'renewal_overdue' && participant.isActive !== false && (
        <div className="glass mb-6 p-4 rounded-2xl shadow-[inset_4px_0_0_#D9A021] flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#D9A021] text-white flex items-center justify-center shrink-0 shadow-xs">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Chamber Membership Renewal Overdue</span>
                <Chip tone="amber" icon="overdue">
                  Subscription / Validity Lapsed
                </Chip>
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                This member has an outstanding annual subscription or their membership validity tenure has expired. Please check the <strong>Billing &amp; Ledger</strong> tab to record subscription settlement or issue renewal.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Application In Progress Notice */}
      {standing.key === 'application_pending' && (
        <div className="glass mb-6 p-4 rounded-2xl shadow-[inset_4px_0_0_#1BA3C6] flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#1BA3C6] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Chamber Membership Application Under Review</span>
                <Chip tone="amber" icon="inReview">
                  Intake In Progress
                </Chip>
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                This participant has an active Chamber application pending review or council decision. Visit the <strong>Applications</strong> tab to view progress and committee minutes.
              </p>
            </div>
          </div>
        </div>
      )}

      {canRate && rating && <div className="mb-4 empty:hidden"><BlacklistBanner blacklist={rating.blacklist} /><RatingBanner colour={rating.colour} /></div>}

      <div className="mb-6 space-y-4 empty:hidden">
        <MissingDetailsCard
          participantId={participant.id}
          applicationId={(participant.membershipApplications ?? []).find((a) => !['Approved', 'Rejected'].includes(normalizeStatus(a.status)))?.id}
        />
        <RecordDetailsCard participant={participant} />
      </div>

      <ReturnToDecision participantId={participant.id} />

      <Tabs key={requestedTab ?? 'default'} defaultValue={requestedTab || (participant.member ? "membership" : "profile")}>
        <TabsList>
          <TabsTrigger value="membership" className="gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
            <Award className="h-3.5 w-3.5" />
            <span>Membership</span>
          </TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="businesses">Businesses</TabsTrigger>
          <TabsTrigger value="representatives">Representatives</TabsTrigger>
          <TabsTrigger value="wings">Wings</TabsTrigger>
          <TabsTrigger value="billing" className="gap-1.5 text-blue-700 dark:text-sky-400 font-bold">
            <CreditCard className="h-3.5 w-3.5" />
            <span>Billing &amp; Ledger ({participant.member?.payments?.length ?? 0})</span>
          </TabsTrigger>
          <TabsTrigger value="documents" className="gap-1.5 text-blue-700 dark:text-cyan-400 font-semibold">
            <FileText className="h-3.5 w-3.5" />
            {/* Same total as the vault inside the tab (P4c-6). */}
            <span>Documents ({documentSummaryOf(participant).total})</span>
            <DocumentsAlert participantId={participant.id} />
          </TabsTrigger>
          {(participant.type === 'Association' || participant.type === 'Organisation') && (
            <TabsTrigger value="roster" className="gap-1.5 text-blue-700 dark:text-sky-400 font-semibold">
              <Users className="h-3.5 w-3.5" />
              <span>{participant.type === 'Organisation' ? 'Staff & Employees' : 'Affiliated Roster'} ({participant.affiliatedRoster?.length ?? 0})</span>
            </TabsTrigger>
          )}
          <TabsTrigger value="applications">Applications</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="contributions">Contributions</TabsTrigger>
          <TabsTrigger value="other-income">Other income</TabsTrigger>
          <TabsTrigger value="chamber-roles">Chamber roles</TabsTrigger>
          {canRate && <TabsTrigger value="rating" data-testid="rating-tab-trigger">Rating</TabsTrigger>}
        </TabsList>

        <TabsContent value="services">
          <MemberServicesTab participant={participant} canManage={can(PERMISSIONS.Participant.Register)} />
        </TabsContent>
        <TabsContent value="contributions">
          <MemberContributionsTab participant={participant} canManage={can(PERMISSIONS.Participant.Register)} />
        </TabsContent>
        <TabsContent value="chamber-roles">
          <ChamberRolesTab participant={participant} canManage={can(PERMISSIONS.ChamberRole.Manage)} />
        </TabsContent>
        {canRate && (
          <TabsContent value="rating">
            <RatingTab participant={participant} />
          </TabsContent>
        )}
        <TabsContent value="other-income" className="space-y-2">
          <MemberOtherIncomeTab participant={participant} canManage={can(PERMISSIONS.Participant.Register)} />
        </TabsContent>

        <TabsContent value="membership" className="space-y-4">
          <LifeMembershipCard participantId={participant.id} />
          <MembershipTab
            member={participant.member}
            participant={participant}
            onOpenUpgrade={() => setIsUpgradeModalOpen(true)}
          />
        </TabsContent>

        <TabsContent value="profile">
          <FamilySuccessionCard participant={participant} />
          <ProfileTab participant={participant} />
        </TabsContent>

        <TabsContent value="businesses">
          <TabHeader
            title="Businesses"
            action={
              can(PERMISSIONS.BusinessProfile.Register) && (
                <FormDialog title="Add business" wide trigger={<Button>Add Business</Button>}>
                  {(close) => <BusinessProfileForm participantId={participant.id} onSuccess={close} brOptional={isHistoricalEntry(participant)} />}
                </FormDialog>
              )
            }
          />
          <BusinessProfileList participantId={participant.id} profiles={participant.businessProfiles} />
        </TabsContent>

        <TabsContent value="representatives" className="space-y-6">
          {(() => {
            const companyReps = (participant.representatives || []).filter((r) => r.role !== 'Proposer');
            const proposerInfo =
              participant.proposer ||
              (() => {
                const pRep = (participant.representatives || []).find((r) => r.role === 'Proposer');
                const pApp = (participant.membershipApplications || []).find((a) => a.proposerMembershipNo || a.isNonMemberProposer);
                if (!pRep && !pApp) return null;
                return {
                  name: pRep?.name || pApp?.proposerMembershipNo || 'Chamber Proposer',
                  membershipNo: pApp?.proposerMembershipNo || pRep?.membershipNo,
                  isNonMemberProposer: pApp?.isNonMemberProposer,
                  nonMemberProposerDetails: pApp?.nonMemberProposerDetails,
                  nonMemberJustification: pApp?.nonMemberJustification,
                  nominatedAt: pApp?.createdAt || pRep?.createdAt,
                };
              })();

            return (
              <>
                <div>
                  <TabHeader
                    title="Enterprise Representatives"
                    action={
                      can(PERMISSIONS.Representative.Add) && (
                        <FormDialog title="Add representative" trigger={<Button>Add Representative</Button>}>
                          {(close) => <RepresentativeForm participant={participant} onSuccess={close} />}
                        </FormDialog>
                      )
                    }
                  />
                  {companyReps.length ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Designation</TableHead>
                          <TableHead>Contact / Email</TableHead>
                          <TableHead>NIC / Ownership</TableHead>
                          <TableHead>Membership no.</TableHead>
                          <TableHead className="w-16 text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {companyReps.map((r) => (
                          <TableRow key={r.id}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                <span>{r.name}</span>
                                {r.isParticipant && (
                                  <Chip tone="green">
                                    <UserCheck className="h-3 w-3" />
                                    Participant (Self)
                                  </Chip>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                {humanize(r.role)}
                              </span>
                            </TableCell>
                            <TableCell>{r.designation || '-'}</TableCell>
                            <TableCell>
                              <div>{r.contactNo || '-'}</div>
                              {r.email && <div className="text-xs text-slate-400">{r.email}</div>}
                            </TableCell>
                            <TableCell>
                              {r.nic && <div>{r.nic}</div>}
                              {r.ownershipPercentage != null && (
                                <div className="text-xs text-blue-600 dark:text-cyan-400 font-medium">{r.ownershipPercentage}% ownership</div>
                              )}
                              {!r.nic && r.ownershipPercentage == null && '-'}
                            </TableCell>
                            <TableCell>{r.membershipNo || '-'}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                {can(PERMISSIONS.Representative.Add) && (
                                  <FormDialog
                                    title={`Edit representative: ${r.name}`}
                                    trigger={
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-blue-600 dark:text-cyan-400 hover:bg-blue-50 dark:hover:bg-cyan-950/40 cursor-pointer"
                                        title="Edit representative"
                                      >
                                        <Pencil className="h-4 w-4" />
                                      </Button>
                                    }
                                  >
                                    {(close) => (
                                      <RepresentativeForm
                                        participant={participant}
                                        representative={r}
                                        onSuccess={close}
                                        onCancel={close}
                                      />
                                    )}
                                  </FormDialog>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                  onClick={async () => {
                                    if (await askConfirm(`Remove representative "${r.name}"?`)) {
                                      deleteRepMutation.mutate(r.id);
                                    }
                                  }}
                                  disabled={deleteRepMutation.isPending}
                                  title="Remove representative"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <EmptyState title="No company representatives yet" description="Add key directors, signatories, or executive officers representing this enterprise." />
                  )}
                </div>

                {/* Dedicated Chamber Proposer & Sponsor Endorsement Card */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="mb-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Award className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      Chamber Proposer / Sponsor Endorsement
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Official nominator or institutional sponsor endorsing this applicant for Chamber membership (Independent of enterprise management).
                    </p>
                  </div>

                  {proposerInfo ? (
                    <div className="rounded-xl border border-purple-200/80 dark:border-purple-900/50 bg-gradient-to-r from-purple-50/50 via-white to-indigo-50/30 dark:from-purple-950/20 dark:via-slate-900 dark:to-indigo-950/20 p-4 shadow-xs">
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="h-11 w-11 rounded-xl bg-purple-100 dark:bg-purple-950/70 border border-purple-300 dark:border-purple-800 flex items-center justify-center text-purple-700 dark:text-purple-300 shrink-0 shadow-2xs">
                            <UserCheck className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm text-slate-900 dark:text-white">
                                {proposerInfo.name}
                              </span>
                              <Chip tone="blue">
                                <ShieldCheck className="h-3 w-3" />
                                {proposerInfo.isNonMemberProposer ? 'Institutional Sponsor' : 'Chamber Proposer'}
                              </Chip>
                              <Chip tone="green">
                                Endorsement Recorded
                              </Chip>
                            </div>

                            <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-600 dark:text-slate-400 flex-wrap">
                              {proposerInfo.membershipNo && (
                                <div>
                                  <span className="text-slate-400">Membership No: </span>
                                  <span className="font-mono font-semibold text-purple-700 dark:text-purple-300">
                                    {proposerInfo.membershipNo}
                                  </span>
                                </div>
                              )}
                              {proposerInfo.nominatedAt && (
                                <div>
                                  <span className="text-slate-400">Nominated Date: </span>
                                  <span>{formatDate(proposerInfo.nominatedAt)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {proposerInfo.membershipNo && (
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium">
                              Verified Chamber Member
                            </span>
                          </div>
                        )}
                      </div>

                      {proposerInfo.nonMemberJustification && (
                        <div className="mt-3 pt-2.5 border-t border-purple-100 dark:border-purple-900/40 text-xs text-slate-600 dark:text-slate-400">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">Sponsorship Justification: </span>
                          <span>{proposerInfo.nonMemberJustification}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center bg-slate-50/50 dark:bg-slate-900/30">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No external Chamber Proposer or Institutional Sponsor is attached to this account.
                      </p>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </TabsContent>

        <TabsContent value="wings">
          <TabHeader title="Special Wings & Enrolments" />
          <SpecialWingsManager participant={participant} onEnrolled={() => refetch()} />
          <LifeMembershipCard participantId={participant.id} />
        </TabsContent>

        <TabsContent value="billing">
          <ParticipantBillingLedgerTab participant={participant} onUpdated={() => refetch()} />
        </TabsContent>

        <TabsContent value="applications">
          <TabHeader
            title="Membership applications"
            action={
              can(PERMISSIONS.Application.Create) && (
                <Button asChild size="sm" className="gap-2">
                  <Link to={`/applications/new?participantId=${participant.id}`}>
                    <FilePlus2 className="h-3.5 w-3.5" />
                    <span>New Application</span>
                  </Link>
                </Button>
              )
            }
          />
          {participant.membershipApplications?.length ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 shadow-2xs">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80 dark:bg-slate-800/50">
                    <TableHead className="font-bold text-xs">Application / Category</TableHead>
                    <TableHead className="font-bold text-xs">Application Decision</TableHead>
                    <TableHead className="font-bold text-xs">Eligibility Decision</TableHead>
                    <TableHead className="font-bold text-xs">Proposer</TableHead>
                    <TableHead className="font-bold text-xs">Date &amp; Time</TableHead>
                    <TableHead className="font-bold text-xs text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {participant.membershipApplications.map((a, idx) => {
                    // Status and eligibility come from the real ApprovalSteps (P4b-11).
                    const steps = [...(a.approvalSteps || [])].sort((x, y) => String(x.createdAt).localeCompare(String(y.createdAt)));
                    const st = normalizeStatus(a.status);
                    const lastStep = steps[steps.length - 1];
                    const movedTo = [...steps].reverse().find((s) => s.toStatus && normalizeStatus(s.toStatus) === st && s.stepType !== 'StageRestored');
                    const displayStatus = st;
                    const detailText = {
                      EligibilityReview: 'Awaiting the Eligibility decision',
                      UnderReview: 'Awaiting Committee decision',
                      CommitteeApproved: 'Awaiting Board decision',
                      NeedsMoreInformation: `${askedByLabel(a)}. ${movedTo?.comments ? `Reason: ${movedTo.comments}` : 'Waiting for further information'}`,
                      Rejected: movedTo?.comments ? `Reason: ${movedTo.comments}` : 'Application closed',
                      Approved: `Membership granted${a.resultingMembershipNo ? ` (${a.resultingMembershipNo})` : ''}`,
                    }[st] ?? null;
                    const detailDate = lastStep?.createdAt || a.updatedAt || a.createdAt;

                    const screenings = steps.filter((s) => s.stepType === 'EligibilityScreening' && s.decision !== 'Waiting');
                    const screened = screenings[screenings.length - 1];
                    const lastOverride = steps.filter((s) => s.stepType === 'EligibilityOverride').pop();
                    const eligDecision =
                      screened?.decision === 'Approved'
                        ? lastOverride ? 'override' : 'eligible'
                        : screened?.decision === 'NotApproved'
                          ? 'noteligible'
                          : screened?.decision === 'NeedsMoreInformation'
                            ? 'needsmoreinformation'
                            : 'pending';
                    const eligNotes = lastOverride?.comments?.match(/Reason: ([\s\S]*?)\. Rules not met/)?.[1] ?? null;
                    const eligDate = screened?.createdAt;
                    const eligSteps = screenings;

                    const isExpanded = expandedAppId === a.id;

                    return (
                      <Fragment key={a.id}>
                        <TableRow className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                          <TableCell>
                            <div className="space-y-0.5">
                              <p className="font-bold text-sm text-slate-900 dark:text-white">
                                {humanize(a.categoryApplied)}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <ApplicationNumberBadge application={a} />
                                {idx === 0 && (
                                  <Chip tone="blue">
                                    Latest
                                  </Chip>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <ApplicationStatusBadge status={displayStatus} />
                              <StageTicks application={a} />
                              {detailText && (
                                <div className="text-[11px] text-slate-700 dark:text-slate-300 font-medium">
                                  {detailText}
                                </div>
                              )}
                              {detailDate && (
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {formatDateTime(detailDate)}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <EligibilityBadge status={eligDecision} notes={eligNotes} />
                              {eligDate && (
                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                  Screened: {formatDateTime(eligDate)}
                                </div>
                              )}
                              {eligSteps.length > 1 && (
                                <Chip tone="blue" className="inline-block">
                                  {eligSteps.length} screenings logged
                                </Chip>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                              {a.proposerMembershipNo || (a.isNonMemberProposer ? 'Non-Member Proposer' : '—')}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-0.5 text-xs">
                              <div className="font-medium text-slate-900 dark:text-slate-200">
                                {formatDateTime(a.submittedDate ? a.createdAt : a.createdAt)}
                              </div>
                              <span className="text-[10px] text-slate-400 block">
                                {a.status === 'Draft' ? 'Draft created' : 'Submitted timestamp'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="space-x-1.5 text-right whitespace-nowrap">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setExpandedAppId(isExpanded ? null : a.id)}
                              className="gap-1 h-8 text-xs font-semibold cursor-pointer text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="Toggle Multi-Stage Governance Audit Logs"
                            >
                              <History className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                              <span>Logs ({steps.length})</span>
                              {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            </Button>
                            <Button
                              size="sm"
                              variant={a.status === 'Draft' || a.status === 'Approved' ? 'outline' : 'default'}
                              asChild
                              className={cn(
                                'gap-1.5 h-8 text-xs font-semibold',
                                a.status === 'Submitted' || a.status === 'EligibilityReview' || a.status === 'NeedsMoreInformation' || a.status === 'UnderReview' || a.status === 'CommitteeApproved' || a.status === 'CommitteePending' || a.status === 'BoardPending'
                                  ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                                  : ''
                              )}
                            >
                              <Link to={`/applications/${a.id}`}>
                                <span>
                                  {a.status === 'Draft'
                                    ? 'Open Draft'
                                    : a.status === 'Approved'
                                    ? 'View Application'
                                    : 'Process Approvals'}
                                </span>
                                <ExternalLink className="h-3 w-3 opacity-70" />
                              </Link>
                            </Button>
                            {a.status === 'Draft' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteDraftApp(a.id)}
                                disabled={deleteDraftAppMutation.isPending}
                                className="gap-1 h-8 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
                                title="Delete Draft Application"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </Button>
                            )}
                            {(a.status === 'Approved' || a.resultingMemberId || participant.member) && (
                              <Button size="sm" asChild className="gap-1.5 h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs">
                                <Link to={`/members/${a.resultingMemberId || participant.member?.id}`}>
                                  <Award className="h-3.5 w-3.5" />
                                  <span>Member Record</span>
                                </Link>
                              </Button>
                            )}
                            {isApprovalActionable(a) && can(PERMISSIONS.Application.RecordApproval) && (
                              <RowActions label={`Actions for ${humanize(a.categoryApplied)} application`}>
                                <DropdownMenuItem onSelect={() => setApprovalTarget(a)}>
                                  Record approval
                                </DropdownMenuItem>
                              </RowActions>
                            )}
                          </TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow className="bg-slate-50/80 dark:bg-slate-900/60 hover:bg-slate-50/80 dark:hover:bg-slate-900/60">
                            <TableCell colSpan={6} className="p-4 space-y-3">
                              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                                <div className="flex items-center gap-2">
                                  <History className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                                  <span className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                                    Full Governance Deliberations &amp; Audit Trail History
                                  </span>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setExpandedAppId(null)}
                                  className="h-6 text-[11px] text-slate-500 hover:text-slate-800"
                                >
                                  Close History
                                </Button>
                              </div>

                              <AuditLogGroups steps={steps} />
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <EmptyState
              title="No applications yet"
              description="Start a membership application for this participant."
              action={
                can(PERMISSIONS.Application.Create) && (
                  <Button asChild size="sm" className="mt-3 gap-2">
                    <Link to={`/applications/new?participantId=${participant.id}`}>
                      <FilePlus2 className="h-3.5 w-3.5" />
                      <span>Create Application</span>
                    </Link>
                  </Button>
                )
              }
            />
          )}
        </TabsContent>

        <TabsContent value="documents">
          <TabHeader title="Documents & Verification Vault" />
          <div className="mb-4 empty:hidden">
            <MissingDetailsCard
              participantId={participant.id}
              applicationId={(participant.membershipApplications ?? []).find((a) => !['Approved', 'Rejected'].includes(normalizeStatus(a.status)))?.id}
              testId="documents-missing"
              idPrefix="documents-"
            />
          </div>
          <ParticipantDocumentsTab participant={participant} onUpdated={() => refetch()} canManage={canManage} />
        </TabsContent>

        {(participant.type === 'Association' || participant.type === 'Organisation') && (
          <TabsContent value="roster">
            <AffiliatedRosterTab
              participant={participant}
              onOpenImportModal={() => setIsAssociationBulkImportOpen(true)}
              onExportRoster={handleExportRoster}
              isExportingRoster={isExportingRoster}
            />
          </TabsContent>
        )}
      </Tabs>
      {approvalTarget && (
        <QuickApprovalDialog
          applicationId={approvalTarget.id}
          applicantName={participant.displayName}
          open
          onOpenChange={(open) => !open && setApprovalTarget(null)}
        />
      )}



      {/* Association Roster Bulk Import Modal */}
      <BulkImportModal
        isOpen={isAssociationBulkImportOpen}
        onClose={() => setIsAssociationBulkImportOpen(false)}
        parentParticipant={participant}
        onSuccess={() => {
          refetch();
        }}
      />

      {/* ========================================================================= */}
      {/* PERMANENT PARTICIPANT DELETION CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Permanently Delete Participant?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Critical database purge action
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-900 dark:text-rose-300 space-y-2">
              <div className="font-bold flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Critical Warning: Irreversible Database Purge</span>
              </div>
              <p className="leading-relaxed">
                Deleting <strong>{participant.displayName}</strong> ({participant.identifier}) will <strong>permanently purge</strong> this entity from the database and the entire Chamber ERP system, including all business profiles, applications, and membership billing records.
              </p>
              <p className="font-semibold text-rose-800 dark:text-rose-300">
                This action cannot be undone. Are you absolutely sure you want to permanently delete this participant?
              </p>
            </div>

            <form onSubmit={handleDeleteParticipant} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Reason for Deletion * <span className="font-normal text-slate-400">(Required for Audit Trail)</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="e.g. Duplicate account entered by mistake / Formally requested revocation / Terminated by Chamber Council"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
                />
                {/* P6b-5: quick reason */}
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {['Entered by mistake'].map((q) => (
                    <button
                      key={q}
                      type="button"
                      data-testid="quick-reason"
                      onClick={() => setDeleteReason(q)}
                      className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  A permanent audit record of this deletion (including this reason, administrator identity, and timestamp) will be retained on the Dashboard Overview for governance and audit verification.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteModalOpen(false)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  loading={isDeleting}
                  disabled={!deleteReason.trim()}
                  size="sm"
                  className="rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Yes, Permanently Delete
                </LoadingButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Direct Affiliate to Full Chamber Member Upgrade Modal */}
      <UpgradeAffiliateModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        participant={participant}
        onSuccess={() => {
          refetch();
        }}
      />
    </div>
  );
}
