import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RatingBadge, RatingFilter, RatingStars, StarPicker } from '@/components/ratings/RatingStars';
import { RATING_KEY, ratingText } from '@/lib/rating';

const LEVELS = [
  ['Green', 5, 'Excellent'],
  ['LightGreen', 4, 'Good'],
  ['Yellow', 3, 'Average'],
  ['Orange', 2, 'Poor'],
  ['Red', 1, 'Very poor'],
];
const filled = (el) => el.querySelectorAll('svg[data-filled="true"]').length;
const stars = (el) => el.querySelectorAll('svg[data-filled]').length;

describe('RatingBadge / RatingStars', () => {
  it.each(LEVELS)('%s is %i stars, "%s"', (value, n, name) => {
    render(<RatingBadge value={value} />);
    const badge = screen.getByRole('img', { name: `${n} out of 5 stars, ${name}` });
    expect(stars(badge)).toBe(5);
    expect(filled(badge)).toBe(n);
    expect(badge.textContent).toBe(name);
    expect(badge.className).toContain(`rating-l${n}`);
  });

  it('draws stars alone with the same accessible name', () => {
    render(<RatingStars value="LightGreen" />);
    const row = screen.getByRole('img', { name: '4 out of 5 stars, Good' });
    expect(filled(row)).toBe(4);
    expect(row.textContent).toBe('');
  });

  it('shows Unrated as a grey pill with no stars', () => {
    render(<RatingBadge value="Unrated" />);
    const pill = screen.getByTestId('rating-badge');
    expect(pill.textContent).toBe('Unrated');
    expect(pill.className).toContain('rating-pill-none');
    expect(stars(pill)).toBe(0);
    render(<RatingStars value={undefined} />);
    expect(screen.queryByTestId('rating-stars')).toBeNull();
  });

  it('writes exports as "4 - Good"', () => {
    expect(LEVELS.map(([v]) => ratingText(v))).toEqual(['5 - Excellent', '4 - Good', '3 - Average', '2 - Poor', '1 - Very poor']);
    expect(ratingText('Unrated')).toBe('Unrated');
  });
});

describe('RatingFilter', () => {
  function Filter() {
    const [value, setValue] = useState([]);
    return <><RatingFilter value={value} onChange={setValue} /><output>{value.join(',')}</output></>;
  }

  it('toggles stored values from chips that show a star and the number', async () => {
    const user = userEvent.setup();
    render(<Filter />);
    for (const [value, n, name] of LEVELS) {
      const chip = screen.getByRole('button', { name: `${n} ${n === 1 ? 'star' : 'stars'}, ${name}` });
      expect(chip.textContent).toBe(String(n));
      expect(filled(chip)).toBe(1);
      await user.click(chip);
      expect(chip.getAttribute('aria-pressed')).toBe('true');
      expect(chip.className).toContain('rating-chip-on');
      expect(screen.getByRole('status').textContent).toBe(value);
      await user.click(chip);
    }
    await user.click(screen.getByRole('button', { name: 'Unrated' }));
    await user.click(screen.getByRole('button', { name: '4 stars, Good' }));
    expect(screen.getByRole('status').textContent).toBe('Unrated,LightGreen');
    expect(screen.getByText(RATING_KEY)).toBeTruthy();
    expect(RATING_KEY).toBe('5 Excellent · 4 Good · 3 Average · 2 Poor · 1 Very poor');
  });
});

describe('StarPicker', () => {
  function Picker() {
    const [value, setValue] = useState('');
    return <><StarPicker value={value} onChange={setValue} current="Yellow" /><output>{value || 'none'}</output></>;
  }
  const radio = (name) => screen.getByRole('radio', { name });
  const chosen = () => screen.getByRole('status').textContent;
  const lit = () => filled(screen.getByRole('radiogroup'));

  it('starts with no change and shows the current rating', () => {
    render(<Picker />);
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(lit()).toBe(0);
    expect(screen.getByRole('img', { name: '3 out of 5 stars, Average' })).toBeTruthy();
  });

  it('previews on hover, selects on click and clears back to no change', async () => {
    const user = userEvent.setup();
    render(<Picker />);
    fireEvent.mouseEnter(radio('4 stars, Good'));
    expect(lit()).toBe(4);
    expect(chosen()).toBe('none');
    fireEvent.mouseLeave(screen.getByRole('radiogroup'));
    expect(lit()).toBe(0);
    await user.click(radio('4 stars, Good'));
    expect(chosen()).toBe('LightGreen');
    expect(radio('4 stars, Good').getAttribute('aria-checked')).toBe('true');
    expect(screen.getByTestId('star-picker-selected').textContent).toBe('4 stars · Good');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(chosen()).toBe('none');
    expect(screen.queryByTestId('star-picker-selected')).toBeNull();
  });

  it('works with the keyboard: arrows move, Enter selects', async () => {
    const user = userEvent.setup();
    render(<Picker />);
    await user.tab();
    expect(document.activeElement).toBe(radio('1 star, Very poor'));
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(radio('5 stars, Excellent'));
    expect(chosen()).toBe('none');
    await user.keyboard('{ArrowLeft}');
    expect(lit()).toBe(4);
    await user.keyboard('{Enter}');
    expect(chosen()).toBe('LightGreen');
    await user.keyboard('{Home}{Enter}');
    expect(chosen()).toBe('Red');
    await user.keyboard('{End} ');
    expect(chosen()).toBe('Green');
  });
});
