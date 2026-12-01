import { facebookShareUrl, pageUrl, slugProblem, splitName, whatsappShareUrl } from './teacher-page';

describe('teacher page helpers', () => {
  it('builds the page address', () => {
    expect(pageUrl('https://mocourse-frontend.pages.dev', 'ahmed')).toBe('https://mocourse-frontend.pages.dev/t/ahmed');
  });
  it('encodes the share links', () => {
    expect(whatsappShareUrl('https://x.dev/t/a', 'أحمد')).toContain('https://wa.me/?text=');
    expect(whatsappShareUrl('https://x.dev/t/a', 'أحمد')).toContain(encodeURIComponent('https://x.dev/t/a'));
    expect(facebookShareUrl('https://x.dev/t/a?b=1')).toBe(
      'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fx.dev%2Ft%2Fa%3Fb%3D1',
    );
  });
  it('splits the last word of the name', () => {
    expect(splitName('أ. أحمد سمير')).toEqual({ first: 'أ. أحمد', last: 'سمير' });
    expect(splitName('سمير')).toEqual({ first: '', last: 'سمير' });
    expect(splitName('')).toEqual({ first: '', last: '' });
  });
  it('checks the link name like the backend', () => {
    expect(slugProblem('ahmed-samir')).toBe('');
    for (const bad of ['ab', 'a b', 'أحمد', '-ab', 'ab-', 'a--b', 'x'.repeat(41)]) {
      expect(slugProblem(bad)).not.toBe('');
    }
  });
});
