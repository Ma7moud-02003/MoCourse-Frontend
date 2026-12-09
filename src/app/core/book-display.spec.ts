import { safePdfUrl, sizeText } from './book-display';

describe('sizeText', () => {
  it('shows megabytes and kilobytes', () => {
    expect(sizeText(2.4 * 1024 * 1024)).toBe('2.4 م.ب');
    expect(sizeText(3 * 1024 * 1024)).toBe('3 م.ب');
    expect(sizeText(350 * 1024)).toBe('350 ك.ب');
    expect(sizeText(10)).toBe('1 ك.ب');
  });
  it('shows nothing for an unknown size', () => {
    expect(sizeText(0)).toBe('');
    expect(sizeText(null)).toBe('');
    expect(sizeText(undefined)).toBe('');
  });
});

describe('safePdfUrl', () => {
  it('keeps an https address and refuses everything else', () => {
    expect(safePdfUrl('https://res.cloudinary.com/x/raw/upload/a.pdf')).toBe('https://res.cloudinary.com/x/raw/upload/a.pdf');
    expect(safePdfUrl('http://res.cloudinary.com/a.pdf')).toBeNull();
    expect(safePdfUrl('javascript:alert(1)')).toBeNull();
    expect(safePdfUrl('')).toBeNull();
    expect(safePdfUrl(null)).toBeNull();
  });
});
