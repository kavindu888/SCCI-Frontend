import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import RatingHistory from '@/components/ratings/RatingHistory';
import RatingTab from '@/components/ratings/RatingTab';
import { historyRow } from '@/lib/ratingHistory';
import { getRating, getRatingHistory } from '@/api/stage3.api';

vi.mock('@/hooks/useCurrentUser', () => ({ useCurrentUser: () => ({ can: () => true }) }));
vi.mock('@/api/stage3.api', () => ({ getRatingHistory: vi.fn(), getRating: vi.fn(), addRatingEntry: vi.fn() }));
vi.mock('@/reports/ReportButton', () => ({ default: ({ disabled, label }) => <button type="button" disabled={disabled}>{label}</button> }));

const event = (over) => ({
  id: over.type, type: 'RatingChanged', date: '2026-12-21', time: '14:05', from: 'Red', to: 'Green', note: '', reason: '',
  doneBy: 'Nimal', doneByRole: 'Admin', correction: false, futureFrom: null, futureTo: null, ...over,
});
const wrap = (ui, url = '/') => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[url]}>{ui}</MemoryRouter></QueryClientProvider>);
const history = (items, total = items.length) => {
  getRatingHistory.mockResolvedValue({ items, total, page: 1, pageSize: 20 });
  wrap(<RatingHistory participantId="p1" name="K. Perera" />);
};

beforeEach(() => vi.clearAllMocks());

describe('the timeline', () => {
  it.each([
    [{ type: 'FirstRating', from: 'Unrated' }, 'First rating'],
    [{ type: 'RatingChanged' }, 'Rating changed'],
    [{ type: 'NoteAdded', note: 'Called the member' }, 'Note added'],
    [{ type: 'FutureLeader', futureFrom: false, futureTo: true }, 'Future leader: No'],
    [{ type: 'Blacklisted', to: 'Blacklisted', reason: 'Fraud' }, 'Reason: Fraud'],
    [{ type: 'BlacklistRemoved', from: 'Blacklisted', correction: true }, 'Blacklist removed'],
    [{ type: 'Correction', correction: true }, 'Correction'],
  ])('shows %o', async (over, text) => {
    history([event(over)]);
    const row = await screen.findByTestId('rating-log-row');
    expect(row.textContent).toContain(text);
    expect(row.textContent).toContain('21/12/2026 14:05');
    expect(row.textContent).toContain('Nimal (System Administrator)');
    expect(Boolean(screen.queryByTestId('mistake-fix'))).toBe(Boolean(over.correction));
    expect(row.querySelector('.history-card-red') !== null).toBe(over.type === 'Blacklisted');
    expect(screen.queryByRole('button', { name: /edit|delete|remove/i })).toBeNull();
  });

  it('asks the server for the chosen filter and says when it is empty', async () => {
    history([]);
    await userEvent.click(screen.getByRole('button', { name: 'Corrections' }));
    expect((await screen.findByTestId('history-empty')).textContent).toBe('No history for this filter');
    expect(getRatingHistory).toHaveBeenLastCalledWith('p1', { type: 'corrections', from: '', to: '', page: 1, pageSize: 20 });
    expect(screen.getByRole('button', { name: 'Export Excel / PDF' }).disabled).toBe(true);
  });

  it('sends the date range', async () => {
    history([event({})]);
    await userEvent.type(screen.getByLabelText('From'), '01122026');
    await userEvent.tab();
    await vi.waitFor(() => expect(getRatingHistory).toHaveBeenLastCalledWith('p1', expect.objectContaining({ from: '2026-12-01' })));
  });

  it('loads more', async () => {
    history([event({})], 45);
    await userEvent.click(await screen.findByRole('button', { name: /Load more \(44 more\)/ }));
    expect(getRatingHistory).toHaveBeenLastCalledWith('p1', expect.objectContaining({ pageSize: 40 }));
    expect(screen.getByRole('button', { name: 'Export Excel / PDF' }).disabled).toBe(false);
  });

  it('exports plain words, capitals for Blacklisted in the black and white PDF', () => {
    const e = event({ type: 'Blacklisted', from: 'LightGreen', to: 'Blacklisted', reason: 'Fraud' });
    expect(historyRow(e, (d) => d, 'xlsx')).toEqual(['2026-12-21', '14:05', 'Blacklisted', '4 - Good', 'Blacklisted', '', 'Fraud', 'Nimal (System Administrator)']);
    expect(historyRow(e, (d) => d, 'pdf')[4]).toBe('BLACKLISTED');
  });
});

describe('the deep link', () => {
  it.each([['/x?tab=rating', true], ['/x', false]])('%s focuses the Rating section: %s', async (url, focused) => {
    getRating.mockResolvedValue({ colour: 'Green', futureLeader: false, blacklist: null });
    getRatingHistory.mockResolvedValue({ items: [], total: 0 });
    wrap(<RatingTab participant={{ id: 'p1', displayName: 'K. Perera' }} />, url);
    await screen.findByTestId('rating-status');
    expect(document.activeElement === screen.getByRole('region', { name: 'Member rating' })).toBe(focused);
  });
});
