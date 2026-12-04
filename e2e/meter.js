// Measures the cost of a user journey in the real UI: full page navigations (route changes), real user clicks,
// keyboard shortcuts, and manually annotated re-searches / dead ends (which cannot be detected mechanically).
export class Meter {
  constructor(page, name) {
    this.page = page;
    this.name = name;
    this.paths = [];
    this.reSearches = [];
    this.deadEnds = [];
    this.notes = [];
    page.on('framenavigated', (frame) => {
      if (frame !== page.mainFrame() || !this.active) return;
      const path = new URL(frame.url()).pathname;
      if (path !== this.paths.at(-1)) this.paths.push(path);
    });
  }

  // Must be called BEFORE the first goto so the counters survive in the page.
  static async install(page) {
    await page.addInitScript(() => {
      window.__clicks = 0;
      window.__keys = 0;
      document.addEventListener('click', (e) => { if (e.isTrusted) window.__clicks += 1; }, true);
      // keyboard shortcuts that trigger navigation / selection (typing text is not counted)
      document.addEventListener('keydown', (e) => {
        if (!e.isTrusted) return;
        if (e.key === 'Enter' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) window.__keys += 1;
      }, true);
    });
  }

  // The user is "standing on" the current page; everything after this counts.
  async begin() {
    await this.page.evaluate(() => { window.__clicks = 0; window.__keys = 0; });
    this.paths = [new URL(this.page.url()).pathname];
    this.active = true;
  }

  reSearch(note) { this.reSearches.push(note); }
  deadEnd(note) { this.deadEnds.push(note); }
  note(text) { this.notes.push(text); }

  async result() {
    this.active = false;
    const clicks = await this.page.evaluate(() => window.__clicks);
    const shortcutKeys = await this.page.evaluate(() => window.__keys);
    return {
      journey: this.name,
      pageNavigations: this.paths.length - 1,
      route: this.paths,
      clicks,
      shortcutKeys,
      reSearches: this.reSearches.length,
      reSearchNotes: this.reSearches,
      deadEnds: this.deadEnds.length,
      deadEndNotes: this.deadEnds,
      notes: this.notes,
    };
  }
}
