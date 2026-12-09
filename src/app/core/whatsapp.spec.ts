import { guardianMessage, whatsappLink } from './whatsapp';

describe('whatsappLink', () => {
  it('turns the stored +20 number into a wa.me link', () => {
    expect(whatsappLink('+201012345678')).toBe('https://wa.me/201012345678');
  });

  it('puts the message in the link, with its line breaks kept', () => {
    const link = whatsappLink('+201012345678', 'سطر أول\nسطر تاني');
    expect(link).toBe('https://wa.me/201012345678?text=' + encodeURIComponent('سطر أول\nسطر تاني'));
    expect(decodeURIComponent(link!.split('?text=')[1])).toContain('\n');
  });

  it('refuses a number that is not a number', () => {
    expect(whatsappLink(null)).toBeNull();
    expect(whatsappLink('')).toBeNull();
    expect(whatsappLink('123')).toBeNull();
  });

  it('an empty message leaves the chat blank instead of sending an empty text', () => {
    expect(whatsappLink('+201012345678', '   ')).toBe('https://wa.me/201012345678');
  });
});

describe('guardianMessage', () => {
  const base = {
    studentName: 'أحمد سيد',
    courseTitle: 'رياضة تالتة ثانوي',
    teacherName: 'أ. محمود',
    progressPercent: 64,
    joinedOn: '12 نوفمبر 2026',
  };

  it('says who is writing and about which course', () => {
    const text = guardianMessage({ ...base, tone: 'general' });
    expect(text).toContain('أ. محمود');
    expect(text).toContain('رياضة تالتة ثانوي');
    expect(text).toContain('أحمد سيد');
    expect(text).toContain('64٪');
  });

  it('leaves the progress out when the page does not know it yet', () => {
    const text = guardianMessage({ ...base, progressPercent: null, tone: 'general' });
    expect(text).not.toContain('٪');
    expect(text).toContain('أحمد سيد');
  });

  it('does not claim a progress of 100 for a student who has not finished', () => {
    expect(guardianMessage({ ...base, progressPercent: 140, tone: 'general' })).toContain('100٪');
  });

  it('the finished message congratulates instead of asking for follow-up', () => {
    const text = guardianMessage({ ...base, tone: 'finished' });
    expect(text).toContain('خلّص الكورس');
    expect(text).not.toContain('بتابع مع حضرتك');
  });

  it('still reads as a sentence without a teacher name or a join date', () => {
    const text = guardianMessage({
      tone: 'encourage',
      studentName: 'منى إبراهيم',
      courseTitle: 'فيزياء',
      teacherName: '',
      progressPercent: 10,
    });
    expect(text).toContain('أنا مدرس فيزياء على منصة MoCourse.');
    expect(text).toContain('منى إبراهيم داخل الكورس');
    expect(text).not.toContain('undefined');
    expect(text).not.toContain('null');
  });
});
