import { examLimitText } from './exam-display';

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
