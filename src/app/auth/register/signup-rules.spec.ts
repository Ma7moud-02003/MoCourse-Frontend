import { isPhone, namesComplete } from './signup-rules';

describe('the sign-up form rules', () => {
  it('accepts the numbers people actually type', () => {
    for (const ok of ['01012345678', '0101 234 5678', '+20 101 234 5678', '201012345678', '01122334455']) {
      expect(isPhone(ok)).toBe(true);
    }
  });

  it('refuses an empty field, a short number and letters', () => {
    for (const bad of ['', '  ', '123', 'my number', '01012345678901234567890']) {
      expect(isPhone(bad)).toBe(false);
    }
  });

  it('page one needs all four names', () => {
    expect(namesComplete(['محمد', 'أحمد', 'علي', 'حسن'])).toBe(true);
    expect(namesComplete(['محمد', 'أحمد', 'علي', ''])).toBe(false);
    expect(namesComplete(['محمد', 'أحمد', '  ', 'حسن'])).toBe(false);
    expect(namesComplete(['محمد', 'أحمد'])).toBe(false);
  });
});
