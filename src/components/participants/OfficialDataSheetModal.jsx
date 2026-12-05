import { useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  X,
  Building2,
  User,
  ShieldCheck,
  Award,
  CreditCard,
  Briefcase,
  Users,
  Layers,
  History,
  CheckCircle2,
  Clock,
  XCircle,
  Link2,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Button } from '@/components/ui/button';
import { formatDate, formatDateTime, formatCurrency, humanize, formatDuration } from '@/lib/formatters';
import { SCCI_LOGO_DATA_URL } from '@/lib/chamberLogo';
import { useSettings } from '@/hooks/useSettings';
import { useChamber } from '@/hooks/useChamber';
import { chamberHeading, chamberShortName } from '@/lib/chamber';
import ChamberNotConfiguredNotice from '@/components/common/ChamberNotConfiguredNotice';
import { registrationLabel, registrationValue } from '@/lib/codes';

const formatChamberRoles = (roles) => {
  if (!roles) return '';
  if (Array.isArray(roles)) {
    return roles.filter(Boolean).join(', ');
  }
  if (typeof roles === 'string') {
    try {
      const parsed = JSON.parse(roles);
      if (Array.isArray(parsed)) {
        return parsed.filter(Boolean).join(', ');
      }
      return String(parsed || '').trim();
    } catch {
      return roles.replace(/[[\]"']/g, '').trim();
    }
  }
  return String(roles);
};

export default function OfficialDataSheetModal({
  isOpen,
  onClose,
  participant,
}) {
  const [isExporting, setIsExporting] = useState(false);
  // P5-1: signatories from the Signatories settings (empty until an administrator enters them).
  const { value: signatorySettings } = useSettings('Signatories');
  // P5-6: chamber name from the Chamber settings.
  const { chamber, name: chamberDisplayName } = useChamber();
  const sig = (i) => signatorySettings?.signatories?.[i] || {};

  const sig1Name = sig(0).name || '';
  const sig1Title = sig(0).title || '';
  const sig1Image = sig(0).signature || '';

  const sig2Name = sig(1).name || '';
  const sig2Title = sig(1).title || '';
  const sig2Image = sig(1).signature || '';

  const officialSeal = signatorySettings?.seal || '';

  if (!isOpen || !participant) return null;

  const ind = participant.individualProfile;
  const org = participant.organisationProfile;
  const businesses = participant.businessProfiles || [];
  const representatives = participant.representatives || [];
  const wings = participant.wingEnrollments || [];
  const member = participant.member;
  const applications = participant.membershipApplications || [];
  const roster = participant.affiliatedRoster || [];
  const parentParticipant = participant.parentParticipant;
  const secondGenAffiliates = participant.secondGenAffiliates || [];

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    try {
      setIsExporting(true);
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      // First Page Official Header Banner
      doc.setFillColor(30, 58, 138); // Deep Navy (#1e3a8a)
      doc.rect(0, 0, 210, 26, 'F');

      // Official SCCI Emblem Logo
      try {
        doc.addImage(SCCI_LOGO_DATA_URL, 'JPEG', 10, 3, 20, 20);
      } catch (e) {
        // fallback
      }

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(chamberHeading(chamber), 115, 10, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(
        'OFFICIAL INSTITUTIONAL DOSSIER & COMPREHENSIVE DATA SHEET',
        115,
        16,
        { align: 'center' }
      );
      doc.text(
        `Generated on ${new Date().toLocaleDateString()} | ${chamberShortName(chamber)} Master Database Record | Confidential`,
        115,
        21,
        { align: 'center' }
      );

      let currentY = 32;

      const ensureSpace = (neededHeight = 25) => {
        if (currentY + neededHeight > 275) {
          doc.addPage();
          currentY = 20;
        }
      };

      // ─────────────────────────────────────────────────────────────────────────────
      // TAB 1: MEMBERSHIP RECORD & BILLING / PAYMENTS STATUS
      // ─────────────────────────────────────────────────────────────────────────────
      ensureSpace(25);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text('1. CHAMBER MEMBERSHIP RECORD & BILLING STATUS', 14, currentY);
      currentY += 4;

      if (member) {
        const memData = [
          ['Membership No.', member.membershipNo || '—', 'Membership Status', member.status || 'Active'],
          ['Membership Category', humanize(member.category) || 'General Membership', 'Chamber Role', member.role || 'Member'],
          ['Accredited Join Date', formatDate(member.joinDate) || '—', 'Valid Until', member.validUntil ? formatDate(member.validUntil) : 'Continuous'],
          ['Validity Period / Tenure', member.validityPeriodYears ? `${member.validityPeriodYears} Year(s)` : '1 Year', 'Last Renewed Date', member.lastRenewedDate ? formatDate(member.lastRenewedDate) : 'Initial Period'],
          ['Outstanding Arrears', `LKR ${Number(member.arrearsBalance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 'Billing Standing', (member.arrearsBalance ?? 0) > 0 ? 'Payment Due' : 'Fully Settled / Up-to-date'],
        ];

        autoTable(doc, {
          startY: currentY,
          body: memData,
          theme: 'grid',
          styles: { fontSize: 7.5, cellPadding: 2 },
          columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 38, fillColor: [248, 250, 252] },
            1: { cellWidth: 55 },
            2: { fontStyle: 'bold', cellWidth: 38, fillColor: [248, 250, 252] },
            3: { cellWidth: 55 },
          },
        });
        currentY = (doc.lastAutoTable?.finalY ?? currentY) + 4;

        // Payment History Sub-Table
        const paymentsList = member.payments || [];
        if (paymentsList.length > 0) {
          const payHeaders = [['Payment Type', 'Year', 'Amount (LKR)', 'Due Date', 'Paid Date', 'Receipt No', 'Status']];
          const payRows = paymentsList.map((p) => [
            humanize(p.type) || 'Subscription Fee',
            p.year?.toString() || '—',
            Number(p.amount ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 }),
            formatDate(p.dueDate) || '—',
            p.paidDate ? formatDate(p.paidDate) : 'Pending',
            p.receiptNo || '—',
            p.status || 'Paid',
          ]);

          autoTable(doc, {
            startY: currentY,
            head: payHeaders,
            body: payRows,
            theme: 'striped',
            headStyles: { fillColor: [45, 85, 125], fontSize: 7.5 },
            styles: { fontSize: 7, cellPadding: 2 },
          });
          currentY = (doc.lastAutoTable?.finalY ?? currentY) + 6;
        } else {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text('No scheduled billing transactions recorded on this member record.', 14, currentY);
          currentY += 6;
        }
      } else {
        const nonMemData = [
          ['Chamber Standing', 'Registered Applicant / Non-Member', 'SCCI Code', participant.scciCode || '—'],
          ['Record Status', participant.isActive !== false ? 'Active Directory Record' : 'Deactivated', 'Eligibility Standing', 'Pending Accreditation'],
        ];
        autoTable(doc, {
          startY: currentY,
          body: nonMemData,
          theme: 'grid',
          styles: { fontSize: 7.5, cellPadding: 2 },
          columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 38, fillColor: [248, 250, 252] },
            1: { cellWidth: 55 },
            2: { fontStyle: 'bold', cellWidth: 38, fillColor: [248, 250, 252] },
            3: { cellWidth: 55 },
          },
        });
        currentY = (doc.lastAutoTable?.finalY ?? currentY) + 6;
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // TAB 2: CORE PROFILE & DEMOGRAPHIC IDENTIFICATION
      // ─────────────────────────────────────────────────────────────────────────────
      ensureSpace(25);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text('2. CORE PARTICIPANT PROFILE & DEMOGRAPHICS', 14, currentY);
      currentY += 4;

      const profileData = [
        ['Display Name', participant.displayName || '—', 'Entity Type', humanize(participant.type) || '—'],
        ['SCCI Code', participant.scciCode || '—', 'District Jurisdiction', participant.district || '—'],
        ['Primary Mobile', participant.mobile || '—', 'Official Email', participant.email || '—'],
        ['WhatsApp / Viber', participant.whatsappOrViber || '—', 'Regional Service Node', participant.serviceRegional || '—'],
        ['DS / GN Division', `${participant.dsDivision || '—'} / ${participant.gnDivision || '—'}`, 'Permanent Address', participant.address || '—'],
      ];

      if (ind) {
        profileData.push(
          ['Title & Gender', `${ind.title || ''} ${ind.gender || '—'}`.trim(), 'Marital Status', ind.maritalStatus || '—'],
          ['Date of Birth', ind.dateOfBirth ? formatDate(ind.dateOfBirth) : '—', 'NIC Number', ind.nic || 'Not recorded']
        );
        if (ind.spouseName || ind.spouseContact) {
          profileData.push(['Spouse Name', ind.spouseName || '—', 'Spouse Contact', ind.spouseContact || '—']);
        }
        const formattedRoles = formatChamberRoles(participant.chamberRoles);
        if (formattedRoles) {
          profileData.push(['Chamber Committee Roles', formattedRoles, 'Documents', [participant.photoUrl ? 'Photo' : null, ...(participant.documents || []).map((d) => d.label)].filter(Boolean).join(', ') || 'None']);
        }
        if (parentParticipant) {
          profileData.push(['Linked Member Sponsor', `${parentParticipant.displayName} (${parentParticipant.identifier})`, 'Sponsor Relationship', parentParticipant.parentRole ? `${parentParticipant.parentRole} (1st Gen Sponsor)` : (parentParticipant.relationship || '1st Gen Member Linkage')]);
        }
        if (secondGenAffiliates.length > 0) {
          profileData.push(['Second-Gen Affiliates', `${secondGenAffiliates.length} Successor(s) Enrolled in Youth Club`, 'Youth Forum Wing', 'Youth Business Club']);
        }
      } else if (org) {
        profileData.push(
          ['Trading / Brand Name', org.tradingName || '—', 'Business Reg No', registrationValue(org.registrationNo || participant.identifier)],
          ['Legal Status', org.legalStatus || '—', 'Trade Classification', org.tradeClassification || '—'],
          ['Association Type', org.associationType || '—', 'Branch Details', org.branchDetails || 'Main Office']
        );
      }

      autoTable(doc, {
        startY: currentY,
        body: profileData,
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2 },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 38, fillColor: [248, 250, 252] },
          1: { cellWidth: 55 },
          2: { fontStyle: 'bold', cellWidth: 38, fillColor: [248, 250, 252] },
          3: { cellWidth: 55 },
        },
      });
      currentY = (doc.lastAutoTable?.finalY ?? currentY) + 6;

      // ─────────────────────────────────────────────────────────────────────────────
      // TAB 3: REGISTERED BUSINESS ENTERPRISES & MSME SCALE
      // ─────────────────────────────────────────────────────────────────────────────
      ensureSpace(25);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text('3. REGISTERED BUSINESS ENTERPRISES & SCALE (MSME)', 14, currentY);
      currentY += 4;

      if (businesses.length > 0) {
        const bizHeaders = [['Enterprise Name', 'BR No', 'Sector / Category', 'MSME Scale', 'Annual Turnover (LKR)', 'Staff', 'DS / GN Location']];
        const bizRows = businesses.map((b) => [
          b.businessName || '—',
          `${registrationValue(b.businessRegistrationNo)}${b.scciCode ? ` / ${b.scciCode}` : ''}`,
          b.sectorGroup || b.sector || '—',
          b.sizeCategory || 'General',
          b.annualTurnover ? Number(b.annualTurnover).toLocaleString() : '—',
          b.employeeCount ? b.employeeCount.toString() : '—',
          `${b.dsDivision || ''} / ${b.gnDivision || ''}`,
        ]);

        autoTable(doc, {
          startY: currentY,
          head: bizHeaders,
          body: bizRows,
          theme: 'striped',
          headStyles: { fillColor: [30, 58, 138], fontSize: 7.5 },
          styles: { fontSize: 7, cellPadding: 2 },
        });
        currentY = (doc.lastAutoTable?.finalY ?? currentY) + 4;

        // Compliances & Banking
        const compRows = [];
        businesses.forEach((b) => {
          const comps = b.statutoryCompliances || [];
          const banks = b.bankAccounts || [];
          const tin = comps.find((c) => c.type === 'TIN')?.registrationNumber || '—';
          const epf = comps.find((c) => c.type === 'EPF_ETF')?.registrationNumber || '—';
          const bankStr = banks.length > 0 ? banks.map((bk) => `${bk.bankName} (${bk.accountNumber})`).join('; ') : '—';
          compRows.push([b.businessName, tin, epf, bankStr]);
        });

        if (compRows.length > 0) {
          ensureSpace(20);
          autoTable(doc, {
            startY: currentY,
            head: [['Enterprise', 'TIN Registration', 'EPF / ETF No', 'Commercial Bank Accounts']],
            body: compRows,
            theme: 'grid',
            headStyles: { fillColor: [71, 85, 105], fontSize: 7.5 },
            styles: { fontSize: 7, cellPadding: 2 },
          });
          currentY = (doc.lastAutoTable?.finalY ?? currentY) + 6;
        }
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text('No separate enterprise profiles registered under this record.', 14, currentY);
        currentY += 6;
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // TAB 4: AUTHORIZED REPRESENTATIVES & GOVERNANCE
      // ─────────────────────────────────────────────────────────────────────────────
      ensureSpace(25);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text('4. AUTHORIZED REPRESENTATIVES & GOVERNANCE', 14, currentY);
      currentY += 4;

      if (representatives.length > 0) {
        const repHeaders = [['Representative Name', 'Role', 'Designation', 'Contact No', 'NIC / ID', 'Ownership %']];
        const repRows = representatives.map((r) => [
          r.isParticipant ? `${r.name || '—'} [Participant (Self)]` : (r.name || '—'),
          humanize(r.role) || '—',
          r.designation || '—',
          r.contactNo || '—',
          r.nic || '—',
          r.ownershipPercentage != null ? `${r.ownershipPercentage}%` : '—',
        ]);

        autoTable(doc, {
          startY: currentY,
          head: repHeaders,
          body: repRows,
          theme: 'striped',
          headStyles: { fillColor: [71, 85, 105], fontSize: 7.5 },
          styles: { fontSize: 7, cellPadding: 2 },
        });
        currentY = (doc.lastAutoTable?.finalY ?? currentY) + 6;
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text('No authorized company representatives recorded.', 14, currentY);
        currentY += 6;
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // TAB 5: CHAMBER WINGS & SPECIALIZED FORUMS
      // ─────────────────────────────────────────────────────────────────────────────
      ensureSpace(25);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text('5. CHAMBER WINGS, CLUBS & SPECIALIZED FORUMS', 14, currentY);
      currentY += 4;

      if (wings.length > 0) {
        const wingHeaders = [['Specialized Wing / Club', 'Enrolment Date & Joined Period', 'Status', 'Wing Membership Fee & Standing', 'Specialization Attributes']];
        const wingRows = wings.map((w) => {
          const joinDate = w.enrolledDate || w.enrollmentDate;
          const tenureStr = joinDate ? formatDuration(joinDate, w.exitDate) : '';
          const dateTenure = joinDate
            ? `${formatDate(joinDate)}${tenureStr ? ` (${tenureStr})` : ''}`
            : 'Active Member';

          const wData = w.wingData || {};
          let feeStanding = 'Club Membership Fee Settled';
          if (wData.wingFeeAmount) {
            feeStanding = `LKR ${Number(wData.wingFeeAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })} (${wData.wingFeeStatus || 'Paid'}${wData.wingFeeReceiptNo ? ` / Rec: ${wData.wingFeeReceiptNo}` : ''})`;
          } else if (w.wingType === 'YouthBusinessClub') {
            feeStanding = 'Youth Club Annual Fee: Paid';
          } else if (w.wingType === 'WomensWing') {
            feeStanding = "Women's Forum Annual Fee: Paid";
          } else if (w.wingType === 'LifeMember') {
            feeStanding = 'Lifetime Member Fee: Settled in Full';
          }

          const notesList = [];
          if (wData.businessSector) notesList.push(`Sector: ${wData.businessSector}`);
          if (w.disabilityType) notesList.push(`Accessibility: ${w.disabilityType}`);
          if (wData.enterpriseFocus) notesList.push(`Focus: ${wData.enterpriseFocus}`);
          if (w.isAlumni) notesList.push(`Alumni on ${formatDate(w.exitDate)} (${w.exitReason || 'Aged Out'})`);
          const attributes = notesList.length > 0 ? notesList.join('; ') : (w.notes || 'Enrolled under SCCI Constitution guidelines');

          return [
            humanize(w.wingType) || '—',
            dateTenure,
            w.isAlumni ? 'Alumni Forum' : (w.isActive !== false ? 'Active Forum Member' : 'Inactive'),
            feeStanding,
            attributes,
          ];
        });

        autoTable(doc, {
          startY: currentY,
          head: wingHeaders,
          body: wingRows,
          theme: 'striped',
          headStyles: { fillColor: [88, 28, 135], fontSize: 7.5 }, // Purple
          styles: { fontSize: 7, cellPadding: 2 },
          columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 38 },
            1: { cellWidth: 42 },
            2: { cellWidth: 26 },
            3: { cellWidth: 42 },
            4: { cellWidth: 34 },
          },
        });
        currentY = (doc.lastAutoTable?.finalY ?? currentY) + 6;
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text('Not currently enrolled in specialized chamber wings.', 14, currentY);
        currentY += 6;
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // TAB 6: STAFF DIRECTORY / CONSTITUENT ROSTER / FAMILY LINKAGES & SUCCESSORS
      // ─────────────────────────────────────────────────────────────────────────────
      ensureSpace(25);
      if (participant.type === 'Organisation' || participant.type === 'Association') {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(30, 58, 138);
        doc.text(
          participant.type === 'Organisation'
            ? '6. COMPANY STAFF & EMPLOYEE DIRECTORY'
            : '6. CONSTITUENT AFFILIATED MEMBER ROSTER',
          14,
          currentY
        );
        currentY += 4;

        if (roster.length > 0) {
          const rosterHeaders = [['Name', 'Designation / Role', 'NIC / ID', 'Phone / WhatsApp', 'Email', 'Location']];
          const rosterRows = roster.map((item) => [
            item.displayName || '—',
            item.designation || 'Staff Member',
            item.identifier || item.individualProfile?.nic || '—',
            item.mobile || item.whatsappOrViber || '—',
            item.email || '—',
            `${item.dsDivision || ''} ${item.district || ''}`.trim() || '—',
          ]);

          autoTable(doc, {
            startY: currentY,
            head: rosterHeaders,
            body: rosterRows,
            theme: 'striped',
            headStyles: { fillColor: [5, 150, 105], fontSize: 7.5 }, // Emerald
            styles: { fontSize: 7, cellPadding: 2 },
          });
          currentY = (doc.lastAutoTable?.finalY ?? currentY) + 6;
        } else {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text(
            participant.type === 'Organisation'
              ? 'No staff/employee spreadsheet uploaded yet. Operator may upload via Staff Upload Excel option.'
              : 'No constituent member records registered under this association.',
            14,
            currentY
          );
          currentY += 6;
        }
      } else {
        // Individual Profile: 1st-Gen Sponsor & 2nd-Gen Youth Club Successors
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(30, 58, 138);
        doc.text('6. CHAMBER FAMILY LINKAGE & NEXT-GEN SUCCESSORS (1ST & 2ND GENERATION)', 14, currentY);
        currentY += 4;

        let hasLinkage = false;

        // If this member is sponsored by a 1st-Gen parent
        if (parentParticipant) {
          hasLinkage = true;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(14, 116, 144); // Cyan-700
          doc.text('A. 1ST GENERATION PARENT MEMBER / CHAMBER SPONSOR', 14, currentY);
          currentY += 3.5;

          const parentData = [
            ['Sponsor Parent Name', parentParticipant.displayName || '—', 'Chamber Standing', '1st Gen Accredited Member'],
            ['Sponsor Member No.', parentParticipant.membershipNo || 'Active Member', 'Chamber ID / NIC', parentParticipant.identifier || '—'],
            ['Family Relationship', parentParticipant.parentRole ? `${parentParticipant.parentRole} (1st Gen Sponsor)` : (parentParticipant.relationship || '1st Gen Sponsor'), 'Parent Enterprise', parentParticipant.businessName || 'Family Enterprise'],
            ['Contact Mobile', parentParticipant.mobile || '—', 'Official Email', parentParticipant.email || '—'],
          ];

          autoTable(doc, {
            startY: currentY,
            body: parentData,
            theme: 'grid',
            styles: { fontSize: 7.5, cellPadding: 2 },
            columnStyles: {
              0: { fontStyle: 'bold', cellWidth: 38, fillColor: [240, 249, 255] },
              1: { cellWidth: 55 },
              2: { fontStyle: 'bold', cellWidth: 38, fillColor: [240, 249, 255] },
              3: { cellWidth: 55 },
            },
          });
          currentY = (doc.lastAutoTable?.finalY ?? currentY) + 5;
        }

        // If this member has 2nd-Gen children / successors enrolled in Youth Business Club
        if (secondGenAffiliates.length > 0) {
          hasLinkage = true;
          ensureSpace(20);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(30, 64, 175); // Blue-800
          doc.text(`B. 2ND GENERATION AFFILIATED SUCCESSORS & NEXT-GEN YOUTH (${secondGenAffiliates.length})`, 14, currentY);
          currentY += 3.5;

          const secHeaders = [['Successor / Child Name', 'Relationship / Role', 'NIC / Permanent ID', 'Business Enterprise', 'Contact Phone', 'Youth Wing Status']];
          const secRows = secondGenAffiliates.map((c) => [
            c.displayName || '—',
            c.relationship || `${c.childRole || 'Affiliate'} (2nd Gen)`,
            c.identifier || '—',
            c.businessName || c.businessSector || 'Family Business',
            c.mobile || '—',
            c.enrolledDate ? `Enrolled ${formatDate(c.enrolledDate)}` : 'Youth Business Club',
          ]);

          autoTable(doc, {
            startY: currentY,
            head: secHeaders,
            body: secRows,
            theme: 'striped',
            headStyles: { fillColor: [37, 99, 235], fontSize: 7.5 }, // Blue
            styles: { fontSize: 7, cellPadding: 2 },
          });
          currentY = (doc.lastAutoTable?.finalY ?? currentY) + 6;
        }

        if (!hasLinkage) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text('No linked 1st-generation sponsor or 2nd-generation Youth Club successors registered under this individual.', 14, currentY);
          currentY += 6;
        }
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // TAB 7: MEMBERSHIP APPLICATION HISTORY & DECISION MILESTONES
      // ─────────────────────────────────────────────────────────────────────────────
      ensureSpace(25);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text('7. MEMBERSHIP APPLICATION HISTORY & DECISION MILESTONES', 14, currentY);
      currentY += 4;

      if (applications.length > 0) {
        const appHeaders = [['Application No.', 'Category Applied', 'Filing Date & Time', 'Final Decision / Status', 'Proposer Record']];
        const appRows = applications.map((a) => [
          a.applicationNo || a.id?.substring(0, 8) || 'APP-RECORD',
          humanize(a.categoryApplied) || 'General Membership',
          a.createdAt ? formatDateTime(a.createdAt) : '—',
          a.status || 'Draft',
          a.proposerMembershipNo || (a.isNonMemberProposer ? 'Non-Member Proposer' : 'Self Application'),
        ]);

        autoTable(doc, {
          startY: currentY,
          head: appHeaders,
          body: appRows,
          theme: 'striped',
          headStyles: { fillColor: [30, 58, 138], fontSize: 7.5 },
          styles: { fontSize: 7, cellPadding: 2 },
        });
        currentY = (doc.lastAutoTable?.finalY ?? currentY) + 8;
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text('No formal membership applications filed in the intake archive.', 14, currentY);
        currentY += 8;
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // EXECUTIVE ATTESTATION & OFFICIAL CHAMBER SIGN-OFF
      // ─────────────────────────────────────────────────────────────────────────────
      ensureSpace(38);
      doc.setDrawColor(203, 213, 225);
      doc.line(14, currentY, 196, currentY);
      currentY += 5;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 58, 138);
      doc.text('EXECUTIVE ATTESTATION & OFFICIAL CHAMBER AUTHENTICATION', 105, currentY, { align: 'center' });
      currentY += 15;

      // Sig 1 (Left): President
      if (sig1Image) {
        try { doc.addImage(sig1Image, 'PNG', 20, currentY - 11, 26, 9); } catch (_) {}
      }
      doc.setDrawColor(148, 163, 184);
      doc.line(16, currentY, 68, currentY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(15, 23, 42);
      doc.text(sig1Name, 42, currentY + 3.5, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(100, 116, 139);
      doc.text(sig1Title, 42, currentY + 6.5, { align: 'center' });

      // Official Chamber Seal (Center)
      if (officialSeal) {
        try { doc.addImage(officialSeal, 'PNG', 96.5, currentY - 13, 17, 17); } catch (_) {}
      } else {
        doc.setDrawColor(202, 138, 4);
        doc.circle(105, currentY - 4, 8);
        doc.setTextColor(202, 138, 4);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.5);
        doc.text('OFFICIAL SEAL', 105, currentY - 5, { align: 'center' });
        doc.text(`★ ${chamberShortName(chamber)} ★`, 105, currentY - 1.5, { align: 'center' });
      }

      // Sig 2 (Right): Secretary General
      if (sig2Image) {
        try { doc.addImage(sig2Image, 'PNG', 148, currentY - 11, 26, 9); } catch (_) {}
      }
      doc.setDrawColor(148, 163, 184);
      doc.line(142, currentY, 194, currentY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(15, 23, 42);
      doc.text(sig2Name, 168, currentY + 3.5, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(100, 116, 139);
      doc.text(sig2Title, 168, currentY + 6.5, { align: 'center' });

      // ─────────────────────────────────────────────────────────────────────────────
      // Running Page Numbers across all generated pages
      // ─────────────────────────────────────────────────────────────────────────────
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setDrawColor(203, 213, 225);
        doc.line(14, 285, 196, 285);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `${chamberDisplayName} — Confidential Official Dossier`,
          14,
          290
        );
        doc.text(
          `Page ${i} of ${totalPages}`,
          196,
          290,
          { align: 'right' }
        );
      }

      doc.save(`SCCI_Full_Dossier_${participant.identifier}.pdf`);
    } catch (err) {
      alert('Failed to generate PDF: ' + (err.message || 'Error'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/60 print:hidden">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-sky-400 border border-blue-200 dark:border-blue-800">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Official Institutional Data Sheet &amp; Dossier
                </h3>
                <p className="text-xs text-slate-500">
                  Comprehensive 7-tab master summary (Membership, Profile, Businesses, Representatives, Wings, Staff, Applications)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Print</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleDownloadPdf}
                disabled={isExporting}
                className="gap-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>{isExporting ? 'Generating PDF...' : 'Download Full Dossier (PDF)'}</span>
              </Button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <ChamberNotConfiguredNotice needSignatories className="mx-4 mt-3 print:hidden" />

          {/* Dossier Content Preview */}
          <div className="p-6 md:p-8 space-y-6 max-h-[80vh] overflow-y-auto text-slate-800 dark:text-slate-200">
            {/* Top Identity banner */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3.5">
                <img
                  src="/scci-logo.jpg"
                  alt="SCCI"
                  className="h-12 w-auto object-contain shrink-0 rounded"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {participant.displayName}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
                      {participant.type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    SCCI Code: <span className="font-mono font-semibold">{participant.scciCode || '—'}</span> &bull; {registrationLabel(participant.type)}:{' '}
                    <span className="font-mono font-semibold">{registrationValue(participant.identifier)}</span> &bull; Status:{' '}
                    <span className="font-semibold text-emerald-600">
                      {participant.isActive !== false ? 'Active' : 'Inactive'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full border border-blue-300 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-sky-300">
                  {participant.isMember ? 'Accredited Member' : 'Registered Participant'}
                </span>
              </div>
            </div>

            {/* TAB 1: Membership & Payments */}
            {member && (
              <div className="space-y-3 p-4 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/60">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-emerald-600" />
                    1. Chamber Membership &amp; Billing Status
                  </h4>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    No. #{member.membershipNo}
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/40">
                    <span className="text-slate-400 block text-[10px]">Category</span>
                    <span className="font-semibold">{humanize(member.category)}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/40">
                    <span className="text-slate-400 block text-[10px]">Accredited Joined</span>
                    <span className="font-semibold">{formatDate(member.joinDate)}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/40">
                    <span className="text-slate-400 block text-[10px]">Valid Until</span>
                    <span className="font-semibold">{member.validUntil ? formatDate(member.validUntil) : 'Continuous'}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/40">
                    <span className="text-slate-400 block text-[10px]">Arrears Balance</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      LKR {Number(member.arrearsBalance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {member.payments?.length > 0 && (
                  <div className="pt-2">
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Billing &amp; Payment Transactions ({member.payments.length}):
                    </p>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden text-xs">
                      <table className="w-full text-left">
                        <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase text-slate-600 dark:text-slate-400">
                          <tr>
                            <th className="p-1.5">Fee Type</th>
                            <th className="p-1.5">Year</th>
                            <th className="p-1.5">Amount</th>
                            <th className="p-1.5">Paid Date</th>
                            <th className="p-1.5">Receipt</th>
                            <th className="p-1.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {member.payments.map((p) => (
                            <tr key={p.id}>
                              <td className="p-1.5 font-medium">{humanize(p.type)}</td>
                              <td className="p-1.5">{p.year}</td>
                              <td className="p-1.5 font-semibold">LKR {Number(p.amount ?? 0).toLocaleString()}</td>
                              <td className="p-1.5">{p.paidDate ? formatDate(p.paidDate) : '—'}</td>
                              <td className="p-1.5 font-mono">{p.receiptNo || '—'}</td>
                              <td className="p-1.5 text-emerald-600 font-semibold">{p.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Demographics / Profile */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                <User className="h-4 w-4 text-blue-600" />
                2. Profile &amp; Demographics
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                  <span className="text-slate-400 block text-[10px]">NIC / Registration No</span>
                  <span className="font-semibold">{ind?.nic || org?.registrationNo || '—'}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Phone Number</span>
                  <span className="font-semibold">{participant.mobile || '—'}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Email Address</span>
                  <span className="font-semibold">{participant.email || '—'}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 col-span-2">
                  <span className="text-slate-400 block text-[10px]">Permanent Address</span>
                  <span className="font-semibold">{participant.address || '—'}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                  <span className="text-slate-400 block text-[10px]">District / Divisions</span>
                  <span className="font-semibold">{participant.district || '—'} ({participant.dsDivision || '—'})</span>
                </div>
              </div>
            </div>

            {/* Individual Profile Specifics */}
            {ind && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider">
                  Personal Standing &amp; Chamber Committee Roles
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Title &amp; Gender</span>
                    <span className="font-semibold">{ind.title || ''} {ind.gender || '—'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Marital Status</span>
                    <span className="font-semibold">{ind.maritalStatus || '—'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Date of Birth</span>
                    <span className="font-semibold">{ind.dateOfBirth ? formatDate(ind.dateOfBirth) : '—'}</span>
                  </div>
                  {ind.spouseName && (
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Spouse Details</span>
                      <span className="font-semibold">{ind.spouseName} ({ind.spouseContact || 'No contact'})</span>
                    </div>
                  )}
                  {formatChamberRoles(participant.chamberRoles) && (
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 col-span-2">
                      <span className="text-slate-400 block text-[10px]">Chamber Committee Roles</span>
                      <span className="font-semibold text-blue-600 dark:text-sky-400">{formatChamberRoles(participant.chamberRoles)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Organisation Profile Specifics */}
            {org && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider">
                  Organisation Classification &amp; Status
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Trading Name</span>
                    <span className="font-semibold">{org.tradingName || '—'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Legal Status</span>
                    <span className="font-semibold">{org.legalStatus || '—'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Trade Classification</span>
                    <span className="font-semibold">{org.tradeClassification || '—'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Businesses & Scale */}
            {businesses.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-blue-600" />
                  3. Registered Enterprises &amp; Scale ({businesses.length})
                </h4>
                <div className="space-y-2">
                  {businesses.map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-xs flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{b.businessName}</span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          BR: {registrationValue(b.businessRegistrationNo)} &bull; {b.scciCode || '—'} &bull; Sector: {b.sectorGroup || b.sector || 'Service'} &bull; Scale:{' '}
                          <span className="font-semibold text-blue-600 dark:text-sky-400">{b.sizeCategory || 'General'}</span>
                        </div>
                      </div>
                      <div className="text-right text-[11px] text-slate-500">
                        <div>Turnover: LKR {b.annualTurnover ? Number(b.annualTurnover).toLocaleString() : '—'}</div>
                        <div>Employees: {b.employeeCount ?? '—'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: Representatives */}
            {representatives.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-blue-600" />
                  4. Authorized Representatives &amp; Governance ({representatives.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {representatives.map((r) => (
                    <div key={r.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900 dark:text-white">{r.name}</span>
                        {r.isParticipant && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            Participant (Self)
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {r.designation} &bull; {humanize(r.role)} &bull; {r.contactNo || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: Wings & Clubs */}
            {wings.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-purple-600" />
                  5. Chamber Wings, Clubs &amp; Specialized Forums ({wings.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {wings.map((w) => {
                    const joinDate = w.enrolledDate || w.enrollmentDate;
                    const tenureStr = joinDate ? formatDuration(joinDate, w.exitDate) : '';
                    const wData = w.wingData || {};
                    let feeDisplay = 'Club Membership Fee: Settled / Active';
                    if (wData.wingFeeAmount) {
                      feeDisplay = `Fee: LKR ${Number(wData.wingFeeAmount).toLocaleString()} (${wData.wingFeeStatus || 'Paid'}${wData.wingFeeReceiptNo ? ` / #${wData.wingFeeReceiptNo}` : ''})`;
                    } else if (w.wingType === 'YouthBusinessClub') {
                      feeDisplay = 'Youth Club Annual Fee: Paid';
                    } else if (w.wingType === 'WomensWing') {
                      feeDisplay = "Women's Forum Annual Fee: Paid";
                    } else if (w.wingType === 'LifeMember') {
                      feeDisplay = 'Life Member Subscription: Settled in Full';
                    }

                    return (
                      <div
                        key={w.id}
                        className="p-3 rounded-lg border border-purple-200 dark:border-purple-900/40 bg-purple-50/30 dark:bg-purple-950/20 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-purple-900 dark:text-purple-200 text-xs">
                            {humanize(w.wingType)}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${w.isAlumni ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300' : 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300'}`}>
                            {w.isAlumni ? 'Alumni Forum' : (w.isActive !== false ? 'Active Member' : 'Inactive')}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                          <div>
                            <span className="text-slate-400">Joined: </span>
                            <span className="font-semibold">{formatDate(joinDate)}</span>
                            {tenureStr && <span className="text-purple-600 dark:text-purple-400 font-medium"> ({tenureStr})</span>}
                          </div>
                          <div>
                            <span className="text-slate-400">Club Billing: </span>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">{feeDisplay}</span>
                          </div>
                          {wData.businessSector && (
                            <div>
                              <span className="text-slate-400">Sector: </span>
                              <span className="font-medium">{wData.businessSector}</span>
                            </div>
                          )}
                          {w.disabilityType && (
                            <div>
                              <span className="text-slate-400">Accessibility: </span>
                              <span className="font-medium">{w.disabilityType}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 6: Staff & Employees / Affiliated Roster (for Org / Association) */}
            {(participant.type === 'Organisation' || participant.type === 'Association') && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-emerald-600" />
                  {participant.type === 'Organisation' ? '6. Staff & Employees Directory' : '6. Affiliated Member Roster'} ({roster.length})
                </h4>
                {roster.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    {roster.slice(0, 10).map((item) => (
                      <div key={item.id} className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                        <span className="font-bold text-slate-900 dark:text-white block">{item.displayName}</span>
                        <span className="text-[11px] text-slate-500">
                          {item.designation || 'Staff'} &bull; {item.mobile || '—'} &bull; {item.identifier || '—'}
                        </span>
                      </div>
                    ))}
                    {roster.length > 10 && (
                      <p className="text-[11px] text-slate-400 italic col-span-2">
                        + {roster.length - 10} additional staff records included in the full PDF download.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    No staff records uploaded yet. Operator can use the "Upload Staff Details (Excel)" button.
                  </p>
                )}
              </div>
            )}

            {/* TAB 6: Family Linkage & Successors (for Individual) */}
            {participant.type === 'Individual' && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-cyan-600" />
                  6. Chamber Family Linkage &amp; Next-Gen Successors (1st &amp; 2nd Gen)
                </h4>

                {/* 1st Gen Sponsor Card (if this is a 2nd Gen child) */}
                {parentParticipant && (
                  <div className="p-3 rounded-lg border border-cyan-500/30 bg-cyan-50/40 dark:bg-cyan-950/20 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 flex items-center gap-1">
                          <Link2 className="h-3 w-3" />
                          1st Gen Parent / Sponsor
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {parentParticipant.displayName}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
                        {parentParticipant.parentRole ? `${parentParticipant.parentRole} (1st Gen)` : (parentParticipant.relationship || '1st Gen Sponsor')}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                      <div><span className="text-slate-400 block text-[10px]">Member No:</span>{parentParticipant.membershipNo || 'Active Member'}</div>
                      <div><span className="text-slate-400 block text-[10px]">SCCI ID / NIC:</span>{parentParticipant.identifier || '—'}</div>
                      <div><span className="text-slate-400 block text-[10px]">Enterprise:</span>{parentParticipant.businessName || 'Family Enterprise'}</div>
                      <div><span className="text-slate-400 block text-[10px]">Contact:</span>{parentParticipant.mobile || '—'}</div>
                    </div>
                  </div>
                )}

                {/* 2nd Gen Affiliates List (if this is a 1st Gen parent) */}
                {secondGenAffiliates.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-700 dark:text-blue-300">
                        2nd Gen Affiliates &amp; Successors ({secondGenAffiliates.length})
                      </span>
                      <span className="text-[11px] text-slate-500">Youth Business Club Members</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      {secondGenAffiliates.map((child) => (
                        <div key={child.id} className="p-2.5 rounded-lg border border-blue-200 dark:border-blue-900/40 bg-blue-50/30 dark:bg-blue-950/20">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 dark:text-white">{child.displayName}</span>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                              {child.relationship || `${child.childRole || 'Affiliate'} (2nd Gen)`}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 space-y-0.5">
                            <div>ID: {child.identifier || '—'} &bull; Phone: {child.mobile || '—'}</div>
                            <div>Enterprise: {child.businessName || child.businessSector || 'Family Business'}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!parentParticipant && secondGenAffiliates.length === 0 && (
                  <p className="text-xs text-slate-400 italic">
                    No linked 1st-generation sponsor or 2nd-generation Youth Club successors registered under this individual.
                  </p>
                )}
              </div>
            )}

            {/* TAB 7: Applications History */}
            {applications.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                  <History className="h-4 w-4 text-blue-600" />
                  7. Membership Application Archives ({applications.length})
                </h4>
                <div className="space-y-1.5 text-xs">
                  {applications.map((a) => (
                    <div
                      key={a.id}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {humanize(a.categoryApplied)}
                        </span>
                        <span className="text-[11px] text-slate-500 ml-2">
                          Filed {a.createdAt ? formatDateTime(a.createdAt) : '—'}
                        </span>
                      </div>
                      <span className="font-semibold text-blue-600 dark:text-sky-400">{a.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 8: Executive Attestation & Official Chamber Sign-Off */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-blue-900 dark:text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Official Chamber Attestation &amp; Authentication
                </h4>
                <span className="text-[10px] text-slate-400 font-mono">Confidential Executive Record</span>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 grid grid-cols-3 gap-4 items-end text-center">
                <div className="space-y-1">
                  <div className="h-10 flex items-end justify-center">
                    {sig1Image ? (
                      <img src={sig1Image} alt={sig1Name} className="max-h-8 max-w-[120px] object-contain" />
                    ) : (
                      <span className="font-serif italic text-xs text-slate-400">{sig1Name}</span>
                    )}
                  </div>
                  <div className="h-px bg-slate-300 dark:bg-slate-700 w-3/4 mx-auto" />
                  <p className="text-[11px] font-bold text-slate-900 dark:text-white">{sig1Name}</p>
                  <p className="text-[9px] text-slate-500">{sig1Title}</p>
                </div>

                <div className="flex flex-col items-center justify-center">
                  <div className="h-14 w-14 rounded-full border-2 border-amber-600/60 p-1 flex items-center justify-center bg-amber-50/30 dark:bg-amber-950/20">
                    {officialSeal ? (
                      <img src={officialSeal} alt="Official Seal" className="h-full w-full object-contain" />
                    ) : (
                      <div className="text-[8px] font-bold text-amber-700 text-center uppercase leading-tight">
                        ★ {chamberShortName(chamber)} ★<br />Seal
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] font-semibold text-amber-700 dark:text-amber-400 mt-1">Chamber Seal</span>
                </div>

                <div className="space-y-1">
                  <div className="h-10 flex items-end justify-center">
                    {sig2Image ? (
                      <img src={sig2Image} alt={sig2Name} className="max-h-8 max-w-[120px] object-contain" />
                    ) : (
                      <span className="font-serif italic text-xs text-slate-400">{sig2Name}</span>
                    )}
                  </div>
                  <div className="h-px bg-slate-300 dark:bg-slate-700 w-3/4 mx-auto" />
                  <p className="text-[11px] font-bold text-slate-900 dark:text-white">{sig2Name}</p>
                  <p className="text-[9px] text-slate-500">{sig2Title}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
