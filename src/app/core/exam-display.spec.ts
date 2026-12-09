import { examCloseText, examLimitText } from './exam-display';

describe('examLimitText', () => {
  it('keeps small values in minutes', () => {
    expect(examLimitText(30)).toBe('30 دقيقة');
    expect(examLimitText(1)).toBe('1 دقيقة');
  });

  it('turns hours into words', () => {
    expect(examLimitText(60)).toBe('ساعة');
    expect(examLimitText(120)).toBe('ساعتين');
    expect(examLimitText(180)).toBe('3 ساعات');
    expect(examLimitText(660)).toBe('11 ساعة');
  });

  it('turns a whole open window into days instead of a huge minute count', () => {
    expect(examLimitText(1440)).toBe('يوم');
    expect(examLimitText(2880)).toBe('يومين');
    expect(examLimitText(4260)).toBe('3 أيام');
    expect(examLimitText(11520)).toBe('8 أيام');
  });

  it('handles a missing limit', () => {
    expect(examLimitText(null)).toBe('بدون وقت محدد');
    expect(examLimitText(undefined)).toBe('بدون وقت محدد');
    expect(examLimitText(0)).toBe('بدون وقت محدد');
  });
});

describe('examCloseText', () => {
  it('reads the exam close time in Cairo, in Arabic', () => {
    // 12 December 2026 at 10 pm in Cairo (UTC+2)
    expect(examCloseText('2026-12-12T20:00:00Z')).toBe('يوم ١٢ ديسمبر الساعة ١٠ مساءً');
  });

  it('keeps the minutes when the close time has them', () => {
    expect(examCloseText('2026-12-12T20:30:00Z')).toBe('يوم ١٢ ديسمبر الساعة ١٠:٣٠ مساءً');
  });

  it('says صباحاً before noon', () => {
    expect(examCloseText('2026-01-05T07:00:00Z')).toBe('يوم ٥ يناير الساعة ٩ صباحاً');
  });

  it('has nothing to say when there is no close time', () => {
    expect(examCloseText(null)).toBe('');
    expect(examCloseText(undefined)).toBe('');
  });
});
