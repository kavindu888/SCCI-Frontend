import { useState, useEffect, useRef } from 'react';
import { UserAccountsPanel } from '@/components/admin/UserAccountsPanel';
import LegacyBoardApprovedPanel from '@/components/admin/LegacyBoardApprovedPanel';
import SettingsSectionPanel from '@/components/settings/SettingsSectionPanel';
import ScaleSettingsPanel from '@/components/settings/ScaleSettingsPanel';
import LifecycleRunPanel from '@/components/settings/LifecycleRunPanel';
import MasterListsPanel from '@/components/settings/MasterListsPanel';
import { HistoryPanel } from '@/components/settings/SettingsSectionPanel';
import {
  ALERT_FIELDS, CHAMBER_FIELDS, LIFECYCLE_FIELDS, MEMBERSHIP_FIELDS, SIGNATORY_FIELDS, YOUTH_COUNT_LABELS, LIFECYCLE_COUNT_LABELS, YOUTH_FIELDS,
  chamberWarning, signatoriesWarning,
} from '@/components/settings/settingsFields';
import {
  Award,
  Building2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Sliders,
  User,
  Users,
  CreditCard,
  Plus,
  Trash2,
  Edit3,
  X,
  BarChart3,
  Sparkles,
  Eye,
  EyeOff,
  Camera,
  Upload,
  Check,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { verifyPassword } from '@/api/auth.api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingButton } from '@/components/common/LoadingButton';
import { PageHeader, TableSkeleton } from '@/components/common/Common';
import FolderTabs from '@/components/dashboard/FolderTabs';
import SectionPills from '@/components/settings/SectionPills';
import {
  useAdminSettings,
  useUpdateAdminSettings,
  useFeeSettings,
  useUpdateFeeSettings,
  useDeleteFeeSchedule,
  FEE_SETTINGS_KEY,
} from '@/hooks/useAdminSettings';
import { setStoredAvatar } from '@/lib/auth';
import {
  toggleFeeSchedule,
  getBilledFees,
} from '@/api/adminSettings.api';
import { validateEmail, validateSriLankanPhone } from '@/lib/validation';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { useChamber } from '@/hooks/useChamber';
import { useSettingsHistory } from '@/hooks/useSettings';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Chip, chipTone } from '@/components/common/Chip';
import { askConfirm } from '@/components/common/AppDialog';

// P6-5: the same fee schedule year range as the API (FeeYears in SCCI-Backend/Services/FeeService.cs).
const FEE_YEAR_MIN = 2020;
const FEE_YEAR_MAX = 2100;

const CATEGORY_DEFINITIONS = [
  // 3 Main Categories (Strictly 3 Tiers)
  { value: 'IndividualNormal', label: 'Individual (General Membership)', group: 'Category', badge: 'Main Tier' },
  { value: 'Corporate', label: 'Corporate Enterprise', group: 'Category', badge: 'Main Tier' },
  { value: 'IndividualWomen', label: 'Individual (Women Entrepreneurs)', group: 'Category', badge: 'Main Tier' },
  { value: 'Association', label: 'Trade Association & Guild', group: 'Category', badge: 'Main Tier' },
  { value: 'ApprovedAssociation', label: 'Approved Trade Association', group: 'Category', badge: 'Main Tier' },
  // 4 Wings / Clubs
  { value: 'YouthBusinessClub', label: 'Youth Business Club', group: 'Club', badge: 'Club Wing' },
  { value: 'WomensWing', label: "Women Entrepreneurs' Wing", group: 'Club', badge: 'Club Wing' },
  { value: 'DifferentlyAbledNetwork', label: 'Differently-Abled Business Network', group: 'Club', badge: 'Club Wing' },
  { value: 'LifeMember', label: 'Life Members Wing', group: 'Club', badge: 'Club Wing' },
];

const CATEGORY_NAMES = {
  IndividualNormal: 'Individual (General Membership)',
  IndividualWomen: 'Individual (Women Entrepreneurs)',
  Corporate: 'Corporate Enterprise',
  Association: 'Trade Association & Guild',
  ApprovedAssociation: 'Approved Trade Association',
  YouthBusinessClub: 'Youth Business Club',
  WomensWing: "Women Entrepreneurs' Wing",
  DifferentlyAbledNetwork: 'Differently-Abled Network',
  LifeMember: 'Life Members Wing',
};

// Real-time password evaluation
function evaluatePasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: 'Not Entered', color: 'bg-slate-200 dark:bg-slate-700', text: 'text-slate-600 dark:text-slate-400', width: '0%' };
  let criteriaMet = 0;
  if (pwd.length >= 8) criteriaMet++;
  if (/[A-Z]/.test(pwd)) criteriaMet++;
  if (/[a-z]/.test(pwd)) criteriaMet++;
  if (/[0-9]/.test(pwd)) criteriaMet++;
  if (/[^A-Za-z0-9]/.test(pwd)) criteriaMet++;

  if (criteriaMet <= 2) return { score: criteriaMet, label: 'Weak', color: 'bg-[#C2362F]', text: 'text-[#C2362F]', width: '25%' };
  if (criteriaMet === 3) return { score: criteriaMet, label: 'Moderate', color: 'bg-[#D9A021]', text: 'text-[#b8861a]', width: '50%' };
  if (criteriaMet === 4) return { score: criteriaMet, label: 'Strong', color: 'bg-[#2563EB]', text: 'text-[#2563EB]', width: '75%' };
  return { score: criteriaMet, label: 'Enterprise Grade', color: 'bg-gradient-to-r from-[#2F9E44] to-[#1BA3C6]', text: 'text-[#2F9E44]', width: '100%' };
}

export default function AdminSettingsPage() {
  const { data, isLoading, isError, refetch } = useAdminSettings();
  const { name: chamberDisplayName } = useChamber(); // P5-6
  const updateMutation = useUpdateAdminSettings();
  const { data: feeData, refetch: refetchFees } = useFeeSettings();
  const updateFeeMutation = useUpdateFeeSettings({ ownMessages: true });
  const queryClient = useQueryClient();
  const { data: feeHistory } = useSettingsHistory('Fees'); // P5-7: last changed + change history of the fee table
  const [showFeeHistory, setShowFeeHistory] = useState(false);
  const [scheduleError, setScheduleError] = useState('');
  const deleteFeeScheduleMutation = useDeleteFeeSchedule();
  const { data: billedFees } = useQuery({ queryKey: [...FEE_SETTINGS_KEY, 'billed'], queryFn: getBilledFees });

  const fileInputRef = useRef(null);

  // Active Sub-Navigation Tab
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'security' | 'metadata' | 'fees' | 'scale' | 'policy' | 'signatories' | 'users'

  // Admin Profile Form
  const [profileForm, setProfileForm] = useState({
    username: '',
    displayName: '',
    email: '',
    phone: '',
    avatarUrl: '',
  });

  // Password & Security Hub Form
  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  // Step 1 of the password change: the current password must be verified before the new-password fields appear.
  const [currentVerified, setCurrentVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Background action states

  // Fee Form & Schedule Modal
  const [scheduleModal, setScheduleModal] = useState({
    isOpen: false,
    isEditing: false,
    category: 'IndividualNormal',
    year: new Date().getFullYear(),
    entranceFee: '',
    annualFee: '',
    effectiveFrom: '',
    isActive: true,
    billingTenure: 'Annual',
    feeGroup: 'Category',
    reason: '',
  });

  const [togglingCategory, setTogglingCategory] = useState(null);
  const [matrixYear, setMatrixYear] = useState(new Date().getFullYear()); // P8-1: the matrix shows one fee year

  // Populate data when loaded
  useEffect(() => {
    if (data?.profile) {
      if (data.profile.avatarUrl !== undefined) {
        setStoredAvatar(data.profile.avatarUrl || null);
      }
      setProfileForm({
        username: data.profile.username || '',
        displayName: data.profile.name || '',
        email: data.profile.email || '',
        phone: data.profile.phone || '',
        avatarUrl: data.profile.avatarUrl || '',
      });
    }
  }, [data]);


  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid image file (PNG, JPG, WebP)');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Avatar file size must be less than 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setProfileForm((prev) => ({ ...prev, avatarUrl: reader.result }));
      toast.success('Avatar preview loaded. Click "Save Profile Changes" to apply.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    setProfileForm((prev) => ({ ...prev, avatarUrl: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.success('Avatar removed. Click "Save Profile Changes" to apply.');
  };

  // Profile Save
  const handleProfileSubmit = (e) => {
    e.preventDefault();
    if (profileForm.phone) {
      const phoneRes = validateSriLankanPhone(profileForm.phone);
      if (!phoneRes.isValid) {
        toast.error(phoneRes.message);
        return;
      }
    }
    if (profileForm.email) {
      const emailRes = validateEmail(profileForm.email);
      if (!emailRes.isValid) {
        toast.error(emailRes.message);
        return;
      }
    }

    updateMutation.mutate(
      {
        username: profileForm.username,
        displayName: profileForm.displayName,
        email: profileForm.email,
        phone: profileForm.phone,
        avatarUrl: profileForm.avatarUrl,
      },
      {
        onSuccess: (res) => {
          if (res?.profile?.avatarUrl !== undefined) {
            setStoredAvatar(res.profile.avatarUrl);
          } else if (profileForm.avatarUrl) {
            setStoredAvatar(profileForm.avatarUrl);
          } else {
            setStoredAvatar(null);
          }
          toast.success('Administrator profile updated successfully');
          refetch();
        },
        onError: (err) => {
          toast.error(err?.response?.data?.error?.message || 'Failed to update profile');
        },
      }
    );
  };

  // Password & Security Hub Submit
  const handleVerifyCurrent = async () => {
    if (!securityForm.currentPassword) {
      setVerifyError('Enter your current password first.');
      return;
    }
    setVerifying(true);
    setVerifyError('');
    try {
      await verifyPassword(securityForm.currentPassword);
      setCurrentVerified(true);
    } catch (err) {
      setCurrentVerified(false);
      const status = err?.response?.status;
      // 400 = the server checked and the password is wrong. Anything else (404 on an API that was not restarted, 5xx, no network) is not a wrong password.
      setVerifyError(
        status === 400
          ? err?.response?.data?.error?.message || 'Current password is not correct'
          : `The password could not be checked (${status ?? 'no response'}). Make sure the API is running the latest version, then try again.`
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleSecuritySubmit = (e) => {
    e.preventDefault();
    if (!currentVerified) {
      handleVerifyCurrent();
      return;
    }
    if (!securityForm.currentPassword) {
      toast.error('Current password is required to update security credentials');
      return;
    }
    if (!securityForm.newPassword) {
      toast.error('Please enter a new password');
      return;
    }
    if (securityForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long');
      return;
    }
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      toast.error('New password and confirmation do not match');
      return;
    }

    updateMutation.mutate(
      {
        currentPassword: securityForm.currentPassword,
        newPassword: securityForm.newPassword,
        confirmPassword: securityForm.confirmPassword,
      },
      {
        onSuccess: () => {
          toast.success('Password updated successfully');
          setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
          setCurrentVerified(false);
          refetch();
        },
        onError: (err) => {
          toast.error(err?.response?.data?.error?.message || 'Current password verification failed');
        },
      }
    );
  };

  // Save Chamber Metadata
  const handleToggleFee = async (category, year) => {
    setTogglingCategory(`${category}-${year}`);
    try {
      const res = await toggleFeeSchedule(category, year);
      toast.success(res.message || 'Fee schedule status toggled');
      queryClient.invalidateQueries({ queryKey: ['settings', 'Fees'] });
      refetchFees();
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to toggle fee schedule status');
    } finally {
      setTogglingCategory(null);
    }
  };

  // Open Add/Edit Schedule Modal
  // P8-1: "Set fee" on a Not configured row: the add form with the category and year filled in.
  const openScheduleModalFor = (category, year) => {
    setScheduleError('');
    const def = CATEGORY_DEFINITIONS.find((c) => c.value === category);
    setScheduleModal({
      isOpen: true,
      isEditing: false,
      category,
      year,
      entranceFee: '',
      annualFee: '',
      effectiveFrom: '',
      isActive: true,
      billingTenure: 'Annual',
      feeGroup: def?.group || 'Category',
      reason: '',
    });
  };

  const openScheduleModal = (item = null) => {
    setScheduleError('');
    if (item) {
      setScheduleModal({
        isOpen: true,
        isEditing: true,
        category: item.category,
        year: item.year,
        entranceFee: item.entranceFee,
        annualFee: item.annualFee,
        effectiveFrom: item.effectiveFrom ?? '',
        isActive: item.isActive ?? true,
        billingTenure: item.billingTenure || 'Annual',
        feeGroup: item.feeGroup || 'Category',
        reason: '',
      });
    } else {
      setScheduleModal({
        isOpen: true,
        isEditing: false,
        category: 'IndividualNormal',
        year: new Date().getFullYear(),
        entranceFee: '',
        annualFee: '',
        effectiveFrom: '',
        isActive: true,
        billingTenure: 'Annual',
        feeGroup: 'Category',
        reason: '',
      });
    }
  };

  // Save Schedule Modal
  const handleSaveSchedule = (e) => {
    e.preventDefault();
    setScheduleError('');
    const year = parseInt(scheduleModal.year, 10);
    if (!(year >= FEE_YEAR_MIN && year <= FEE_YEAR_MAX)) {
      setScheduleError(`The year must be between ${FEE_YEAR_MIN} and ${FEE_YEAR_MAX}.`);
      return;
    }
    const payload = {
      reason: scheduleModal.reason?.trim() || null,
      schedules: [
        {
          category: scheduleModal.category,
          year: parseInt(scheduleModal.year, 10),
          entranceFee: parseFloat(scheduleModal.entranceFee),
          annualFee: parseFloat(scheduleModal.annualFee),
          effectiveFrom: scheduleModal.effectiveFrom || null,
          isActive: scheduleModal.isActive,
          billingTenure: scheduleModal.billingTenure,
          feeGroup: scheduleModal.feeGroup,
        },
      ],
    };

    updateFeeMutation.mutate(payload, {
      onSuccess: () => {
        toast.success(scheduleModal.isEditing ? 'Fee schedule updated successfully' : 'New fee schedule added successfully');
        setScheduleModal((prev) => ({ ...prev, isOpen: false }));
        refetchFees();
        refetch();
      },
      onError: (err) => {
        setScheduleError(err?.response?.data?.error?.message || 'Failed to save fee schedule');
      },
    });
  };

  // Delete Schedule
  const handleDeleteSchedule = async (category, year) => {
    if (await askConfirm(`Are you sure you want to permanently delete the fee schedule for ${category} (${year})?`)) {
      deleteFeeScheduleMutation.mutate(
        { category, year },
        {
          onSuccess: () => {
            refetchFees();
            refetch();
          },
          onError: () => {},
        }
      );
    }
  };

  // Save Policies


  // Password evaluation helpers
  const pwdEval = evaluatePasswordStrength(securityForm.newPassword);
  const passwordsMatch = securityForm.newPassword && securityForm.confirmPassword && securityForm.newPassword === securityForm.confirmPassword;
  const passwordsMismatch = securityForm.newPassword && securityForm.confirmPassword && securityForm.newPassword !== securityForm.confirmPassword;

  // Fee schedules list (Category fees strictly 3 Main Tiers, Women belongs to Club Wings)
  const allSchedules = feeData?.schedules || data?.feeSettings?.schedules || [];
  // The matrix above shows the chosen year once; the lists below carry only the fees of OTHER years (each fee is shown once).
  const otherYears = allSchedules.filter((s) => Number(s.year) !== Number(matrixYear));
  const categorySchedules = otherYears.filter((s) => s.feeGroup === 'Category' || !s.feeGroup);
  const clubSchedules = otherYears.filter((s) => s.feeGroup === 'Club');

  const replaces = scheduleModal.isEditing ? null
    : allSchedules.find((s) => s.category === scheduleModal.category && Number(s.year) === Number(scheduleModal.year));

  // How many bills already exist for the fee being edited (they keep their amount); the wording comes from the API.
  const billedNote = billedFees?.find((b) => b.category === scheduleModal.category && Number(b.year) === Number(scheduleModal.year))?.note;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Chamber Admin Settings & Governance" subtitle="Loading administrative configurations..." />
        <TableSkeleton rows={5} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/20 p-6 text-center text-rose-600 dark:text-rose-400">
        <AlertCircle className="h-8 w-8 mx-auto mb-2" />
        <h3 className="font-bold">Failed to load system settings</h3>
        <p className="text-sm mt-1">Please ensure the backend API daemon is running and try again.</p>
        <Button onClick={() => refetch()} className="mt-4" variant="outline">
          Retry Connection
        </Button>
      </div>
    );
  }

  const navItems = [
    { id: 'profile', label: 'Admin Profile & Avatar', icon: User, badge: 'Identity' },
    { id: 'security', label: 'Password & Security Hub', icon: Lock, badge: 'Protected' },
    { id: 'metadata', label: 'Chamber Institutional Info', icon: Building2, badge: 'Org Data' },
    { id: 'signatories', label: 'Signatures & Chamber Seal', icon: Award, badge: 'Executive' },
    { id: 'fees', label: 'Category & Club Fee Matrix', icon: CreditCard, badge: `${allSchedules.length} Tiers` },
    { id: 'scale', label: 'Enterprise Scale Thresholds', icon: BarChart3, badge: 'National' },
    { id: 'policy', label: 'Policies & DB Maintenance', icon: Sliders, badge: 'Engine' },
    { id: 'users', label: 'User Accounts & Roles', icon: Users, badge: 'Access' },
  ];

  return (
    <div className="space-y-6">
      {/* P7b-3: the Dashboard hero banner behind the header and 8 glassy folder tabs; the content sits in the joined panel. */}
      <div>
        <div className="dash-hero" data-testid="admin-hero">
          <div className="relative flex flex-col lg:flex-row lg:items-start justify-between gap-4 px-5 sm:px-8 pt-6 sm:pt-8 pb-8 min-h-[170px]">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider glass-strong text-slate-700 dark:text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#1BA3C6]" /> {chamberDisplayName}
              </span>
              <h1 className="mt-3 text-2xl md:text-[30px] leading-tight font-extrabold tracking-tight text-slate-900 dark:text-white">
                Enterprise Settings &amp; <span className="text-brand-gradient">System Governance</span>
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                Institutional metadata, bank-grade credentials, membership fee schedules &amp; automated lifecycle rules.
              </p>
            </div>
          </div>
          <FolderTabs
            tabs={navItems.map((t) => ({ ...t, badge: 0, testId: `admin-tab-${t.id}` }))}
            activeId={activeTab}
            onChange={setActiveTab}
            className="px-3 sm:px-6"
          />
        </div>
        <div className="folder-panel p-4 sm:p-6 space-y-6" data-testid="admin-panel">
          {/* ========================================================================= */}
          {/* TAB 1: ADMIN PROFILE & AVATAR */}
          {/* ========================================================================= */}
          {activeTab === 'users' && <UserAccountsPanel />}

          {activeTab === 'profile' && (
            <Card className="rounded-2xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 shadow-xs">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                  <User className="h-5 w-5 text-[#2563EB] dark:text-[#1BA3C6]" />
                  Administrator Identity & Contact Profile
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
                  Update administrative avatar, display name, contact hotline, and primary system email.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleProfileSubmit} className="space-y-6">
                  {/* Avatar Upload Area */}
                  <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-2xl bg-white/50 dark:bg-white/[0.03] border border-[color:var(--glass-border)]">
                    <div className="relative group">
                      {profileForm.avatarUrl ? (
                        <img
                          src={profileForm.avatarUrl}
                          alt="Admin Avatar"
                          className="h-24 w-24 rounded-2xl object-cover border-2 border-blue-500 shadow-md"
                        />
                      ) : (
                        <div className="h-24 w-24 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-black shadow-md">
                          {profileForm.displayName ? profileForm.displayName.charAt(0).toUpperCase() : 'A'}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute inset-0 rounded-2xl bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-xs font-semibold cursor-pointer"
                      >
                        <Camera className="h-5 w-5 mb-1" />
                        <span>Change</span>
                      </button>
                    </div>

                    <div className="space-y-2 text-center sm:text-left flex-1">
                      <div className="flex items-center gap-2 justify-center sm:justify-start">
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">Administrator Portrait</h4>
                        <Chip tone="blue">
                          Recommended: 500x500px
                        </Chip>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Supports PNG, JPG, or WebP (max 2MB). Visible on Chamber executive sign-offs and reports.
                      </p>
                      <div className="flex items-center gap-2 justify-center sm:justify-start pt-1">
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleAvatarFileChange}
                          accept="image/*"
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          className="rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5" /> Upload Image
                        </Button>
                        {profileForm.avatarUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleRemoveAvatar}
                            className="rounded-xl text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Form Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Administrator Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.displayName}
                        onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                        className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                        placeholder="e.g. Shaluka Dulanjana"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        System Username *
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.username}
                        onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
                        className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] font-mono"
                        placeholder="e.g. admin"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Official Contact Mobile
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
                        <input
                          type="tel"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 text-xs text-slate-900 dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                          placeholder="Not configured"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Institutional Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
                        <input
                          type="email"
                          value={profileForm.email}
                          onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                          className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 text-xs text-slate-900 dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                          placeholder="Not configured"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <LoadingButton
                      type="submit"
                      loading={updateMutation.isPending}
                      className="rounded-xl px-5 py-2.5 text-xs font-semibold bg-primary text-white cursor-pointer"
                    >
                      <Save className="h-4 w-4 mr-1.5" /> Save Profile Changes
                    </LoadingButton>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: PASSWORD & SECURITY HUB */}
          {/* ========================================================================= */}
          {activeTab === 'security' && (
            <Card className="rounded-2xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 shadow-xs">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                  <KeyRound className="h-5 w-5 text-[#2F9E44] dark:text-[#7ddc95]" />
                  Enterprise Password & Security Hub
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
                  Bank-grade password manager with live entropy evaluation and a 5-point security checklist.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleSecuritySubmit} className="space-y-6">
                  {/* Current Password Field */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Current Administrative Password *
                    </label>
                    <div className="relative max-w-lg">
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        required
                        data-testid="current-password"
                        readOnly={currentVerified}
                        value={securityForm.currentPassword}
                        onChange={(e) => {
                          setSecurityForm({ ...securityForm, currentPassword: e.target.value });
                          setVerifyError('');
                        }}
                        className={`w-full rounded-xl border bg-white dark:bg-slate-900 pr-10 pl-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 font-mono ${currentVerified ? 'border-emerald-500 focus:ring-emerald-500' : verifyError ? 'border-rose-500 focus:ring-rose-500' : 'border-[color:var(--glass-border)] focus:border-[#2563EB] focus:ring-[#2563EB]'}`}
                        placeholder="Enter your current password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-2.5 text-slate-600 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {!currentVerified ? (
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <Button type="button" size="sm" data-testid="verify-current" disabled={verifying || !securityForm.currentPassword} onClick={handleVerifyCurrent}>
                          {verifying ? 'Checking...' : 'Verify current password'}
                        </Button>
                        {verifyError && (
                          <span role="alert" data-testid="verify-error" className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                            <AlertCircle className="h-3.5 w-3.5" /> {verifyError}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-600 dark:text-slate-400">The new password fields unlock after this check.</span>
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-wrap items-center gap-3" data-testid="current-verified">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <Check className="h-3.5 w-3.5" /> Current password verified
                        </span>
                        <button
                          type="button"
                          className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                          onClick={() => {
                            setCurrentVerified(false);
                            setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                          }}
                        >
                          Change it
                        </button>
                      </div>
                    )}
                  </div>

                  {currentVerified && (<>
                  {/* New Password & Strength Meter */}
                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      New Password *
                    </label>
                    <div className="relative max-w-lg">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        value={securityForm.newPassword}
                        onChange={(e) => setSecurityForm({ ...securityForm, newPassword: e.target.value })}
                        className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 pr-10 pl-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] font-mono"
                        placeholder="Create strong new password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-2.5 text-slate-600 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {/* Live Strength Progress Bar */}
                    <div className="max-w-lg space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">Entropy Strength:</span>
                        <span className={`font-bold ${pwdEval.text}`}>{pwdEval.label}</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200/70 dark:bg-white/[0.08] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${pwdEval.color}`}
                          style={{ width: pwdEval.width }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 5-Point Security Checklist */}
                  <div className="p-4 rounded-2xl bg-white/50 dark:bg-white/[0.03] border border-[color:var(--glass-border)] max-w-lg space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Security Policy Requirements Checklist
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className={`flex items-center gap-1.5 ${securityForm.newPassword.length >= 8 ? 'text-[#2F9E44] dark:text-[#7ddc95] font-semibold' : 'text-slate-600 dark:text-slate-400'}`}>
                        {securityForm.newPassword.length >= 8 ? <Check className="h-4 w-4 text-[#2F9E44]" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
                        <span>At least 8 characters</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${/[A-Z]/.test(securityForm.newPassword) ? 'text-[#2F9E44] dark:text-[#7ddc95] font-semibold' : 'text-slate-600 dark:text-slate-400'}`}>
                        {/[A-Z]/.test(securityForm.newPassword) ? <Check className="h-4 w-4 text-[#2F9E44]" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
                        <span>One uppercase letter (A-Z)</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${/[a-z]/.test(securityForm.newPassword) ? 'text-[#2F9E44] dark:text-[#7ddc95] font-semibold' : 'text-slate-600 dark:text-slate-400'}`}>
                        {/[a-z]/.test(securityForm.newPassword) ? <Check className="h-4 w-4 text-[#2F9E44]" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
                        <span>One lowercase letter (a-z)</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${/[0-9]/.test(securityForm.newPassword) ? 'text-[#2F9E44] dark:text-[#7ddc95] font-semibold' : 'text-slate-600 dark:text-slate-400'}`}>
                        {/[0-9]/.test(securityForm.newPassword) ? <Check className="h-4 w-4 text-[#2F9E44]" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
                        <span>At least one number (0-9)</span>
                      </div>
                      <div className={`flex items-center gap-1.5 col-span-1 sm:col-span-2 ${/[^A-Za-z0-9]/.test(securityForm.newPassword) ? 'text-[#2F9E44] dark:text-[#7ddc95] font-semibold' : 'text-slate-600 dark:text-slate-400'}`}>
                        {/[^A-Za-z0-9]/.test(securityForm.newPassword) ? <Check className="h-4 w-4 text-[#2F9E44]" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
                        <span>Special character symbol (!@#$%^&*)</span>
                      </div>
                    </div>
                  </div>

                  {/* Confirm Password Field & Match Indicator */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Confirm New Password *
                    </label>
                    <div className="relative max-w-lg">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        value={securityForm.confirmPassword}
                        onChange={(e) => setSecurityForm({ ...securityForm, confirmPassword: e.target.value })}
                        className={`w-full rounded-xl border bg-white dark:bg-slate-900 pr-10 pl-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 font-mono ${
                          passwordsMatch
                            ? 'border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500'
                            : passwordsMismatch
                            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                            : 'border-[color:var(--glass-border)] focus:border-blue-500 focus:ring-blue-500'
                        }`}
                        placeholder="Re-enter new password to verify"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-2.5 text-slate-600 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {/* Match Indicator Badge */}
                    {passwordsMatch && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-semibold mt-1.5">
                        <Check className="h-3.5 w-3.5" /> Passwords match perfectly
                      </span>
                    )}
                    {passwordsMismatch && (
                      <span className="inline-flex items-center gap-1 text-rose-600 text-xs font-semibold mt-1.5">
                        <AlertCircle className="h-3.5 w-3.5" /> Passwords do not match yet
                      </span>
                    )}
                  </div>

                  </>)}

                  {currentVerified && (
                  <div className="flex justify-end pt-2">
                    <LoadingButton
                      type="submit"
                      loading={updateMutation.isPending}
                      className="rounded-xl px-5 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                    >
                      <Lock className="h-4 w-4 mr-1.5" /> Apply New Security Credentials
                    </LoadingButton>
                  </div>
                  )}
                </form>
              </CardContent>
            </Card>
          )}

          {/* ========================================================================= */}
          {/* TAB 3: CHAMBER INSTITUTIONAL METADATA */}
          {/* ========================================================================= */}
          {activeTab === 'metadata' && (
            <SettingsSectionPanel
              section="Chamber"
              title="Chamber details"
              description="Name, legal status and contacts used on certificates, data sheets, PDFs, report headers and the login page."
              icon={Building2}
              fields={CHAMBER_FIELDS}
              warning={chamberWarning}
            />
          )}

          {activeTab === 'signatories' && (
            <SettingsSectionPanel
              section="Signatories"
              title="Signatories and seal"
              description="Names, titles and signature images printed on certificates and reports, and the chamber seal."
              icon={Award}
              fields={SIGNATORY_FIELDS}
              warning={signatoriesWarning}
            />
          )}

          {activeTab === 'fees' && (
            <div className="space-y-6">
              <Card className="rounded-2xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 shadow-xs">
                <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                      <CreditCard className="h-5 w-5 text-[#2563EB] dark:text-[#1BA3C6]" />
                      Membership & Club Specialized Fee Matrix
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      1-Time Entrance Fees vs Periodic Annual Subscriptions. Deactivate fees anytime without breaking historical ledger audits.
                    </CardDescription>
                    {feeHistory?.[0] && (
                      <p data-testid="fee-last-changed" className="text-[11px] text-slate-500 mt-1">
                        Last changed by {feeHistory[0].changedBy} on {formatDate(feeHistory[0].changedAt)} (version {feeHistory[0].version})
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    onClick={() => openScheduleModal()}
                    className="rounded-xl text-xs font-semibold bg-primary text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Fee Schedule
                  </Button>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  {/* P5-7: change history of the fee table (old and new values) */}
                  <div>
                    <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => setShowFeeHistory((v) => !v)}>
                      Change history
                    </Button>
                    {showFeeHistory && <div className="mt-3"><HistoryPanel section="Fees" /></div>}
                  </div>
                  {/* P8-1: every membership category and club as a row for one year; an unset fee shows "Not configured" */}
                  <div data-testid="fee-matrix">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Fee matrix for {matrixYear}
                      </h4>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Year
                        <input
                          type="number"
                          aria-label="Matrix year"
                          min={FEE_YEAR_MIN}
                          max={FEE_YEAR_MAX}
                          value={matrixYear}
                          onChange={(e) => setMatrixYear(Number(e.target.value) || new Date().getFullYear())}
                          className="w-24 rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-mono"
                        />
                      </label>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-[color:var(--glass-border)]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white/50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 border-b border-[color:var(--glass-border)] font-semibold">
                          <tr>
                            <th className="py-2.5 px-3">Category</th>
                            <th className="py-2.5 px-3">Entrance</th>
                            <th className="py-2.5 px-3">Annual</th>
                            <th className="py-2.5 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[color:var(--glass-border)] text-slate-700 dark:text-slate-300">
                          {CATEGORY_DEFINITIONS.map((def) => {
                            const item = allSchedules.find((s) => s.category === def.value && Number(s.year) === Number(matrixYear));
                            return (
                              <tr key={def.value} data-testid={`fee-matrix-row-${def.value}`}>
                                <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{def.label}</td>
                                {item ? (
                                  <>
                                    <td className="py-2.5 px-3 font-semibold tabular-nums">{formatCurrency(item.entranceFee)}</td>
                                    <td className="py-2.5 px-3 font-semibold tabular-nums text-[#2563EB] dark:text-[#1BA3C6]">
                                      {formatCurrency(item.annualFee)}
                                      {item.isActive === false && <Chip tone="grey" className="ml-2">Inactive</Chip>}
                                    </td>
                                    <td className="py-2.5 px-3 text-right">
                                      <Button type="button" variant="ghost" size="sm" onClick={() => openScheduleModal(item)} className="h-7 gap-1 text-xs cursor-pointer">
                                        <Edit3 className="h-3.5 w-3.5" /> Edit
                                      </Button>
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td className="py-2.5 px-3"><Chip tone="amber" data-testid="fee-not-configured-cell">Not configured</Chip></td>
                                    <td className="py-2.5 px-3"><Chip tone="amber">Not configured</Chip></td>
                                    <td className="py-2.5 px-3 text-right">
                                      <Button type="button" variant="outline" size="sm" onClick={() => openScheduleModalFor(def.value, matrixYear)} className="h-7 text-xs cursor-pointer">
                                        Set fee
                                      </Button>
                                    </td>
                                  </>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  {/* Category Schedules Section: other years only */}
                  {categorySchedules.length > 0 && (<div>
                    <div className="flex items-center gap-2 mb-3">
                      <Building2 className="h-4 w-4 text-slate-500" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Chamber membership categories (other years)
                      </h4>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-[color:var(--glass-border)]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white/50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 border-b border-[color:var(--glass-border)] font-semibold">
                          <tr>
                            <th className="py-2.5 px-3">Category Name</th>
                            <th className="py-2.5 px-3">Year</th>
                            <th className="py-2.5 px-3">Entrance Fee (1-Time)</th>
                            <th className="py-2.5 px-3">Subscription (Tenure)</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[color:var(--glass-border)] text-slate-700 dark:text-slate-300">
                          {categorySchedules.map((item) => (
                            <tr key={`${item.category}-${item.year}`} className={item.isActive === false ? 'opacity-50 bg-white/40 dark:bg-white/[0.02]' : ''}>
                              <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                                {CATEGORY_NAMES[item.category] || item.category}
                              </td>
                              <td className="py-3 px-3 font-mono">{item.year}</td>
                              <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(item.entranceFee)}
                              </td>
                              <td className="py-3 px-3">
                                <span className="font-semibold text-[#2563EB] dark:text-[#1BA3C6]">{formatCurrency(item.annualFee)}</span>
                                <span className="text-[10px] text-slate-600 dark:text-slate-400 ml-1">/ {item.billingTenure || 'Annual'}</span>
                              </td>
                              <td className="py-3 px-3 text-center">
                                <button
                                  type="button"
                                  disabled={togglingCategory === `${item.category}-${item.year}`}
                                  onClick={() => handleToggleFee(item.category, item.year)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                                    item.isActive !== false
                                      ? ('border ' + chipTone('green'))
                                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {item.isActive !== false ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                                  {item.isActive !== false ? 'Active' : 'Inactive'}
                                </button>
                              </td>
                              <td className="py-3 px-3 text-right space-x-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Edit ${CATEGORY_NAMES[item.category] || item.category} ${item.year} fee`}
                                  onClick={() => openScheduleModal(item)}
                                  className="h-7 w-7 p-0 cursor-pointer text-slate-600 hover:text-blue-600"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Delete ${CATEGORY_NAMES[item.category] || item.category} ${item.year} fee`}
                                  onClick={() => handleDeleteSchedule(item.category, item.year)}
                                  className="h-7 w-7 p-0 cursor-pointer text-slate-600 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>)}

                  {/* Club Schedules Section: other years only */}
                  {clubSchedules.length > 0 && (<div>
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="h-4 w-4 text-blue-500" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Specialized clubs and wings (other years)
                      </h4>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-[color:var(--glass-border)]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white/50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 border-b border-[color:var(--glass-border)] font-semibold">
                          <tr>
                            <th className="py-2.5 px-3">Specialized Wing / Club</th>
                            <th className="py-2.5 px-3">Year</th>
                            <th className="py-2.5 px-3">Club Intake Fee (1-Time)</th>
                            <th className="py-2.5 px-3">Forum Subscription</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[color:var(--glass-border)] text-slate-700 dark:text-slate-300">
                          {clubSchedules.map((item) => (
                            <tr key={`${item.category}-${item.year}`} className={item.isActive === false ? 'opacity-50 bg-white/40 dark:bg-white/[0.02]' : ''}>
                              <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                                {CATEGORY_NAMES[item.category] || item.category}
                              </td>
                              <td className="py-3 px-3 font-mono">{item.year}</td>
                              <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(item.entranceFee)}
                              </td>
                              <td className="py-3 px-3">
                                <span className="font-semibold text-[#2563EB] dark:text-[#1BA3C6]">{formatCurrency(item.annualFee)}</span>
                                <span className="text-[10px] text-slate-600 dark:text-slate-400 ml-1">/ {item.billingTenure || 'Annual'}</span>
                              </td>
                              <td className="py-3 px-3 text-center">
                                <button
                                  type="button"
                                  disabled={togglingCategory === `${item.category}-${item.year}`}
                                  onClick={() => handleToggleFee(item.category, item.year)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                                    item.isActive !== false
                                      ? ('border ' + chipTone('green'))
                                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {item.isActive !== false ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                                  {item.isActive !== false ? 'Active' : 'Inactive'}
                                </button>
                              </td>
                              <td className="py-3 px-3 text-right space-x-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Edit ${CATEGORY_NAMES[item.category] || item.category} ${item.year} fee`}
                                  onClick={() => openScheduleModal(item)}
                                  className="h-7 w-7 p-0 cursor-pointer text-slate-600 hover:text-blue-600"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Delete ${CATEGORY_NAMES[item.category] || item.category} ${item.year} fee`}
                                  onClick={() => handleDeleteSchedule(item.category, item.year)}
                                  className="h-7 w-7 p-0 cursor-pointer text-slate-600 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>)}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 5: ENTERPRISE SCALE THRESHOLDS */}
          {/* ========================================================================= */}
          {activeTab === 'scale' && <ScaleSettingsPanel />}

          {/* ========================================================================= */}
          {/* TAB 6: GOVERNANCE POLICIES & DB MAINTENANCE */}
          {/* ========================================================================= */}
          {activeTab === 'policy' && (
            <div className="space-y-6">
              <SectionPills
                label="Policy sections"
                items={[
                  { id: 'policy-membership', label: 'Membership' },
                  { id: 'policy-lifecycle', label: 'Membership lifecycle' },
                  { id: 'policy-youth', label: 'Youth Club' },
                  { id: 'policy-alerts', label: 'Dashboard alerts' },
                  { id: 'policy-master-lists', label: 'Master lists' },
                  { id: 'policy-maintenance', label: 'Lifecycle run & maintenance' },
                ]}
              />
              <div id="policy-membership" className="scroll-mt-28 space-y-6">
                <LegacyBoardApprovedPanel />
                <SettingsSectionPanel section="Membership" title="Membership" icon={Sliders} fields={MEMBERSHIP_FIELDS}
                  description="Validity of a new or renewed membership, and years before Life Membership." />
              </div>
              <div id="policy-lifecycle" className="scroll-mt-28">
                <SettingsSectionPanel section="Lifecycle" title="Membership lifecycle" icon={Sliders} fields={LIFECYCLE_FIELDS} countLabels={LIFECYCLE_COUNT_LABELS}
                  description="Active, Grace, Arrears, Deactivated, Deleted. Life Members never expire." />
              </div>
              <div id="policy-youth" className="scroll-mt-28">
                <SettingsSectionPanel section="YouthClub" title="Youth Club" icon={Sliders} fields={YOUTH_FIELDS} countLabels={YOUTH_COUNT_LABELS}
                  description="Age range for enrolment and what happens when a member ages out." />
              </div>
              <div id="policy-alerts" className="scroll-mt-28">
                <SettingsSectionPanel section="Alerts" title="Dashboard alerts" icon={Sliders} fields={ALERT_FIELDS}
                  description="Which alerts the dashboard shows." />
              </div>
              {/* P9b: district / DS / GN master lists */}
              <div id="policy-master-lists" className="scroll-mt-28">
                <MasterListsPanel />
              </div>
              {/* P5-7: preview first, then run */}
              <div id="policy-maintenance" className="scroll-mt-28">
                <LifecycleRunPanel />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ADD / EDIT FEE SCHEDULE MODAL */}
      {/* ========================================================================= */}
      {scheduleModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl !bg-white dark:!bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden text-slate-900 dark:text-white">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-blue-600" />
                {scheduleModal.isEditing ? 'Edit Fee Schedule' : 'Add New Fee Schedule'}
              </h3>
              <button
                type="button"
                onClick={() => setScheduleModal({ ...scheduleModal, isOpen: false })}
                className="text-slate-600 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSchedule} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Membership Tier or Specialized Club *
                </label>
                <select
                  disabled={scheduleModal.isEditing}
                  value={scheduleModal.category}
                  onChange={(e) => {
                    const sel = CATEGORY_DEFINITIONS.find((c) => c.value === e.target.value);
                    setScheduleModal({
                      ...scheduleModal,
                      category: e.target.value,
                      feeGroup: sel?.group || 'Category',
                    });
                  }}
                  className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                >
                  <optgroup label="Chamber Membership Categories">
                    {CATEGORY_DEFINITIONS.filter((c) => c.group === 'Category').map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Specialized Clubs & Wings">
                    {CATEGORY_DEFINITIONS.filter((c) => c.group === 'Club').map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Schedule Year *
                  </label>
                  <input
                    type="number"
                    required
                    min={FEE_YEAR_MIN}
                    max={FEE_YEAR_MAX}
                    disabled={scheduleModal.isEditing}
                    value={scheduleModal.year}
                    onChange={(e) => setScheduleModal({ ...scheduleModal, year: e.target.value })}
                    className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Billing Tenure *
                  </label>
                  <select
                    value={scheduleModal.billingTenure}
                    onChange={(e) => setScheduleModal({ ...scheduleModal, billingTenure: e.target.value })}
                    className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Annual">Annual (Yearly)</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="scheduleEntranceFee" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Entrance Fee (1-Time) *
                  </label>
                  <input
                    id="scheduleEntranceFee"
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={scheduleModal.entranceFee}
                    onChange={(e) => setScheduleModal({ ...scheduleModal, entranceFee: e.target.value })}
                    className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="scheduleAnnualFee" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subscription Amount *
                  </label>
                  <input
                    id="scheduleAnnualFee"
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={scheduleModal.annualFee}
                    onChange={(e) => setScheduleModal({ ...scheduleModal, annualFee: e.target.value })}
                    className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="scheduleEffectiveFrom" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Effective from (optional)
                </label>
                <input
                  id="scheduleEffectiveFrom"
                  type="date"
                  value={scheduleModal.effectiveFrom}
                  onChange={(e) => setScheduleModal({ ...scheduleModal, effectiveFrom: e.target.value })}
                  className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
                <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5 block">
                  {scheduleModal.effectiveFrom
                    ? `Effective from ${formatDate(scheduleModal.effectiveFrom)}. Bills before this date show "No fee set".`
                    : 'Empty: from 1 January of the schedule year.'}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="scheduleIsActive"
                  checked={scheduleModal.isActive}
                  onChange={(e) => setScheduleModal({ ...scheduleModal, isActive: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <label htmlFor="scheduleIsActive" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Mark Schedule as Active immediately
                </label>
              </div>

              <div>
                <label htmlFor="scheduleReason" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Reason for the change (optional)
                </label>
                <input
                  id="scheduleReason"
                  type="text"
                  maxLength={500}
                  value={scheduleModal.reason}
                  onChange={(e) => setScheduleModal({ ...scheduleModal, reason: e.target.value })}
                  className="w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
                <span data-testid="fee-impact" className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5 block">
                  Impact: the next bill for this category and year uses these amounts. Bills already issued do not change.
                </span>
              </div>

              {replaces && (
                <p role="status" data-testid="fee-replaces-note" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  A fee for this category and year already exists ({formatCurrency(replaces.entranceFee)} entrance, {formatCurrency(replaces.annualFee)} subscription). Saving replaces it.
                </p>
              )}

              {billedNote && (
                <p role="status" data-testid="fee-billed-note" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  {billedNote}
                </p>
              )}

              {scheduleError && (
                <p role="alert" data-testid="fee-error" className="text-xs text-red-600">{scheduleError}</p>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setScheduleModal({ ...scheduleModal, isOpen: false })}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  loading={updateFeeMutation.isPending}
                  size="sm"
                  className="rounded-xl text-xs font-semibold bg-primary text-white cursor-pointer"
                >
                  Save Fee Schedule
                </LoadingButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
