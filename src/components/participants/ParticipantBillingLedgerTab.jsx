import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Plus,
  CheckCircle2,
  AlertCircle,
  Banknote,
  Trash2,
  Edit3,
  X,
  History,
  Check,
  Sparkles,
  ArrowUpDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatusBadge } from '@/components/common/Common';
import { LoadingButton } from '@/components/common/LoadingButton';
import { formatCurrency, formatDate, humanize } from '@/lib/formatters';
import {
  recordPayment,
  issuePayment,
  updatePayment,
  deletePayment,
  initializeParticipantBilling,
} from '@/api/members.api';
import { useFeeSettings } from '@/hooks/useAdminSettings';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { HistoricalPaymentForm } from '@/components/participants/ExistingMemberPanel';
import { findFee } from '@/lib/fees';

export default function ParticipantBillingLedgerTab({ participant, onUpdated }) {
  const member = participant?.member;
  const rawPayments = member?.payments ?? [];
  // P6b-3: Admin adds past payments from the paper file; no opening-balance invoice for an existing member.
  const { isAdmin } = useCurrentUser();
  const historical = participant?.entryMode === 'Historical';
  const canAddHistorical = isAdmin() && member && member.role === 'Member';
  const [showHistorical, setShowHistorical] = useState(false);

  // Always fetch fresh fee settings from Admin Settings
  const { data: feeSettingsData, refetch: refetchFees } = useFeeSettings({
    refetchOnMount: 'always',
    staleTime: 0,
  });
  const schedules = useMemo(() => feeSettingsData?.schedules ?? [], [feeSettingsData]);

  const [isInitializing, setIsInitializing] = useState(false);

  // Sorting state: 'asc' = Oldest to Newest (Default per Chamber ledger audit rules), 'desc' = Newest to Oldest
  const [sortOrder, setSortOrder] = useState('asc');

  // Sorted Payments
  const payments = useMemo(() => {
    const list = [...rawPayments];
    list.sort((a, b) => {
      const yearA = parseInt(a.year, 10) || 0;
      const yearB = parseInt(b.year, 10) || 0;
      if (yearA !== yearB) {
        return sortOrder === 'asc' ? yearA - yearB : yearB - yearA;
      }
      const dateA = new Date(a.dueDate || a.paidDate || a.createdAt || 0).getTime();
      const dateB = new Date(b.dueDate || b.paidDate || b.createdAt || 0).getTime();
      return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
    });
    return list;
  }, [rawPayments, sortOrder]);

  // Accurately resolve Participant's Primary Category
  const participantCategory = useMemo(() => {
    if (member?.category) {
      const c = member.category;
      if (c === 'Ordinary' || c === 'IndividualWomen' || c === 'IndividualGeneral' || c === 'Individual') {
        return 'IndividualNormal';
      }
      if (c.toLowerCase().includes('association') || c === 'ApprovedAssociation') {
        return 'Association';
      }
      if (c.toLowerCase().includes('corporate')) {
        return 'Corporate';
      }
      return c;
    }
    if (participant?.type === 'Organisation') {
      const orgType = (participant?.organisationProfile?.orgType || '').toLowerCase();
      if (orgType.includes('association') || orgType.includes('guild')) return 'Association';
      return 'Corporate';
    }
    const youthWing = participant?.wingEnrollments?.find((w) => w.wingType === 'YouthBusinessClub');
    if (youthWing) return 'YouthBusinessClub';
    return 'IndividualNormal';
  }, [member, participant]);

  // Human-readable Category Label
  const categoryDisplayName = useMemo(() => {
    switch (participantCategory) {
      case 'Corporate':
        return 'Corporate Enterprise';
      case 'Association':
        return 'Trade Association & Guild';
      case 'YouthBusinessClub':
        return 'Youth Business Club Affiliate';
      case 'WomensWing':
        return "Women Entrepreneurs' Wing Affiliate";
      case 'DifferentlyAbledNetwork':
        return 'Differently-Abled Network Affiliate';
      case 'LifeMember':
        return 'Life Member';
      default:
        return 'Individual (General Membership)';
    }
  }, [participantCategory]);

  // Helper to resolve the configured fee schedule from Admin Settings
  const resolveFeeAmount = (feeType, targetYear) => {
    const yr = parseInt(targetYear, 10) || new Date().getFullYear();

    const source = feeSourceOf(feeType);
    return source ? findFee(schedules, source[0], yr)[source[1]] : null; // other charges: the amount is typed in
  };

  // P5-2: the fee schedule is the only source. No active fee: no amount and "No fee set for <category> <year>".
  const feeSourceOf = (feeType) => {
    switch (feeType) {
      case 'EntranceFee':
        return [participantCategory, 'entranceFee'];
      case 'AnnualFee':
        return [participantCategory, 'annualFee'];
      case 'YouthBusinessClubEntranceFee':
        return ['YouthBusinessClub', 'entranceFee'];
      case 'YouthBusinessClubSubscription':
        return ['YouthBusinessClub', 'annualFee'];
      case 'WomensWingEntranceFee':
        return ['WomensWing', 'entranceFee'];
      case 'WomensWingSubscription':
        return ['WomensWing', 'annualFee'];
      case 'DifferentlyAbledNetworkEntranceFee':
        return ['DifferentlyAbledNetwork', 'entranceFee'];
      case 'DifferentlyAbledNetworkSubscription':
        return ['DifferentlyAbledNetwork', 'annualFee'];
      case 'LifeMemberEntranceFee':
        return ['LifeMember', 'entranceFee'];
      case 'LifeMemberSubscription':
        return ['LifeMember', 'annualFee'];
      default:
        return null;
    }
  };

  // Unified Record Payment / Issue Fee Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentMode, setPaymentMode] = useState('upcoming'); // 'legacy' (Past Settled) vs 'upcoming' (New/Upcoming Fee)
  const [paymentForm, setPaymentForm] = useState({
    paymentType: 'AnnualFee',
    amount: '',
    year: new Date().getFullYear(),
    dueDate: new Date().toISOString().split('T')[0],
    isPaidImmediately: false,
    paidDate: new Date().toISOString().split('T')[0],
    receiptNo: '',
    paymentMethod: 'Bank Transfer',
    notes: '',
  });
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  // Mark as Paid Modal
  const [markPaidModalOpen, setMarkPaidModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [markPaidForm, setMarkPaidForm] = useState({
    receiptNo: '',
    paidDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'Cash',
    notes: '',
  });
  const [isSubmittingMarkPaid, setIsSubmittingMarkPaid] = useState(false);

  // Edit Payment Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    id: null,
    amount: 0,
    dueDate: '',
    paidDate: '',
    receiptNo: '',
    status: 'Due',
    paymentMethod: 'Cash',
    notes: '',
  });
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Financial Aggregations
  const totalAssessed = rawPayments.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
  const totalPaid = rawPayments
    .filter((p) => p.status === 'Paid')
    .reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
  const totalOutstanding = rawPayments
    .filter((p) => p.status === 'Due' || p.status === 'Overdue')
    .reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);

  // Handle Auto-Initialize Billing
  const handleInitializeBilling = async () => {
    setIsInitializing(true);
    try {
      await initializeParticipantBilling(participant.id);
      toast.success('Billing account & initial fee schedules generated successfully');
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to initialize billing');
    } finally {
      setIsInitializing(false);
    }
  };

  // Accurately resolve recorded Entrance Fee types to strictly enforce 1-Time Intake Rule
  const recordedEntranceTypes = useMemo(() => {
    return new Set(
      rawPayments
        .filter((p) => {
          const t = p.type || '';
          return (
            t === 'EntranceFee' ||
            t.toLowerCase().includes('entrance') ||
            t.toLowerCase().includes('enrolment')
          );
        })
        .map((p) => p.type)
    );
  }, [rawPayments]);

  // Open Unified Payment Modal
  const openUnifiedPaymentModal = (defaultMode = 'upcoming') => {
    setPaymentMode(defaultMode);
    refetchFees(); // Ensure latest fee schedules from settings
    const currentYear = new Date().getFullYear();

    const getDefaultFeeType = () => {
      switch (participantCategory) {
        case 'YouthBusinessClub':
          return 'YouthBusinessClubSubscription';
        case 'WomensWing':
          return 'WomensWingSubscription';
        case 'DifferentlyAbledNetwork':
          return 'DifferentlyAbledNetworkSubscription';
        case 'LifeMember':
          return 'LifeMemberSubscription';
        default:
          return 'AnnualFee';
      }
    };

    const initialType = getDefaultFeeType();

    if (defaultMode === 'legacy') {
      // Past / Legacy mode: User types whatever historical fee was charged by hand
      setPaymentForm({
        paymentType: initialType,
        amount: '', // Leave blank for manual historical typing
        year: currentYear - 1,
        dueDate: new Date().toISOString().split('T')[0],
        isPaidImmediately: true,
        paidDate: new Date().toISOString().split('T')[0],
        receiptNo: '',
        paymentMethod: 'Bank Transfer',
        notes: 'Historical payment settled prior to ERP rollout',
      });
    } else {
      // New / Upcoming mode: Auto-load configured fee according to participant's saved tier
      const autoAmount = resolveFeeAmount(initialType, currentYear);
      setPaymentForm({
        paymentType: initialType,
        amount: autoAmount ?? '',
        year: currentYear,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        isPaidImmediately: false,
        paidDate: new Date().toISOString().split('T')[0],
        receiptNo: `REC-${currentYear}-${Math.floor(1000 + Math.random() * 9000)}`,
        paymentMethod: 'Cash',
        notes: `${currentYear} ${humanize(initialType)} (${categoryDisplayName})`,
      });
    }
    setPaymentModalOpen(true);
  };

  // When user selects a different Fee Type:
  const handleFeeTypeChange = (newFeeType) => {
    if (paymentMode === 'upcoming') {
      const autoAmount = resolveFeeAmount(newFeeType, paymentForm.year);
      setPaymentForm((prev) => ({
        ...prev,
        paymentType: newFeeType,
        amount: autoAmount ?? '',
        notes: `${prev.year} ${humanize(newFeeType)} (${categoryDisplayName})`,
      }));
    } else {
      setPaymentForm((prev) => ({
        ...prev,
        paymentType: newFeeType,
      }));
    }
  };

  // When user changes Year
  const handleYearChange = (newYear) => {
    if (paymentMode === 'upcoming') {
      const autoAmount = resolveFeeAmount(paymentForm.paymentType, newYear);
      setPaymentForm((prev) => ({
        ...prev,
        year: newYear,
        amount: autoAmount ?? '',
        notes: `${newYear} ${humanize(prev.paymentType)} (${categoryDisplayName})`,
      }));
    } else {
      setPaymentForm((prev) => ({
        ...prev,
        year: newYear,
      }));
    }
  };

  const feeNotice = (() => {
    const source = feeSourceOf(paymentForm.paymentType);
    if (!source) return null;
    return findFee(schedules, source[0], parseInt(paymentForm.year, 10) || new Date().getFullYear()).message;
  })();

  // Check if the currently selected fee type is a 1-Time Entrance Fee
  const isSelectedFeeEntrance = useMemo(() => {
    const t = paymentForm.paymentType || '';
    return t === 'EntranceFee' || t.toLowerCase().includes('entrance') || t.toLowerCase().includes('enrolment');
  }, [paymentForm.paymentType]);

  // Strictly check if that Entrance Fee is already recorded in this member's ledger
  const isEntranceAlreadyRecorded = useMemo(() => {
    return isSelectedFeeEntrance && recordedEntranceTypes.has(paymentForm.paymentType);
  }, [isSelectedFeeEntrance, recordedEntranceTypes, paymentForm.paymentType]);

  // Handle Unified Payment Submit
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!member?.id) {
      toast.error('Member billing profile missing. Please initialize billing first.');
      return;
    }

    if (isEntranceAlreadyRecorded) {
      toast.error(
        `${humanize(paymentForm.paymentType)} has already been recorded in this member's billing ledger. Entrance fees are 1-time intake charges and cannot be added again.`
      );
      return;
    }

    const isLegacy = paymentMode === 'legacy';
    const isPaid = isLegacy || paymentForm.isPaidImmediately;
    const amountVal = parseFloat(paymentForm.amount);

    if (isNaN(amountVal) || amountVal <= 0) {
      toast.error('Please enter a valid payment amount greater than 0');
      return;
    }

    if (isPaid && !paymentForm.receiptNo.trim()) {
      toast.error('Receipt / Voucher No is required when recording settled payments');
      return;
    }

    setIsSubmittingPayment(true);
    try {
      await issuePayment(member.id, {
        paymentType: paymentForm.paymentType,
        amount: amountVal,
        year: parseInt(paymentForm.year, 10),
        dueDate: isLegacy ? paymentForm.paidDate : paymentForm.dueDate,
        status: isPaid ? 'Paid' : 'Due',
        paidDate: isPaid ? paymentForm.paidDate : null,
        receiptNo: isPaid ? paymentForm.receiptNo.trim() : null,
        paymentMethod: paymentForm.paymentMethod,
        notes: paymentForm.notes.trim(),
        isLegacy: isLegacy,
      });

      toast.success(
        isLegacy
          ? 'Historical past payment recorded successfully'
          : isPaid
          ? 'New payment recorded as Paid'
          : 'New fee bill issued with status Due'
      );
      setPaymentModalOpen(false);
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to record payment');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  // Open Mark Paid Modal
  const openMarkPaid = (p) => {
    setSelectedPayment(p);
    setMarkPaidForm({
      receiptNo: p.receiptNo || `REC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      paidDate: new Date().toISOString().split('T')[0],
      paymentMethod: p.paymentMethod || 'Bank Transfer',
      notes: p.notes || '',
    });
    setMarkPaidModalOpen(true);
  };

  // Handle Mark Paid Submit
  const handleMarkPaidSubmit = async (e) => {
    e.preventDefault();
    if (!member?.id || !selectedPayment?.id) return;
    if (!markPaidForm.receiptNo.trim()) {
      toast.error('Receipt No is required');
      return;
    }
    setIsSubmittingMarkPaid(true);
    try {
      await recordPayment(member.id, selectedPayment.id, {
        receiptNo: markPaidForm.receiptNo.trim(),
        paidDate: markPaidForm.paidDate,
        paymentMethod: markPaidForm.paymentMethod,
        notes: markPaidForm.notes,
      });
      toast.success('Payment recorded and marked as Paid');
      setMarkPaidModalOpen(false);
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to record payment');
    } finally {
      setIsSubmittingMarkPaid(false);
    }
  };

  // Open Edit Modal
  const openEdit = (p) => {
    setEditForm({
      id: p.id,
      amount: p.amount,
      dueDate: p.dueDate ? String(p.dueDate).split('T')[0] : '',
      paidDate: p.paidDate ? String(p.paidDate).split('T')[0] : '',
      receiptNo: p.receiptNo || '',
      status: p.status || 'Due',
      paymentMethod: p.paymentMethod || 'Cash',
      notes: p.notes || '',
    });
    setEditModalOpen(true);
  };

  // Handle Edit Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!member?.id || !editForm.id) return;
    setIsSubmittingEdit(true);
    try {
      await updatePayment(member.id, editForm.id, {
        amount: parseFloat(editForm.amount),
        dueDate: editForm.dueDate,
        paidDate: editForm.status === 'Paid' ? editForm.paidDate || new Date().toISOString().split('T')[0] : null,
        receiptNo: editForm.receiptNo || null,
        status: editForm.status,
        paymentMethod: editForm.paymentMethod,
        notes: editForm.notes,
      });
      toast.success('Billing item updated successfully');
      setEditModalOpen(false);
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to update billing item');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // Handle Delete Payment
  const handleDeletePayment = async (paymentId) => {
    if (!member?.id) return;
    if (window.confirm('Are you sure you want to delete this payment record? This will adjust the ledger balance.')) {
      try {
        await deletePayment(member.id, paymentId);
        toast.success('Payment record deleted from ledger');
        if (onUpdated) onUpdated();
      } catch (err) {
        toast.error(err?.response?.data?.error?.message || 'Failed to delete payment');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Invoiced */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Assessed Fees</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-sky-400">
              <Banknote className="h-4 w-4" />
            </div>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(totalAssessed)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">1-Time Entrance + Annual Subscriptions</div>
        </div>

        {/* Total Collected */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Total Settled / Paid</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-2">
            {formatCurrency(totalPaid)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Verified receipts & cleared funds</div>
        </div>

        {/* Outstanding Balance */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">Outstanding Balance</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              <AlertCircle className="h-4 w-4" />
            </div>
          </div>
          <div className="text-xl font-black text-rose-600 dark:text-rose-400 mt-2">
            {formatCurrency(totalOutstanding)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {totalOutstanding > 0 ? 'Due for settlement' : 'Account in Good Standing'}
          </div>
        </div>
      </div>

      {/* Main Ledger Card */}
      <Card className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                <CreditCard className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                Member & Affiliate Fee Ledger
              </CardTitle>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-blue-800">
                Tier: {categoryDisplayName}
              </span>
            </div>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tracks 1-time entrance fees, annual subscriptions, specialized club fees, and legacy historical payments.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!member && (
              <LoadingButton
                type="button"
                loading={isInitializing}
                onClick={handleInitializeBilling}
                className="rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1" /> Initialize Billing Account
              </LoadingButton>
            )}

            {canAddHistorical && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowHistorical((v) => !v)}
                data-testid="add-historical-payment"
                className="rounded-xl text-xs font-semibold border-stone-300 text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 flex items-center gap-1.5 cursor-pointer"
              >
                <History className="h-3.5 w-3.5" /> + Historical payment
              </Button>
            )}
            {member && (
              <>
                {/* Unified Record Payment Button */}
                <Button
                  type="button"
                  onClick={() => openUnifiedPaymentModal('legacy')}
                  variant="outline"
                  className="rounded-xl text-xs font-semibold border-amber-300 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="h-3.5 w-3.5" /> + Past / Legacy Payment
                </Button>

                <Button
                  type="button"
                  onClick={() => openUnifiedPaymentModal('upcoming')}
                  className="rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> + Issue New Fee / Bill
                </Button>
              </>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          {showHistorical && canAddHistorical && (
            <div className="mb-4">
              <HistoricalPaymentForm
                member={member}
                participantId={participant.id}
                onDone={() => {
                  setShowHistorical(false);
                  onUpdated?.();
                }}
              />
            </div>
          )}
          {/* Table Toolbar & Sorting Control */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Showing <span className="font-bold text-slate-900 dark:text-white font-mono">{payments.length}</span> billing record{payments.length === 1 ? '' : 's'}
            </div>

            {payments.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Sort Order:</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                  className="rounded-xl text-xs font-semibold gap-1.5 cursor-pointer border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <ArrowUpDown className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                  <span>
                    {sortOrder === 'asc' ? 'Oldest First (Default)' : 'Newest First'}
                  </span>
                </Button>
              </div>
            )}
          </div>

          {payments.length === 0 && historical ? (
            <div className="text-center py-10 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-xs text-slate-500 dark:text-slate-400" data-testid="historical-no-payments">
              No payments recorded. An existing member from a paper file gets no opening invoice; add past payments with <strong>+ Historical payment</strong>.
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-12 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 space-y-3">
              <CreditCard className="h-10 w-10 text-slate-400 mx-auto" />
              <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                No Fee or Payment Records Found
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Auto-generate standard intake fees based on registered membership tier and specialized clubs, or record past historical settlements.
              </p>
              <div className="pt-2">
                <LoadingButton
                  type="button"
                  loading={isInitializing}
                  onClick={handleInitializeBilling}
                  className="rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Auto-Initialize Billing Now
                </LoadingButton>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Fee Type & Description</th>
                    <th className="py-2.5 px-3">Period</th>
                    <th className="py-2.5 px-3">Due Date</th>
                    <th className="py-2.5 px-3">Paid Date</th>
                    <th className="py-2.5 px-3">Payment Method</th>
                    <th className="py-2.5 px-3">Receipt / Voucher #</th>
                    <th className="py-2.5 px-3 text-right">Amount (LKR)</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {payments.map((p) => {
                    const isPaid = p.status === 'Paid';
                    const isEntrance = p.type && p.type.toLowerCase().includes('entrance');
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                            <span>{humanize(p.type)}</span>
                            {isEntrance && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-sky-300 border border-blue-200 dark:border-blue-800">
                                1-Time Intake
                              </span>
                            )}
                            {p.isHistorical && (
                              <span data-testid="historical-payment-chip" className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-stone-100 text-stone-700 dark:bg-stone-900 dark:text-stone-300 border border-stone-300 dark:border-stone-700">
                                Historical
                              </span>
                            )}
                            {p.isLegacy && !p.isHistorical && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Legacy Settled
                              </span>
                            )}
                          </div>
                          {p.notes && <div className="text-[10px] text-slate-400 mt-0.5">{p.notes}</div>}
                        </td>
                        <td className="py-3 px-3 font-mono font-medium">{p.year}</td>
                        <td className="py-3 px-3 text-slate-500">{formatDate(p.dueDate)}</td>
                        <td className="py-3 px-3 font-medium text-slate-700 dark:text-slate-300">
                          {p.paidDate ? formatDate(p.paidDate) : '-'}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {p.paymentMethod || 'Cash'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-slate-800 dark:text-slate-200">
                          {p.receiptNo || '-'}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white font-mono">
                          {formatCurrency(p.amount)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                          {!isPaid && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => openMarkPaid(p)}
                              className="rounded-lg h-7 px-2.5 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                            >
                              <Check className="h-3 w-3 mr-1" /> Mark Paid
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(p)}
                            className="h-7 w-7 p-0 cursor-pointer text-slate-600 hover:text-blue-600"
                            title="Edit billing item"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeletePayment(p.id)}
                            className="h-7 w-7 p-0 cursor-pointer text-slate-600 hover:text-rose-600"
                            title="Delete billing item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ========================================================================= */}
      {/* UNIFIED RECORD PAYMENT / ISSUE FEE MODAL */}
      {/* ========================================================================= */}
      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  {paymentMode === 'legacy' ? (
                    <>
                      <History className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      Record Past / Legacy Settled Payment
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                      Issue New Fee or Record Payment
                    </>
                  )}
                </h3>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Member Profile Tier: <strong className="text-slate-700 dark:text-slate-200">{categoryDisplayName}</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mode Switcher Segment */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMode('legacy');
                    const currentYear = new Date().getFullYear();
                    setPaymentForm((prev) => ({
                      ...prev,
                      year: currentYear - 1,
                      amount: '', // blank for manual typing
                      isPaidImmediately: true,
                      notes: 'Historical payment settled prior to ERP rollout',
                    }));
                  }}
                  className={`py-1.5 px-3 rounded-lg transition-all text-center cursor-pointer flex items-center justify-center gap-1.5 ${
                    paymentMode === 'legacy'
                      ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <History className="h-3.5 w-3.5" /> Past / Legacy Settled
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMode('upcoming');
                    const currentYear = new Date().getFullYear();
                    const autoAmount = resolveFeeAmount(paymentForm.paymentType, currentYear);
                    setPaymentForm((prev) => ({
                      ...prev,
                      year: currentYear,
                      amount: autoAmount ?? '',
                      isPaidImmediately: false,
                      notes: `${currentYear} Chamber Membership Subscription Fee (${categoryDisplayName})`,
                    }));
                  }}
                  className={`py-1.5 px-3 rounded-lg transition-all text-center cursor-pointer flex items-center justify-center gap-1.5 ${
                    paymentMode === 'upcoming'
                      ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-sky-400 shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" /> New / Upcoming Fee Bill
                </button>
              </div>
            </div>

            <form onSubmit={handlePaymentSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Payment / Subscription Fee Type *
                </label>
                <select
                  value={paymentForm.paymentType}
                  onChange={(e) => handleFeeTypeChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                >
                  <optgroup label="── 1. Chamber Main Membership Fees ──">
                    <option
                      value="EntranceFee"
                      disabled={recordedEntranceTypes.has('EntranceFee')}
                    >
                      Chamber Membership Entrance Fee (1-Time)
                      {recordedEntranceTypes.has('EntranceFee') ? ' ── [Already In Ledger]' : ''}
                    </option>
                    <option value="AnnualFee">
                      Chamber Membership Annual Subscription Fee
                    </option>
                  </optgroup>

                  <optgroup label="── 2. Youth Business Club Fees ──">
                    <option
                      value="YouthBusinessClubEntranceFee"
                      disabled={recordedEntranceTypes.has('YouthBusinessClubEntranceFee')}
                    >
                      Youth Business Club Entrance Fee (1-Time)
                      {recordedEntranceTypes.has('YouthBusinessClubEntranceFee') ? ' ── [Already In Ledger]' : ''}
                    </option>
                    <option value="YouthBusinessClubSubscription">
                      Youth Business Club Annual Subscription Fee
                    </option>
                  </optgroup>

                  <optgroup label="── 3. Women Entrepreneurs' Wing Fees ──">
                    <option
                      value="WomensWingEntranceFee"
                      disabled={recordedEntranceTypes.has('WomensWingEntranceFee')}
                    >
                      Women Entrepreneurs' Wing Entrance Fee (1-Time)
                      {recordedEntranceTypes.has('WomensWingEntranceFee') ? ' ── [Already In Ledger]' : ''}
                    </option>
                    <option value="WomensWingSubscription">
                      Women Entrepreneurs' Wing Annual Subscription Fee
                    </option>
                  </optgroup>

                  <optgroup label="── 4. Differently-Abled Business Network Fees ──">
                    <option
                      value="DifferentlyAbledNetworkEntranceFee"
                      disabled={recordedEntranceTypes.has('DifferentlyAbledNetworkEntranceFee')}
                    >
                      Differently-Abled Network Entrance Fee (1-Time)
                      {recordedEntranceTypes.has('DifferentlyAbledNetworkEntranceFee') ? ' ── [Already In Ledger]' : ''}
                    </option>
                    <option value="DifferentlyAbledNetworkSubscription">
                      Differently-Abled Network Annual Subscription Fee
                    </option>
                  </optgroup>

                  <optgroup label="── 5. Life Members Wing Fees ──">
                    <option
                      value="LifeMemberEntranceFee"
                      disabled={recordedEntranceTypes.has('LifeMemberEntranceFee')}
                    >
                      Life Members Wing Enrolment Fee (1-Time)
                      {recordedEntranceTypes.has('LifeMemberEntranceFee') ? ' ── [Already In Ledger]' : ''}
                    </option>
                    <option value="LifeMemberSubscription">
                      Life Members Wing Annual Subscription Fee
                    </option>
                  </optgroup>
                </select>

                {isEntranceAlreadyRecorded && (
                  <div className="mt-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <div>
                      <span className="font-bold">1-Time Intake Fee Already Recorded:</span> This entrance fee is already recorded in the member's billing ledger. Entrance fees cannot be billed repeatedly. To update the recorded amount or receipt details, please use the <strong>Edit</strong> button on the existing table entry.
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Amount (LKR) *
                    </label>
                    {paymentMode === 'upcoming' ? (
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                        <Sparkles className="h-3 w-3" /> Policy Auto
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                        Manual Historical
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    min={1}
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    placeholder={paymentMode === 'legacy' ? 'e.g. 1500 (Historical amount)' : 'Auto fee'}
                    className={`w-full rounded-xl border px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono font-bold ${
                      paymentMode === 'upcoming'
                        ? 'border-blue-300 dark:border-blue-700 bg-blue-50/20 dark:bg-blue-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  />
                  {paymentMode === 'upcoming' && feeNotice && (
                    <span data-testid="fee-not-set" className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5 block">
                      {feeNotice}
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    {paymentMode === 'legacy'
                      ? 'Type the actual historical amount settled at that time'
                      : `Auto from Settings: ${categoryDisplayName}`}
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Billing Cycle / Year *
                  </label>
                  <input
                    type="number"
                    required
                    min={2000}
                    max={2040}
                    value={paymentForm.year}
                    onChange={(e) => handleYearChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* In Upcoming mode, allow toggling whether it's issued as Due or Settled Immediately */}
              {paymentMode === 'upcoming' && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Payment Status on Issue *
                  </label>
                  <div className="flex items-center gap-4 text-xs font-medium">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="isPaidImmediately"
                        checked={!paymentForm.isPaidImmediately}
                        onChange={() => setPaymentForm({ ...paymentForm, isPaidImmediately: false })}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span>Issue as <strong>Due</strong> (Outstanding Bill)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="isPaidImmediately"
                        checked={paymentForm.isPaidImmediately}
                        onChange={() => setPaymentForm({ ...paymentForm, isPaidImmediately: true })}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Mark Settled as <strong>Paid</strong> Now</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Due Date (relevant if not already paid, or as formal due date) */}
              {paymentMode === 'upcoming' && !paymentForm.isPaidImmediately && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Due Date for Settlement *
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentForm.dueDate}
                    onChange={(e) => setPaymentForm({ ...paymentForm, dueDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              )}

              {/* Settlement Fields (Visible when Paid is active) */}
              {(paymentMode === 'legacy' || paymentForm.isPaidImmediately) && (
                <div className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Settlement / Paid Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={paymentForm.paidDate}
                        onChange={(e) => setPaymentForm({ ...paymentForm, paidDate: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Payment Method *
                      </label>
                      <select
                        value={paymentForm.paymentMethod}
                        onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                      >
                        <option value="Cash">Cash</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cheque">Cheque</option>
                        <option value="Online Slip">Online Slip / Gateway</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Receipt / Voucher No *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. REC-2024-8841 or Manual Voucher #1042"
                      value={paymentForm.receiptNo}
                      onChange={(e) => setPaymentForm({ ...paymentForm, receiptNo: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Notes / Auditor Memo
                </label>
                <input
                  type="text"
                  placeholder="e.g. Settled via Bank Deposit Slip, Chamber Council Approval #14"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPaymentModalOpen(false)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  loading={isSubmittingPayment}
                  disabled={isEntranceAlreadyRecorded}
                  size="sm"
                  className={`rounded-xl text-xs font-semibold text-white cursor-pointer ${
                    isEntranceAlreadyRecorded
                      ? 'bg-slate-400 cursor-not-allowed opacity-60'
                      : paymentMode === 'legacy'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {paymentMode === 'legacy' ? (
                    <>
                      <History className="h-3.5 w-3.5 mr-1" /> Save Past Settled Payment
                    </>
                  ) : paymentForm.isPaidImmediately ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1" /> Issue &amp; Mark as Paid
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5 mr-1" /> Issue Fee Bill (Due)
                    </>
                  )}
                </LoadingButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MARK AS PAID MODAL */}
      {/* ========================================================================= */}
      {markPaidModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Mark Payment as Settled / Paid
              </h3>
              <button
                type="button"
                onClick={() => setMarkPaidModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleMarkPaidSubmit} className="p-5 space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs">
                <div className="text-slate-500 dark:text-slate-400">Payment Item:</div>
                <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                  {humanize(selectedPayment?.type)} ({selectedPayment?.year})
                </div>
                <div className="text-emerald-600 dark:text-emerald-400 font-mono font-bold mt-1 text-sm">
                  {formatCurrency(selectedPayment?.amount)}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Official Receipt / Voucher # *
                </label>
                <input
                  type="text"
                  required
                  value={markPaidForm.receiptNo}
                  onChange={(e) => setMarkPaidForm({ ...markPaidForm, receiptNo: e.target.value })}
                  placeholder="e.g. REC-2026-0091"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Paid Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={markPaidForm.paidDate}
                    onChange={(e) => setMarkPaidForm({ ...markPaidForm, paidDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Payment Method *
                  </label>
                  <select
                    value={markPaidForm.paymentMethod}
                    onChange={(e) => setMarkPaidForm({ ...markPaidForm, paymentMethod: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Online Slip">Online Slip</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={markPaidForm.notes}
                  onChange={(e) => setMarkPaidForm({ ...markPaidForm, notes: e.target.value })}
                  placeholder="Bank branch or payment confirmation reference"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMarkPaidModalOpen(false)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  loading={isSubmittingMarkPaid}
                  size="sm"
                  className="rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5 mr-1" /> Confirm Settlement
                </LoadingButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* EDIT PAYMENT ITEM MODAL */}
      {/* ========================================================================= */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 className="h-4 w-4 text-blue-600" /> Edit Billing Item
              </h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Amount (LKR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editForm.amount}
                    onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Status *
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Due">Due</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={editForm.dueDate}
                    onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Paid Date
                  </label>
                  <input
                    type="date"
                    value={editForm.paidDate}
                    onChange={(e) => setEditForm({ ...editForm, paidDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Receipt #
                  </label>
                  <input
                    type="text"
                    value={editForm.receiptNo}
                    onChange={(e) => setEditForm({ ...editForm, receiptNo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Method
                  </label>
                  <select
                    value={editForm.paymentMethod}
                    onChange={(e) => setEditForm({ ...editForm, paymentMethod: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Online Slip">Online Slip</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Notes / Auditor Reference
                </label>
                <input
                  type="text"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditModalOpen(false)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="submit"
                  loading={isSubmittingEdit}
                  size="sm"
                  className="rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  Save Changes
                </LoadingButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
