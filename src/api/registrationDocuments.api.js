import client from './client';

// The details sheet of a registration (Association / Corporate): one file per participant. Admin side only.
const base = (participantId) => `/participants/${participantId}/registration-documents/member-sheet`;
const form = (file) => {
  const body = new FormData();
  body.append('file', file);
  return body;
};

/** -> { document: { id, originalName, mimeType, kind, sizeBytes, rowCount, templateMatched, warning, template, uploadedAt, updatedAt } | null } */
export const getMemberSheet = (participantId) => client.get(base(participantId)).then((r) => r.data);

export const uploadMemberSheet = (participantId, file) => client.post(base(participantId), form(file)).then((r) => r.data);

export const replaceMemberSheet = (participantId, file) => client.put(base(participantId), form(file)).then((r) => r.data);

export const deleteMemberSheet = (participantId) => client.delete(base(participantId));

/** The stored file as a Blob; inline = true is for the PDF / image preview. */
export const fetchMemberSheetFile = (participantId, inline = false) =>
  client.get(`${base(participantId)}/file`, { params: inline ? { inline: true } : undefined, responseType: 'blob' }).then((r) => r.data);

/** Excel / CSV as a table: { headers, rows, totalRows, truncated, templateMatched, warning } */
export const previewMemberSheet = (participantId) => client.get(`${base(participantId)}/preview`).then((r) => r.data);
