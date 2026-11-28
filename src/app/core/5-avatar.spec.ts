import { realAvatar } from './avatar';

describe('realAvatar', () => {
  it('hides the generated placeholder pictures', () => {
    expect(realAvatar('https://api.dicebear.com/9.x/initials/svg?seed=Student')).toBeNull();
  });

  it('keeps a real uploaded picture', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/avatar.png';
    expect(realAvatar(url)).toBe(url);
  });

  it('handles empty values', () => {
    expect(realAvatar(null)).toBeNull();
    expect(realAvatar(undefined)).toBeNull();
    expect(realAvatar('')).toBeNull();
  });
});
