import { jsPDF } from 'jspdf';
import { chamberContactLine, chamberHeading, chamberLegalLine } from '@/lib/chamber';
import autoTable from 'jspdf-autotable';
import * as participantsApi from '@/api/participants.api';
import { SCCI_LOGO_DATA_URL } from './chamberLogo';

/**
 * 1. Download Blank Association Member Roster Excel (.xlsx) Template
 */
export async function downloadAssociationExcelTemplate() {
  const blob = await participantsApi.downloadExcelTemplate();
  const url = window.URL.createObjectURL(new Blob([blob]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'SCCI_Association_Member_Roster_Template.xlsx');
  document.body.appendChild(link);
  link.click();
  link.parentNode.removeChild(link);
}

/**
 * 1.1 Download Blank Corporate & Organisation Intake Excel (.xlsx) Template
 */
export async function downloadCorporateExcelTemplate() {
  const blob = await participantsApi.downloadCorporateExcelTemplate();
  const url = window.URL.createObjectURL(new Blob([blob]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'SCCI_Corporate_Organisation_Template.xlsx');
  document.body.appendChild(link);
  link.click();
  link.parentNode.removeChild(link);
}

/**
 * 2. Download Printable Blank Association Member Registration Form (PDF)
 */
export function downloadAssociationBlankPdf(parentEntity = null, chamber = null) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // SCCI Official Header Banner
  doc.setFillColor(30, 58, 138); // Deep Navy (#1e3a8a)
  doc.rect(0, 0, 210, 32, 'F');

  // Official SCCI Emblem Logo
  try {
    doc.addImage(SCCI_LOGO_DATA_URL, 'JPEG', 10, 3, 26, 26);
  } catch {
    // fallback
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(chamberHeading(chamber), 115, 12, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    chamberContactLine(chamber),
    115,
    18,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(
    'AFFILIATED ASSOCIATION / ORGANIZATION MEMBER ROSTER DATA SHEET',
    115,
    27,
    { align: 'center' }
  );

  // Intro text
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const introText =
    'This official form is issued by SCCI for Affiliated Associations, Trade Guilds, and Sector Councils to record their constituent members. All details must be entered cleanly and submitted with executive office-bearer endorsement.';
  doc.text(doc.splitTextToSize(introText, 180), 15, 38);

  let startY = 48;
  if (parentEntity) {
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(15, 45, 180, 9, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `Parent Association / Entity: ${parentEntity.displayName || parentEntity.registeredName || 'Affiliated Association'} (${parentEntity.identifier || 'Pending ID'})`,
      18,
      51
    );
    startY = 58;
  }

  // Roster Table Headers (Standard Workforce & Member Columns)
  const headers = [
    [
      '#',
      'Full Name (Individual)',
      'NIC / ID',
      'Designation / Position',
      'Gender',
      'Phone / WhatsApp',
      'Email Address',
      'DS Division',
      'GN Division (Grama Niladhari Vasama)',
    ],
  ];

  const emptyRows = Array.from({ length: 14 }, (_, i) => [
    (i + 1).toString(),
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
  ]);

  autoTable(doc, {
    startY,
    head: headers,
    body: emptyRows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'center',
    },
    styles: {
      fontSize: 7,
      cellPadding: 4,
      minCellHeight: 9,
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 7, halign: 'center' },
      1: { cellWidth: 30 },
      2: { cellWidth: 20 },
      3: { cellWidth: 27 },
      4: { cellWidth: 13, halign: 'center' },
      5: { cellWidth: 22 },
      6: { cellWidth: 25 },
      7: { cellWidth: 16 },
      8: { cellWidth: 20 },
    },
  });

  // Endorsement Block
  const finalY = (doc.lastAutoTable?.finalY ?? 150) + 6;
  if (finalY < 250) {
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(15, finalY, 180, 32);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text('ASSOCIATION EXECUTIVE DECLARATION & SCCI SUBMISSION', 18, finalY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      'I hereby certify that the member details recorded above represent authentic, accredited members of our organization.',
      18,
      finalY + 12
    );

    doc.text('Prepared By (Secretary / Officer): ________________________', 18, finalY + 22);
    doc.text('Authorized By (President / Chairman): ________________________', 18, finalY + 28);
    doc.text('Official Seal & Date: ________________________', 115, finalY + 28);
  }

  const cleanName = parentEntity?.displayName ? parentEntity.displayName.replace(/[^a-zA-Z0-9]/g, '_') : 'SCCI';
  doc.save(`${cleanName}_Association_Roster_Blank_Form.pdf`);
}

/**
 * 3. Download Printable General Membership Application Form (PDF)
 */
// QA1: `policy` = { youthMaxAge, lifeMemberMinYears } from the Youth Club / Membership settings (no hard-coded 40 / 3).
export function downloadGeneralMemberBlankPdf(chamber = null, policy = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Banner
  // SCCI Official Header Banner
  doc.setFillColor(30, 58, 138);
  doc.rect(0, 0, 210, 32, 'F');

  // Official SCCI Emblem Logo
  try {
    doc.addImage(SCCI_LOGO_DATA_URL, 'JPEG', 10, 3, 26, 26);
  } catch {
    // fallback
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(chamberHeading(chamber), 115, 12, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(chamberLegalLine(chamber), 115, 18, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('OFFICIAL APPLICATION FOR GENERAL INDIVIDUAL MEMBERSHIP', 115, 26, { align: 'center' });

  let y = 38;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SECTION 1: APPLICANT PERSONAL INFORMATION', 15, y);

  y += 5;
  const personalFields = [
    ['Full Name (with Initials):', '', 'Title:', '[  ] Mr.   [  ] Mrs.   [  ] Ms.   [  ] Dr.'],
    ['National Identity Card (NIC):', '', 'Gender:', '[  ] Male   [  ] Female'],
    ['Date of Birth (YYYY-MM-DD):', '', 'Mobile Phone:', ''],
    ['WhatsApp / Viber No:', '', 'Email Address:', ''],
    ['Residential Address:', '', 'District:', 'Ratnapura / Kegalle'],
    ['Divisional Secretariat (DS):', '', 'GN Division (Grama Niladhari Vasama):', ''],
  ];

  autoTable(doc, {
    startY: y,
    body: personalFields,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3, minCellHeight: 7 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, fillColor: [248, 250, 252] },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', cellWidth: 40, fillColor: [248, 250, 252] },
      3: { cellWidth: 40 },
    },
  });

  y = doc.lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SECTION 2: PRIMARY ENTERPRISE / BUSINESS DETAILS', 15, y);

  y += 5;
  const businessFields = [
    ['Business / Trading Name:', '', 'Business Reg. No (BR):', ''],
    ['Sector / Category:', '[  ] Manufacturing   [  ] Service   [  ] Trading', 'Enterprise Scale:', '[  ] Micro  [  ] Small  [  ] Medium  [  ] Large  [  ] Extra Large'],
    ['Registered Business Address:', '', 'Annual Turnover (LKR):', ''],
    ['Number of Employees:', '', 'Website / Social Link:', ''],
  ];

  autoTable(doc, {
    startY: y,
    body: businessFields,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3, minCellHeight: 7 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, fillColor: [248, 250, 252] },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', cellWidth: 40, fillColor: [248, 250, 252] },
      3: { cellWidth: 40 },
    },
  });

  y = doc.lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SECTION 3: SPECIALIZED WINGS ENROLLMENT (OPTIONAL)', 15, y);

  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`[  ] Youth Business Club (${policy.youthMaxAge != null ? `up to age ${policy.youthMaxAge}` : 'within the Youth Club age limit'} / 2nd Generation Entrepreneur)`, 18, y);
  doc.text('[  ] Women Entrepreneurs\' Wing (Female-owned or managed enterprise)', 18, y + 5);
  doc.text('[  ] Differently-Abled Business Network (Inclusion initiative)', 18, y + 10);
  doc.text(`[  ] Life Members Wing (requested by the member; needs ${policy.lifeMemberMinYears != null ? `${policy.lifeMemberMinYears}+ years` : 'the minimum years of'} of membership; no yearly fee)`, 18, y + 15);

  y += 24;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SECTION 4: DECLARATION & PROPOSER ENDORSEMENT', 15, y);

  y += 5;
  doc.setDrawColor(203, 213, 225);
  doc.rect(15, y, 180, 26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    'I solemnly declare that all information furnished herein is accurate. I agree to abide by the Constitution and Code of Conduct of SCCI.',
    18,
    y + 6
  );
  doc.text('Applicant Signature: _______________________      Date: _______________', 18, y + 14);
  doc.text('Proposer Member Name & Reg No: ____________________________________', 18, y + 21);

  doc.save('SCCI_General_Membership_Application_Form.pdf');
}

/**
 * 4. Download Printable Corporate / Association Intake Questionnaire (PDF)
 */
export function downloadCorporateQuestionnairePdf(chamber = null) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // SCCI Official Header Banner
  doc.setFillColor(30, 58, 138);
  doc.rect(0, 0, 210, 32, 'F');

  // Official SCCI Emblem Logo
  try {
    doc.addImage(SCCI_LOGO_DATA_URL, 'JPEG', 10, 3, 26, 26);
  } catch {
    // fallback
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(chamberHeading(chamber), 115, 12, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(chamberLegalLine(chamber), 115, 18, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('CORPORATE / ASSOCIATION MEMBERSHIP INTAKE QUESTIONNAIRE', 115, 26, { align: 'center' });

  let y = 38;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SECTION 1: INSTITUTIONAL & CORPORATE PROFILE', 15, y);

  y += 5;
  const corporateFields = [
    ['Entity Legal Name:', '', 'Entity Type:', '[  ] Corporate / Corporation   [  ] Trade Association'],
    ['Business / Trading Name:', '', 'Legal Status:', '[  ] Private Ltd   [  ] Public Ltd   [  ] Cooperative'],
    ['Company Reg. No. (PV/GA):', '', 'Date of Incorporation:', ''],
    ['Primary Business Address:', '', 'District / Regional Area:', ''],
    ['Head Office Contact No:', '', 'Official Email Address:', ''],
    ['Website URL:', '', 'Branch / Outlet Details:', ''],
  ];

  autoTable(doc, {
    startY: y,
    body: corporateFields,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3, minCellHeight: 7 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, fillColor: [248, 250, 252] },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', cellWidth: 40, fillColor: [248, 250, 252] },
      3: { cellWidth: 40 },
    },
  });

  y = doc.lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SECTION 2: DESIGNATED REPRESENTATIVE / EXECUTIVE OFFICER', 15, y);

  y += 5;
  const repFields = [
    ['Representative Full Name:', '', 'Designation / Title:', 'e.g. Managing Director / Branch Manager'],
    ['National Identity Card (NIC):', '', 'Official Mobile No:', ''],
    ['Direct Email Address:', '', 'Chamber Voting Nominee:', '[  ] Yes   [  ] No'],
  ];

  autoTable(doc, {
    startY: y,
    body: repFields,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3, minCellHeight: 7 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, fillColor: [248, 250, 252] },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', cellWidth: 40, fillColor: [248, 250, 252] },
      3: { cellWidth: 40 },
    },
  });

  y = doc.lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SECTION 3: SCALE, FINANCIAL & CONSTITUENT SUMMARY', 15, y);

  y += 5;
  const finFields = [
    ['Sector Category:', '[  ] Manufacturing   [  ] Service   [  ] Trading', 'Annual Turnover (LKR):', ''],
    ['Direct Headcount:', '', 'Affiliated Members Count:', '(For Trade Associations)'],
  ];

  autoTable(doc, {
    startY: y,
    body: finFields,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3, minCellHeight: 7 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, fillColor: [248, 250, 252] },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', cellWidth: 40, fillColor: [248, 250, 252] },
      3: { cellWidth: 40 },
    },
  });

  y = doc.lastAutoTable.finalY + 8;
  doc.setDrawColor(203, 213, 225);
  doc.rect(15, y, 180, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('CORPORATE AUTHORIZATION & COMMON SEAL', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Authorized Signatory: ________________________        Designation: ________________________', 18, y + 14);
  doc.text('Signature & Official Corporate Stamp: ________________________       Date: ________________________', 18, y + 21);

  doc.save('SCCI_Corporate_Association_Questionnaire.pdf');
}

