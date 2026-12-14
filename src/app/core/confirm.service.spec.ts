import { describe, expect, it } from 'vitest';
import { ConfirmService } from './confirm.service';

// The question stays open until it is answered, and the answer reaches the code that asked.
describe('ConfirmService', () => {
  it('shows the question and answers true on confirm', async () => {
    const service = new ConfirmService();
    const answer = service.ask({ message: 'تحذف الكورس؟' });
    expect(service.request()?.message).toBe('تحذف الكورس؟');
    expect(service.request()?.confirmText).toBe('تأكيد');
    expect(service.request()?.cancelText).toBe('إلغاء');

    service.answer(true);
    expect(await answer).toBe(true);
    expect(service.request()).toBeNull();
  });

  it('answers false on cancel', async () => {
    const service = new ConfirmService();
    const answer = service.ask({ message: 'تمسح التقييم ده؟', danger: true });
    expect(service.request()?.danger).toBe(true);

    service.answer(false);
    expect(await answer).toBe(false);
    expect(service.request()).toBeNull();
  });

  it('counts the open question as no when a new one replaces it', async () => {
    const service = new ConfirmService();
    const first = service.ask({ message: 'الأول' });
    const second = service.ask({ message: 'التاني', confirmText: 'امسح' });
    expect(service.request()?.message).toBe('التاني');
    expect(service.request()?.confirmText).toBe('امسح');

    expect(await first).toBe(false);
    service.answer(true);
    expect(await second).toBe(true);
  });
});
