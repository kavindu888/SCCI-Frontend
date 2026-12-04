import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  Award,
  Building2,
  User,
  Check,
  AlertCircle,
  X,
  ShieldCheck,
  Calendar,
  Briefcase,
  Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { upgradeToMember } from '@/api/participants.api';
import { SRI_LANKA_DISTRICTS } from '@/lib/enums';
import { getDsDivisions, getGnDivisions } from '@/lib/geographyData';
import { humanize } from '@/lib/formatters';

export default function UpgradeAffiliateModal({ isOpen, onClose, participant, onSuccess }) {
  const ind = participant?.individualProfile;
  const primaryBusiness = participant?.businessProfiles?.find((b) => b.isPrimary) || participant?.businessProfiles?.[0];
  const enrolledClub = participant?.wingEnrollments?.[0]?.wingType || 'YouthBusinessClub';

  const [formData, setFormData] = useState({
    // Membership Category selection
    category: 'IndividualNormal',
    joinDate: new Date().toISOString().split('T')[0],
    validityPeriodYears: 1,

    // Personal details (Auto-filled from existing profile)
    displayName: participant?.displayName || '',
    nic: ind?.nic || '',
    gender: ind?.gender || 'Male',
    mobile: participant?.mobile || '',
    email: participant?.email || '',
    address: participant?.address || '',
    district: participant?.district || primaryBusiness?.district || 'Ratnapura',
    dsDivision: participant?.dsDivision || primaryBusiness?.dsDivision || '',
    gnDivision: participant?.gnDivision || primaryBusiness?.gnDivision || '',

    // Business & Enterprise details (Fill in missing details)
    businessName: primaryBusiness?.businessName || `${participant?.displayName || ''} Enterprises`,
    tradingName: primaryBusiness?.tradingName || participant?.displayName || '',
    businessRegistrationNo: primaryBusiness?.businessRegistrationNo || '',
    sector: primaryBusiness?.sector || 'Services & Hospitality',
    sectorGroup: primaryBusiness?.sectorGroup || 'Trade & Services',
    employeeCount: primaryBusiness?.employeeCount || 3,
    annualTurnoverMillions: primaryBusiness?.annualTurnoverMillions || 2.0,

    // Reference & Notes
    proposerDetails: `Accredited transition from ${humanize(enrolledClub)} Affiliate Roster`,
    councilReference: `COUNCIL-UPG-${new Date().getFullYear()}-0101`,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const dsOptions = useMemo(() => getDsDivisions(formData.district), [formData.district]);
  const gnOptions = useMemo(() => getGnDivisions(formData.dsDivision), [formData.dsDivision]);

  useEffect(() => {
    if (participant && isOpen) {
      setFormData({
        category: 'IndividualNormal',
        joinDate: new Date().toISOString().split('T')[0],
        validityPeriodYears: 1,
        displayName: participant.displayName || '',
        nic: ind?.nic || '',
        gender: ind?.gender || 'Male',
        mobile: participant.mobile || '',
        email: participant.email || '',
        address: participant.address || '',
        district: participant.district || primaryBusiness?.district || 'Ratnapura',
        dsDivision: participant.dsDivision || primaryBusiness?.dsDivision || '',
        gnDivision: participant.gnDivision || primaryBusiness?.gnDivision || '',
        businessName: primaryBusiness?.businessName || `${participant.displayName} Enterprises`,
        tradingName: primaryBusiness?.tradingName || participant.displayName || '',
        businessRegistrationNo: primaryBusiness?.businessRegistrationNo || '',
        sector: primaryBusiness?.sector || 'Services & Hospitality',
        sectorGroup: primaryBusiness?.sectorGroup || 'Trade & Services',
        employeeCount: primaryBusiness?.employeeCount || 3,
        annualTurnoverMillions: primaryBusiness?.annualTurnoverMillions || 2.0,
        proposerDetails: `Accredited transition from ${humanize(enrolledClub)} Affiliate Roster`,
        councilReference: `COUNCIL-UPG-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      });
    }
  }, [participant, isOpen, ind, primaryBusiness, enrolledClub]);

  if (!isOpen || !participant) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'district') {
      setFormData((prev) => ({ ...prev, district: value, dsDivision: '', gnDivision: '' }));
      return;
    }
    if (name === 'dsDivision') {
      setFormData((prev) => ({ ...prev, dsDivision: value, gnDivision: '' }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.displayName.trim() || !formData.mobile.trim()) {
      toast.error('Participant Name and Mobile phone are required.');
      return;
    }
    if (!formData.businessName.trim()) {
      toast.error('Business / Enterprise Name is required for Full Chamber Member registration.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await upgradeToMember(participant.id, {
        ...formData,
        employeeCount: parseInt(formData.employeeCount, 10) || 1,
        annualTurnoverMillions: parseFloat(formData.annualTurnoverMillions) || 1.0,
        validityPeriodYears: parseInt(formData.validityPeriodYears, 10) || 1,
      });

      toast.success(
        res.message || `Successfully upgraded to Full Chamber Member #${res.membershipNo}!`
      );
      if (onSuccess) onSuccess(res);
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to upgrade participant to Chamber Member');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/30">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">
                  Upgrade Club Affiliate to Full Chamber Member
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                  {humanize(enrolledClub)}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Auto-fill saved club records and complete missing Chamber Membership criteria
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
          {/* Banner */}
          <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 text-blue-900 dark:text-sky-300 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong>Direct Transition:</strong> Saved contact and personal details have been automatically retrieved. Once accredited, this account will receive a permanent Chamber Membership Number (<code>SCCI-M-2026-XXXX</code>) and standard member controls will take over.
            </div>
          </div>

          {/* 1. Chamber Membership Category */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <Award className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              <span>1. Chamber Membership Category &amp; Term</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Membership Tier *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="IndividualNormal">Individual (General Membership)</option>
                  <option value="Corporate">Corporate Enterprise</option>
                  <option value="Association">Trade Association &amp; Guild</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Effective Join Date *
                </label>
                <input
                  type="date"
                  name="joinDate"
                  required
                  value={formData.joinDate}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Validity Tenure *
                </label>
                <select
                  name="validityPeriodYears"
                  value={formData.validityPeriodYears}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value={1}>1 Year (Standard)</option>
                  <option value={2}>2 Years</option>
                  <option value={3}>3 Years</option>
                  <option value={5}>5 Years (Council Exemption)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Personal & Contact Details (Auto-filled) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>2. Personal &amp; Identity Credentials (Auto-Filled)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name / Display Name *
                </label>
                <input
                  type="text"
                  name="displayName"
                  required
                  value={formData.displayName}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  National Identity Card (NIC)
                </label>
                <input
                  type="text"
                  name="nic"
                  value={formData.nic}
                  onChange={handleChange}
                  placeholder="e.g. 199712345678"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Primary Mobile Phone *
                </label>
                <input
                  type="tel"
                  name="mobile"
                  required
                  value={formData.mobile}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Administrative District *
                </label>
                <select
                  name="district"
                  value={formData.district}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {SRI_LANKA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  DS Division
                </label>
                <select
                  name="dsDivision"
                  value={formData.dsDivision}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="">Select Divisional Secretariat</option>
                  {dsOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 3. Business & Enterprise Details (Fill in missing details) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <Briefcase className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>3. Commercial Enterprise Details (Chamber Roster Criteria)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Business / Trading Name *
                </label>
                <input
                  type="text"
                  name="businessName"
                  required
                  value={formData.businessName}
                  onChange={handleChange}
                  placeholder="e.g. Perera Gem Lapidary & Mining"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Business Registration (BR) No
                </label>
                <input
                  type="text"
                  name="businessRegistrationNo"
                  value={formData.businessRegistrationNo}
                  onChange={handleChange}
                  placeholder="e.g. PV-12345 or SCCI-BR-2026-081"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Industry Sector *
                </label>
                <input
                  type="text"
                  name="sector"
                  value={formData.sector}
                  onChange={handleChange}
                  placeholder="e.g. Gems & Jewellery, Agriculture, Tea, Tourism"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Sector Group
                </label>
                <select
                  name="sectorGroup"
                  value={formData.sectorGroup}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="Manufacturing & Industrial">Manufacturing &amp; Industrial</option>
                  <option value="Trade & Services">Trade &amp; Services</option>
                  <option value="Agriculture & Plantation">Agriculture &amp; Plantation</option>
                  <option value="Mining & Gemmology">Mining &amp; Gemmology</option>
                  <option value="Tourism & Hospitality">Tourism &amp; Hospitality</option>
                  <option value="Information Technology">Information Technology</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Employee Count
                </label>
                <input
                  type="number"
                  name="employeeCount"
                  min={1}
                  value={formData.employeeCount}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Est. Annual Turnover (LKR Millions)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  name="annualTurnoverMillions"
                  value={formData.annualTurnoverMillions}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* 4. Intake Reference */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>4. Chamber Governance &amp; Council Reference</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Council Meeting / Intake Reference
                </label>
                <input
                  type="text"
                  name="councilReference"
                  value={formData.councilReference}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Proposer / Auditor Memo
                </label>
                <input
                  type="text"
                  name="proposerDetails"
                  value={formData.proposerDetails}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-xl text-xs cursor-pointer"
            >
              Cancel
            </Button>

            <LoadingButton
              type="submit"
              loading={isSubmitting}
              size="sm"
              className="rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Confirm &amp; Accredit as Full Member</span>
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
