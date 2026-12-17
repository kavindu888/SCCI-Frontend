// Release 1.1 Stage 3 shared values. Must match Services/Stage3.cs in the API.
export const RATING_COLOURS = ['Green', 'Yellow', 'Orange', 'Red'];
export const RATING_PAGE_SIZES = [10, 20, 50];
export const APPROVED_BY = ['AGM', 'Board of Directors', 'Executive Committee', 'Election', 'Other'];
export const MISSING_STAGES = ['Draft', 'Waiting for Eligibility', 'Committee', 'Board', 'Member'];
export const MISSING_TYPES = ['Individual', 'Corporate', 'Association'];

export const COLOUR_CLASS = {
  Green: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
  Yellow: 'border-yellow-500/70 bg-yellow-400/20 text-yellow-800 dark:text-yellow-200',
  Orange: 'border-orange-500/70 bg-orange-500/15 text-orange-800 dark:text-orange-300',
  Red: 'border-rose-600/70 bg-rose-600/15 text-rose-800 dark:text-rose-300',
  Unrated: 'border-slate-400/60 bg-slate-500/10 text-slate-600 dark:text-slate-300',
};

export const ROLE_PAGE_SIZES = RATING_PAGE_SIZES;
