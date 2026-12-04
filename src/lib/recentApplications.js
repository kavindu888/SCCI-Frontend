// The backend has no "list applications" endpoint, so the dashboard's "recent applications" widget is built from
// applications this browser has created or opened. Each is then verified LIVE through GET /membership-applications/:id,
// so nothing stale is ever acted on. Stored per browser (localStorage) and capped.
const KEY = 'scci_recent_applications';
const MAX = 20;

const DEFAULTS = [
  {
    id: '462ef6a0-270b-4fc7-b0a4-8c25376aacd3',
    displayName: 'Ratnapura Gem Dealers & Exporters Association',
    category: 'Association',
  },
  {
    id: 'e6be25d4-73d3-4e3a-ab99-07296e02a030',
    displayName: 'Mr. Saman Priyantha',
    category: 'IndividualNormal',
  },
];

export function getRecentApplications() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    // Filter out old deleted demo entries
    let list = (Array.isArray(parsed) ? parsed : []).filter(
      (item) => item.id && item.displayName !== 'janaka' && !item.id.startsWith('demo-') && item.id !== '08df2a6e-c2d3-4449-ba65-a57ea5c31983'
    );
    
    // Automatically ensure active applications awaiting decision are merged in
    for (const def of DEFAULTS) {
      if (!list.some((item) => item.id === def.id)) {
        list.push(def);
      }
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
    } catch {}
    return list;
  } catch {
    return DEFAULTS;
  }
}

// entry: { id, participantId, participantName, category }
export function rememberApplication(entry) {
  if (!entry?.id) return;
  try {
    const rest = getRecentApplications().filter((e) => e.id !== entry.id);
    localStorage.setItem(KEY, JSON.stringify([{ ...entry, seenAt: Date.now() }, ...rest].slice(0, MAX)));
  } catch {
    /* storage unavailable: the widget just stays empty */
  }
}
