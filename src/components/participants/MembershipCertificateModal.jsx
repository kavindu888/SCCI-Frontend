import { useState } from 'react';
import {
  Award,
  Download,
  Printer,
  X,
  ShieldCheck,
  Calendar,
  Building,
  CheckCircle,
  QrCode,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Button } from '@/components/ui/button';
import { useCertificateData } from '@/hooks/useParticipants';
import { useSettings } from '@/hooks/useSettings';
import { SCCI_LOGO_DATA_URL } from '@/lib/chamberLogo';
import { useChamber } from '@/hooks/useChamber';
import { chamberHeading, chamberLegalLine, chamberShortName } from '@/lib/chamber';
import ChamberNotConfiguredNotice from '@/components/common/ChamberNotConfiguredNotice';

export default function MembershipCertificateModal({
  isOpen,
  onClose,
  participant,
}) {
  const [isExporting, setIsExporting] = useState(false);
  const { data: certData, isLoading } = useCertificateData(participant?.id);
  // P5-1: signatories from the Signatories settings (empty until an administrator enters them).
  const { value: signatorySettings } = useSettings('Signatories');
  // P5-6: chamber name and address from the Chamber settings.
  const { chamber, name: chamberDisplayName } = useChamber();
  const sealLabel = chamberShortName(chamber);
  const sig = (i) => signatorySettings?.signatories?.[i] || {};

  const sig1Name = sig(0).name || '';
  const sig1Title = sig(0).title || '';
  const sig1Image = sig(0).signature || '';

  const sig2Name = sig(1).name || '';
  const sig2Title = sig(1).title || '';
  const sig2Image = sig(1).signature || '';

  const officialSeal = signatorySettings?.seal || '';

  if (!isOpen || !participant) return null;

  const displayName = certData?.displayName || participant.displayName;
  const businessName =
    certData?.businessName ||
    participant.businessProfiles?.[0]?.businessName ||
    participant.organisationProfile?.registeredName ||
    displayName;
  const membershipNo =
    certData?.memberDetails?.membershipNo ||
    participant.member?.membershipNo ||
    `SCCI-${participant.identifier || 'MEMBER'}`;
  const validUntil =
    certData?.memberDetails?.validUntil ||
    participant.member?.validUntil ||
    '2029-12-31';
  const joinDate =
    certData?.memberDetails?.joinDate ||
    participant.member?.joinDate ||
    new Date().toISOString().split('T')[0];
  const category =
    certData?.memberDetails?.category ||
    participant.member?.category ||
    participant.type;
  const district = certData?.district || participant.district || '—';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    try {
      setIsExporting(true);
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      // Background certificate border (double border)
      doc.setDrawColor(30, 58, 138); // Deep Navy
      doc.setLineWidth(2.5);
      doc.rect(8, 8, 281, 194);

      doc.setDrawColor(202, 138, 4); // Gold inner border
      doc.setLineWidth(0.8);
      doc.rect(12, 12, 273, 186);

      // Corner gold accents
      doc.setFillColor(202, 138, 4);
      doc.rect(10, 10, 4, 4, 'F');
      doc.rect(283, 10, 4, 4, 'F');
      doc.rect(10, 196, 4, 4, 'F');
      doc.rect(283, 196, 4, 4, 'F');

      // Official SCCI Emblem Logo
      try {
        doc.addImage(SCCI_LOGO_DATA_URL, 'JPEG', 137.5, 17, 22, 22);
      } catch (e) {
        doc.setFillColor(30, 58, 138);
        doc.circle(148.5, 28, 11, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text('SCCI', 148.5, 31, { align: 'center' });
      }

      // Title
      doc.setTextColor(30, 58, 138);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.text(chamberHeading(chamber), 148.5, 48, {
        align: 'center',
      });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        chamberLegalLine(chamber),
        148.5,
        54,
        { align: 'center' }
      );

      // Certificate of Membership Banner
      doc.setDrawColor(202, 138, 4);
      doc.setLineWidth(0.5);
      doc.line(70, 60, 227, 60);

      doc.setTextColor(180, 83, 9); // Gold-amber
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('CERTIFICATE OF MEMBERSHIP', 148.5, 68, { align: 'center' });

      doc.line(70, 72, 227, 72);

      // Body text
      doc.setTextColor(51, 65, 85);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text('This is to officially certify that', 148.5, 83, {
        align: 'center',
      });

      // Member Name
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.text(displayName.toUpperCase(), 148.5, 95, { align: 'center' });

      if (businessName && businessName !== displayName) {
        doc.setTextColor(71, 85, 105);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(13);
        doc.text(`of  ${businessName}`, 148.5, 103, { align: 'center' });
      }

      // Membership details
      doc.setTextColor(51, 65, 85);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.text(
        `is a duly enrolled and accredited Member of the ${chamberDisplayName},`,
        148.5,
        114,
        { align: 'center' }
      );
      doc.text(
        `representing the ${district} Regional District under the classification of ${category}.`,
        148.5,
        120,
        { align: 'center' }
      );

      // Metadata Box in Center
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.roundedRect(65, 128, 167, 18, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 58, 138);
      doc.text(`PERMANENT MEMBER NO: ${membershipNo}`, 75, 136);
      doc.text(`VALID FROM: ${joinDate}`, 75, 142);

      doc.setTextColor(5, 150, 105);
      doc.text(`VALID UNTIL: ${validUntil}`, 165, 136);
      doc.setTextColor(100, 116, 139);
      doc.text(`SEAL VERIFICATION: SCCI-REG-${participant.identifier}`, 165, 142);

      // Dual Executive Signatures & Official Central Chamber Seal
      const sigY = 172;

      // Sig 1 (Left): President / Chairman
      if (sig1Image) {
        try {
          doc.addImage(sig1Image, 'PNG', 45, sigY - 13, 30, 12);
        } catch (_) {}
      }
      doc.setDrawColor(148, 163, 184);
      doc.line(35, sigY, 85, sigY);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(sig1Name, 60, sigY + 4, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(sig1Title, 60, sigY + 8, { align: 'center' });

      // Official Chamber Seal (Center)
      if (officialSeal) {
        try {
          doc.addImage(officialSeal, 'PNG', 136.5, sigY - 14, 24, 24);
        } catch (_) {}
      } else {
        doc.setDrawColor(202, 138, 4);
        doc.circle(148.5, sigY - 2, 12);
        doc.setTextColor(202, 138, 4);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.text('OFFICIAL SEAL', 148.5, sigY - 3, { align: 'center' });
        doc.text(`★ ${sealLabel} ★`, 148.5, sigY + 2, { align: 'center' });
      }

      // Sig 2 (Right): Honorary Secretary General
      if (sig2Image) {
        try {
          doc.addImage(sig2Image, 'PNG', 222, sigY - 13, 30, 12);
        } catch (_) {}
      }
      doc.setDrawColor(148, 163, 184);
      doc.line(212, sigY, 262, sigY);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(sig2Name, 237, sigY + 4, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(sig2Title, 237, sigY + 8, { align: 'center' });

      doc.save(`SCCI_Membership_Certificate_${membershipNo}.pdf`);
    } catch (err) {
      alert('Failed to generate PDF: ' + (err.message || 'Error'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-200">
          {/* Header Bar */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/60 print:hidden">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Official SCCI Membership Certificate
                </h3>
                <p className="text-xs text-slate-500">
                  Print-ready accredited membership credential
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
                <span>Print Certificate</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleDownloadPdf}
                disabled={isExporting}
                className="gap-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download Print PDF</span>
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

          {/* Certificate Body Container */}
          <div className="p-6 md:p-8 bg-slate-100 dark:bg-slate-950 flex justify-center">
            <div
              id="certificate-print-area"
              className="w-full max-w-3xl bg-white text-slate-900 p-8 rounded-xl border-4 border-blue-900 shadow-xl relative overflow-hidden"
              style={{ minHeight: '520px' }}
            >
              {/* Inner Gold Border */}
              <div className="border-2 border-amber-500/80 p-6 rounded-lg h-full flex flex-col justify-between relative">
                {/* Background Watermark Crest */}
                <div className="absolute inset-0 flex items-center justify-center opacity-4 pointer-events-none">
                  <Award className="h-96 w-96 text-blue-900" />
                </div>

                {/* Top Chamber Header */}
                <div className="text-center space-y-1 relative z-10">
                  <img
                    src="/scci-logo.jpg"
                    alt="SCCI Official Emblem"
                    className="mx-auto h-16 w-auto object-contain mb-2 drop-shadow-sm"
                  />
                  <h1 data-testid="certificate-chamber-name" className="text-xl md:text-2xl font-black tracking-wide text-blue-950">
                    {chamberHeading(chamber)}
                  </h1>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                    {chamberLegalLine(chamber)}
                  </p>

                  <div className="pt-2 flex items-center justify-center gap-2">
                    <div className="h-px bg-amber-500/60 w-16" />
                    <span className="text-xs font-bold text-amber-700 uppercase tracking-widest px-2">
                      Certificate of Membership
                    </span>
                    <div className="h-px bg-amber-500/60 w-16" />
                  </div>
                </div>

                {/* Middle Member Presentation */}
                <div className="text-center my-6 space-y-2 relative z-10">
                  <p className="text-xs text-slate-600 italic">This is to officially certify that</p>
                  <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight underline decoration-amber-400 decoration-2 underline-offset-8">
                    {displayName}
                  </h2>
                  {businessName && businessName !== displayName && (
                    <p className="text-sm font-semibold text-slate-700 pt-1">
                      of {businessName}
                    </p>
                  )}
                  <p className="text-xs text-slate-600 max-w-lg mx-auto pt-2">
                    is an accredited and registered Member in good standing of the {chamberDisplayName} under the <span className="font-bold text-blue-900">{district} District</span> regional jurisdiction.
                  </p>
                </div>

                {/* Metadata Badge Box */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-center relative z-10 my-2">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Member Number</span>
                    <span className="text-xs font-mono font-bold text-blue-900">{membershipNo}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Enrollment Date</span>
                    <span className="text-xs font-semibold text-slate-800">{joinDate}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Approved Validity</span>
                    <span className="text-xs font-bold text-emerald-700">Valid until {validUntil}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Status</span>
                    <span className="text-xs font-bold text-blue-800">Accredited Member</span>
                  </div>
                </div>

                {/* Dynamic Executive Signatories & Chamber Seal Section */}
                <div className="pt-8 grid grid-cols-3 gap-4 text-center border-t border-slate-200/80 relative z-10 items-end">
                  <div className="space-y-1">
                    <div className="h-10 flex items-end justify-center">
                      {sig1Image ? (
                        <img src={sig1Image} alt={sig1Name} className="max-h-8 max-w-[130px] object-contain" />
                      ) : (
                        <span className="font-serif italic text-sm text-slate-500">{sig1Name}</span>
                      )}
                    </div>
                    <div className="h-px bg-slate-400 w-3/4 mx-auto" />
                    <p className="text-[11px] font-bold text-slate-900">{sig1Name}</p>
                    <p className="text-[9px] text-slate-500">{sig1Title}</p>
                  </div>

                  <div className="flex flex-col items-center justify-center">
                    <div className="h-14 w-14 rounded-full border-2 border-amber-600/60 p-1 flex items-center justify-center bg-amber-50/20">
                      {officialSeal ? (
                        <img src={officialSeal} alt="Official Seal" className="h-full w-full object-contain" />
                      ) : (
                        <div className="text-[8px] font-bold text-amber-700 text-center uppercase leading-tight">
                          ★ {sealLabel} ★<br />Official Seal
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="h-10 flex items-end justify-center">
                      {sig2Image ? (
                        <img src={sig2Image} alt={sig2Name} className="max-h-8 max-w-[130px] object-contain" />
                      ) : (
                        <span className="font-serif italic text-sm text-slate-500">{sig2Name}</span>
                      )}
                    </div>
                    <div className="h-px bg-slate-400 w-3/4 mx-auto" />
                    <p className="text-[11px] font-bold text-slate-900">{sig2Name}</p>
                    <p className="text-[9px] text-slate-500">{sig2Title}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

