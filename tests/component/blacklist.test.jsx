import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BlacklistBanner, BlacklistForm, BlacklistPopupHost } from '@/components/ratings/Blacklist';
import { RatingDialogBody } from '@/components/ratings/RatingTab';
import { RatingBadge, RatingFilter } from '@/components/ratings/RatingStars';
import { askBlacklist, handleBlacklistError, rememberOverride } from '@/lib/blacklist';
import { ratingText } from '@/lib/rating';
import { PERMISSIONS } from '@/lib/permissions';
import { blacklistPerson, removeBlacklist } from '@/api/stage3.api';

const user = { current: [] };
vi.mock('@/hooks/useCurrentUser', () => ({ useCurrentUser: () => ({ can: (p) => user.current.includes(p) }) }));
vi.mock('@/api/stage3.api', () => ({
  blacklistPerson: vi.fn(() => Promise.resolve({})), removeBlacklist: vi.fn(() => Promise.resolve({})),
  checkBlacklisted: vi.fn(() => Promise.resolve({ matches: [] })), addRatingEntry: vi.fn(), getRating: vi.fn(), getRatingHistory: vi.fn(),
}));

const ADMIN = [PERMISSIONS.Admin.Settings, PERMISSIONS.Rating.Manage];
const STAFF = [PERMISSIONS.Rating.Manage];
const MATCHES = [{ entryId: 'e1', name: 'K. Perera', identity: '901234567V', since: '2026-12-01', reason: 'Fraud confirmed by the Board' }];
const wrap = (ui) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);
const dialog = (colour, extra = {}) => wrap(<RatingDialogBody participantId="p1" close={vi.fn()}
  rating={{ colour, starColour: 'Yellow', blacklist: colour === 'Blacklisted' ? { since: '2026-12-01', reason: 'Fraud', by: 'Admin' } : null, ...extra }} />);

beforeEach(() => { user.current = ADMIN; vi.clearAllMocks(); });

describe('Blacklisted pill', () => {
  it.each(['light', 'dark'])('is a star and the word, never colour alone (%s)', (theme) => {
    document.documentElement.className = theme;
    render(<RatingBadge value="Blacklisted" />);
    const pill = screen.getByRole('img', { name: 'Blacklisted person' });
    expect(pill.textContent).toBe('Blacklisted');
    expect(pill.querySelector('svg')).not.toBeNull();
    expect(pill.className).toContain('blacklist-pill');
    expect(ratingText('Blacklisted')).toBe('Blacklisted');
  });

  it('is a filter chip of its own, after a divider following Unrated', async () => {
    const onChange = vi.fn();
    render(<RatingFilter value={[]} onChange={onChange} />);
    const names = screen.getAllByRole('button').map((b) => b.textContent);
    expect(names.slice(-2)).toEqual(['Unrated', 'Blacklisted']);
    expect(screen.getByTestId('rating-filter-divider')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Blacklisted person' }));
    expect(onChange).toHaveBeenCalledWith(['Blacklisted']);
  });

  it('shows the banner with the reason and date', () => {
    render(<BlacklistBanner blacklist={{ reason: 'Fraud', since: '2026-12-01' }} />);
    expect(screen.getByRole('alert').textContent).toContain('Blacklisted — Fraud (since 01/12/2026)');
  });
});

describe('the strict dialog', () => {
  it('needs the word BLACKLIST and a reason of 10 characters', async () => {
    wrap(<BlacklistForm participantId="p1" mode="set" close={vi.fn()} />);
    expect(screen.getByRole('alert').textContent).toContain('Blacklisting is a serious action');
    const confirm = screen.getByRole('button', { name: 'Blacklist this person' });
    await userEvent.type(screen.getByLabelText('Type BLACKLIST to confirm'), 'BLACKLIST');
    await userEvent.type(screen.getByLabelText('Reason'), '   short   ');
    expect(confirm.disabled).toBe(true);
    await userEvent.clear(screen.getByLabelText('Reason'));
    await userEvent.type(screen.getByLabelText('Reason'), 'Cheque fraud confirmed');
    expect(confirm.disabled).toBe(false);
    await userEvent.clear(screen.getByLabelText('Type BLACKLIST to confirm'));
    await userEvent.type(screen.getByLabelText('Type BLACKLIST to confirm'), 'blacklist');
    expect(confirm.disabled).toBe(true);
    await userEvent.clear(screen.getByLabelText('Type BLACKLIST to confirm'));
    await userEvent.type(screen.getByLabelText('Type BLACKLIST to confirm'), 'BLACKLIST');
    await userEvent.click(confirm);
    expect(blacklistPerson).toHaveBeenCalledWith('p1', { reason: 'Cheque fraud confirmed', confirm: 'BLACKLIST' });
  });

  it('opens straight into the removal flow for an administrator and needs REMOVE', async () => {
    dialog('Blacklisted');
    expect(screen.getByRole('alert').textContent).toContain('You are removing a blacklist');
    const confirm = screen.getByRole('button', { name: 'Remove blacklist' });
    await userEvent.type(screen.getByLabelText('Reason for this correction'), 'Added to the wrong person');
    expect(confirm.disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Type REMOVE to confirm'), 'REMOVE');
    await userEvent.click(confirm);
    expect(removeBlacklist).toHaveBeenCalledWith('p1', { reason: 'Added to the wrong person', confirm: 'REMOVE', colour: null });
  });

  it('is read only for staff', () => {
    user.current = STAFF;
    dialog('Blacklisted');
    expect(screen.getByTestId('blacklist-readonly')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Remove blacklist' })).toBeNull();
  });

  it('offers "Blacklist this person" to administrators only', async () => {
    const view = dialog('Yellow');
    await userEvent.click(screen.getByRole('button', { name: /Blacklist this person/ }));
    expect(screen.getByTestId('blacklist-form')).toBeTruthy();
    view.unmount();
    user.current = STAFF;
    dialog('Yellow');
    expect(screen.queryByRole('button', { name: /Blacklist this person/ })).toBeNull();
  });
});

describe('the popup', () => {
  const show = async (canOverride) => {
    render(<BlacklistPopupHost />);
    let answer;
    await waitFor(() => { answer = askBlacklist({ matches: MATCHES, canOverride }); });
    const popup = await screen.findByRole('alertdialog');
    return { popup, answer };
  };

  it('names the person, the date and the reason; only Cancel for staff', async () => {
    const { popup, answer } = await show(false);
    for (const text of ['BLACKLISTED PERSON', 'Registration and services are blocked', 'K. Perera', '901234567V', '01/12/2026',
      'Fraud confirmed by the Board', 'This person cannot be registered or given any chamber service.']) expect(popup.textContent).toContain(text);
    expect(screen.queryByRole('button', { name: 'Admin override…' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel this application' }));
    expect(await answer).toBeNull();
  });

  it('lets an administrator override with a written reason', async () => {
    const { answer } = await show(true);
    await userEvent.click(screen.getByRole('button', { name: 'Admin override…' }));
    const go = screen.getByRole('button', { name: 'Override once and continue' });
    expect(go.disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Override reason'), 'Board asked for this');
    await userEvent.click(go);
    expect(await answer).toBe('Board asked for this');
  });
});

describe('a refused request', () => {
  const refused = () => ({ response: { status: 409, data: { error: { name: 'BLACKLISTED', matches: MATCHES, canOverride: true } } }, config: { headers: {} } });

  it('is repeated once with the override header', async () => {
    rememberOverride(MATCHES, 'Allowed by the Board');
    const send = vi.fn(() => Promise.resolve('sent'));
    expect(await handleBlacklistError(refused(), send)).toBe('sent');
    expect(send.mock.calls[0][0].headers['X-Blacklist-Override']).toBe('Allowed%20by%20the%20Board');
    // Used up: with no popup to ask, the next refusal stays refused.
    await expect(handleBlacklistError(refused(), send)).rejects.toBeTruthy();
    expect(send).toHaveBeenCalledTimes(1);
  });
});
