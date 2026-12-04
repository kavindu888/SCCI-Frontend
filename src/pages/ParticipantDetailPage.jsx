import { Fragment, useState, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DetailSkeleton, EmptyState, ErrorState, InfoItem, PageHeader, StatusBadge } from '@/components/common/Common';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { FormDialog } from '@/components/common/FormDialog';
import { RowActions } from '@/components/common/RowActions';
import QuickApprovalDialog from '@/components/applications/QuickApprovalDialog';
import BusinessProfileForm from '@/components/participants/BusinessProfileForm';
import BusinessProfileList from '@/components/participants/BusinessProfileList';
import RepresentativeForm from '@/components/participants/RepresentativeForm';
import SpecialWingsManager from '@/components/participants/SpecialWingsManager';
import EditParticipantDialog from '@/components/participants/EditParticipantDialog';
import DocumentPreviewModal from '@/components/common/DocumentPreviewModal';
import OfficialDataSheetModal from '@/components/participants/OfficialDataSheetModal';
import BulkImportModal from '@/components/participants/BulkImportModal';
import AffiliatedRosterTab from '@/components/participants/AffiliatedRosterTab';
import ParticipantDocumentsTab from '@/components/participants/ParticipantDocumentsTab';
import ParticipantBillingLedgerTab from '@/components/participants/ParticipantBillingLedgerTab';
import UpgradeAffiliateModal from '@/components/participants/UpgradeAffiliateModal';
import MembershipStandingBadge, { resolveMembershipStanding } from '@/components/participants/MembershipStandingBadge';
import { downloadDocument } from '@/components/applications/DocumentChecklist';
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
  Clock,
  ShieldAlert,
  XCircle,
  FilePlus2,
  Award,
  ChevronDown,
  ChevronUp,
  History,
  Eye,
  Camera,
  FileText,
  FileCheck2,
  ShieldCheck,
  Building2,
  FileSpreadsheet,
  Download,
  Upload,
  UserCheck,
  AlertTriangle,
  AlertCircle,
  X,
  Sparkles,
} from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useParticipant, useToggleParticipantStatus, useDeleteRepresentative, useUpdateParticipant } from '@/hooks/useParticipants';
import { useDeleteDraftApplication } from '@/hooks/useMembershipApplications';
import { formatDate, formatDateTime, humanize, getApplicationTrackingId } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { PERMISSIONS } from '@/lib/permissions';
import { isApprovalActionable } from '@/lib/quickActions';
import { registrationLabel, registrationValue } from '@/lib/codes';

function EligibilityBadge({ status, notes }) {
  const norm = (status || 'Pending').toLowerCase().replace(/\s+/g, '');
  let badgeClasses = 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-800/60';
  let label = 'Pending Screening';
  let Icon = Clock;

  if (norm === 'eligible') {
    badgeClasses = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60';
    label = 'Eligible';
    Icon = CheckCircle2;
  } else if (norm === 'needsmoreinformation') {
    badgeClasses = 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400 border-sky-200 dark:border-sky-800/60';
    label = 'Needs More Info';
    Icon = ShieldAlert;
  } else if (norm === 'noteligible' || norm === 'ineligible' || norm === 'rejected') {
    badgeClasses = 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border-rose-200 dark:border-rose-800/60';
    label = 'Not Eligible';
    Icon = XCircle;
  }

  return (
    <div className="space-y-1">
      <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border', badgeClasses)}>
        <Icon className="h-3 w-3 shrink-0" />
        <span>{label}</span>
      </span>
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
  const [activeDoc, setActiveDoc] = useState(null);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);

  const updateMutation = useUpdateParticipant(p.id);
  const photoInputRef = useRef(null);
  const nicInputRef = useRef(null);
  const passportInputRef = useRef(null);

  const openDocument = (doc) => {
    setActiveDoc(doc);
    setIsDocModalOpen(true);
  };

  const handleFileUpload = (field, e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        updateMutation.mutate({ [field]: reader.result });
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    }
  };

  const handleDeleteDoc = (field, label) => {
    if (window.confirm(`Are you sure you want to remove the ${label}? You can upload a new one anytime.`)) {
      updateMutation.mutate({ [field]: '' });
    }
  };

  // Compile list of available isolated documents
  const primaryBusiness = p.businessProfiles?.find((b) => b.isPrimary) || p.businessProfiles?.[0];

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6">
          {/* Avatar / Photo preview for Individual */}
          {ind && ind.memberPictureUrl ? (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-4">
                <img
                  src={ind.memberPictureUrl}
                  alt={p.displayName}
                  className="h-16 w-16 rounded-full object-cover border-2 border-blue-500 shadow-md cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() =>
                    openDocument({
                      title: 'Member Official Photograph',
                      url: ind.memberPictureUrl,
                      participantName: p.displayName,
                      identifier: p.identifier,
                      type: 'image/jpeg',
                    })
                  }
                />
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    {p.displayName}
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                      Photo Attached
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Click photo to open full-resolution in-browser preview
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={photoInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload('memberPictureUrl', e)}
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 text-xs h-8 text-blue-600 dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={updateMutation.isPending}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Change Photo
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 text-xs h-8 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  onClick={() => handleDeleteDoc('memberPictureUrl', 'official photograph')}
                  disabled={updateMutation.isPending}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Photo
                </Button>
              </div>
            </div>
          ) : ind ? (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-dashed border-slate-300 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                  <Camera className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    No Official Member Photograph
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Upload portrait photograph for official member certificates & badges
                  </p>
                </div>
              </div>
              <div>
                <input
                  type="file"
                  ref={photoInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload('memberPictureUrl', e)}
                />
                <Button
                  size="sm"
                  className="gap-1.5 text-xs h-8 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={updateMutation.isPending}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Photo
                </Button>
              </div>
            </div>
          ) : null}

          {/* Official Identity & Regulatory Documents (NIC / Passport) */}
          {ind && (
            <div className="mb-6 grid gap-3 sm:grid-cols-2">
              {/* NIC Document Card */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        National Identity Card (NIC)
                      </span>
                      {ind.nicDocumentUrl || p.nicDocumentUrl ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200">
                          Attached
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200">
                          Pending
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                      NIC: {ind.nic || 'Not recorded'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {(ind.nicDocumentUrl || p.nicDocumentUrl) && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs text-blue-600 dark:text-cyan-400 hover:underline gap-1 cursor-pointer"
                        onClick={() =>
                          openDocument({
                            title: `NIC Document - ${p.displayName}`,
                            url: ind.nicDocumentUrl || p.nicDocumentUrl,
                            participantName: p.displayName,
                            identifier: ind.nic || p.identifier,
                            type: (ind.nicDocumentUrl || p.nicDocumentUrl)?.startsWith('data:application/pdf') ? 'application/pdf' : 'image/png',
                          })
                        }
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs text-emerald-600 dark:text-emerald-400 hover:underline gap-1 cursor-pointer"
                        onClick={() =>
                          downloadDocument({
                            title: `NIC_${ind.nic || p.identifier}`,
                            url: ind.nicDocumentUrl || p.nicDocumentUrl,
                            participantName: p.displayName,
                            identifier: ind.nic || p.identifier,
                          })
                        }
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </Button>
                    </>
                  )}
                  <input
                    type="file"
                    ref={nicInputRef}
                    accept=".pdf,image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload('nicDocumentUrl', e)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1 cursor-pointer"
                    onClick={() => nicInputRef.current?.click()}
                    disabled={updateMutation.isPending}
                  >
                    <Upload className="h-3 w-3" />
                    {ind.nicDocumentUrl || p.nicDocumentUrl ? 'Change' : 'Upload'}
                  </Button>
                </div>
              </div>

              {/* Passport Document Card */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0">
                    <FileCheck2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Passport / Travel Copy
                      </span>
                      {ind.passportDocumentUrl ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200">
                          Attached
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 border border-slate-200">
                          Optional
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      Foreign travel and trade credentials
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {ind.passportDocumentUrl && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs text-blue-600 dark:text-cyan-400 hover:underline gap-1 cursor-pointer"
                        onClick={() =>
                          openDocument({
                            title: `Passport Copy - ${p.displayName}`,
                            url: ind.passportDocumentUrl,
                            participantName: p.displayName,
                            identifier: p.identifier,
                            type: ind.passportDocumentUrl?.startsWith('data:application/pdf') ? 'application/pdf' : 'image/png',
                          })
                        }
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs text-emerald-600 dark:text-emerald-400 hover:underline gap-1 cursor-pointer"
                        onClick={() =>
                          downloadDocument({
                            title: `Passport_${p.identifier}`,
                            url: ind.passportDocumentUrl,
                            participantName: p.displayName,
                            identifier: p.identifier,
                          })
                        }
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </Button>
                    </>
                  )}
                  <input
                    type="file"
                    ref={passportInputRef}
                    accept=".pdf,image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload('passportDocumentUrl', e)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1 cursor-pointer"
                    onClick={() => passportInputRef.current?.click()}
                    disabled={updateMutation.isPending}
                  >
                    <Upload className="h-3 w-3" />
                    {ind.passportDocumentUrl ? 'Change' : 'Upload'}
                  </Button>
                </div>
              </div>
            </div>
          )}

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
            <InfoItem label="Email">{p.email}</InfoItem>
            <InfoItem label="District">{p.district || primaryBusiness?.district || 'Ratnapura'}</InfoItem>
            <InfoItem label="DS Division">{p.dsDivision || primaryBusiness?.dsDivision || '—'}</InfoItem>
            <InfoItem label="GN Division (Grama Niladhari Vasama)">{p.gnDivision || primaryBusiness?.gnDivision || '—'}</InfoItem>
            <InfoItem label="Address">{p.address}</InfoItem>
            {ind && (
              <>
                <InfoItem label="Title">{ind.title}</InfoItem>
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

      {/* In-Browser Document Preview Modal */}
      <DocumentPreviewModal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
        doc={activeDoc}
      />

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
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                      1st Gen
                    </span>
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
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    1st Gen
                  </span>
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
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                    2nd Gen
                  </span>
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
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                        2nd Gen
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200">
                        {child.relationship || `${child.childRole || 'Affiliate'} (2nd Gen)`}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-cyan-100 text-cyan-800 dark:bg-cyan-900/60 dark:text-cyan-200">
                        Youth Business Club
                      </span>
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
                    <MembershipStandingBadge participant={participant} size="sm" />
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
                  className="gap-1.5 text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white cursor-pointer shadow-xs rounded-xl"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Upgrade to Chamber Member</span>
                </Button>
              )}
            </div>

            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <InfoItem label="SCCI Code">{participant.scciCode || '—'}</InfoItem>
              <InfoItem label={registrationLabel(participant.type)}>{registrationValue(participant.identifier)}</InfoItem>
              <InfoItem label="Standing Classification">{standing.label}</InfoItem>
              <InfoItem label="Record Type">{humanize(participant.type)}</InfoItem>
              <InfoItem label="Account Status">{participant.isActive !== false ? 'Active' : 'Deactivated'}</InfoItem>
              <InfoItem label="Enrolled Wings / Forums">
                {participant.wingEnrollments?.length > 0
                  ? participant.wingEnrollments.map((w) => humanize(w.wingType)).join(', ')
                  : 'General Register'}
              </InfoItem>
              <InfoItem label="Registered Date">{formatDate(participant.createdAt)}</InfoItem>
              <InfoItem label="Applications Count">{participant.membershipApplications?.length ?? 0}</InfoItem>
              <InfoItem label="Registered Businesses">{participant.businessProfiles?.length ?? 0}</InfoItem>
            </dl>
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
                  <StatusBadge status={member.status || 'Active'} />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Official SCCI Membership Record
                </p>
              </div>
            </div>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InfoItem label="Membership No.">{member.membershipNo}</InfoItem>
            <InfoItem label="Category">{humanize(member.category)}</InfoItem>
            <InfoItem label="Role">{member.role || 'Member'}</InfoItem>
            <InfoItem label="Joined Date">{formatDate(member.joinDate)}</InfoItem>
            <InfoItem label="Status">
              <StatusBadge status={member.status || 'Active'} />
            </InfoItem>
            <InfoItem label="Valid Until">
              <span className={cn('font-semibold', member.validUntil && new Date(member.validUntil) < new Date() ? 'text-rose-600 font-bold' : 'text-slate-900 dark:text-white')}>
                {member.validUntil ? formatDate(member.validUntil) : 'Continuous / Not Set'}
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
        </CardContent>
      </Card>
    </div>
  );
}

export default function ParticipantDetailPage() {
  const { id } = useParams();
  const { data: participant, isLoading, isError, refetch } = useParticipant(id);
  const { can } = useCurrentUser();
  const [approvalTarget, setApprovalTarget] = useState(null); // application whose quick approval dialog is open
  const [expandedAppId, setExpandedAppId] = useState(null);
  const [isDataSheetModalOpen, setIsDataSheetModalOpen] = useState(false);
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
  const deleteDraftAppMutation = useDeleteDraftApplication(undefined, {
    onSuccess: () => refetch(),
  });

  const handleDeleteDraftApp = (appId) => {
    if (window.confirm('Are you sure you want to permanently delete this draft application?')) {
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
      alert('Failed to export roster: ' + (err.message || 'Server error'));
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

  return (
    <div>
      <PageHeader
        title={participant.displayName}
        description={`${participant.type} · ${participant.scciCode || 'No SCCI code'} · ${registrationLabel(participant.type)}: ${registrationValue(participant.identifier)}`}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {/* Club Affiliate Direct Upgrade Button (ONLY shown for club affiliates) */}
            {isClubAffiliate && canManage && (
              <Button
                type="button"
                size="sm"
                onClick={() => setIsUpgradeModalOpen(true)}
                className="h-8 text-xs font-bold gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xs rounded-xl cursor-pointer"
                title="Upgrade this Club Affiliate directly to Full Chamber Membership"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Upgrade to Chamber Member</span>
              </Button>
            )}

            {/* Official Comprehensive Data Sheet PDF Generator (Available for Individual, Corporate & Association) */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDataSheetModalOpen(true)}
              className="h-8 text-xs gap-1.5 font-semibold border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer shadow-xs"
              title="Download official comprehensive PDF data sheet containing all saved details"
            >
              <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
              <span>Download Data Sheet (PDF)</span>
            </Button>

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

            {/* Active / Inactive Status Badge */}
            <span
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold tracking-wide flex items-center gap-1.5",
                participant.isActive !== false
                  ? "border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300"
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", participant.isActive !== false ? "bg-emerald-500" : "bg-rose-500")} />
              {participant.isActive !== false ? 'Active' : 'Inactive'}
            </span>

            {/* Precise Membership Standing Badge */}
            <MembershipStandingBadge participant={participant} size="lg" />

            {canManage && (<>
            {/* Toggle Status Button */}
            <Button
              variant="outline"
              size="sm"
              className={cn("h-8 text-xs gap-1.5", participant.isActive !== false ? "text-amber-600 hover:text-amber-700 hover:bg-amber-50" : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50")}
              onClick={() => {
                const targetStatus = participant.isActive === false;
                if (window.confirm(`Are you sure you want to ${targetStatus ? 'activate' : 'deactivate'} participant "${participant.displayName}"?`)) {
                  toggleStatusMutation.mutate(targetStatus);
                }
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
              onClick={() => {
                setDeleteReason('');
                setDeleteModalOpen(true);
              }}
              title="Permanently purge participant from the database"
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
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-purple-500/10 border border-blue-200 dark:border-blue-800/60 shadow-xs flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Enrolled as Specialized Club Affiliate ({participant.wingEnrollments?.[0]?.wingType ? humanize(participant.wingEnrollments[0].wingType) : 'Affiliate'})</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                  Affiliate Standing
                </span>
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                This participant is registered via a specialized club forum. An operator can upgrade them directly to Full Chamber Membership with auto-filled profile details and permanent member number.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setIsUpgradeModalOpen(true)}
            className="h-8 text-xs font-bold gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xs rounded-xl cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Upgrade to Chamber Member</span>
          </Button>
        </div>
      )}

      {/* Renewal Overdue Alert Banner */}
      {standing.key === 'renewal_overdue' && (
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-rose-500/10 border border-amber-300 dark:border-amber-800 shadow-xs flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <span>Chamber Membership Renewal Overdue</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-300">
                  Subscription / Validity Lapsed
                </span>
              </h4>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                This member has an outstanding annual subscription or their membership validity tenure has expired. Please check the <strong>Billing &amp; Ledger</strong> tab to record subscription settlement or issue renewal.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Application In Progress Notice */}
      {standing.key === 'application_pending' && (
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-yellow-500/10 via-amber-500/10 to-sky-500/10 border border-yellow-300 dark:border-yellow-800 shadow-xs flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-yellow-500 text-slate-900 flex items-center justify-center shrink-0 shadow-xs">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Chamber Membership Application Under Review</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-100 text-yellow-800 dark:bg-yellow-900/60 dark:text-yellow-200 border border-yellow-300">
                  Intake In Progress
                </span>
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                This participant has an active Chamber application pending review or council decision. Visit the <strong>Applications</strong> tab to view progress and committee minutes.
              </p>
            </div>
          </div>
        </div>
      )}

      <Tabs defaultValue={participant.member ? "membership" : "profile"}>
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
            <span>Documents ({
              (participant.businessProfiles?.filter((b) => b.brDocumentUrl).length || 0) +
              (participant.individualProfile?.nicDocumentUrl || participant.nicDocumentUrl ? 1 : 0) +
              (participant.membershipApplications?.reduce((acc, a) => acc + (a.supportingDocuments?.length || 0), 0) || 0)
            })</span>
          </TabsTrigger>
          {(participant.type === 'Association' || participant.type === 'Organisation') && (
            <TabsTrigger value="roster" className="gap-1.5 text-blue-700 dark:text-sky-400 font-semibold">
              <Users className="h-3.5 w-3.5" />
              <span>{participant.type === 'Organisation' ? 'Staff & Employees' : 'Affiliated Roster'} ({participant.affiliatedRoster?.length ?? 0})</span>
            </TabsTrigger>
          )}
          <TabsTrigger value="applications">Applications</TabsTrigger>
        </TabsList>

        <TabsContent value="membership">
          <MembershipTab
            member={participant.member}
            participant={participant}
            onOpenUpgrade={() => setIsUpgradeModalOpen(true)}
          />
        </TabsContent>

        <TabsContent value="profile">
          <ProfileTab participant={participant} />
        </TabsContent>

        <TabsContent value="businesses">
          <TabHeader
            title="Businesses"
            action={
              can(PERMISSIONS.BusinessProfile.Register) && (
                <FormDialog title="Add business" wide trigger={<Button>Add Business</Button>}>
                  {(close) => <BusinessProfileForm participantId={participant.id} onSuccess={close} />}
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
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                    <UserCheck className="h-3 w-3" />
                                    Participant (Self)
                                  </span>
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
                                  onClick={() => {
                                    if (window.confirm(`Remove representative "${r.name}"?`)) {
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
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
                                <ShieldCheck className="h-3 w-3" />
                                {proposerInfo.isNonMemberProposer ? 'Institutional Sponsor' : 'Chamber Proposer'}
                              </span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                Endorsement Recorded
                              </span>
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
                    const steps = a.approvalSteps || [];
                    const commSteps = steps.filter((s) => s.stepType === 'MembershipDevelopmentCommittee' || s.stepType === 'Committee');
                    const bSteps = steps.filter((s) => s.stepType === 'BoardOfDirectors' || s.stepType === 'Board');
                    const eligSteps = steps.filter((s) => s.stepType === 'EligibilityScreening' || s.stepType === 'Eligibility');
                    const latestComm = commSteps[commSteps.length - 1];
                    const latestB = bSteps[bSteps.length - 1];
                    const latestElig = eligSteps[eligSteps.length - 1];

                    let displayStatus = a.status;
                    let detailText = null;
                    let detailDate = null;

                    if (a.status === 'Approved') {
                      displayStatus = 'Approved';
                      detailText = 'Membership Granted & Active';
                      detailDate = a.updatedAt;
                    } else if (a.status === 'Rejected') {
                      displayStatus = 'Rejected';
                      detailText = 'Governance Rejected';
                      detailDate = latestB?.createdAt || latestComm?.createdAt || a.updatedAt;
                    } else if (a.status === 'BoardApproved' || latestB?.decision === 'Approved') {
                      displayStatus = 'BoardApproved';
                      detailText = `Board: Approved • Ref: ${latestB?.meetingNo || 'Recorded'}`;
                      detailDate = latestB?.createdAt || a.updatedAt;
                    } else if (a.status === 'BoardPending' || latestB?.decision === 'Pending') {
                      displayStatus = 'BoardPending';
                      detailText = `Board: Pending • Ref: ${latestB?.meetingNo || 'Deliberation'}`;
                      detailDate = latestB?.createdAt || a.updatedAt;
                    } else if (a.status === 'CommitteeApproved' || latestComm?.decision === 'Approved') {
                      displayStatus = 'CommitteeApproved';
                      detailText = `Committee: Approved • Ref: ${latestComm?.meetingNo || 'Recorded'}`;
                      detailDate = latestComm?.createdAt || a.updatedAt;
                    } else if (a.status === 'CommitteePending' || latestComm?.decision === 'Pending') {
                      displayStatus = 'CommitteePending';
                      detailText = `Committee: Pending • Ref: ${latestComm?.meetingNo || 'Deliberation'}`;
                      detailDate = latestComm?.createdAt || a.updatedAt;
                    } else if (a.status === 'UnderReview') {
                      if (latestComm) {
                        displayStatus = latestComm.decision === 'Pending' ? 'CommitteePending' : 'UnderReview';
                        detailText = `Committee: ${latestComm.decision} • Ref: ${latestComm.meetingNo || '-'}`;
                        detailDate = latestComm.createdAt;
                      } else {
                        displayStatus = 'UnderReview';
                        detailText = 'Awaiting Committee Review';
                        detailDate = a.updatedAt;
                      }
                    } else {
                      displayStatus = a.status;
                      detailDate = a.createdAt;
                    }

                    const eligDecision = latestElig?.decision || a.eligibility || 'Pending';
                    const eligNotes = latestElig?.comments || a.eligibilityNotes;
                    const eligDate = latestElig?.createdAt || a.updatedAt;

                    const effectiveEligLogs = eligSteps.length > 0 ? eligSteps : (a.eligibility ? [{
                      id: 'init-elig',
                      meetingNo: 'Desk Screening',
                      decision: a.eligibility,
                      comments: a.eligibilityNotes,
                      createdAt: a.updatedAt || a.createdAt,
                    }] : []);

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
                                {(() => {
                                  const tracking = getApplicationTrackingId(a);
                                  return (
                                    <span
                                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider ${
                                        tracking.type === 'member'
                                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                          : 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/30'
                                      }`}
                                      title={
                                        tracking.type === 'member'
                                          ? 'Official Permanent SCCI Member ID'
                                          : 'Official Application Request Tracking Reference (Replaces with Member ID upon Governance Approval)'
                                      }
                                    >
                                      {tracking.label}: {tracking.id}
                                    </span>
                                  );
                                })()}
                                {idx === 0 && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-sky-300">
                                    Latest
                                  </span>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <StatusBadge status={displayStatus} />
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
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                Screened: {formatDateTime(eligDate)}
                              </div>
                              {eligSteps.length > 1 && (
                                <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-sky-300">
                                  {eligSteps.length} screenings logged
                                </span>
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
                              <span>Logs ({steps.length || (a.eligibility ? 1 : 0)})</span>
                              {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            </Button>
                            <Button
                              size="sm"
                              variant={a.status === 'Draft' || a.status === 'Approved' ? 'outline' : 'default'}
                              asChild
                              className={cn(
                                'gap-1.5 h-8 text-xs font-semibold',
                                a.status === 'Submitted' || a.status === 'UnderReview' || a.status === 'CommitteeApproved' || a.status === 'CommitteePending' || a.status === 'BoardPending'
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

                              <div className="grid gap-3 lg:grid-cols-3">
                                {/* 1. Eligibility Screening Table */}
                                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-2xs space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-blue-900 dark:text-blue-300 uppercase">
                                      1. Eligibility Screening
                                    </span>
                                    <span className="text-[10px] text-slate-400">{effectiveEligLogs.length} logs</span>
                                  </div>
                                  {effectiveEligLogs.length > 0 ? (
                                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                      {effectiveEligLogs.map((s, sIdx) => (
                                        <div key={s.id || sIdx} className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-[11px] space-y-1">
                                          <div className="flex items-center justify-between gap-1">
                                            <span className="font-mono font-medium">{s.meetingNo || 'Desk Screening'}</span>
                                            <StatusBadge status={s.decision} />
                                          </div>
                                          <div className="text-[10px] text-slate-400 font-mono">{formatDateTime(s.createdAt)}</div>
                                          {s.comments && <p className="text-slate-600 dark:text-slate-300 italic text-[10px] mt-0.5">"{s.comments}"</p>}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-slate-400 py-2">No eligibility determinations recorded yet.</p>
                                  )}
                                </div>

                                {/* 2. Committee Deliberations Table */}
                                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-2xs space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-indigo-900 dark:text-indigo-300 uppercase">
                                      2. Committee Deliberations
                                    </span>
                                    <span className="text-[10px] text-slate-400">{commSteps.length} logs</span>
                                  </div>
                                  {commSteps.length > 0 ? (
                                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                      {commSteps.map((s) => (
                                        <div key={s.id} className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-[11px] space-y-1">
                                          <div className="flex items-center justify-between gap-1">
                                            <span className="font-mono font-semibold text-slate-900 dark:text-white">{s.meetingNo || 'Deliberation'}</span>
                                            <StatusBadge status={s.decision} />
                                          </div>
                                          <div className="flex items-center justify-between text-[10px] text-slate-400">
                                            <span>Meeting: {formatDate(s.meetingDate)}</span>
                                            <span className="font-mono">{formatDateTime(s.createdAt)}</span>
                                          </div>
                                          {s.comments && <p className="text-slate-600 dark:text-slate-300 italic text-[10px] mt-0.5">"{s.comments}"</p>}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-slate-400 py-2">No committee review recorded yet.</p>
                                  )}
                                </div>

                                {/* 3. Board of Directors Table */}
                                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-2xs space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300 uppercase">
                                      3. Board Governance
                                    </span>
                                    <span className="text-[10px] text-slate-400">{bSteps.length} logs</span>
                                  </div>
                                  {bSteps.length > 0 ? (
                                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                      {bSteps.map((s) => (
                                        <div key={s.id} className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-[11px] space-y-1">
                                          <div className="flex items-center justify-between gap-1">
                                            <span className="font-mono font-semibold text-slate-900 dark:text-white">{s.meetingNo || 'Deliberation'}</span>
                                            <StatusBadge status={s.decision} />
                                          </div>
                                          <div className="flex items-center justify-between text-[10px] text-slate-400">
                                            <span>Meeting: {formatDate(s.meetingDate)}</span>
                                            <span className="font-mono">{formatDateTime(s.createdAt)}</span>
                                          </div>
                                          {s.comments && <p className="text-slate-600 dark:text-slate-300 italic text-[10px] mt-0.5">"{s.comments}"</p>}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-slate-400 py-2">
                                      No Board of Directors review recorded yet.
                                    </p>
                                  )}
                                </div>
                              </div>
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
          <ParticipantDocumentsTab participant={participant} onUpdated={() => refetch()} />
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

      {/* Official Data Sheet Modal */}
      <OfficialDataSheetModal
        isOpen={isDataSheetModalOpen}
        onClose={() => setIsDataSheetModalOpen(false)}
        participant={participant}
      />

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
