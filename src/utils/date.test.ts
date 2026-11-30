import { describe, expect, it } from 'vitest';
import { addDaysISO, formatDDayLabel, getDaysUntilExpiry, getExpiryStatus } from './date';

describe('date utilities', () => {
  it('computes days until expiry accurately on calendar dates', () => {
    const base = new Date(2026, 10, 30); // 2026-11-30
    expect(getDaysUntilExpiry('2026-11-30', base)).toBe(0);
    expect(getDaysUntilExpiry('2026-12-03', base)).toBe(3);
    expect(getDaysUntilExpiry('2026-11-28', base)).toBe(-2);
    expect(getDaysUntilExpiry(null, base)).toBeNull();
  });

  it('formats D-Day labels and statuses', () => {
    expect(formatDDayLabel(0)).toBe('D-Day');
    expect(formatDDayLabel(2)).toBe('D-2');
    expect(formatDDayLabel(-1)).toBe('D+1 만료');
    expect(formatDDayLabel(null)).toBe('기한 없음');

    expect(getExpiryStatus(-1)).toBe('expired');
    expect(getExpiryStatus(0)).toBe('urgent');
    expect(getExpiryStatus(3)).toBe('urgent');
    expect(getExpiryStatus(5)).toBe('soon');
    expect(getExpiryStatus(10)).toBe('fresh');
    expect(getExpiryStatus(null)).toBe('none');
  });

  it('adds days cleanly in ISO format', () => {
    const base = new Date(2026, 10, 30);
    expect(addDaysISO(2, base)).toBe('2026-12-02');
  });
});
