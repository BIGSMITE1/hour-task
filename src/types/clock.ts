export type ClockFormat = '12h' | '24h';

export interface TimezoneInfo {
  timezoneId: string;
  timezoneLabel: string;
}

export interface ClockSnapshot {
  now: Date;
  timestamp: number;
  hours: number;
  minutes: number;
  seconds: number;
  milliseconds: number;
  hourlyProgress: number;
  hourKey: string;
  timezoneId: string;
  timezoneLabel: string;
  rolloverCount: number;
}

export interface UseClockOptions {
  onHourRollover?: (snapshot: ClockSnapshot) => void;
}
