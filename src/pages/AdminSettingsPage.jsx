import { useState, useEffect, useRef } from 'react';
import { UserAccountsPanel } from '@/components/admin/UserAccountsPanel';
import LegacyBoardApprovedPanel from '@/components/admin/LegacyBoardApprovedPanel';
import SettingsSectionPanel from '@/components/settings/SettingsSectionPanel';
import {
  ALERT_FIELDS, CHAMBER_FIELDS, LIFECYCLE_FIELDS, MEMBERSHIP_FIELDS, SIGNATORY_FIELDS, YOUTH_COUNT_LABELS, YOUTH_FIELDS,
  chamberWarning, signatoriesWarning,
} from '@/components/settings/settingsFields';
import {
  Award,
  Building2,
  CheckCircle2,
  Globe,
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
  Banknote,
  Coins,
  BarChart3,
  RefreshCw,
  Clock,
  Sparkles,
  Eye,
  EyeOff,
  Camera,
  Upload,
  Check,
  AlertCircle,
  HelpCircle,
  ToggleLeft,
  ToggleRight,
  MapPin,
  FileText,
  BadgeCheck,
  Layers,
  ChevronRight,
  ArrowRight,
  Factory,
  Briefcase,
  ShoppingBag,
  Calculator,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingButton } from '@/components/common/LoadingButton';
import { PageHeader, TableSkeleton } from '@/components/common/Common';
import {
  useAdminSettings,
  useUpdateAdminSettings,
  useFeeSettings,
  useUpdateFeeSettings,
  useDeleteFeeSchedule,
  useScaleThresholds,
  useUpdateScaleThresholds,
  useRecalculateScale,
} from '@/hooks/useAdminSettings';
import { setStoredAvatar } from '@/lib/auth';
import {
  toggleFeeSchedule,
  evaluateLifecycle,
} from '@/api/adminSettings.api';
import { validateEmail, validateSriLankanPhone } from '@/lib/validation';
import { formatCurrency, formatDate } from '@/lib/formatters';

const CATEGORY_DEFINITIONS = [
  // 3 Main Categories (Strictly 3 Tiers)
  { value: 'IndividualNormal', label: 'Individual (General Membership)', group: 'Category', badge: 'Main Tier' },
  { value: 'Corporate', label: 'Corporate Enterprise', group: 'Category', badge: 'Main Tier' },
  { value: 'Association', label: 'Trade Association & Guild', group: 'Category', badge: 'Main Tier' },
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
  if (!pwd) return { score: 0, label: 'Not Entered', color: 'bg-slate-200 dark:bg-slate-700', text: 'text-slate-400', width: '0%' };
  let criteriaMet = 0;
  if (pwd.length >= 8) criteriaMet++;
  if (/[A-Z]/.test(pwd)) criteriaMet++;
  if (/[a-z]/.test(pwd)) criteriaMet++;
  if (/[0-9]/.test(pwd)) criteriaMet++;
  if (/[^A-Za-z0-9]/.test(pwd)) criteriaMet++;

  if (criteriaMet <= 2) return { score: criteriaMet, label: 'Weak', color: 'bg-rose-500', text: 'text-rose-500', width: '25%' };
  if (criteriaMet === 3) return { score: criteriaMet, label: 'Moderate', color: 'bg-amber-500', text: 'text-amber-500', width: '50%' };
  if (criteriaMet === 4) return { score: criteriaMet, label: 'Strong', color: 'bg-blue-500', text: 'text-blue-500', width: '75%' };
  return { score: criteriaMet, label: 'Enterprise Grade', color: 'bg-emerald-500', text: 'text-emerald-500', width: '100%' };
}

export default function AdminSettingsPage() {
  const { data, isLoading, isError, refetch } = useAdminSettings();
  const updateMutation = useUpdateAdminSettings();
  const { data: feeData, refetch: refetchFees } = useFeeSettings();
  const updateFeeMutation = useUpdateFeeSettings();
  const deleteFeeScheduleMutation = useDeleteFeeSchedule();
  const { data: scaleData, isLoading: isLoadingScale } = useScaleThresholds();
  const updateScaleMutation = useUpdateScaleThresholds();
  const recalculateScaleMutation = useRecalculateScale();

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
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Scale Engine Form
  const [scaleForm, setScaleForm] = useState(null);
  const [scaleTester, setScaleTester] = useState({
    sector: 'Manufacturing',
    turnover: 120,
    employees: 45,
  });

  // Background action states
  const [isEvaluatingLifecycle, setIsEvaluatingLifecycle] = useState(false);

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
  });

  const [togglingCategory, setTogglingCategory] = useState(null);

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

  useEffect(() => {
    if (scaleData) {
      setScaleForm({
        autoClassificationEnabled: scaleData.autoClassificationEnabled ?? scaleData.AutoClassificationEnabled ?? true,
        manufacturing: {
          mediumTurnover: scaleData.manufacturing?.mediumTurnover ?? scaleData.Manufacturing?.MediumTurnover ?? 250,
          mediumEmployees: scaleData.manufacturing?.mediumEmployees ?? scaleData.Manufacturing?.MediumEmployees ?? 50,
          largeTurnover: scaleData.manufacturing?.largeTurnover ?? scaleData.Manufacturing?.LargeTurnover ?? 750,
          largeEmployees: scaleData.manufacturing?.largeEmployees ?? scaleData.Manufacturing?.LargeEmployees ?? 300,
          extraLargeTurnover: scaleData.manufacturing?.extraLargeTurnover ?? scaleData.Manufacturing?.ExtraLargeTurnover ?? 1500,
          extraLargeEmployees: scaleData.manufacturing?.extraLargeEmployees ?? scaleData.Manufacturing?.ExtraLargeEmployees ?? 500,
        },
        service: {
          mediumTurnover: scaleData.service?.mediumTurnover ?? scaleData.Service?.MediumTurnover ?? 150,
          mediumEmployees: scaleData.service?.mediumEmployees ?? scaleData.Service?.MediumEmployees ?? 30,
          largeTurnover: scaleData.service?.largeTurnover ?? scaleData.Service?.LargeTurnover ?? 500,
          largeEmployees: scaleData.service?.largeEmployees ?? scaleData.Service?.LargeEmployees ?? 200,
          extraLargeTurnover: scaleData.service?.extraLargeTurnover ?? scaleData.Service?.ExtraLargeTurnover ?? 1000,
          extraLargeEmployees: scaleData.service?.extraLargeEmployees ?? scaleData.Service?.ExtraLargeEmployees ?? 300,
        },
        trading: {
          mediumTurnover: scaleData.trading?.mediumTurnover ?? scaleData.Trading?.MediumTurnover ?? 200,
          mediumEmployees: scaleData.trading?.mediumEmployees ?? scaleData.Trading?.MediumEmployees ?? 25,
          largeTurnover: scaleData.trading?.largeTurnover ?? scaleData.Trading?.LargeTurnover ?? 600,
          largeEmployees: scaleData.trading?.largeEmployees ?? scaleData.Trading?.LargeEmployees ?? 100,
          extraLargeTurnover: scaleData.trading?.extraLargeTurnover ?? scaleData.Trading?.ExtraLargeTurnover ?? 1200,
          extraLargeEmployees: scaleData.trading?.extraLargeEmployees ?? scaleData.Trading?.ExtraLargeEmployees ?? 200,
        },
      });
    } else if (!scaleForm && !isLoadingScale) {
      setScaleForm({
        autoClassificationEnabled: true,
        manufacturing: {
          mediumTurnover: 250,
          mediumEmployees: 50,
          largeTurnover: 750,
          largeEmployees: 300,
          extraLargeTurnover: 1500,
          extraLargeEmployees: 500,
        },
        service: {
          mediumTurnover: 150,
          mediumEmployees: 30,
          largeTurnover: 500,
          largeEmployees: 200,
          extraLargeTurnover: 1000,
          extraLargeEmployees: 300,
        },
        trading: {
          mediumTurnover: 200,
          mediumEmployees: 25,
          largeTurnover: 600,
          largeEmployees: 100,
          extraLargeTurnover: 1200,
          extraLargeEmployees: 200,
        },
      });
    }
  }, [scaleData, isLoadingScale]);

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
  const handleSecuritySubmit = (e) => {
    e.preventDefault();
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
      refetchFees();
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to toggle fee schedule status');
    } finally {
      setTogglingCategory(null);
    }
  };

  // Open Add/Edit Schedule Modal
  const openScheduleModal = (item = null) => {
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
      });
    }
  };

  // Save Schedule Modal
  const handleSaveSchedule = (e) => {
    e.preventDefault();
    const payload = {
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
        toast.success(
          scheduleModal.isEditing ? 'Fee schedule updated successfully' : 'New fee schedule added successfully'
        );
        setScheduleModal((prev) => ({ ...prev, isOpen: false }));
        refetchFees();
        refetch();
      },
      onError: (err) => {
        toast.error(err?.response?.data?.error?.message || 'Failed to save fee schedule');
      },
    });
  };

  // Delete Schedule
  const handleDeleteSchedule = (category, year) => {
    if (window.confirm(`Are you sure you want to permanently delete the fee schedule for ${category} (${year})?`)) {
      deleteFeeScheduleMutation.mutate(
        { category, year },
        {
          onSuccess: () => {
            toast.success('Fee schedule deleted successfully');
            refetchFees();
            refetch();
          },
          onError: (err) => {
            toast.error(err?.response?.data?.error?.message || 'Failed to delete fee schedule');
          },
        }
      );
    }
  };

  // Save Policies
  // Lifecycle check
  const handleRunLifecycle = async () => {
    setIsEvaluatingLifecycle(true);
    try {
      const res = await evaluateLifecycle();
      toast.success(
        res?.message || 'Lifecycle evaluation completed. Expired records auto-transitioned to Inactive.'
      );
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to run lifecycle evaluation');
    } finally {
      setIsEvaluatingLifecycle(false);
    }
  };

  // Enterprise Scale Engine Handlers
  const handleScaleThresholdChange = (sector, key, value) => {
    setScaleForm((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [sector]: {
          ...prev[sector],
          [key]: value === '' ? '' : Math.max(0, Number(value)),
        },
      };
    });
  };

  const handleSaveScaleThresholds = (e) => {
    e?.preventDefault();
    if (!scaleForm) return;
    updateScaleMutation.mutate(scaleForm);
  };

  const handleRecalculateScale = () => {
    if (window.confirm('Recalculate enterprise scale categories for all registered business profiles against current thresholds?')) {
      recalculateScaleMutation.mutate();
    }
  };

  const simulatedTier = (() => {
    if (!scaleForm) return { tier: 'Small / Micro', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800', reason: 'Below Medium thresholds' };
    const sec = (scaleTester.sector || 'Manufacturing').toLowerCase();
    let t = scaleForm.service;
    if (sec.includes('manufactur')) t = scaleForm.manufacturing;
    else if (sec.includes('trad')) t = scaleForm.trading;

    const rev = Number(scaleTester.turnover) || 0;
    const emp = Number(scaleTester.employees) || 0;

    const xlTurnover = Number(t?.extraLargeTurnover) || 1500;
    const xlEmployees = Number(t?.extraLargeEmployees) || 500;
    const lTurnover = Number(t?.largeTurnover) || 750;
    const lEmployees = Number(t?.largeEmployees) || 300;
    const mTurnover = Number(t?.mediumTurnover) || 250;
    const mEmployees = Number(t?.mediumEmployees) || 50;

    if (rev >= xlTurnover || emp >= xlEmployees) {
      return {
        tier: 'Extra Large',
        badge: 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800',
        reason: rev >= xlTurnover ? `Turnover LKR ${rev}M ≥ ${xlTurnover}M` : `Headcount ${emp} ≥ ${xlEmployees} employees`,
      };
    }
    if (rev >= lTurnover || emp >= lEmployees) {
      return {
        tier: 'Large',
        badge: 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800',
        reason: rev >= lTurnover ? `Turnover LKR ${rev}M ≥ ${lTurnover}M` : `Headcount ${emp} ≥ ${lEmployees} employees`,
      };
    }
    if (rev >= mTurnover || emp >= mEmployees) {
      return {
        tier: 'Medium',
        badge: 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800',
        reason: rev >= mTurnover ? `Turnover LKR ${rev}M ≥ ${mTurnover}M` : `Headcount ${emp} ≥ ${mEmployees} employees`,
      };
    }
    return {
      tier: 'Small / Micro',
      badge: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
      reason: `Below Medium thresholds (Turnover < LKR ${mTurnover}M & Employees < ${mEmployees})`,
    };
  })();

  // Password evaluation helpers
  const pwdEval = evaluatePasswordStrength(securityForm.newPassword);
  const passwordsMatch = securityForm.newPassword && securityForm.confirmPassword && securityForm.newPassword === securityForm.confirmPassword;
  const passwordsMismatch = securityForm.newPassword && securityForm.confirmPassword && securityForm.newPassword !== securityForm.confirmPassword;

  // Fee schedules list (Category fees strictly 3 Main Tiers, Women belongs to Club Wings)
  const allSchedules = feeData?.schedules || data?.feeSettings?.schedules || [];
  const categorySchedules = allSchedules.filter(
    (s) => (s.feeGroup === 'Category' || !s.feeGroup) && s.category !== 'IndividualWomen'
  );
  const clubSchedules = allSchedules.filter((s) => s.feeGroup === 'Club');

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
      {/* Isolated Modern Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-sky-400">
            <ShieldCheck className="h-4 w-4" /> Sabaragamuwa Chamber of Commerce & Industry
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
            Enterprise Settings & System Governance
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Institutional metadata, bank-grade credentials, membership fee schedules & automated lifecycle rules.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            System Active • {data?.chamberSettings?.systemVersion || 'v2.6 Enterprise'}
          </span>
        </div>
      </div>

      {/* Modern Master-Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sub-Navigation Sidebar */}
        <aside className="lg:col-span-3 space-y-2">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-2 shadow-xs space-y-1">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Settings Navigation
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-blue-500/40 text-blue-100'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Main Content Canvas */}
        <main className="lg:col-span-9 space-y-6">
          {/* ========================================================================= */}
          {/* TAB 1: ADMIN PROFILE & AVATAR */}
          {/* ========================================================================= */}
          {activeTab === 'users' && <UserAccountsPanel />}

          {activeTab === 'profile' && (
            <Card className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                  <User className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                  Administrator Identity & Contact Profile
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
                  Update administrative avatar, display name, contact hotline, and primary system email.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleProfileSubmit} className="space-y-6">
                  {/* Avatar Upload Area */}
                  <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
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
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold">
                          Recommended: 500x500px
                        </span>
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
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                        placeholder="e.g. admin"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Official Contact Mobile *
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="tel"
                          required
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          placeholder="+94 71 234 5678"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Institutional Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="email"
                          required
                          value={profileForm.email}
                          onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          placeholder="admin@saborachamber.lk"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <LoadingButton
                      type="submit"
                      loading={updateMutation.isPending}
                      className="rounded-xl px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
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
            <Card className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                  <KeyRound className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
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
                        value={securityForm.currentPassword}
                        onChange={(e) => setSecurityForm({ ...securityForm, currentPassword: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pr-10 pl-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                        placeholder="Enter your current password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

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
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pr-10 pl-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                        placeholder="Create strong new password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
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
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${pwdEval.color}`}
                          style={{ width: pwdEval.width }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 5-Point Security Checklist */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 max-w-lg space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Security Policy Requirements Checklist
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className={`flex items-center gap-1.5 ${securityForm.newPassword.length >= 8 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                        {securityForm.newPassword.length >= 8 ? <Check className="h-4 w-4 text-emerald-500" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
                        <span>At least 8 characters</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${/[A-Z]/.test(securityForm.newPassword) ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                        {/[A-Z]/.test(securityForm.newPassword) ? <Check className="h-4 w-4 text-emerald-500" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
                        <span>One uppercase letter (A-Z)</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${/[a-z]/.test(securityForm.newPassword) ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                        {/[a-z]/.test(securityForm.newPassword) ? <Check className="h-4 w-4 text-emerald-500" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
                        <span>One lowercase letter (a-z)</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${/[0-9]/.test(securityForm.newPassword) ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                        {/[0-9]/.test(securityForm.newPassword) ? <Check className="h-4 w-4 text-emerald-500" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
                        <span>At least one number (0-9)</span>
                      </div>
                      <div className={`flex items-center gap-1.5 col-span-1 sm:col-span-2 ${/[^A-Za-z0-9]/.test(securityForm.newPassword) ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                        {/[^A-Za-z0-9]/.test(securityForm.newPassword) ? <Check className="h-4 w-4 text-emerald-500" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-300 ml-1.5 mr-1" />}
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
                            : 'border-slate-200 dark:border-slate-800 focus:border-blue-500 focus:ring-blue-500'
                        }`}
                        placeholder="Re-enter new password to verify"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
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

                  <div className="flex justify-end pt-2">
                    <LoadingButton
                      type="submit"
                      loading={updateMutation.isPending}
                      className="rounded-xl px-5 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                    >
                      <Lock className="h-4 w-4 mr-1.5" /> Apply New Security Credentials
                    </LoadingButton>
                  </div>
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
              <Card className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                      <CreditCard className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                      Membership & Club Specialized Fee Matrix
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      1-Time Entrance Fees vs Periodic Annual Subscriptions. Deactivate fees anytime without breaking historical ledger audits.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    onClick={() => openScheduleModal()}
                    className="rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Fee Schedule
                  </Button>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  {/* Category Schedules Section */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Building2 className="h-4 w-4 text-slate-500" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        1. Chamber Membership Categories (3 Main Tiers)
                      </h4>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
                          <tr>
                            <th className="py-2.5 px-3">Category Name</th>
                            <th className="py-2.5 px-3">Year</th>
                            <th className="py-2.5 px-3">Entrance Fee (1-Time)</th>
                            <th className="py-2.5 px-3">Subscription (Tenure)</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                          {categorySchedules.map((item) => (
                            <tr key={`${item.category}-${item.year}`} className={item.isActive === false ? 'opacity-50 bg-slate-50/50 dark:bg-slate-900/50' : ''}>
                              <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                                {CATEGORY_NAMES[item.category] || item.category}
                              </td>
                              <td className="py-3 px-3 font-mono">{item.year}</td>
                              <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(item.entranceFee)}
                              </td>
                              <td className="py-3 px-3">
                                <span className="font-semibold text-blue-600 dark:text-sky-400">{formatCurrency(item.annualFee)}</span>
                                <span className="text-[10px] text-slate-400 ml-1">/ {item.billingTenure || 'Annual'}</span>
                              </td>
                              <td className="py-3 px-3 text-center">
                                <button
                                  type="button"
                                  disabled={togglingCategory === `${item.category}-${item.year}`}
                                  onClick={() => handleToggleFee(item.category, item.year)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                                    item.isActive !== false
                                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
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
                                  onClick={() => openScheduleModal(item)}
                                  className="h-7 w-7 p-0 cursor-pointer text-slate-600 hover:text-blue-600"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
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
                  </div>

                  {/* Club Schedules Section */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="h-4 w-4 text-blue-500" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        2. Specialized Clubs & Wings (4 Wings)
                      </h4>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
                          <tr>
                            <th className="py-2.5 px-3">Specialized Wing / Club</th>
                            <th className="py-2.5 px-3">Year</th>
                            <th className="py-2.5 px-3">Club Intake Fee (1-Time)</th>
                            <th className="py-2.5 px-3">Forum Subscription</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                          {clubSchedules.map((item) => (
                            <tr key={`${item.category}-${item.year}`} className={item.isActive === false ? 'opacity-50 bg-slate-50/50 dark:bg-slate-900/50' : ''}>
                              <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                                {CATEGORY_NAMES[item.category] || item.category}
                              </td>
                              <td className="py-3 px-3 font-mono">{item.year}</td>
                              <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(item.entranceFee)}
                              </td>
                              <td className="py-3 px-3">
                                <span className="font-semibold text-blue-600 dark:text-sky-400">{formatCurrency(item.annualFee)}</span>
                                <span className="text-[10px] text-slate-400 ml-1">/ {item.billingTenure || 'Annual'}</span>
                              </td>
                              <td className="py-3 px-3 text-center">
                                <button
                                  type="button"
                                  disabled={togglingCategory === `${item.category}-${item.year}`}
                                  onClick={() => handleToggleFee(item.category, item.year)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                                    item.isActive !== false
                                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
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
                                  onClick={() => openScheduleModal(item)}
                                  className="h-7 w-7 p-0 cursor-pointer text-slate-600 hover:text-blue-600"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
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
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 5: ENTERPRISE SCALE THRESHOLDS */}
          {/* ========================================================================= */}
          {activeTab === 'scale' && (
            <div className="space-y-6">
              <Card className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        <BarChart3 className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                        National Enterprise Scale Engine Rules (Micro / Small / Medium / Large)
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Configure statutory revenue turnover (LKR Millions) and full-time employee headcount thresholds governing automated enterprise tiering.
                      </CardDescription>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {scaleForm && (
                        <button
                          type="button"
                          onClick={() =>
                            setScaleForm((prev) => ({
                              ...prev,
                              autoClassificationEnabled: !prev.autoClassificationEnabled,
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            scaleForm.autoClassificationEnabled
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 shadow-xs'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                          }`}
                          title="Toggle automated size classification when businesses are registered or updated"
                        >
                          {scaleForm.autoClassificationEnabled ? (
                            <ToggleRight className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="h-4 w-4 text-slate-400" />
                          )}
                          <span>Auto Classification {scaleForm.autoClassificationEnabled ? 'Active' : 'Disabled'}</span>
                        </button>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={recalculateScaleMutation.isPending}
                        onClick={handleRecalculateScale}
                        className="rounded-xl text-xs font-semibold cursor-pointer border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        title="Recalculate scale categories for all existing businesses in database"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${recalculateScaleMutation.isPending ? 'animate-spin text-blue-600' : 'text-slate-500'}`} />
                        {recalculateScaleMutation.isPending ? 'Recalculating...' : 'Recalculate Database'}
                      </Button>

                      <LoadingButton
                        type="button"
                        size="sm"
                        loading={updateScaleMutation.isPending}
                        onClick={handleSaveScaleThresholds}
                        className="rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs"
                      >
                        <Save className="h-3.5 w-3.5 mr-1.5" /> Save Thresholds
                      </LoadingButton>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-6 space-y-6">
                  {scaleForm && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      {/* 1. MANUFACTURING SECTOR */}
                      <div className="rounded-2xl border border-blue-200/80 dark:border-blue-900/50 bg-gradient-to-b from-blue-50/40 via-white to-white dark:from-blue-950/20 dark:via-slate-900 dark:to-slate-900 p-5 shadow-xs space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-blue-100 dark:border-blue-900/40">
                          <div className="flex items-center gap-2">
                            <span className="p-2 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-sky-400">
                              <Factory className="h-4 w-4" />
                            </span>
                            <div>
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">Manufacturing</h4>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">Industry, Processing & Mining</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-sky-300">
                            Sector A
                          </span>
                        </div>

                        {/* Medium Boundary */}
                        <div className="space-y-2 p-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-amber-500" /> Medium Enterprise Threshold
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Turnover (LKR M)</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.manufacturing?.mediumTurnover ?? ''}
                                onChange={(e) => handleScaleThresholdChange('manufacturing', 'mediumTurnover', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Employees</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.manufacturing?.mediumEmployees ?? ''}
                                onChange={(e) => handleScaleThresholdChange('manufacturing', 'mediumEmployees', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Large Boundary */}
                        <div className="space-y-2 p-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-[11px] font-bold text-blue-700 dark:text-sky-400 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-blue-500" /> Large Enterprise Threshold
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Turnover (LKR M)</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.manufacturing?.largeTurnover ?? ''}
                                onChange={(e) => handleScaleThresholdChange('manufacturing', 'largeTurnover', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Employees</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.manufacturing?.largeEmployees ?? ''}
                                onChange={(e) => handleScaleThresholdChange('manufacturing', 'largeEmployees', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Extra Large Boundary */}
                        <div className="space-y-2 p-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-[11px] font-bold text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-purple-500" /> Extra Large / Conglomerate
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Turnover (LKR M)</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.manufacturing?.extraLargeTurnover ?? ''}
                                onChange={(e) => handleScaleThresholdChange('manufacturing', 'extraLargeTurnover', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Employees</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.manufacturing?.extraLargeEmployees ?? ''}
                                onChange={(e) => handleScaleThresholdChange('manufacturing', 'extraLargeEmployees', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 2. SERVICES & TECH SECTOR */}
                      <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 bg-gradient-to-b from-emerald-50/40 via-white to-white dark:from-emerald-950/20 dark:via-slate-900 dark:to-slate-900 p-5 shadow-xs space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-emerald-100 dark:border-emerald-900/40">
                          <div className="flex items-center gap-2">
                            <span className="p-2 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                              <Briefcase className="h-4 w-4" />
                            </span>
                            <div>
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">Services & Technology</h4>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">Software, Hospitality & Professional</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                            Sector B
                          </span>
                        </div>

                        {/* Medium Boundary */}
                        <div className="space-y-2 p-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-amber-500" /> Medium Enterprise Threshold
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Turnover (LKR M)</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.service?.mediumTurnover ?? ''}
                                onChange={(e) => handleScaleThresholdChange('service', 'mediumTurnover', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Employees</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.service?.mediumEmployees ?? ''}
                                onChange={(e) => handleScaleThresholdChange('service', 'mediumEmployees', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Large Boundary */}
                        <div className="space-y-2 p-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-[11px] font-bold text-blue-700 dark:text-sky-400 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-blue-500" /> Large Enterprise Threshold
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Turnover (LKR M)</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.service?.largeTurnover ?? ''}
                                onChange={(e) => handleScaleThresholdChange('service', 'largeTurnover', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Employees</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.service?.largeEmployees ?? ''}
                                onChange={(e) => handleScaleThresholdChange('service', 'largeEmployees', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Extra Large Boundary */}
                        <div className="space-y-2 p-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-[11px] font-bold text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-purple-500" /> Extra Large / Conglomerate
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Turnover (LKR M)</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.service?.extraLargeTurnover ?? ''}
                                onChange={(e) => handleScaleThresholdChange('service', 'extraLargeTurnover', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Employees</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.service?.extraLargeEmployees ?? ''}
                                onChange={(e) => handleScaleThresholdChange('service', 'extraLargeEmployees', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 3. TRADING SECTOR */}
                      <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/50 bg-gradient-to-b from-amber-50/40 via-white to-white dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900 p-5 shadow-xs space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-amber-100 dark:border-amber-900/40">
                          <div className="flex items-center gap-2">
                            <span className="p-2 rounded-xl bg-amber-600/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400">
                              <ShoppingBag className="h-4 w-4" />
                            </span>
                            <div>
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">Wholesale & Retail</h4>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">Distribution, Import/Export & Trade</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
                            Sector C
                          </span>
                        </div>

                        {/* Medium Boundary */}
                        <div className="space-y-2 p-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-amber-500" /> Medium Enterprise Threshold
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Turnover (LKR M)</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.trading?.mediumTurnover ?? ''}
                                onChange={(e) => handleScaleThresholdChange('trading', 'mediumTurnover', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Employees</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.trading?.mediumEmployees ?? ''}
                                onChange={(e) => handleScaleThresholdChange('trading', 'mediumEmployees', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Large Boundary */}
                        <div className="space-y-2 p-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-[11px] font-bold text-blue-700 dark:text-sky-400 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-blue-500" /> Large Enterprise Threshold
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Turnover (LKR M)</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.trading?.largeTurnover ?? ''}
                                onChange={(e) => handleScaleThresholdChange('trading', 'largeTurnover', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Employees</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.trading?.largeEmployees ?? ''}
                                onChange={(e) => handleScaleThresholdChange('trading', 'largeEmployees', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Extra Large Boundary */}
                        <div className="space-y-2 p-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-[11px] font-bold text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-purple-500" /> Extra Large / Conglomerate
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Turnover (LKR M)</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.trading?.extraLargeTurnover ?? ''}
                                onChange={(e) => handleScaleThresholdChange('trading', 'extraLargeTurnover', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">Min Employees</label>
                              <input
                                type="number"
                                min="0"
                                value={scaleForm.trading?.extraLargeEmployees ?? ''}
                                onChange={(e) => handleScaleThresholdChange('trading', 'extraLargeEmployees', e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* LIVE SCALE CLASSIFIER SIMULATOR */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                          <Calculator className="h-4 w-4" />
                        </span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white">Live Enterprise Scale Engine Simulator</h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Test how arbitrary revenue and headcount values evaluate under the active configuration</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Simulated Tier:</span>
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-xs ${simulatedTier.badge}`}>
                          <Sparkles className="h-3 w-3" />
                          {simulatedTier.tier}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Economic Sector</label>
                        <select
                          value={scaleTester.sector}
                          onChange={(e) => setScaleTester((prev) => ({ ...prev, sector: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="Manufacturing">Manufacturing & Industrial</option>
                          <option value="Service">Services & Technology</option>
                          <option value="Trading">Wholesale & Retail Trading</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Annual Turnover (LKR Millions)</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={scaleTester.turnover}
                          onChange={(e) => setScaleTester((prev) => ({ ...prev, turnover: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g. 150"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">Full-Time Employees (Headcount)</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={scaleTester.employees}
                          onChange={(e) => setScaleTester((prev) => ({ ...prev, employees: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g. 45"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50 flex items-center justify-between text-xs text-blue-700 dark:text-sky-300">
                      <div className="flex items-center gap-2">
                        <BadgeCheck className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" />
                        <span><strong>Classification Rule Trigger:</strong> {simulatedTier.reason}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">Evaluation logic: Extra Large &gt; Large &gt; Medium &gt; Small</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 p-4 text-xs text-blue-700 dark:text-sky-300 flex items-center justify-between flex-wrap gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <span className="font-bold">Scale Balance Guarantee: </span>
                      <span>Micro & Small enterprises dynamically map into General Membership categories, while Medium & Large enterprises automatically balance into Corporate and Trade Association quotas.</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <LoadingButton
                        type="button"
                        size="sm"
                        loading={updateScaleMutation.isPending}
                        onClick={handleSaveScaleThresholds}
                        className="rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs"
                      >
                        <Save className="h-3.5 w-3.5 mr-1.5" /> Save Engine Thresholds
                      </LoadingButton>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 6: GOVERNANCE POLICIES & DB MAINTENANCE */}
          {/* ========================================================================= */}
          {activeTab === 'policy' && (
            <div className="space-y-6">
              <LegacyBoardApprovedPanel />
              <SettingsSectionPanel section="Membership" title="Membership" icon={Sliders} fields={MEMBERSHIP_FIELDS}
                description="Validity of a new or renewed membership, and years before Life Membership." />
              <SettingsSectionPanel section="Lifecycle" title="Membership lifecycle" icon={Sliders} fields={LIFECYCLE_FIELDS}
                description="Active, Grace, Arrears, Deactivated, Deleted. Life Members never expire." />
              <SettingsSectionPanel section="YouthClub" title="Youth Club" icon={Sliders} fields={YOUTH_FIELDS} countLabels={YOUTH_COUNT_LABELS}
                description="Age range for enrolment and what happens when a member ages out." />
              <SettingsSectionPanel section="Alerts" title="Dashboard alerts" icon={Sliders} fields={ALERT_FIELDS}
                description="Which alerts the dashboard shows." />

              {/* Database Maintenance & Expiry Daemon Card (Preserved from Screenshot) */}
              <Card className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
                  <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                    <Clock className="h-5 w-5 text-amber-500" />
                    Automated Lifecycle Daemon
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
                    Background engine for age-out transitions and auto-inactive marking.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  {/* Auto Inactive Checker Action */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
                        Default Membership Validity Period & Auto-Inactive Engine
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xl">
                        Runs an immediate lifecycle audit: automatically transitions expired memberships past validity tenure to Inactive and archives Youth Club members above the Youth Club maximum age to Alumni.
                      </p>
                    </div>
                    <LoadingButton
                      type="button"
                      loading={isEvaluatingLifecycle}
                      onClick={handleRunLifecycle}
                      variant="outline"
                      className="rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Run Auto-Inactive & Age-Out Check Now
                    </LoadingButton>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      </div>

      {/* ========================================================================= */}
      {/* ADD / EDIT FEE SCHEDULE MODAL */}
      {/* ========================================================================= */}
      {scheduleModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-blue-600" />
                {scheduleModal.isEditing ? 'Edit Fee Schedule' : 'Add New Fee Schedule'}
              </h3>
              <button
                type="button"
                onClick={() => setScheduleModal({ ...scheduleModal, isOpen: false })}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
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
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                >
                  <optgroup label="Chamber Membership Categories (3 Main Tiers)">
                    {CATEGORY_DEFINITIONS.filter((c) => c.group === 'Category').map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Specialized Clubs & Wings (4 Wings)">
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
                    min={2020}
                    max={2035}
                    value={scheduleModal.year}
                    onChange={(e) => setScheduleModal({ ...scheduleModal, year: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Billing Tenure *
                  </label>
                  <select
                    value={scheduleModal.billingTenure}
                    onChange={(e) => setScheduleModal({ ...scheduleModal, billingTenure: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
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
                    step="100"
                    value={scheduleModal.entranceFee}
                    onChange={(e) => setScheduleModal({ ...scheduleModal, entranceFee: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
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
                    step="100"
                    value={scheduleModal.annualFee}
                    onChange={(e) => setScheduleModal({ ...scheduleModal, annualFee: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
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
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Empty: from 1 January of the schedule year. Bills before this date show "No fee set".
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
                  className="rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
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
