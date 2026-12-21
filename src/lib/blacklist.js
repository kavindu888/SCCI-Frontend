// The Blacklisted state: the popup shown when a registration or a Chamber service is refused, and an administrator's
// one-time override. The API (Services/Blacklisting.cs) is what blocks; nothing here can let a blocked action through.
export const OVERRIDE_HEADER = 'X-Blacklist-Override';
export const MIN_REASON = 10;

let listener = null;
/** The one popup host registers itself here. */
export const setBlacklistPopup = (fn) => {
  listener = fn;
  return () => { if (listener === fn) listener = null; };
};

/** Shows the popup. Resolves with the override reason, or null when the action is cancelled. */
export const askBlacklist = (request) => new Promise((resolve) => {
  if (!listener) { resolve(null); return; }
  listener({ ...request, resolve });
});

// An override typed in the popup before the form was sent: used once, by the next request refused for the same entries.
const pending = new Map();
export const matchKey = (matches) => (matches ?? []).map((m) => m.entryId).sort().join(',');
export const rememberOverride = (matches, reason) => pending.set(matchKey(matches), reason);
export const forgetOverride = (matches) => pending.delete(matchKey(matches));
export const takeOverride = (matches) => {
  const key = matchKey(matches);
  const reason = pending.get(key) ?? null;
  pending.delete(key);
  return reason;
};

/** axios response-error step: the popup, then one retry of the same request when an administrator overrides. */
export async function handleBlacklistError(error, send) {
  const body = error.response?.data?.error;
  if (error.response?.status !== 409 || body?.name !== 'BLACKLISTED' || !error.config || error.config.headers?.[OVERRIDE_HEADER]) throw error;
  const reason = takeOverride(body.matches) ?? (await askBlacklist({ matches: body.matches, canOverride: body.canOverride }));
  if (!reason) throw error;
  error.config.headers[OVERRIDE_HEADER] = encodeURIComponent(reason);
  return send(error.config);
}
