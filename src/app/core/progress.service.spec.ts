import { safeNumber, safePercent } from './progress.service';

describe('safe numbers', () => {
  it('turns invalid values into 0', () => {
    expect(safeNumber(undefined)).toBe(0);
    expect(safeNumber(NaN)).toBe(0);
    expect(safePercent('abc')).toBe(0);
  });

  it('keeps a percentage between 0 and 100', () => {
    expect(safePercent(33.4)).toBe(33);
    expect(safePercent(250)).toBe(100);
    expect(safePercent(-5)).toBe(0);
  });
});
