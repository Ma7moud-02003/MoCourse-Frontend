import { whatsappGroupLink } from './whatsapp-group';

const CODE = 'Hq3k9ZxT2mPaL8vB1cD4eF';

describe('whatsappGroupLink', () => {
  it('gives nothing for an empty value', () => {
    expect(whatsappGroupLink('')).toBeNull();
    expect(whatsappGroupLink('   ')).toBeNull();
    expect(whatsappGroupLink(null)).toBeNull();
    expect(whatsappGroupLink(undefined)).toBeNull();
  });

  it('accepts a real group invite', () => {
    const ok = `https://chat.whatsapp.com/${CODE}`;
    expect(whatsappGroupLink(ok)).toBe(ok);
    expect(whatsappGroupLink(`chat.whatsapp.com/${CODE}`)).toBe(ok);
    expect(whatsappGroupLink(` ${ok}?mode=r_c `)).toBe(ok);
    expect(whatsappGroupLink(`https://whatsapp.com/channel/${CODE}`)).toBe(`https://whatsapp.com/channel/${CODE}`);
  });

  it.each([
    `https://example.com/${CODE}`,
    `https://chat.whatsapp.com.evil.com/${CODE}`,
    `https://chat.whatsapp.com@evil.com/${CODE}`,
    `http://chat.whatsapp.com/${CODE}`,
    `javascript:alert(1)//chat.whatsapp.com/${CODE}`,
    'https://chat.whatsapp.com/',
    `https://wa.me/201012345678`,
    'hello',
  ])('gives nothing for %s', (bad) => {
    expect(whatsappGroupLink(bad)).toBeNull();
  });
});
