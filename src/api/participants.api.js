import client from './client';

// Function names mirror participant.service.js / businessProfile.service.js / representative.service.js /
// wingEnrollment.service.js on the backend. Import as a namespace: `import * as participantsApi ...`.

export const registerIndividual = (payload) =>
  client.post('/participants/individuals', payload).then((r) => r.data);

export const registerOrganisation = (payload) =>
  client.post('/participants/organisations', payload).then((r) => r.data);

// P6b: existing (paper-file) members. Admin only.
// { memberSince, category, validUntil, oldMembershipNo, paperFileReference } -> { memberId, membershipNo, status, information }
export const saveExistingMember = (participantId, payload) =>
  client.post(`/participants/${participantId}/existing-member`, payload).then((r) => r.data);

// Sensitive fields (member since, valid until, category, old number) need { reason }.
export const editExistingMember = (participantId, payload) =>
  client.put(`/participants/${participantId}/existing-member`, payload).then((r) => r.data);

// Membership transfer: the member record moves to another person, with the Board approval it was done on.
export const listMembershipTransfers = (participantId) =>
  client.get(`/participants/${participantId}/membership-transfers`).then((r) => r.data);

export const transferMembership = (participantId, payload) =>
  client.post(`/participants/${participantId}/membership-transfer`, payload).then((r) => r.data);

export const getChangeHistory = (participantId) =>
  client.get(`/participants/${participantId}/change-history`).then((r) => r.data);

// GET /participants?page=&pageSize=&search=&type=&wing=&status=&serviceRegional= -> { items, total, page, pageSize }: browse everyone, alphabetically.
export const listParticipants = ({
  page = 1,
  pageSize = 10,
  search,
  type,
  wing,
  status,
  serviceRegional,
  gender,
  businessCategory,
  businessScale,
  district,
  dsDivision,
  gnDivision,
  memberStatus,
  applicationStatus, // Draft | UnderReview | CommitteeApproved | NeedsMoreInformation (dashboard "Awaiting decision")
  rollSector, // P6-8: a Dashboard sector x scale cell (chamber-roll businesses)
  rollScale,
  category, // P8-2: membership category
  registeredFrom, // P8-2: registration date range (yyyy-MM-dd)
  registeredTo,
  sort, // lifeMemberNo | lifeMemberNoDesc (default: by name)
} = {}) =>
  client
    .get('/participants', {
      params: {
        page,
        pageSize,
        ...(search ? { search } : {}),
        ...(sort ? { sort } : {}),
        ...(type && type !== 'All' ? { type } : {}),
        ...(wing && wing !== 'All' ? { wing } : {}),
        ...(status && status !== 'All' ? { status } : {}),
        ...(serviceRegional && serviceRegional !== 'All' ? { serviceRegional } : {}),
        ...(gender && gender !== 'All' ? { gender } : {}),
        ...(businessCategory && businessCategory !== 'All' ? { businessCategory } : {}),
        ...(businessScale && businessScale !== 'All' ? { businessScale } : {}),
        ...(district && district !== 'All' ? { district } : {}),
        ...(dsDivision && dsDivision !== 'All' ? { dsDivision } : {}),
        ...(gnDivision && gnDivision !== 'All' ? { gnDivision } : {}),
        ...(memberStatus && memberStatus !== 'All' ? { memberStatus } : {}),
        ...(applicationStatus ? { applicationStatus } : {}),
        ...(rollSector ? { rollSector } : {}),
        ...(rollScale ? { rollScale } : {}),
        ...(category && category !== 'All' ? { category } : {}),
        ...(registeredFrom ? { registeredFrom } : {}),
        ...(registeredTo ? { registeredTo } : {}),
      },
    })
    .then((r) => r.data);

export const downloadExcelTemplate = () =>
  client
    .get('/participants/template/excel', {
      responseType: 'blob',
    })
    .then((r) => r.data);

export const downloadCorporateExcelTemplate = () =>
  client
    .get('/participants/template/corporate-excel', {
      responseType: 'blob',
    })
    .then((r) => r.data);

export const exportRoster = (participantId) =>
  client
    .get(`/participants/${participantId}/export-roster`, {
      responseType: 'blob',
    })
    .then((r) => r.data);

export const bulkImportParticipants = (formData) =>
  client
    .post('/participants/bulk-import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    .then((r) => r.data);

export const getCertificateData = (participantId) =>
  client.get(`/participants/${participantId}/certificate-data`).then((r) => r.data);

export const findByIdentifier = (identifier) =>
  client.get('/participants/search', { params: { identifier } }).then((r) => r.data);

export const getById = (id) => client.get(`/participants/${id}`).then((r) => r.data);

export const registerBusinessProfile = (participantId, payload) =>
  client.post(`/participants/${participantId}/business-profiles`, payload).then((r) => r.data);

export const addBankAccount = (participantId, businessProfileId, payload) =>
  client
    .post(`/participants/${participantId}/business-profiles/${businessProfileId}/bank-accounts`, payload)
    .then((r) => r.data);

export const recordStatutoryCompliance = (participantId, businessProfileId, payload) =>
  client
    .post(`/participants/${participantId}/business-profiles/${businessProfileId}/statutory-compliance`, payload)
    .then((r) => r.data);

export const addRepresentative = (participantId, payload) =>
  client.post(`/participants/${participantId}/representatives`, payload).then((r) => r.data);

export const updateRepresentative = (participantId, representativeId, payload) =>
  client.put(`/participants/${participantId}/representatives/${representativeId}`, payload).then((r) => r.data);

// wingEnrollment.service.enroll
export const enroll = (participantId, payload) =>
  client.post(`/participants/${participantId}/wing-enrollments`, payload).then((r) => r.data);

export const getMissingDetails = (id) => client.get(`/participants/${id}/missing-details`).then((r) => r.data);
export const updateParticipant = (id, payload) =>
  client.put(`/participants/${id}`, payload).then((r) => r.data);

// P5-3: re-activating a member without a payment is an admin waiver and needs a reason.
export const toggleStatus = (id, isActive, reason) =>
  client.patch(`/participants/${id}/status`, { isActive, reason }).then((r) => r.data);

export const updateBusinessProfile = (participantId, businessProfileId, payload) =>
  client.put(`/participants/${participantId}/business-profiles/${businessProfileId}`, payload).then((r) => r.data);

export const deleteBusinessProfile = (participantId, businessProfileId) =>
  client.delete(`/participants/${participantId}/business-profiles/${businessProfileId}`).then((r) => r.data);

export const deleteRepresentative = (participantId, representativeId) =>
  client.delete(`/participants/${participantId}/representatives/${representativeId}`).then((r) => r.data);

export const deleteParticipant = (id, reason) =>
  client.post(`/participants/${id}/purge`, { reason }).then((r) => r.data);

export const upgradeToMember = (participantId, payload) =>
  client.post(`/participants/${participantId}/upgrade-to-member`, payload).then((r) => r.data);

export const purgeParticipant = (id, reason) =>
  client.post(`/participants/${id}/purge`, { reason }).then((r) => r.data);



export const deleteWingEnrollment = (participantId, wingCode) =>
  client.delete(`/participants/${participantId}/wing-enrollments/${wingCode}`).then((r) => r.data);

// P5-0: up to 3 optional other documents per participant (each with a typed name) and the one optional photo.
export const addDocument = (participantId, payload) =>
  client.post(`/participants/${participantId}/documents`, payload).then((r) => r.data);

export const updateDocument = (participantId, documentId, payload) =>
  client.put(`/participants/${participantId}/documents/${documentId}`, payload).then((r) => r.data);

export const removeDocument = (participantId, documentId) =>
  client.delete(`/participants/${participantId}/documents/${documentId}`).then((r) => r.data);

export const getPhoto = (participantId) => client.get(`/participants/${participantId}/photo`).then((r) => r.data);

export const setPhoto = (participantId, photoUrl, photoName) =>
  client.put(`/participants/${participantId}/photo`, { photoUrl, photoName }).then((r) => r.data);

export const removePhoto = (participantId) => client.delete(`/participants/${participantId}/photo`).then((r) => r.data);
