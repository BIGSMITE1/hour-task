import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createClockSnapshot,
  detectDefaultClockFormat,
  didHourRollOver,
  formatUtcOffset,
  getHourlyProgress,
  getLocalHourKey,
  getTimezoneInfo,
} from '@/utils/time';

describe('time utilities', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getHourlyProgress', () => {
    it('returns 0 at the top of the hour (:00:00.000)', () => {
      const date = new Date(2026, 11, 21, 14, 0, 0, 0);
      expect(getHourlyProgress(date)).toBe(0);
    });

    it('returns 0.5 at half past the hour (:30:00.000)', () => {
      const date = new Date(2026, 11, 21, 14, 30, 0, 0);
      expect(getHourlyProgress(date)).toBeCloseTo(0.5, 10);
    });

    it('maps :15:00.000 to 0.25 and :45:00.000 to 0.75', () => {
      expect(getHourlyProgress(new Date(2026, 11, 21, 9, 15, 0, 0))).toBeCloseTo(
        0.25,
        10,
      );
      expect(getHourlyProgress(new Date(2026, 11, 21, 9, 45, 0, 0))).toBeCloseTo(
        0.75,
        10,
      );
    });

    it('approaches 1 strictly below 1 at :59:59.999', () => {
      const date = new Date(2026, 11, 21, 23, 59, 59, 999);
      const progress = getHourlyProgress(date);
      expect(progress).toBeGreaterThan(0.9999);
      expect(progress).toBeLessThan(1);
    });

    it('returns 0 for an invalid Date', () => {
      expect(getHourlyProgress(new Date('invalid'))).toBe(0);
    });
  });

  describe('getLocalHourKey & didHourRollOver', () => {
    it('formats local hour keys with zero-padded fields', () => {
      const date = new Date(2026, 0, 5, 7, 42, 10);
      expect(getLocalHourKey(date)).toBe('2026-01-05T07');
    });

    it('detects normal forward top-of-hour rollover (:59:59 -> :00:00)', () => {
      const prev = new Date(2026, 11, 21, 13, 59, 59, 900);
      const next = new Date(2026, 11, 21, 14, 0, 0, 10);
      expect(didHourRollOver(prev, next)).toBe(true);
    });

    it('detects midnight rollover across date boundary (23:59:59 -> 00:00:00)', () => {
      const prev = new Date(2026, 11, 21, 23, 59, 59, 999);
      const next = new Date(2026, 11, 22, 0, 0, 0, 0);
      expect(getLocalHourKey(prev)).toBe('2026-12-21T23');
      expect(getLocalHourKey(next)).toBe('2026-12-22T00');
      expect(didHourRollOver(prev, next)).toBe(true);
    });

    it('detects multi-hour forward jump after tab wake-up', () => {
      const prev = new Date(2026, 11, 21, 10, 45, 0);
      const next = new Date(2026, 11, 21, 12, 15, 0);
      expect(didHourRollOver(prev, next)).toBe(true);
    });

    it('returns false within the same hour', () => {
      const prev = new Date(2026, 11, 21, 13, 10, 0);
      const next = new Date(2026, 11, 21, 13, 59, 59);
      expect(didHourRollOver(prev, next)).toBe(false);
    });

    it('returns false on backward clock adjustments', () => {
      const prev = new Date(2026, 11, 21, 14, 0, 5);
      const next = new Date(2026, 11, 21, 13, 59, 55);
      expect(didHourRollOver(prev, next)).toBe(false);
    });
  });

  describe('timezone & locale detection', () => {
    it('formats UTC offsets cleanly', () => {
      const mockDate = new Date(2026, 11, 21, 12, 0, 0);
      vi.spyOn(mockDate, 'getTimezoneOffset').mockReturnValue(0);
      expect(formatUtcOffset(mockDate)).toBe('UTC');

      vi.spyOn(mockDate, 'getTimezoneOffset').mockReturnValue(-480);
      expect(formatUtcOffset(mockDate)).toBe('UTC+8');

      vi.spyOn(mockDate, 'getTimezoneOffset').mockReturnValue(330);
      expect(formatUtcOffset(mockDate)).toBe('UTC-5:30');
    });

    it('resolves non-empty timezoneId and timezoneLabel', () => {
      const info = getTimezoneInfo(new Date(2026, 11, 21, 12, 0, 0));
      expect(info.timezoneId.length).toBeGreaterThan(0);
      expect(info.timezoneLabel.length).toBeGreaterThan(0);
    });

    it('falls back safely when Intl.DateTimeFormat throws', () => {
      vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
        throw new Error('Intl unavailable');
      });

      const info = getTimezoneInfo(new Date(2026, 11, 21, 12, 0, 0));
      expect(info.timezoneId).toBe('Local');
      expect(info.timezoneLabel).toMatch(/^UTC/);
      expect(detectDefaultClockFormat()).toBe('24h');
    });

    it('detects 12h vs 24h default clock format from locale', () => {
      expect(detectDefaultClockFormat('en-US')).toBe('12h');
      expect(detectDefaultClockFormat('de-DE')).toBe('24h');
    });
  });

  describe('createClockSnapshot', () => {
    it('populates all fields consistently from a Date', () => {
      const date = new Date(2026, 11, 21, 15, 30, 45, 250);
      const snapshot = createClockSnapshot(date, 3);

      expect(snapshot.now).toBe(date);
      expect(snapshot.timestamp).toBe(date.getTime());
      expect(snapshot.hours).toBe(15);
      expect(snapshot.minutes).toBe(30);
      expect(snapshot.seconds).toBe(45);
      expect(snapshot.milliseconds).toBe(250);
      expect(snapshot.hourlyProgress).toBeCloseTo(
        (30 * 60_000 + 45_000 + 250) / 3_600_000,
        10,
      );
      expect(snapshot.hourKey).toBe('2026-12-21T15');
      expect(snapshot.rolloverCount).toBe(3);
    });
  });
});
