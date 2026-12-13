import { PushState, shouldPromptNow } from './push.service';

// When the dashboard asks for the phone notifications by itself: only on a device that could get
// them, that was never asked, and that has not answered the browser's box yet.
describe('shouldPromptNow', () => {
  it('asks the first time on a device that could get notifications', () => {
    expect(shouldPromptNow('off', 'default', false)).toBe(true);
  });

  it('never asks again on the same device', () => {
    expect(shouldPromptNow('off', 'default', true)).toBe(false);
  });

  it('a previous "block" is respected: no nagging', () => {
    expect(shouldPromptNow('denied', 'denied', false)).toBe(false);
    expect(shouldPromptNow('off', 'denied', false)).toBe(false);
  });

  it('a device that already gets them is left alone', () => {
    expect(shouldPromptNow('on', 'granted', false)).toBe(false);
  });

  it('nothing is asked where notifications cannot work at all', () => {
    const impossible: PushState[] = ['checking', 'unsupported', 'ios-install', 'server-off'];
    for (const state of impossible) expect(shouldPromptNow(state, 'default', false)).toBe(false);
  });
});
