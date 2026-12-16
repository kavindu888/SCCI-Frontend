import * as participantsApi from '@/api/participants.api';

// Participant dossier: sections the Admin can tick (all ticked by default).
export const DOSSIER_SECTIONS = [
  { id: 'membership', label: 'Membership' },
  { id: 'profile', label: 'Profile' },
  { id: 'businesses', label: 'Businesses' },
  { id: 'representatives', label: 'Representatives' },
  { id: 'wings', label: 'Wings' },
  { id: 'billing', label: 'Billing & Ledger' },
  { id: 'documents', label: 'Documents' },
  { id: 'applications', label: 'Applications' },
  { id: 'stagehistory', label: 'Application stage history' },
  { id: 'audit', label: 'Audit trail (change history)' },
  { id: 'ledger', label: 'Payment ledger log' },
];

export const dossierReport = {
  id: 'dossier',
  title: 'Membership dossier',
  fileName: 'Membership_Dossier',
  sections: DOSSIER_SECTIONS,
  sectionsLabel: 'Sections to include',
  sectionNoun: 'section',
  formats: ['pdf'],
  signatureOptional: false,
  dataKey: () => 'once',
  async loadData(_options, participant) {
    const [history, photoUrl] = await Promise.all([
      participantsApi.getChangeHistory(participant.id).catch(() => []),
      participant.photoUrl
        ? Promise.resolve(participant.photoUrl)
        : participant.hasPhoto
          ? participantsApi.getPhoto(participant.id).then((r) => r?.photoUrl || null).catch(() => null)
          : Promise.resolve(null),
    ]);
    return { participant, history: Array.isArray(history) ? history : [], photoUrl };
  },
  async build(args) {
    const { buildDossierReport } = await import('../builders/dossierBuilder');
    return buildDossierReport(args);
  },
};
