import { describe, expect, it } from 'vitest';
import { formatClockDate, formatClockParts } from '@/utils/clockFormat';

describe('clockFormat utilities', () => {
  it('formats 24-hour clock parts with zero-padded hours, minutes, and seconds', () => {
    expect(
      formatClockParts({ hours: 0, minutes: 5, seconds: 9 }, '24h'),
    ).toEqual({
      hours: '00',
      minutes: '05',
      seconds: '09',
      period: null,
    });

    expect(
      formatClockParts({ hours: 14, minutes: 30, seconds: 45 }, '24h'),
    ).toEqual({
      hours: '14',
      minutes: '30',
      seconds: '45',
      period: null,
    });
  });

  it('formats 12-hour clock parts including midnight (12 AM) and noon (12 PM) boundaries', () => {
    expect(
      formatClockParts({ hours: 0, minutes: 0, seconds: 0 }, '12h'),
    ).toEqual({
      hours: '12',
      minutes: '00',
      seconds: '00',
      period: 'AM',
    });

    expect(
      formatClockParts({ hours: 12, minutes: 15, seconds: 3 }, '12h'),
    ).toEqual({
      hours: '12',
      minutes: '15',
      seconds: '03',
      period: 'PM',
    });

    expect(
      formatClockParts({ hours: 15, minutes: 7, seconds: 59 }, '12h'),
    ).toEqual({
      hours: '03',
      minutes: '07',
      seconds: '59',
      period: 'PM',
    });
  });

  it('formats localized dates and safely returns empty string for invalid Date', () => {
    const sampleDate = new Date(2026, 11, 21, 14, 5, 9);
    const formatted = formatClockDate(sampleDate, 'en-US');

    expect(formatted).toContain('2026');
    expect(formatted).toContain('21');
    expect(formatClockDate(new Date(Number.NaN), 'en-US')).toBe('');
  });
});
