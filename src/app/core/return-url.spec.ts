import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps a page inside the app', () => {
    expect(safeReturnUrl('/courses/12', '/courses')).toBe('/courses/12');
  });
  it('falls back for empty values and other sites', () => {
    for (const bad of [null, undefined, '', 'https://evil.example', '//evil.example', '/\\evil.example', 'courses/1']) {
      expect(safeReturnUrl(bad, '/courses')).toBe('/courses');
    }
  });
});
