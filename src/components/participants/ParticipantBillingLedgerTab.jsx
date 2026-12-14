import LifeMemberNo from '@/components/common/LifeMemberNo';
import { todayIso } from '@/lib/dates';
import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import AddFeeDialog from '@/components/fees/AddFeeDialog';
import {
  CreditCard,
  Plus,
  CheckCircle2,
  AlertCircle,
  Banknote,
  Trash2,
  Edit3,
  X,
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
  removePayment,
  initializeParticipantBilling,
} from '@/api/members.api';
import { useFeeSettings } from '@/hooks/useAdminSettings';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { HistoricalPaymentForm } from '@/components/participants/ExistingMemberPanel';
import { CLUB_CODES, FEE_LINE_NAMES, findFee } from '@/lib/fees';
import { askDialog } from '@/components/common/AppDialog';
import { Chip } from '@/components/common/Chip';
import DatePicker from '@/components/common/DatePicker';

export default function ParticipantBillingLedgerTab({ participant, onUpdated }) {
  const member = participant?.member;
  const rawPayments = member?.payments ?? [];
  // P6b-3: Admin adds past payments from the paper file; no opening-balance invoice for an existing member.
  const { isAdmin } = useCurrentUser();
  const historical = participant?.entryMode === 'Historical';
  const canAddHistorical = isAdmin() && member && member.role === 'Member' && participant?.entryMode === 'Historical';
  const [showHistorical, setShowHistorical] = useState(false);
  // "Add fee" is the only way a bill is created. ?addFee=1 (Dashboard "Renewals overdue") opens it at once.
  const canAddFee = isAdmin() && Boolean(member);
  const [searchParams, setSearchParams] = useSearchParams();
  const [addFeeOpen, setAddFeeOpen] = useState(false);
  const [highlightId, setHighlightId] = useState(null);
  const wantsAddFee = searchParams.get('addFee') === '1';
  useEffect(() => {
    if (!wantsAddFee || !canAddFee) return;
    setAddFeeOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('addFee');
    setSearchParams(next, { replace: true });
  }, [wantsAddFee, canAddFee, searchParams, setSearchParams]);
  useEffect(() => {
    if (!highlightId) return undefined;
    document.getElementById(`payment-${highlightId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const timer = setTimeout(() => setHighlightId(null), 4000);
    return () => clearTimeout(timer);
  }, [highlightId]);
  // Only a club affiliate without a ledger account needs one opened (no bill is created by it).
  const needsLedgerAccount = !member && (participant?.chamberRoles?.includes('Affiliate')
    || (!participant?.isMember && participant?.wingEnrollments?.some((w) => w.isActive)));

  // Always fetch fresh fee settings from Admin Settings
  const { data: feeSettingsData, refetch: refetchFees } = useFeeSettings({
    refetchOnMount: 'always',
    staleTime: 0,
  });
  const schedules = useMemo(() => feeSettingsData?.lines ?? [], [feeSettingsData]);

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
        return 'Corporate';
      case 'Association':
        return 'Association';
      case 'YouthBusinessClub':
        return 'Youth Business Club Affiliate';
      case 'WomensWing':
        return "Women Entrepreneurs' Wing Affiliate";
      case 'DifferentlyAbledNetwork':
        return 'Differently-Abled Business Network Affiliate';
      case 'LifeMember':
        return 'Life Member';
      default:
        return 'Individual';
    }
  }, [participantCategory]);

  // Helper to resolve the configured fee schedule from Admin Settings
  const resolveFeeAmount = (feeType) => {
    const source = feeSourceOf(feeType);
    return source ? findFee(schedules, source[0])[source[1]] : null; // other charges: the amount is typed in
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

  // Record payment dialog: money that was received. (A pending bill is added with "Add fee".)
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    paymentType: 'AnnualFee',
    amount: '',
    year: new Date().getFullYear(),
    paidDate: todayIso(),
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
    paidDate: todayIso(),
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

  // Due until the due date has passed; then Overdue with the number of days (Asia/Colombo dates). Paid stays Paid.
  const today = todayIso();
  const overdueDays = (p) => (p.status === 'Paid' || !p.dueDate ? 0
    : Math.max(0, Math.round((Date.parse(today) - Date.parse(String(p.dueDate).slice(0, 10))) / 86400000)));
  const shownStatus = (p) => (p.status === 'Paid' ? 'Paid' : p.status === 'Overdue' || overdueDays(p) > 0 ? 'Overdue' : 'Due');
  const clubOf = (type) => CLUB_CODES.find((c) => type?.startsWith(c));

  // Financial Aggregations
  const totalAssessed = rawPayments.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
  const totalPaid = rawPayments
    .filter((p) => p.status === 'Paid')
    .reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
  const totalOutstanding = rawPayments
    .filter((p) => p.status === 'Due' || p.status === 'Overdue')
    .reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);

  // An affiliate without a member record: opens an empty ledger account, no bills
  const handleInitializeBilling = async () => {
    setIsInitializing(true);
    try {
      await initializeParticipantBilling(participant.id);
      toast.success('Ledger account created. No bill was added.');
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to create the ledger account');
    } finally {
      setIsInitializing(false);
    }
  };

  // The pending bill this payment would settle: the same fee (and year, for a yearly fee).
  const isYearly = (type) => type === 'AnnualFee' || type.endsWith('Subscription');
  const openBillFor = (type, year) => rawPayments.find((p) => p.type === type && ['Due', 'Overdue'].includes(p.status)
    && (!isYearly(type) || Number(p.year) === Number(year)));
  const suggestedAmount = (type, year) => openBillFor(type, year)?.amount
    ?? (Number(year) === new Date().getFullYear() ? resolveFeeAmount(type) : null) ?? '';

  const openUnifiedPaymentModal = () => {
    refetchFees();
    const year = new Date().getFullYear();
    const open = rawPayments.find((p) => ['Due', 'Overdue'].includes(p.status));
    const type = open?.type ?? 'AnnualFee';
    const billYear = open?.year ?? year;
    setPaymentForm({
      paymentType: type,
      amount: suggestedAmount(type, billYear),
      year: billYear,
      paidDate: todayIso(),
      receiptNo: `REC-${year}-${Math.floor(1000 + Math.random() * 9000)}`,
      paymentMethod: 'Cash',
      notes: '',
    });
    setPaymentModalOpen(true);
  };

  const changePaymentFee = (changes) => setPaymentForm((prev) => {
    const next = { ...prev, ...changes };
    return { ...next, amount: suggestedAmount(next.paymentType, next.year) };
  });

  const pendingBill = openBillFor(paymentForm.paymentType, paymentForm.year);

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!member?.id) return;
    const amountVal = parseFloat(paymentForm.amount);
    if (isNaN(amountVal) || amountVal <= 0) {
      toast.error('Please enter a valid payment amount greater than 0');
      return;
    }
    if (!paymentForm.receiptNo.trim()) {
      toast.error('Receipt / Voucher No is required when recording settled payments');
      return;
    }
    const year = parseInt(paymentForm.year, 10);
    const receipt = { paidDate: paymentForm.paidDate, receiptNo: paymentForm.receiptNo.trim(), paymentMethod: paymentForm.paymentMethod, notes: paymentForm.notes.trim() };
    setIsSubmittingPayment(true);
    try {
      if (pendingBill && Number(pendingBill.amount) === amountVal) {
        await recordPayment(member.id, pendingBill.id, receipt);
      } else {
        await issuePayment(member.id, {
          paymentType: paymentForm.paymentType,
          amount: amountVal,
          year,
          dueDate: paymentForm.paidDate,
          status: 'Paid',
          isLegacy: !pendingBill && year < new Date().getFullYear(),
          ...receipt,
        });
      }
      toast.success('Payment recorded as Paid');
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
      paidDate: todayIso(),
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
      isHistorical: Boolean(p.isHistorical),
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
        amount: editForm.isHistorical ? parseFloat(editForm.amount) : undefined,
        dueDate: editForm.dueDate,
        paidDate: editForm.status === 'Paid' ? editForm.paidDate || todayIso() : null,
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

  // Removing a pending record: a reason is required and kept in the change history. Paid records stay.
  const handleRemovePayment = async (p) => {
    if (!member?.id) return;
    const answer = await askDialog({
      title: 'Remove pending record',
      message: `${humanize(p.type)} ${p.year}, ${formatCurrency(p.amount)}. It leaves the ledger and every total; the removal is kept in the change history.`,
      reason: 'required',
      destructive: true,
      confirmLabel: 'Remove',
    });
    if (!answer) return;
    try {
      await removePayment(member.id, p.id, answer.reason);
      toast.success('Record removed from the ledger');
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to remove the record');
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
              <Chip tone="blue" size="md">
                Tier: {categoryDisplayName}
              </Chip>
            </div>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tracks 1-time entrance fees, annual subscriptions, specialized club fees, and legacy historical payments.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {needsLedgerAccount && (
              <LoadingButton
                type="button"
                loading={isInitializing}
                onClick={handleInitializeBilling}
                className="rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1" /> Create ledger account
              </LoadingButton>
            )}
            {canAddFee && (
              <Button type="button" onClick={() => setAddFeeOpen(true)} data-testid="add-fee"
                className="rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 cursor-pointer">
                <Plus className="h-3.5 w-3.5" /> Add fee
              </Button>
            )}

            {/* One clear action. An existing (paper-file) member records a historical payment; everyone else opens the payment dialog. */}
            {canAddHistorical ? (
              <Button
                type="button"
                onClick={() => setShowHistorical((v) => !v)}
                data-testid="add-historical-payment"
                className="rounded-xl text-xs font-semibold bg-primary text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Record payment
              </Button>
            ) : member && (
              <Button
                type="button"
                onClick={openUnifiedPaymentModal}
                data-testid="record-payment"
                className="rounded-xl text-xs font-semibold bg-primary text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Record payment
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          {showHistorical && canAddHistorical && (
            <div className="mb-4">
              {rawPayments.some((p) => ['Due', 'Overdue'].includes(p.status)) && (
                <p className="mb-2 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-200" data-testid="historical-pending-note">
                  A past payment does not settle a pending fee. For money paid against a pending fee, use Mark Paid on its row.
                </p>
              )}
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
              No bills or payments yet. Fees are not billed automatically: use <strong>Add fee</strong> for a new fee, and <strong>Record payment</strong> for a past payment from the paper file.
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-12 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 space-y-3" data-testid="ledger-empty">
              <CreditCard className="h-10 w-10 text-slate-400 mx-auto" />
              <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                No Fee or Payment Records Found
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Fees are not billed automatically. Use <strong>Add fee</strong> to add each fee from the Fee Matrix, or <strong>Record payment</strong> for money already received.
              </p>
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
                      <tr key={p.id} id={`payment-${p.id}`} data-highlight={highlightId === p.id || undefined}
                        className={`transition-colors ${highlightId === p.id ? 'bg-amber-100 dark:bg-amber-900/40' : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/40'}`}>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                            <span>{humanize(p.type)}</span>
                            {p.type?.startsWith('LifeMember') && participant.member?.lifeMemberNo && (
                              <span className="text-[10px] font-normal">
                                <LifeMemberNo number={participant.member.lifeMemberNo} memberNo={participant.member.membershipNo} />
                              </span>
                            )}
                            {isEntrance && (
                              <Chip tone="blue">
                                1-Time Intake
                              </Chip>
                            )}
                            {p.isHistorical && (
                              <Chip tone="amber" size="sm" data-testid="historical-payment-chip">Historical</Chip>
                            )}
                            {p.isLegacy && !p.isHistorical && (
                              <Chip tone="amber">
                                Legacy Settled
                              </Chip>
                            )}
                          </div>
                          {clubOf(p.type) && (
                            <div className="text-[11px] text-slate-600 dark:text-slate-400" data-testid="ledger-club">Club: {FEE_LINE_NAMES[clubOf(p.type)]}</div>
                          )}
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
                          {p.recordedBy && <span className="block font-sans font-normal text-[10px] text-slate-500">Recorded by {p.recordedBy}</span>}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white font-mono">
                          {formatCurrency(p.amount)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <StatusBadge status={shownStatus(p)} />
                          {shownStatus(p) === 'Overdue' && overdueDays(p) > 0 && (
                            <span className="block mt-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400" data-testid="ledger-overdue-days">
                              {overdueDays(p)} day{overdueDays(p) === 1 ? '' : 's'} overdue
                            </span>
                          )}
                          {p.status === 'Paid' && p.paidDate && (
                            <span className="block mt-1 text-[10px] text-slate-500" data-testid="ledger-paid-on">on {formatDate(p.paidDate)}</span>
                          )}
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
                          {!isPaid && isAdmin() && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemovePayment(p)}
                              className="h-7 w-7 p-0 cursor-pointer text-slate-600 hover:text-rose-600"
                              title="Remove pending record"
                              aria-label={`Remove ${humanize(p.type)} ${p.year}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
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

      {canAddFee && (
        <AddFeeDialog memberId={member.id} open={addFeeOpen} onOpenChange={setAddFeeOpen} onAdded={() => onUpdated?.()} onShowRecord={setHighlightId} />
      )}

      {/* ========================================================================= */}
      {/* RECORD PAYMENT MODAL */}
      {/* ========================================================================= */}
      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Plus className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                  Record payment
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

            <form onSubmit={handlePaymentSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Payment / Subscription Fee Type *
                </label>
                <select
                  aria-label="Fee type"
                  value={paymentForm.paymentType}
                  onChange={(e) => changePaymentFee({ paymentType: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                >
                  <optgroup label="Chamber membership">
                    <option value="EntranceFee">Chamber Membership Entrance Fee (1-Time)</option>
                    <option value="AnnualFee">Chamber Membership Annual Subscription Fee</option>
                  </optgroup>
                  <optgroup label="Youth Business Club">
                    <option value="YouthBusinessClubEntranceFee">Youth Business Club Entrance Fee (1-Time)</option>
                    <option value="YouthBusinessClubSubscription">Youth Business Club Annual Subscription Fee</option>
                  </optgroup>
                  <optgroup label="Women Entrepreneurs' Wing">
                    <option value="WomensWingEntranceFee">Women Entrepreneurs&apos; Wing Entrance Fee (1-Time)</option>
                    <option value="WomensWingSubscription">Women Entrepreneurs&apos; Wing Annual Subscription Fee</option>
                  </optgroup>
                  <optgroup label="Differently-Abled Business Network">
                    <option value="DifferentlyAbledNetworkEntranceFee">Differently-Abled Network Entrance Fee (1-Time)</option>
                    <option value="DifferentlyAbledNetworkSubscription">Differently-Abled Network Annual Subscription Fee</option>
                  </optgroup>
                  <optgroup label="Life Members Wing">
                    <option value="LifeMemberEntranceFee">Life Membership fee (one time)</option>
                  </optgroup>
                </select>
                {pendingBill && (
                  <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400" data-testid="record-settles">
                    A pending bill of {formatCurrency(pendingBill.amount)} exists for this fee: saving that amount marks it Paid. Another amount is not accepted.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Amount received (LKR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    aria-label="Amount received"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono font-bold"
                  />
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
                    aria-label="Year"
                    value={paymentForm.year}
                    onChange={(e) => changePaymentFee({ year: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Settlement / Paid Date *
                    </label>
                    <DatePicker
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
                    aria-label="Receipt / Voucher No"
                    placeholder="e.g. REC-2024-8841 or Manual Voucher #1042"
                    value={paymentForm.receiptNo}
                    onChange={(e) => setPaymentForm({ ...paymentForm, receiptNo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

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
                  size="sm"
                  className="rounded-xl text-xs font-semibold text-white cursor-pointer bg-blue-600 hover:bg-blue-700"
                >
                  <Check className="h-3.5 w-3.5 mr-1" /> Save payment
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
                  <DatePicker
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
                    {editForm.isHistorical ? 'Amount (LKR) *' : 'Amount (LKR), fixed'}
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    aria-label="Amount"
                    readOnly={!editForm.isHistorical}
                    title={editForm.isHistorical ? undefined : 'A bill keeps its amount. To change it, remove the pending record and add the fee again.'}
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
                  <DatePicker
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
                  <DatePicker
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
