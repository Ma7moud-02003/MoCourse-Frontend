import { describe, expect, it } from 'vitest';
import { DEMO_EMAIL, DEMO_PASSWORD, isDemoEntry } from './demo';

describe('isDemoEntry', () => {
  it('opens for the /demo page', () => {
    expect(isDemoEntry(null, { demo: true })).toBe(true);
  });

  it('opens for ?demo=1 and ?demo=true on the login page', () => {
    expect(isDemoEntry('1', {})).toBe(true);
    expect(isDemoEntry('true', {})).toBe(true);
  });

  it('stays off for a normal login', () => {
    expect(isDemoEntry(null, {})).toBe(false);
    expect(isDemoEntry('0', {})).toBe(false);
    expect(isDemoEntry('false', {})).toBe(false);
    expect(isDemoEntry('', { demo: false })).toBe(false);
  });

  it('has the demo account ready to type', () => {
    expect(DEMO_EMAIL).toBe('teacher.demo0@test.com');
    expect(DEMO_PASSWORD.length).toBeGreaterThanOrEqual(6);
  });
});
